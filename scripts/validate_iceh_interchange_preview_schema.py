#!/usr/bin/env python3
"""Validate the ICEH 0.2.0 preview JSON Schema with an external Draft 2020-12 validator."""
from __future__ import annotations

import copy
import json
from pathlib import Path

from jsonschema import Draft202012Validator

ROOT = Path(__file__).resolve().parents[1]
SCHEMA_PATH = ROOT / "schemas" / "iceh-interchange-preview-0.2.0.schema.json"

TABLES = (
    "Acontecimentos", "Agentes", "Fontes", "Evidencias", "Indicadores",
    "Cadeia_Causal", "Aplicacao_C1_C8_2008", "ICEH_Triagem_2008",
    "Vinculos_Evidencia_Agentes",
)


def column_name(number: int) -> str:
    name = ""
    while number:
        number, remainder = divmod(number - 1, 26)
        name = chr(65 + remainder) + name
    return name


def record(table: str, record_id: str, raw_record: dict, references: dict | None = None) -> dict:
    fields = {}
    for index, (field, value) in enumerate(raw_record.items(), start=1):
        column = column_name(index)
        if value is None or isinstance(value, (int, float)):
            data_type = "n"
        elif isinstance(value, bool):
            data_type = "b"
        else:
            data_type = "s"
        fields[field] = {
            "sheet": table,
            "cell": f"{column}5",
            "row": 5,
            "column": column,
            "data_type": data_type,
        }
    result = {
        "sourceId": "source-fixture",
        "recordId": record_id,
        "rawRecord": raw_record,
        "provenance": {"fields": fields},
    }
    if references is not None:
        result["references"] = references
    return result


def valid_fixture() -> dict:
    source_id = "source-fixture"
    event_id = "EVT-FIXTURE-001"
    evidence_id = "EVD-FIXTURE-001"
    agent_id = "AGT-FIXTURE-001"
    link_id = "EVAG-FIXTURE-001"
    return {
        "contract": "genialidade.iceh.interchange",
        "contractVersion": "0.2.0-draft",
        "mode": "preview-only",
        "sources": [{
            "sourceId": source_id,
            "schema": "genialidade.xlsx-extraction.v1",
            "extractorVersion": "1.3.0",
            "filename": "controlled-copy-fixture.xlsx",
            "sha256": "a" * 64,
            "rawExtraction": {},
        }],
        "tables": {
            **{name: [] for name in TABLES},
            "Acontecimentos": [
                record("Acontecimentos", event_id, {"evento_id": event_id})
            ],
            "Evidencias": [
                record("Evidencias", evidence_id, {"evidencia_id": evidence_id})
            ],
            "Agentes": [
                record("Agentes", agent_id, {"agente_id": agent_id})
            ],
            "Vinculos_Evidencia_Agentes": [
                record(
                    "Vinculos_Evidencia_Agentes",
                    link_id,
                    {
                        "vinculo_id": link_id,
                        "evidencia_id": evidence_id,
                        "agente_id": agent_id,
                        "papel_no_fato": "Papel documentado no fato",
                        "fundamento_documental": "SRC-FIXTURE-001 — documento de referência",
                        "limite_de_atribuicao": "O vínculo não constitui prova de culpa ou responsabilidade jurídica.",
                        "status": "Vínculo documental — escopo delimitado",
                    },
                    {
                        "evidenceRef": {"sourceId": source_id, "recordId": evidence_id},
                        "agentRef": {"sourceId": source_id, "recordId": agent_id},
                    },
                )
            ],
        },
    }


def assert_rejected(validator: Draft202012Validator, label: str, payload: dict) -> None:
    errors = list(validator.iter_errors(payload))
    if not errors:
        raise AssertionError(f"O schema aceitou um caso inválido: {label}")


def main() -> int:
    schema = json.loads(SCHEMA_PATH.read_text(encoding="utf-8"))
    Draft202012Validator.check_schema(schema)
    validator = Draft202012Validator(schema)

    payload = valid_fixture()
    validator.validate(payload)

    invalid = copy.deepcopy(payload)
    invalid["mode"] = "import"
    assert_rejected(validator, "modo import", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"].pop("Vinculos_Evidencia_Agentes")
    assert_rejected(validator, "tabela obrigatória ausente", invalid)

    invalid = copy.deepcopy(payload)
    invalid["unexpected"] = True
    assert_rejected(validator, "propriedade extra no envelope", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"]["Acontecimentos"][0]["references"] = None
    assert_rejected(validator, "references nulo", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"]["Acontecimentos"][0]["unexpected"] = True
    assert_rejected(validator, "propriedade extra no registro", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"]["Vinculos_Evidencia_Agentes"][0]["rawRecord"].pop("papel_no_fato")
    assert_rejected(validator, "campo EVAG obrigatório ausente", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"]["Vinculos_Evidencia_Agentes"][0]["references"].pop("evidenceRef")
    assert_rejected(validator, "referência tipada de evidência ausente em EVAG", invalid)

    invalid = copy.deepcopy(payload)
    invalid["tables"]["Acontecimentos"][0]["provenance"]["fields"].pop("evento_id")
    assert_rejected(validator, "proveniência célula a célula ausente", invalid)

    future_field = copy.deepcopy(payload)
    future_record = future_field["tables"]["Vinculos_Evidencia_Agentes"][0]
    future_record["rawRecord"]["campo_futuro"] = "preservar"
    future_record["provenance"]["fields"]["campo_futuro"] = {
        "sheet": "Vinculos_Evidencia_Agentes",
        "cell": "H5",
        "row": 5,
        "column": "H",
        "data_type": "s",
    }
    validator.validate(future_field)

    print(
        "JSON Schema Draft 2020-12 válido; fixture positiva EVAG aprovada; "
        "8 controles negativos rejeitados; proveniência por célula obrigatória; campo futuro EVAG preservado."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
