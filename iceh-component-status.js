"use strict";

(function attachICEHComponentStatus(root) {
  const SOURCE_DOCUMENT = "DOC-ICEH-006 — ICEH/REGISTRO_RECONCILIACAO_COMPONENTES_1_0.md";
  const SOURCE_URL = "https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/main/ICEH/REGISTRO_RECONCILIACAO_COMPONENTES_1_0.md";
  const ITEMS = [
    { component:"R1", parameter:"U1", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A aba Calculadora_ICEH da cópia v14.0 diz que a definição foi aprovada no cadastro-mestre, mas a descrição individual não foi reproduzida na cópia acessível." },
    { component:"R2", parameter:"U2", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A aba Calculadora_ICEH da cópia v14.0 diz que a definição formal aprovada de U2 deve ser preservada do cadastro-mestre; a descrição individual não foi reproduzida na cópia acessível." },
    { component:"R3", parameter:"U3", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A aba Calculadora_ICEH v14.0 diz que definição e correspondência foram aprovadas e devem ser preservadas do cadastro-mestre; a redação operacional não está reproduzida na cópia acessível." },
    { component:"R4", parameter:"U4", weight:"10%", state:"REGRA_PARCIAL", label:"Descritor recuperado; agregação pendente", detail:"A aba Calculadora_ICEH v14.0 determina separar danos físicos, estoque de capital e disponibilidade operacional; a regra de agregação das parcelas ainda precisa ser recuperada no cadastro-mestre." },
    { component:"R5", parameter:"U5", weight:"10%", state:"PENDENTE_DEFINICAO", label:"Definição individual pendente", detail:"A aba Calculadora_ICEH da cópia v14.0 diz que a definição formal aprovada de U5 deve ser preservada do cadastro-mestre; a descrição individual não foi reproduzida na cópia acessível." },
    { component:"F1", parameter:"U6", weight:"1/12", state:"REGRA_PARCIAL", label:"Domínio identificado; regra formal não transcrita", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal completa de crédito permanece no cadastro-mestre. A aba Cobertura_F_2008 lista séries candidatas expressamente não aprovadas para score." },
    { component:"F2", parameter:"U7", weight:"1/12", state:"REGRA_PARCIAL", label:"Domínio identificado; regra formal não transcrita", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal completa de liquidez permanece no cadastro-mestre. A aba Cobertura_F_2008 lista medidas candidatas de escopos diferentes, não aprovadas para score." },
    { component:"F3", parameter:"U8", weight:"1/12", state:"REGRA_PARCIAL", label:"Domínio identificado; regra formal não transcrita", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal completa de câmbio permanece no cadastro-mestre. As séries da aba Cobertura_F_2008 são candidatas, não regras aprovadas." },
    { component:"F4", parameter:"U9", weight:"1/12", state:"PARCIAL_SERIE", label:"Série identificada; regra formal/proveniência pendente", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal de juros/financiamento permanece no cadastro-mestre. DOC-ICEH-007: EVD-F-002/Validação apontam SRC-F-018, mas OBS-F-0017–0032 apontam SRC-F-003; OK é estrutural. Exportar BIS e comparar 16 pontos/vintage." },
    { component:"F5", parameter:"U10", weight:"1/12", state:"PARCIAL_SERIE", label:"Sinais candidatos; regra formal não transcrita", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal de mercados financeiros permanece no cadastro-mestre. FSI 2.0, YTM, WIG-Ukraine e volatilidade 30 dias são sinais candidatos, não uma fórmula completa aprovada." },
    { component:"F6", parameter:"U11", weight:"1/12", state:"REGRA_PARCIAL", label:"Domínio identificado; regra formal não transcrita", detail:"A aba Calculadora_ICEH v14.0 diz que a definição formal de solvência e risco permanece no cadastro-mestre. Os sinais candidatos de 2008 não aprovam escopo, gatilhos ou normalização." }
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
