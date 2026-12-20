"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync("catalogo.js", "utf8"), sandbox, { timeout: 2000 });
const dimensions = sandbox.window.CATALOG_INDICATOR_CATEGORIES;

test("mantém exatamente as sete dimensões metodológicas", () => {
  assert.deepEqual(Object.keys(dimensions).sort(), [
    "comercio", "custos_danos", "emprego_renda", "financeiro",
    "macroeconomia", "recuperacao", "social_humano"
  ]);
});

test("reconhece termos representativos de cada dimensão", () => {
  const cases = [
    ["macroeconomia", "Consumo das famílias"],
    ["macroeconomia", "Produção manufatureira"],
    ["macroeconomia", "Produção mineira"],
    ["emprego_renda", "Horas trabalhadas"],
    ["emprego_renda", "Desempregados registrados"],
    ["comercio", "Termos de troca"],
    ["financeiro", "Reservas internacionais"],
    ["financeiro", "Valorização das ações da South Sea Company"],
    ["social_humano", "Pessoas desabrigadas"],
    ["social_humano", "Pessoas desaparecidas"],
    ["custos_danos", "Perda patrimonial"],
    ["custos_danos", "Perdas econômicas"],
    ["recuperacao", "Tempo de reabilitação"],
    ["recuperacao", "Instalações que retomaram operações"]
  ];
  for (const [dimension, label] of cases) {
    assert.equal(dimensions[dimension].test(label), true, `${dimension} deve reconhecer: ${label}`);
  }
});

test("não confunde ausência de indicador de uma dimensão com impacto inexistente", () => {
  assert.equal(dimensions.social_humano.test("PIB real"), false);
  assert.equal(dimensions.custos_danos.test("Taxa de desemprego"), false);
  assert.equal(dimensions.recuperacao.test("Volume de exportações"), false);
  assert.equal(dimensions.financeiro.test("Ações de ajuda humanitária"), false);
});

test("mantém compatibilidade dos termos anteriores e remove o fragmento tipográfico inválido", () => {
  assert.equal(dimensions.social_humano.test("Taxa de mortalidade"), true);
  assert.equal(dimensions.custos_danos.test("Custo de reconstrução"), true);
  assert.equal(dimensions.recuperacao.test("Retomada da atividade"), true);
  assert.equal(dimensions.social_humano.test("susso"), false);
});

test("registra custos fiscais diretos de reestruturação bancária documentados pelo FMI em oito países de 2008", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Áustria", 19.2, "2008–2012"],
    ["Dinamarca", 5.9, "2008–2009"],
    ["Grécia", 28.7, "2008–2012"],
    ["Islândia", 37.6, "2008–2012"],
    ["Irlanda", 37.6, "2008–2012"],
    ["Espanha", 5.4, "2008–2012"],
    ["Reino Unido", 8.8, "2007–2011"],
    ["Estados Unidos", 4.5, "2007–2011"]
  ];
  for (const [country, value, period] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Custo fiscal direto de reestruturação do setor financeiro");
    assert.ok(indicator, "custo fiscal não registrado: " + country);
    assert.equal(indicator.value, value, "valor divergente: " + country);
    assert.equal(indicator.unit, "% do PIB");
    assert.equal(indicator.period, period);
    assert.equal(indicator.classification, "derivado");
    assert.match(indicator.source, /FMI.*2026\/094/);
    assert.match(indicator.url, /imf\.org/);
    assert.equal(dimensions.custos_danos.test(indicator.name), true);
    assert.match(indicator.limitations, /Não somar ao compromisso bruto anunciado/);
  }
});

