"import datetime as dt
import json
import tempfile
import unittest
from pathlib import Path

import openpyxl

from scripts.extract_xlsx_cells import extract_workbook


class ExtractorTests(unittest.TestCase):
    def make_book(self, path: Path) -> None:
        wb = openpyxl.Workbook()
        ws = wb.active
        ws.title = "Dados"
        ws["A1"] = "texto"
        ws["A2"] = 12
        ws["A3"] = True
        ws["A4"] = dt.date(2022, 12, 31)
        ws["A5"] = "=1+1"
        ws["A6"] = "#N/A"
        ws["A6"].data_type = "e"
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
        self.assertEqual(cells["A4"]["value"], "2022-12-31")
        self.assertEqual(cells["A5"]["formula"], "=1+1")
        self.assertEqual(cells["A5"]["state"], "FORMULA_WITHOUT_CACHE")
        self.assertEqual(cells["A5"]["cached_value"], None)
        self.assertEqual(cells["A6"]["state"], "ERROR")
        self.assertEqual(cells["B2"]["state"], "EMPTY")
        self.assertNotIn("C3", cells)
        self.assertNotEqual(cells.get("C3", {}).get("value"), 0)

    def test_hash_and_manifest_are_present(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "fixture.xlsx"
            self.make_book(path)
            result = extract_workbook(path)
        self.assertEqual(len(result["source"]["sha256"]), 64)
        self.assertEqual(result["sheet_count"], 1)
        self.assertGreater(result["stored_cell_count"], 0)
        self.assertEqual(result["schema_version"], "iceh-xlsx-extract/1")


if __name__ == "__main__":
    unittest.main()
