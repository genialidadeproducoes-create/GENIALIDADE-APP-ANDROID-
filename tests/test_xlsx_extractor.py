import datetime as dt
import hashlib
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

import openpyxl

from scripts.extract_xlsx_cells import extract_workbook

FIXTURE_PATH = Path(__file__).parent / "fixtures" / "iceh-xlsx-extractor-fixture-1.0.0.xlsx"
FIXTURE_SHA256 = "e7092eab1cd1b728b45fca0241b92786c8d8ec69d20bb9aa2863b93108e424e1"


class ExtractorTests(unittest.TestCase):
    def make_book(self, path: Path) -> None:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Dados"
        ws["A1"] = "texto"
        ws["A2"] = 12
        ws["A3"] = True
        ws["A4"] = dt.date(2022, 12, 31)
        ws["A4"].number_format = "yyyy-mm-dd"
        ws["A5"] = "=1+1"
        ws["A6"] = "#N/A"
        ws["A6"].data_type = "e"
        ws["A7"] = 0
        ws["A8"] = -17.5
        ws["A9"] = "ação — 東京"
        ws["B2"].fill = openpyxl.styles.PatternFill(fill_type="solid", fgColor="FFFF00")
        wb.save(path)
        wb.close()

    def test_records_types_formulas_and_missing_without_zero_coercion(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.xlsx"
            self.make_book(path)
            result = extract_workbook(path)
        cells = {cell["address"]: cell for cell in result["sheets"][0]["cells"]}
        self.assertEqual(cells["A1"]["value"], "texto")
        self.assertEqual(cells["A2"]["value"], 12)
        self.assertIs(cells["A3"]["value"], True)
        self.assertEqual(cells["A4"]["value"], "2022-12-31T00:00:00")
        self.assertEqual(cells["A5"]["formula"], "=1+1")
        self.assertEqual(cells["A5"]["state"], "FORMULA_WITHOUT_CACHE")
        self.assertIsNone(cells["A5"]["cached_value"])
        self.assertEqual(cells["A6"]["state"], "ERROR")
        self.assertEqual(cells["A7"]["value"], 0)
        self.assertEqual(cells["A7"]["state"], "PRESENT")
        self.assertEqual(cells["A8"]["value"], -17.5)
        self.assertEqual(cells["A9"]["value"], "ação — 東京")
        self.assertEqual(cells["B2"]["state"], "EMPTY")
        self.assertNotIn("C3", cells)

    def test_hash_and_manifest_are_present(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.xlsx"
            self.make_book(path)
            result = extract_workbook(path)
        self.assertEqual(len(result["source"]["sha256"]), 64)
        self.assertEqual(result["sheet_count"], 1)
        self.assertGreater(result["stored_cell_count"], 0)
        self.assertEqual(result["schema_version"], "iceh-xlsx-extract/1")

    def test_manifest_is_reproducible_and_source_is_unchanged(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.xlsx"
            self.make_book(path)
            before = hashlib.sha256(path.read_bytes()).hexdigest()
            first = extract_workbook(path)
            second = extract_workbook(path)
            after = hashlib.sha256(path.read_bytes()).hexdigest()
        self.assertEqual(before, after)
        self.assertEqual(
            json.dumps(first, ensure_ascii=False, sort_keys=True),
            json.dumps(second, ensure_ascii=False, sort_keys=True),
        )

    def test_cached_formula_value_is_preserved_separately(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.xlsx"
            self.make_book(path)

            # openpyxl writes formulas without a cached result. Add a cached
            # value to this synthetic fixture at the OOXML level, then verify
            # that the extractor returns both representations separately.
            with zipfile.ZipFile(path, "r") as source_zip:
                entries = {name: source_zip.read(name) for name in source_zip.namelist()}
            worksheet_xml = entries["xl/worksheets/sheet1.xml"]
            formula_prefix = b'<c r="A5"><f>1+1</f>'
            formula_cell = None
            for empty_value_tag in (b"<v></v>", b"<v />", b"<v/>"):
                candidate = formula_prefix + empty_value_tag + b"</c>"
                if candidate in worksheet_xml:
                    formula_cell = candidate
                    break
            self.assertIsNotNone(formula_cell, "empty formula cache cell not found in fixture")
            cached_formula_cell = b'<c r="A5"><f>1+1</f><v>2</v></c>'
            entries["xl/worksheets/sheet1.xml"] = worksheet_xml.replace(
                formula_cell, cached_formula_cell, 1
            )
            cached_path = Path(directory) / "fixture-with-cache.xlsx"
            with zipfile.ZipFile(cached_path, "w", compression=zipfile.ZIP_DEFLATED) as target_zip:
                for name, content in entries.items():
                    target_zip.writestr(name, content)
            cached_path.replace(path)

            formula_book = openpyxl.load_workbook(path, data_only=False)
            values_book = openpyxl.load_workbook(path, data_only=True)
            try:
                self.assertEqual(formula_book["Dados"]["A5"].value, "=1+1")
                self.assertEqual(values_book["Dados"]["A5"].value, 2)
            finally:
                formula_book.close()
                values_book.close()

            before = hashlib.sha256(path.read_bytes()).hexdigest()
            result = extract_workbook(path)
            after = hashlib.sha256(path.read_bytes()).hexdigest()

        cells = {cell["address"]: cell for cell in result["sheets"][0]["cells"]}
        self.assertEqual(before, after)
        self.assertEqual(cells["A5"]["state"], "PRESENT")
        self.assertEqual(cells["A5"]["formula"], "=1+1")
        self.assertEqual(cells["A5"]["cached_value"], 2)
        self.assertEqual(cells["A5"]["cached_data_type"], "n")

    def test_versioned_binary_fixture_hash_and_extraction(self):
        before = hashlib.sha256(FIXTURE_PATH.read_bytes()).hexdigest()
        result = extract_workbook(FIXTURE_PATH)
        after = hashlib.sha256(FIXTURE_PATH.read_bytes()).hexdigest()
        self.assertEqual(before, FIXTURE_SHA256)
        self.assertEqual(after, before)
        self.assertEqual(result["source"]["sha256"], FIXTURE_SHA256)
        self.assertEqual(result["source"]["size_bytes"], 5030)
        self.assertEqual(result["sheet_count"], 1)
        self.assertEqual(result["stored_cell_count"], 7)
        cells = {cell["address"]: cell for cell in result["sheets"][0]["cells"]}
        self.assertEqual(cells["A1"]["value"], "texto")
        self.assertEqual(cells["A2"]["value"], 12)
        self.assertIs(cells["A3"]["value"], True)
        self.assertEqual(cells["A4"]["value"], "2022-12-31T00:00:00")
        self.assertEqual(cells["A5"]["state"], "FORMULA_WITHOUT_CACHE")
        self.assertEqual(cells["A5"]["formula"], "=1+1")
        self.assertEqual(cells["A6"]["state"], "ERROR")
        self.assertEqual(cells["B2"]["state"], "EMPTY")
        self.assertNotIn("C3", cells)


if __name__ == "__main__":
    unittest.main()