test("registra as nove recapitalizações bancárias informadas na Tabela A2 sem confundi-las com custo fiscal direto", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Áustria", 3.96, "2008–2012"],
    ["Bélgica", 5.8, "2008"],
    ["Dinamarca", 2.8, "2008–2009"],
    ["Grécia", 25.4, "2008–2012"],
    ["Islândia", 24.3, "2008–2012"],
    ["Irlanda", 37.13, "2008–2012"],
    ["Rússia", 2.3, "2008"],
    ["Reino Unido", 5.0, "2007–2011"],
    ["Estados Unidos", 3.6, "2007–2011"]
  ];
  for (const [country, value, period] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Montante de recapitalização dos bancos");
    assert.ok(indicator, "recapitalização bancária não registrada: " + country);
    assert.equal(indicator.value, value, "valor divergente: " + country);
    assert.equal(indicator.unit, "% do PIB");
    assert.equal(indicator.period, period);
    assert.equal(indicator.classification, "derivado");
    assert.match(indicator.source, /FMI.*2026\/094/);
    assert.equal(dimensions.financeiro.test(indicator.name), true);
    assert.equal(dimensions.custos_danos.test(indicator.name), false);
    assert.match(indicator.limitations, /não deve ser interpretado automaticamente como custo fiscal líquido total/i);
  }
});

test("registra liquidez e inadimplência de nove episódios bancários da Tabela A1 do FMI", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Áustria", 10.0, 4.1],
    ["Dinamarca", 17.7, 5.95],
    ["Grécia", 61.7, 37.1],
    ["Islândia", 33.8, 61.2],
    ["Irlanda", 18.1, 25.7],
    ["Letônia", 3.6, 15.9],
    ["Espanha", 33.5, 9.4],
    ["Reino Unido", 3.4, 4.0],
    ["Estados Unidos", 4.7, 5.0]
  ];
  for (const [country, liquidity, npl] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const liquidityIndicator = indicators.find(item => item.name === "Pico de liquidez bancária — razão de suporte de liquidez");
    const nplIndicator = indicators.find(item => item.name === "Pico de inadimplência bancária (NPLs)");
    assert.ok(liquidityIndicator, "pico de liquidez ausente: " + country);
    assert.ok(nplIndicator, "pico de NPL ausente: " + country);
    assert.equal(liquidityIndicator.value, liquidity);
    assert.equal(nplIndicator.value, npl);
    assert.equal(liquidityIndicator.unit, "% dos depósitos e passivos com não residentes");
    assert.equal(nplIndicator.unit, "% do total de empréstimos");
    assert.match(liquidityIndicator.source, /FMI.*2026\/094/);
    assert.match(nplIndicator.source, /FMI.*2026\/094/);
    assert.equal(dimensions.financeiro.test(liquidityIndicator.name), true);
    assert.equal(dimensions.financeiro.test(nplIndicator.name), true);
  }
});

test("a ficha da Letônia contém perda de produto e custo fiscal sem somá-los", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event);
  assert.ok(event.countries.includes("Letônia"));
  const indicators = event.countryData["Letônia"]?.indicators || [];
  const outputLoss = indicators.find(item => item.name === "Perda acumulada do produto real em relação à tendência");
  const fiscalCost = indicators.find(item => item.name === "Custo fiscal direto de reestruturação do setor financeiro");
  assert.ok(outputLoss, "perda de produto da Letônia ausente");
  assert.ok(fiscalCost, "custo fiscal da Letônia ausente");
  assert.equal(outputLoss.value, 93.9);
  assert.equal(outputLoss.unit, "% do PIB tendencial acumulado em quatro anos");
  assert.equal(fiscalCost.value, 8.1);
  assert.equal(fiscalCost.unit, "% do PIB");
  assert.match(outputLoss.limitations, /não custo fiscal direto/);
  assert.match(fiscalCost.limitations, /Não representa a perda de produto/);
});

test("registra as quatro métricas de crise bancária da Coreia do Sul em 1997–1998 segundo a Tabela A1", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-asiatica-1997");
  assert.ok(event, "evento crise-asiatica-1997 não encontrado");
  const indicators = event.countryData["Coreia do Sul"]?.indicators || [];
  const expected = [
    ["Perda acumulada do produto real em relação à tendência", 57.6, "% do PIB tendencial acumulado em quatro anos"],
    ["Custo fiscal direto de reestruturação do setor financeiro", 31.2, "% do PIB"],
    ["Pico de liquidez bancária — razão de suporte de liquidez", 27.4, "% dos depósitos e passivos com não residentes"],
    ["Pico de inadimplência bancária (NPLs)", 17.7, "% do total de empréstimos"]
  ];
  for (const [name, value, unit] of expected) {
    const indicator = indicators.find(item => item.name === name);
    assert.ok(indicator, "indicador ausente: " + name);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, unit);
    assert.match(indicator.source, /FMI.*2026\/094/);
  }
});

