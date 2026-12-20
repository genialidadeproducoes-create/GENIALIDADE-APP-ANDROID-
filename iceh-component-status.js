"use strict";

(function attachICEHComponentStatus(root) {
  const SOURCE_DOCUMENT = "DOC-ICEH-006 — ICEH/REGISTRO_RECONCILIACAO_COMPONENTES_1_0.md";
  const SOURCE_URL = "https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/main/ICEH/REGISTRO_RECONCILIACAO_COMPONENTES_1_0.md";
  const ITEMS = [
    { component:"R1", parameter:"U1", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A definição individual não foi transcrita integralmente nas cópias examinadas." },
    { component:"R2", parameter:"U2", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A definição individual não foi transcrita integralmente nas cópias examinadas." },
    { component:"R3", parameter:"U3", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A correspondência estrutural foi preservada; a definição individual ainda precisa de fonte e regra completas." },
    { component:"R4", parameter:"U4", weight:"10%", state:"REGRA_PARCIAL", label:"Descritor recuperado; agregação pendente", detail:"Danos físicos, estoque de capital e disponibilidade operacional devem ser separados; falta regra de agregação das parcelas." },
    { component:"R5", parameter:"U5", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A definição individual não foi transcrita integralmente nas cópias examinadas." },
    { component:"F1", parameter:"U6", weight:"1/12", state:"REGRA_PARCIAL", label:"Descritor recuperado; normalização pendente", detail:"Crédito; confirmar perímetro, estoque/fluxo, moeda, período, direção e transformação." },
    { component:"F2", parameter:"U7", weight:"1/12", state:"REGRA_PARCIAL", label:"Descritor recuperado; normalização pendente", detail:"Liquidez; fixar medida e denominador aprovados, sem somar métricas alternativas." },
    { component:"F3", parameter:"U8", weight:"1/12", state:"REGRA_PARCIAL", label:"Descritor recuperado; normalização pendente", detail:"Câmbio; confirmar série, convenção, moeda, período e sentido da transformação." },
    { component:"F4", parameter:"U9", weight:"1/12", state:"PARCIAL_SERIE", label:"Método identificado; série/proveniência pendentes", detail:"Série BIS Q.US.P identificada. DOC-ICEH-007: EVD-F-002/Validação apontam SRC-F-018, mas OBS-F-0017–0032 apontam SRC-F-003; OK é estrutural, não valida os dados. Exportar BIS e comparar 16 pontos/vintage." },
    { component:"F5", parameter:"U10", weight:"1/12", state:"PARCIAL_SERIE", label:"Sinais identificados; séries/regra pendentes", detail:"FSI 2.0, YTM corporativo, WIG-Ukraine e volatilidade 30 dias ainda não formam série/fórmula completa aprovada." },
    { component:"F6", parameter:"U11", weight:"1/12", state:"REGRA_PARCIAL", label:"Descritor recuperado; escopo/gatilhos pendentes", detail:"Solvência e risco; definir obrigações, gatilhos, perímetro e regra antes de pontuar." }
  ];

  function list() {
    return ITEMS.map(item => ({ ...item }));
  }

  function summarize() {
    const counts = { PENDENTE_DEFINICAO:0, REGRA_PARCIAL:0, PARCIAL_SERIE:0 };
    for (const item of ITEMS) counts[item.state] += 1;
    return {
      total: ITEMS.length,
      pendingDefinition: counts.PENDENTE_DEFINICAO,
      partialRule: counts.REGRA_PARCIAL,
      partialSeries: counts.PARCIAL_SERIE,
      finalScoreEnabled: false,
      sourceDocument: SOURCE_DOCUMENT,
      sourceUrl: SOURCE_URL
    };
  }

  root.ICEHComponentStatus = { list, summarize };
  if (typeof module === "object" && module.exports) {
    module.exports = root.ICEHComponentStatus;
  }
})(typeof window !== "undefined" ? window : globalThis);
