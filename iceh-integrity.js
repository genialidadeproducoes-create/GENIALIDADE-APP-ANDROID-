"use strict";
(function(root){
 const COMPONENTS=[
  {id:"R1",parameter:"U1",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"R2",parameter:"U2",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"DEFINICAO_INDIVIDUAL_NAO_TRANSCRITA"},
  {id:"R3",parameter:"U3",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"R4",parameter:"U4",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"R5",parameter:"U5",block:"R",numerator:1,denominator:10,label:"10%",ruleStatus:"CORRESPONDENCIA_APROVADA_DESCRITOR_E_NORMALIZACAO_PENDENTES"},
  {id:"F1",parameter:"U6",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F2",parameter:"U7",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F3",parameter:"U8",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F4",parameter:"U9",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F5",parameter:"U10",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"},
  {id:"F6",parameter:"U11",block:"F",numerator:1,denominator:12,label:"1/12",ruleStatus:"DESCRITOR_RECUPERADO_REGRAS_PENDENTES"}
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
  {component:"R1",parameter:"U1",reason:"Definição individual não recuperada integralmente; faltam unidade, direção, limites, escala, normalização, série e memória de cálculo."},
  {component:"R2",parameter:"U2",reason:"Definição individual não recuperada integralmente; não inferir a partir do componente agregado R."},
  {component:"R3",parameter:"U3",reason:"Definição individual não recuperada integralmente; não imputar valor nem redistribuir pesos."},
  {component:"R5",parameter:"U5",reason:"Definição individual não recuperada integralmente; eventual proxy precisa ser separado de observação direta."},
  {component:"F4",parameter:"U9",reason:"Método DSR para famílias foi identificado, mas a série numérica ampla e o componente corporativo estão incompletos. A hierarquia de fontes de IND-F-002 também precisa ser reconciliada."},
  {component:"F5",parameter:"U10",reason:"Método FSI 2.0 foi identificado; YTM corporativo, WIG-Ukraine e volatilidade de 30 dias são sinais, não score. Faltam série completa, fontes, períodos, unidade, ponderação e fórmula aprovada."}
 ]);
 const PRELIMINARY_SOURCE=Object.freeze({
  id:"DOC-ICEH-003",
  title:"Matriz de rastreabilidade dos componentes ICEH — Ucrânia 2022",
  blobSha1:"9d20cacf4bd557197baf282858b3f3d6fc4df4ca",
  commitSha:"c615bbe74ad83c1251cbaa7a7471bedcebc8a8f3",
  url:"https://github.com/genialidadeproducoes-create/GENIALIDADE-PROJETO-INTEGRADO/blob/c615bbe74ad83c1251cbaa7a7471bedcebc8a8f3/DOCUMENTACAO/MATRIZ_RASTREABILIDADE_COMPONENTES_ICEH_UCRANIA_2022.md"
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
 const RECONCILED_COMPONENT_RULES=Object.freeze([]);
 function getSpecification(){
  return {
   formula:FORMULA,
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
   return (url.protocol==="https:"||url.protocol==="http:")&&Boolean(url.hostname)&&!url.username&&!url.password;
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