test("registra recapitalizações asiáticas de 1997–1998 separadas do custo fiscal agregado", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-asiatica-1997");
  assert.ok(event, "evento crise-asiatica-1997 não encontrado");
  const expected = [
    ["Coreia do Sul", 19.31],
    ["Indonésia", 37.30],
    ["Malásia", 16.40],
    ["Tailândia", 18.80]
  ];
  for (const [country, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const recap = indicators.find(item => item.name === "Montante de recapitalização dos bancos");
    assert.ok(recap, "recapitalização ausente: " + country);
    assert.equal(recap.value, value);
    assert.equal(recap.unit, "% do PIB");
    assert.equal(recap.period, "1997–1998");
    assert.equal(recap.classification, "derivado");
    assert.equal(dimensions.financeiro.test(recap.name), true);
    assert.equal(dimensions.custos_danos.test(recap.name), false);
    assert.match(recap.source, /FMI.*2026\/094/);
  }
});

test("registra variações da pobreza de renda ancorada na crise de 2008 com ressalvas de comparabilidade", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Estados Unidos", 0.3], ["Reino Unido", -0.6], ["Islândia", 1.9],
    ["Irlanda", 3.7], ["Espanha", 5.1], ["Grécia", 5.1],
    ["Alemanha", -1.1], ["França", 0.4], ["Itália", 2.1],
    ["Portugal", -1.7], ["Países Baixos", 0.6], ["Bélgica", -0.7],
    ["Áustria", -0.2], ["Noruega", 0.3], ["Suécia", -0.1],
    ["Dinamarca", -0.5], ["Finlândia", -0.1], ["Japão", 0.8],
    ["Canadá", -0.2], ["Austrália", 0.2], ["Nova Zelândia", 0.8],
    ["México", 2.1], ["Coreia do Sul", -0.4]
  ];
  for (const [country, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Variação da pobreza de renda ancorada no padrão de 2005");
    assert.ok(indicator, "indicador social ausente: " + country);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, "p.p.");
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, /OCDE.*How’s Life\? 2013/);
    assert.equal(dimensions.social_humano.test(indicator.name), true);
    assert.match(indicator.limitations, /leituras aproximadas de gráfico/);
  }
});

test("registra séries de saúde autorreferida na crise de 2008 sem tratá-las como diagnósticos clínicos", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event);
  const expected = [
    ["Grécia", 110], ["Itália", 108], ["França", 110], ["Portugal", 95], ["Irlanda", 120]
  ];
  for (const [country, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Índice de população que declara saúde ruim (2007=100)");
    assert.ok(indicator, "série de saúde ausente: " + country);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, "índice");
    assert.equal(indicator.period, "2007–2011");
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, /OCDE.*Figure 3\.14/);
    assert.equal(dimensions.social_humano.test(indicator.name), true);
    assert.match(indicator.limitations, /não diagnóstico clínico/);
  }
});

test("registra séries de recuperação do patrimônio familiar da OCDE sem convertê-las em custos monetários", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", "2008", 73],
    ["Estados Unidos", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", "2011", 87.5],
    ["Japão", "Recuperação do patrimônio financeiro líquido das famílias — índice anual (2007=100)", "2010", 104],
    ["Reino Unido", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", "2011", 92.5],
    ["Estados Unidos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", "2010", 94],
    ["Japão", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", "2009", 101.5],
    ["Países Baixos", "Recuperação do patrimônio habitacional das famílias — índice anual (2007=100)", "2010", 114]
  ];
  for (const [country, name, period, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === name && item.period === period);
    assert.ok(indicator, "série patrimonial ausente: " + country + " " + period);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, "índice (2007=100)");
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, /OCDE.*Figure 3\.5/);
    assert.equal(dimensions.recuperacao.test(indicator.name), true);
    assert.match(indicator.limitations, /não conta financeira nominal/);
  }
});

