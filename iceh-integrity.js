"use strict";
(function(root){
 const COMPONENTS=[
  {id:"R1",parameter:"U1",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"REGRA_INDIVIDUAL_PENDENTE_DECISAO_ANTERIOR_PRESERVADA"},
  {id:"R2",parameter:"U2",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"REGRA_INDIVIDUAL_PENDENTE"},
  {id:"R3",parameter:"U3",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"REGRA_E_MEMORIA_INDIVIDUAL_PENDENTES_IBGE_CONCLUIDO"},
  {id:"R4",parameter:"U4",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"EVIDENCIA_PARCIAL_AGREGACAO_E_SCORE_NAO_REPRODUZIDOS"},
  {id:"R5",parameter:"U5",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"REGRA_INDIVIDUAL_PENDENTE_DECISAO_ANTERIOR_PRESERVADA"},
  {id:"F1",parameter:"U6",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DADOS_PARCIAIS_COMPARABILIDADE_E_NORMALIZACAO_PENDENTES"},
  {id:"F2",parameter:"U7",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DADOS_PARCIAIS_VINTAGE_E_REGRA_PENDENTES"},
  {id:"F3",parameter:"U8",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"METODOLOGIA_EXTERNA_IDENTIFICADA_SERIE_E_SCORE_PENDENTES"},
  {id:"F4",parameter:"U9",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"SERIE_UCRANIA_NAO_LOCALIZADA_PROVENIENCIA_2008_PENDENTE"},
  {id:"F5",parameter:"U10",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"COMPOSICAO_E_SERIES_PENDENTES"},
  {id:"F6",parameter:"U11",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"EVENTO_CONFIRMADO_REGRA_DE_PONTUACAO_PENDENTE"}
 ];
 const FORMULA="ICEH = 0,5R + 0,5F";
 const MASTER=Object.freeze({
  version:"ICEH-MESTRE-1.0",
  authority:"responsavel-projeto",
  documentBlobSha1:"76b9aa0d150b81166726f8e31340f6a9c1428248",
  sourceUrl:"https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/main/ICEH/VERSAO_MESTRE_1_0_BASE_CONSOLIDADA.md"
 });
 // A component is admitted to calculation only after its definition, unit,
 // direction, limits, scale, normalization and provenance are reconciled
 // against the adopted master and covered by reproducible tests.
 // No component currently satisfies that complete rule set.
 const PRELIMINARY_RESULTS=Object.freeze([
  {component:"R4",parameter:"U4",displayValue:"86,88/100",status:"PRELIMINAR_NAO_VALIDADO",description:"Combinação de subscore de danos e proxy anual de utilização de MSMEs.",limitations:"Período exato e unidade de cada parcela não estão integralmente transcritos. Não tratar proxy de utilização como dano físico direto; fórmula, pesos internos, fonte e cobertura precisam de conferência."},
  {component:"F1",parameter:"U6",displayValue:"100/100",status:"PRELIMINAR_NAO_VALIDADO",description:"Contração real aproximada de 23,46% do crédito privado não governamental.",limitations:"Janela de comparação, perímetro institucional, deflator, moeda/base e fonte/vintage precisam de confirmação na série primária."},
  {component:"F2",parameter:"U7",displayValue:"35,5/100",status:"PRELIMINAR_NAO_VALIDADO",description:"Cobertura de reservas internacionais sobre dívida externa de curto prazo: 64,5%. A métrica de importações aparece apenas como referência contextual alternativa.",limitations:"Confirmar data-base, vencimento residual/original, ativos de reserva elegíveis e denominador. Não somar a métrica de importações à cobertura de reservas."},
  {component:"F3",parameter:"U8",displayValue:"78,41/100",status:"PRELIMINAR_NAO_VALIDADO",description:"NEER de 46,9 para 37,2 entre dezembro de 2021 e dezembro de 2022; depreciação efetiva nominal aproximada de 20,68%.",limitations:"Confirmar série primária, convenção de índice e sentido da variação. O relatório menciona série espelhada/arredondada; não substituir a fonte primária por valor arredondado."},
  {component:"F6",parameter:"U11",displayValue:"100/100",status:"PRELIMINAR_NAO_VALIDADO",description:"Pontuação operacional preliminar associada à distressed debt exchange de 2022.",limitations:"Não interpretar como default de todas as obrigações, insolvência permanente ou perda integral. Recuperar definição de solvência/risco, gatilhos, escopo e regra de pontuação."}
 ]);
 const PENDING_COMPONENTS=Object.freeze([
  {component:"R1",parameter:"U1",documentaryStatus:"REGRA_INDIVIDUAL_PENDENTE_DECISAO_ANTERIOR_PRESERVADA",statusLabel:"Regra individual pendente; decisão anterior preservada",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Consolidar literalmente a definição preservada na Versão-Mestre 1.0, registrar a referência documental e completar universo, unidade, período, direção, limites, escala, transformação e normalização. Não atribuir indicador por semelhança.",reason:"A decisão anterior e a correspondência devem ser preservadas, mas a descrição individual não foi reproduzida nos artefatos consultados. A regra individual continua pendente; preservar não significa inventar ou declarar a regra concluída."},
  {component:"R2",parameter:"U2",documentaryStatus:"REGRA_INDIVIDUAL_PENDENTE",statusLabel:"Regra individual pendente",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Consolidar a definição e sua referência na Versão-Mestre 1.0; identificar fonte, universo, unidade, frequência, período, direção, transformação, limites, escala e normalização. Se a regra não estiver documentada, abrir pesquisa e decisão formal.",reason:"A descrição individual não foi reproduzida nas cópias acessíveis. Não deduzir a métrica pelo nome do bloco real nem por indicadores próximos."},
  {component:"R3",parameter:"U3",documentaryStatus:"REGRA_E_MEMORIA_INDIVIDUAL_PENDENTES_IBGE_CONCLUIDO",statusLabel:"Regra e memória individuais pendentes; conferência do IBGE concluída",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Recuperar somente a definição, transformação e memória de cálculo já aprovadas; ligar a referência da Tabela 5 e a decisão anterior à ficha U3. Não repetir a leitura dos arquivos tab05.xls/tab05.ods.",reason:"A correspondência R3/U3 e a conferência da Tabela 5 do IBGE (edição 2024, referência 2010) estão concluídas. A regra/memória individual ainda precisa ser consolidada; não redefinir a métrica nem reabrir a etapa do IBGE."},
  {component:"R4",parameter:"U4",documentaryStatus:"EVIDENCIA_PARCIAL_AGREGACAO_E_SCORE_NAO_REPRODUZIDOS",statusLabel:"Evidência parcial; agregação e score não reproduzidos",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Recuperar a fórmula de agregação, subcomponentes e pesos internos; ligar separadamente dano direto, estoque de capital e disponibilidade operacional/proxy, com unidade, período, população/amostra, limites e normalização de cada parcela. Reproduzir 86,88 somente se todos os insumos forem localizados.",reason:"Descritor recuperado: danos físicos, estoque de capital e disponibilidade operacional. RDNA1 e UNDP fornecem evidências de conceitos distintos; o 86,88/100 é preliminar. Não somar dano, perda econômica, necessidade de reconstrução e utilização empresarial sem regra aprovada."},
  {component:"R5",parameter:"U5",documentaryStatus:"REGRA_INDIVIDUAL_PENDENTE_DECISAO_ANTERIOR_PRESERVADA",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Consolidar a redação, métrica, unidade, universo, direção, limites, escala, transformação, fontes e cálculo aprovados na Versão-Mestre 1.0. Distinguir observação direta de proxy.",reason:"A decisão anterior e a correspondência devem ser preservadas, mas a descrição individual e a memória não foram reproduzidas nas cópias consultadas. Não substituir por proxy ou indicador vizinho."},
  {component:"F1",parameter:"U6",documentaryStatus:"DADOS_OFICIAIS_PARCIAIS_COMPARABILIDADE_E_NORMALIZACAO_PENDENTES",statusLabel:"Dados oficiais parciais; comparabilidade e normalização pendentes",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Conciliar crédito amplo versus empréstimos bancários, setores, moeda, nominal/real, estoque/fluxo, datas e deflator. Recuperar a transformação ICEH aprovada e extrair a série oficial correta; não escolher automaticamente um dos percentuais.",reason:"Descritor recuperado: crédito. Para Ucrânia 2022, IMF publicou −3,1% nominal para crédito ao não-governo; NBU publicou −8,2% para NFC e −15,2% para famílias; a Fase 2 registra −23,46% real como base preliminar de U6=100/100. Esses perímetros e conceitos não são intercambiáveis. No piloto 2008, BIS credit-to-GDP tem 16 trimestres e representa estoque relativo ao PIB, não fluxo nem perda."},
  {component:"F2",parameter:"U7",documentaryStatus:"DADOS_OFICIAIS_PARCIAIS_VINTAGE_E_REGRA_PENDENTES",statusLabel:"Dados oficiais parciais; vintage e regra pendentes",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Resolver a diferença 64,3% versus 64,5% por vintage/definição; registrar denominador, data-base, vencimento residual/original, ativos elegíveis, unidade e frequência. Manter cobertura de dívida separada de meses de importação; recuperar a transformação aprovada.",reason:"Descritor recuperado: liquidez. IMF Fourth Review 2024 registra 64,3% de cobertura de reservas sobre dívida de curto prazo por vencimento residual em 2022, enquanto a base preliminar registra 64,5%; IMF 2026 informa US$28,5 bi e 3,8 meses de importações futuras. São medidas e vintages distintos. No piloto 2008, HLA, WRESBAL, WALCL e TED somam 29 observações de escopos/unidades diferentes e não podem ser somadas."},
  {component:"F3",parameter:"U8",documentaryStatus:"METODOLOGIA_EXTERNA_IDENTIFICADA_SERIE_VINTAGE_E_SCORE_PENDENTES",statusLabel:"Metodologia externa identificada; série, vintage e score pendentes",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Arquivar a extração oficial NBU com vintage e níveis exatos; conferir série, convenção, frequência, índice e pesos da cesta. Distinguir NEER de REER e recuperar a direção/normalização ICEH aprovada antes de reproduzir U8.",reason:"Descritor recuperado: câmbio. A metodologia NBU descreve cesta de 23 moedas/39 parceiros e pesos comerciais revistos anualmente; Rússia/Belarus têm pesos zerados desde março de 2022. Os níveis preliminares 46,9→37,2 e −20,68% são espelhados/arredondados, não uma extração primária reconciliada. O piloto 2008 BIS broad EER tem 48 meses, base 2020=100, e não equivale a taxa bilateral nem a REER."},
  {component:"F4",parameter:"U9",documentaryStatus:"SERIE_UCRANIA_NAO_LOCALIZADA_PROVENIENCIA_2008_PENDENTE",statusLabel:"Série da Ucrânia não localizada; proveniência de 2008 pendente",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Para Ucrânia 2022, localizar fonte primária com série e perímetro adequados. Para 2008, exportar diretamente BIS Q.US.P, registrar vintage e comparar 2007-Q1–2010-Q4 1:1; reconciliar SRC-F-018/SRC-F-003 e a cadeia indicador–evidência–fonte. Não confundir DSR com DSTI amostral.",reason:"Descritor recuperado: juros e financiamento. BIS define DSR como juros mais amortizações sobre renda, mas a documentação consultada não lista Ucrânia na cobertura de 32 economias. A série norte-americana de 2008 não pode ser usada como proxy ucraniana. Em 2008, há divergência SRC-F-018/SRC-F-003: as 16 observações estão ligadas a SRC-F-003, enquanto cadastro-resumo/evidência apontam SRC-F-018; exportação direta e reconciliação 1:1 ainda faltam."},
  {component:"F5",parameter:"U10",documentaryStatus:"CANDIDATOS_IDENTIFICADOS_COMPOSICAO_E_SERIES_PENDENTES",statusLabel:"Candidatos identificados; composição e séries pendentes",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Fixar, por decisão documentada, qual versão metodológica FSI é a aprovada; registrar variáveis, pesos/correlações, frequência, fontes, direção, normalização e combinação. Obter séries completas e permissões de uso. Não misturar FSI 2017/2.0, YTM, WIG-Ukraine, VIX e OAS sem regra expressa.",reason:"Descritor recuperado: mercados financeiros. FSI 2017 possui 14 indicadores/quatro subíndices; FSI 2.0 possui 20 indicadores/cinco subíndices. No piloto 2008, VIX tem apenas cinco datas selecionadas e OAS corporativo não foi extraído; S&P 500 é contextual. Os sinais não constituem score nem podem ser combinados por inferência."},
  {component:"F6",parameter:"U11",documentaryStatus:"EVENTO_CONFIRMADO_REGRA_DE_PONTUACAO_PENDENTE",statusLabel:"Evento confirmado; regra de pontuação pendente",authority:"DOC-ICEH-005",reconciliation:"DOC-ICEH-006",closurePlan:"DOC-ICEH-009",nextAction:"Recuperar a regra ICEH para evento, gatilho, instrumentos e obrigações abrangidas, data, duração, escopo e saída da escala. Distinguir reperfilamento/reestruturação, DDE, default seletivo e insolvência; documentar dados e memória antes de reproduzir o preliminar.",reason:"Descritor recuperado: solvência e risco. O Ministério das Finanças confirma alteração de 13 séries de eurobonds soberanos/GDP warrants e apoio de cerca de 75% do principal. A transação confirma evento de gestão/reperfilamento; não prova default de todas as obrigações nem insolvência permanente. U11=100/100 permanece preliminar."}
 ]);
 const PRELIMINARY_SOURCE=Object.freeze({
  id:"DOC-ICEH-003",
  title:"Matriz de rastreabilidade dos componentes ICEH — Ucrânia 2022",
  blobSha1:"9d20cacf4bd557197baf282858b3f3d6fc4df4ca",
  commitSha:"c615bbe74ad83c1251cbaa7a7471bedcebc8a8f3",
  url:"https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/c615bbe74ad83c1251cbaa7a7471bedcebc8a8f3/DOCUMENTACAO/MATRIZ_RASTREABILIDADE_COMPONENTES_ICEH_UCRANIA_2022.md",
  eventTitle:"Guerra na Ucrânia",
  country:"Ucrânia",
  period:"2022"
 });
 const HISTORICAL_2008_COVERAGE=Object.freeze({
  status:"DADOS_BRUTOS_ESTRUTURALMENTE_INVENTARIADOS_NAO_SCORE",
  workbookVersions:["v13.13","v14.0"],
  observationCount:238,
  indicatorCount:19,
  officialScoresCalculated:0,
  components:[
   {id:"F1",parameter:"U6",label:"Crédito",observations:16,frequency:"trimestral",coverage:"2007-Q1 a 2010-Q4"},
   {id:"F2",parameter:"U7",label:"Liquidez",observations:29,frequency:"mista",coverage:"HLA trimestral; WALCL e WRESBAL em datas selecionadas; TED spread em datas selecionadas"},
   {id:"F3",parameter:"U8",label:"Câmbio",observations:48,frequency:"mensal",coverage:"2007-01 a 2010-12"},
   {id:"F4",parameter:"U9",label:"Juros e financiamento",observations:80,frequency:"mista",coverage:"BIS DSR trimestral; Federal Funds mensal; DSR de famílias trimestral"},
   {id:"F5",parameter:"U10",label:"Mercados financeiros",observations:5,frequency:"datas selecionadas",coverage:"VIX; OAS corporativo ainda não extraído"},
   {id:"F6",parameter:"U11",label:"Solvência e risco",observations:60,frequency:"anual e trimestral",coverage:"FDIC anual; Call Report/FR Y-9C trimestral"}
  ],
  limitations:[
   "Contagem e integridade relacional não validam economicamente as observações nem suas transformações.",
   "F2, F4 e F6 reúnem séries com frequência, unidade e universo diferentes; não somar nem concatenar sem regra aprovada.",
   "IND-F-002: Indicadores/Evidencias (IND-F-002/EVD-F-002) apontam SRC-F-018, mas as 16 linhas OBS-F-0017–OBS-F-0032 apontam SRC-F-003/Q.US.P; Series_F não tem evidencia_id. O conflito entre metadados do cadastro-pai e das observações precisa ser reconciliado; exportação direta/vintage BIS ainda precisa ser arquivada.",
   "A v4 não contém a aba extensa Series_F_2007_2010; não escolher versão-base por esta contagem.",
   "A cobertura financeira não substitui R1-R5 nem libera score ICEH de 2008."
  ],
  source:{
   title:"Auditoria de cobertura financeira — caso-piloto de 2008",
   commitSha:"59e22cc133b3fb86f56360b850a9576525f77de1",
   blobSha1:"bef79efb6eaef87aab1c3a818406f2bafe0a7a01",
   url:"https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/59e22cc133b3fb86f56360b850a9576525f77de1/DOCUMENTACAO/AUDITORIA_COBERTURA_FINANCEIRA_2008_V13_V14.md"
  }
 });
 const REQUIRED_RULE_METADATA=Object.freeze([
  ["evidenceLocator","LOCALIZADOR_DA_EVIDENCIA_AUSENTE"],
  ["ruleDefinition","DEFINICAO_OPERACIONAL_AUSENTE"],
  ["universe","UNIVERSO_E_COBERTURA_AUSENTES"],
  ["indicatorId","ID_DO_INDICADOR_AUSENTE"],
  ["vintage","VINTAGE_E_DATA_DE_EXTRACAO_AUSENTES"],
  ["frequency","FREQUENCIA_AUSENTE"],
  ["direction","DIRECAO_DA_METRICA_AUSENTE"],
  ["transformation","TRANSFORMACAO_E_AGREGACAO_AUSENTES"],
  ["normalizationFormula","FORMULA_DE_NORMALIZACAO_AUSENTE"],
  ["scale","ESCALA_E_ANCORAS_AUSENTES"],
  ["limits","LIMITES_E_PARAMETROS_AUSENTES"],
  ["outlierPolicy","TRATAMENTO_DE_EXTREMOS_AUSENTE"],
  ["missingDataPolicy","TRATAMENTO_DE_DADOS_AUSENTES_AUSENTE"],
  ["inputHash","HASH_DOS_INSUMOS_AUSENTE"],
  ["calculationAuthor","AUTOR_DO_CALCULO_AUSENTE"],
  ["technicalReviewer","REVISOR_TECNICO_AUSENTE"],
  ["methodologicalReviewer","REVISOR_METODOLOGICO_AUSENTE"],
  ["reproductionReference","MEMORIA_DE_CALCULO_NAO_REFERENCIADA"],
  ["testReference","TESTE_INDEPENDENTE_NAO_REFERENCIADO"],
  ["responsibleApprover","RESPONSAVEL_PELA_APROVACAO_AUSENTE"],
  ["approvalDate","DATA_DA_APROVACAO_AUSENTE"],
  ["approvalVersion","VERSAO_APROVADA_AUSENTE"],
  ["approvalReference","APROVACAO_DOCUMENTAL_NAO_REFERENCIADA"]
 ]);
 const RECONCILED_COMPONENT_RULES=Object.freeze([]);
 function getSpecification(){
  return {
   formula:FORMULA,
   specificationId:MASTER.version,
   // These are the only per-component rules admitted by the methodological gate.
   // The list remains empty until all eleven rules are reconciled and approved.
   componentSpecifications:RECONCILED_COMPONENT_RULES.map(x=>({...x})),
   components:COMPONENTS.map(x=>({...x})),
   preliminaryResults:PRELIMINARY_RESULTS.map(x=>({...x})),
   pendingComponents:PENDING_COMPONENTS.map(x=>({...x})),
   preliminarySource:{...PRELIMINARY_SOURCE},
   historicalCoverage2008:JSON.parse(JSON.stringify(HISTORICAL_2008_COVERAGE)),
   blockWeights:{R:"1/2",F:"1/2"},
   totalWeight:"1",
   individualWeightsStatus:"PESOS_ESTRUTURAIS_DOCUMENTADOS",
   masterRegistryStatus:"VERSAO_MESTRE_1_0_ADOTADA",
   masterDocumentBlobSha1:MASTER.documentBlobSha1,
   masterDocumentUrl:MASTER.sourceUrl,
   reconciliationDocument:"DOC-ICEH-006",
   closurePlanDocument:"DOC-ICEH-009",
   requiredRuleMetadata:REQUIRED_RULE_METADATA.map(([field,problem])=>({field,problem})),
   ibgeTable5Status:"CONCLUIDA_NAO_REPETIR",
   componentRuleClosureStatus:"11_REGRAS_INDIVIDUAIS_PENDENTES_OU_PARCIAIS",
   calculationEnabled:RECONCILED_COMPONENT_RULES.length===COMPONENTS.length,
   calculationGate:"RECONCILIACAO_DAS_REGRAS_INDIVIDUAIS_DOS_COMPONENTES"
  };
 }
 function getTrustedMasterReference(){
  return {version:MASTER.version,authority:MASTER.authority,documentBlobSha1:MASTER.documentBlobSha1,sourceUrl:MASTER.sourceUrl};
 }
 function isTrustedMaster(master){
  return Boolean(master&&master.version===MASTER.version&&master.authority===MASTER.authority&&
   master.documentBlobSha1===MASTER.documentBlobSha1&&master.sourceUrl===MASTER.sourceUrl);
 }
 function validHttpUrl(value){
  if(typeof value!=="string"||!value||value!==value.trim())return false;
  try{
   const url=new URL(value);
   return (url.protocol==="https:"||url.protocol==="http:")&&
    Boolean(url.hostname)&&!url.username&&!url.password;
  }catch(_){return false;}
 }
 function evaluate(input){
  const data=input&&typeof input==="object"?input:{};
  const master=data.master&&typeof data.master==="object"?data.master:{};
  const entries=data.components&&typeof data.components==="object"?data.components:{};
  const missing=[],invalid=[];
  for(const spec of COMPONENTS){
   const item=entries[spec.id];
   if(!item||typeof item!=="object"||item.value===null||item.value===undefined||item.value===""){
    missing.push(spec.id);continue;
   }
   const problems=[];
   if(typeof item.value!=="number"||!Number.isFinite(item.value))problems.push("VALOR_NAO_NUMERICO");
   if(item.normalized!==true)problems.push("NORMALIZACAO_NAO_CONFIRMADA");
   if(item.validation!=="Validado")problems.push("VALIDACAO_PENDENTE");
   if(!String(item.evidence||"").trim())problems.push("EVIDENCIA_AUSENTE");
   if(!String(item.normalizationReference||"").trim())problems.push("REGRA_MESTRE_NAO_REFERENCIADA");
   if(!String(item.unit||"").trim())problems.push("UNIDADE_AUSENTE");
   if(!String(item.period||"").trim())problems.push("PERIODO_AUSENTE");
   if(!String(item.source||"").trim())problems.push("FONTE_AUSENTE");
   if(!validHttpUrl(item.sourceUrl))problems.push("URL_DA_FONTE_INVALIDA");
   if(!String(item.method||"").trim())problems.push("METODO_AUSENTE");
   if(!String(item.limitations||"").trim())problems.push("LIMITACOES_AUSENTES");
   if(!["observado","derivado","estimativa","proxy"].includes(item.classification))problems.push("CLASSIFICACAO_NAO_ADMITIDA");
   if(!String(item.evidenceId||"").trim()||item.evidence!==item.evidenceId)problems.push("ID_DA_EVIDENCIA_NAO_RECONCILIADO");
   for(const [field,problem] of REQUIRED_RULE_METADATA){
    if(typeof item[field]!=="string"||!item[field].trim())problems.push(problem);
   }
   if(problems.length)invalid.push({component:spec.id,problems});
  }
  if(!isTrustedMaster(master)){
   return {
    status:"BLOQUEADO_VERSAO_MESTRE_NAO_RECONHECIDA",formula:FORMULA,score:null,
    missingComponents:missing,invalidComponents:invalid,masterVersion:null,
    reason:"REFERENCIA_DA_VERSAO_MESTRE_1_0_NAO_CORRESPONDE_AO_DOCUMENTO_ADOTADO"
   };
  }
  const reconciled=new Set(RECONCILED_COMPONENT_RULES);
  const pendingRules=COMPONENTS.filter(spec=>!reconciled.has(spec.id)).map(spec=>spec.id);
  if(pendingRules.length){
   return {
    status:"PENDENTE_REGRAS_COMPONENTE",formula:FORMULA,score:null,
    missingComponents:missing,invalidComponents:invalid,pendingRuleComponents:pendingRules,
    masterVersion:MASTER.version,
    reason:"DEFINICAO_UNIDADE_DIRECAO_LIMITES_ESCALA_E_NORMALIZACAO_AINDA_NAO_RECONCILIADOS_PARA_TODOS_OS_COMPONENTES"
   };
  }
  if(missing.length)return {status:"PENDENTE_DADOS",formula:FORMULA,score:null,missingComponents:missing,invalidComponents:invalid,masterVersion:MASTER.version};
  if(invalid.length)return {status:"BLOQUEADO_VALIDACAO",formula:FORMULA,score:null,missingComponents:[],invalidComponents:invalid,masterVersion:MASTER.version};
  const rawScore=COMPONENTS.reduce((sum,spec)=>sum+entries[spec.id].value*spec.numerator/spec.denominator,0);
  const score=Math.round(rawScore*1e10)/1e10;
  return {status:"CALCULADO",formula:FORMULA,score,missingComponents:[],invalidComponents:[],pendingRuleComponents:[],masterVersion:MASTER.version};
 }
 root.ICEHIntegrity={getSpecification,getTrustedMasterReference,isTrustedMaster,evaluate};
 if(typeof module!=="undefined"&&module.exports)module.exports=root.ICEHIntegrity;
})(typeof window!=="undefined"?window:globalThis);
