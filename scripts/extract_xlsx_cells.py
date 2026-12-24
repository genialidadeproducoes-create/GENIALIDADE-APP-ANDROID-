#!/usr/bin/env python3
"""Read-only, deterministic cell-level XLSX extractor for ICEH reconciliation.

This tool never edits the source workbook and never calculates formulas. Formula
text and cached results are recorded separately; missing values are never coerced
to zero. Only cells stored in the worksheet XML/openpyxl cell map are emitted.
"""
from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import platform
from pathlib import Path
from typing import Any

import openpyxl

EXTRACTOR_VERSION = "0.1.0"


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def encode_value(value: Any) -> Any:
    if isinstance(value, (dt.datetime, dt.date, dt.time)):
        return value.isoformat()
    if isinstance(value, dt.timedelta):
        return value.total_seconds()
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)


def extract_workbook(source: Path) -> dict[str, Any]:
    source = source.resolve(strict=True)
    formulas_book = openpyxl.load_workbook(source, data_only=False, read_only=False)
    cached_book = openpyxl.load_workbook(source, data_only=True, read_only=False)
    sheets: list[dict[str, Any]] = []
    try:
        for sheet_name in formulas_book.sheetnames:
            ws = formulas_book[sheet_name]
            cached_ws = cached_book[sheet_name]
            cells: list[dict[str, Any]] = []
            # _cells enumerates stored cells only; this avoids expanding large
            # formatted ranges and preserves the distinction from absent cells.
            for (row, column), cell in sorted(ws._cells.items()):
                cached_cell = cached_ws.cell(row=row, column=column)
                value = cell.value
                is_formula = isinstance(value, str) and value.startswith("=")
                cached_value = cached_cell.value if is_formula else None
                state = "EMPTY" if value is None else "PRESENT"
                if is_formula and cached_value is None:
                    state = "FORMULA_WITHOUT_CACHE"
                if cell.data_type == "e":
                    state = "ERROR"
                cells.append({
                    "address": cell.coordinate,
                    "row": row,
                    "column": column,
                    "state": state,
                    "value": encode_value(value),
                    "data_type": cell.data_type,
                    "formula": value if is_formula else None,
                    "cached_value": encode_value(cached_value),
                    "cached_data_type": cached_cell.data_type if is_formula and cached_value is not None else None,
                    "number_format": cell.number_format,
                })
            sheets.append({
                "name": sheet_name,
                "max_row": ws.max_row,
                "max_column": ws.max_column,
                "stored_cell_count": len(cells),
                "cells": cells,
            })
    finally:
        formulas_book.close()
        cached_book.close()

    return {
        "schema_version": "iceh-xlsx-extract/1",
        "extractor": {
            "name": "genialidade-xlsx-cell-extractor",
            "version": EXTRACTOR_VERSION,
            "python": platform.python_version(),
            "openpyxl": openpyxl.__version__,
            "extracted_at_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        },
        "source": {
            "file_name": source.name,
            "sha256": sha256_file(source),
            "size_bytes": source.stat().st_size,
        },
        "sheet_count": len(sheets),
        "stored_cell_count": sum(sheet["stored_cell_count"] for sheet in sheets),
        "sheets": sheets,
        "limitations": [
            "The source workbook is opened read-only in intent and is never saved or modified.",
            "Formula results are read only from cached values stored in the XLSX; formulas are never recalculated.",
            "A missing coordinate is not emitted as a cell and is not converted to zero.",
            "Source IDs, evidence IDs, documentary links and causal attribution are not inferred.",
            "This extraction is not methodological approval and does not calculate or release ICEH scores."
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("xlsx", type=Path, help="Source XLSX file")
    parser.add_argument("-o", "--output", type=Path, required=True, help="Output JSON path")
    args = parser.parse_args()
    result = extract_workbook(args.xlsx)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(
        json.dumps(result, ensure_ascii=False, sort_keys=True, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps({
        "source_sha256": result["source"]["sha256"],
        "sheet_count": result["sheet_count"],
        "stored_cell_count": result["stored_cell_count"],
        "output": str(args.output),
    }, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