test("registra pressão de custos habitacionais como indicador social separado da sobrecarga objetiva de moradia", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "crise-2008");
  assert.ok(event, "evento crise-2008 não encontrado");
  const expected = [
    ["Grécia", "2007", 28.5], ["Grécia", "2010", 32],
    ["Espanha", "2007", 49], ["Espanha", "2010", 50.5],
    ["Irlanda", "2007", 20.5], ["Irlanda", "2010", 31],
    ["Itália", "2007", 56], ["Itália", "2010", 54]
  ];
  for (const [country, period, value] of expected) {
    const indicators = event.countryData[country]?.indicators || [];
    const indicator = indicators.find(item => item.name === "Habitação — percentual da população que considera os custos um forte encargo" && item.period === period);
    assert.ok(indicator, "indicador habitacional ausente: " + country + " " + period);
    assert.equal(indicator.value, value);
    assert.equal(indicator.unit, "% da população");
    assert.equal(indicator.classification, "estimativa");
    assert.match(indicator.source, /OCDE.*Figure 3\.6/);
    assert.equal(dimensions.social_humano.test(indicator.name), true);
    assert.match(indicator.limitations, /percepção declarada/);
  }
});

test("classifica a valorização das ações da South Sea Company como indicador financeiro e não como custo", () => {
  const event = sandbox.window.EVENT_CATALOG.find(item => item.id === "bolha-mar-do-sul-1720");
  assert.ok(event, "evento bolha-mar-do-sul-1720 não encontrado");
  const indicators = event.countryData["Grã-Bretanha"]?.indicators || [];
  const indicator = indicators.find(item => item.name === "Valorização das ações da South Sea Company");
  assert.ok(indicator, "indicador histórico não encontrado");
  assert.equal(dimensions.financeiro.test(indicator.name), true);
  assert.equal(dimensions.custos_danos.test(indicator.name), false);
  assert.equal(indicator.value, 8);
  assert.equal(indicator.unit, "vezes o valor anterior (aproximação reportada)");
  assert.match(indicator.limitations, /não mede riqueza líquida criada/);
});

test("cataloga acontecimentos anteriores a 1900 sem transformar ausência de série em zero", () => {
  const events = sandbox.window.EVENT_CATALOG;
  const southSea = events.find(item => item.id === "bolha-mar-do-sul-1720");
  const panic1819 = events.find(item => item.id === "panico-1819");
  const panic1893 = events.find(item => item.id === "panico-1893");
  assert.ok(southSea);
  assert.equal(southSea.startYear, 1720);
  assert.ok(southSea.countryData["Grã-Bretanha"].indicators.length > 0);
  assert.ok(panic1819);
  assert.equal(panic1819.startYear, 1819);
  assert.equal(panic1819.countryData["Estados Unidos"].indicators.length, 0);
  assert.equal(panic1819.countryData["Estados Unidos"].dataStatus, "PENDENTE_DE_SERIES");
  assert.ok(panic1819.countryData["Estados Unidos"].pendingReason);
  assert.ok(panic1893);
  assert.equal(panic1893.startYear, 1893);
  const unemployment = panic1893.countryData["Estados Unidos"].indicators.filter(item => item.name.includes("Desemprego"));
  assert.equal(unemployment.length, 2);
  assert.equal(unemployment[0].value, 17);
  assert.equal(unemployment[1].value, 19);
  assert.match(unemployment[0].unit, /limite inferior/);
  assert.match(unemployment[1].unit, /limite superior/);
});

test("exibe estado explícito e justificativa das séries históricas pendentes nas fichas nacionais", () => {
  const app = fs.readFileSync("app.js", "utf8");
  assert.match(app, /function catalogDataStatusHtml\(data\)/);
  assert.match(app, /catalogDataStatusHtml\(d\)/);
  assert.match(app, /catalogDataStatusHtml\(data\)/);
  assert.match(app, /Série quantitativa pendente/);
  assert.match(app, /pendingReason/);
});
