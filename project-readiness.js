"use strict";

(function attachProjectReadiness(root) {
  function asArray(value) {
    return Array.isArray(value) ? value : [];
  }

  function summarize(input) {
    const data = input && typeof input === "object" ? input : {};
    const indicators = asArray(data.indicators);
    const causes = asArray(data.causes);
    const impacts = asArray(data.impacts);
    const calculator = data.calculator || root.ConsequenceCalculator;
    const causalIntegrity = data.causalIntegrity || root.CausalRecordIntegrity;
    const impactIntegrity = data.impactIntegrity || root.ImpactCostIntegrity;

    let baselineAvailable = 0;
    let comparisonsReady = 0;

    for (const indicator of indicators) {
      const item = indicator && typeof indicator === "object" ? indicator : {};
      if (!Number.isFinite(item.baselineValue)) continue;
      baselineAvailable += 1;

      if (!calculator || typeof calculator.calculateChange !== "function") continue;
      const result = calculator.calculateChange({
        baseline: item.baselineValue,
        observed: item.value,
        unit: item.unit,
        baselinePeriod: item.baselinePeriod,
        observedPeriod: item.period,
        source: item.source,
        sourceUrl: item.url,
        method: item.method,
        limitations: item.limitations
      });
      if (result && result.status === "CALCULADO") comparisonsReady += 1;
    }

    const causalCounts = { completeForReview: 0, pending: 0 };
    for (const record of causes) {
      const result = causalIntegrity && typeof causalIntegrity.assess === "function"
        ? causalIntegrity.assess(record)
        : { status: "PENDENTE" };
      if (result.status === "COMPLETO_PARA_REVISAO") causalCounts.completeForReview += 1;
      else causalCounts.pending += 1;
    }

    const impactCounts = { completeForReview: 0, pending: 0, possibleOverlapGroups: 0 };
    for (const record of impacts) {
      const result = impactIntegrity && typeof impactIntegrity.assess === "function"
        ? impactIntegrity.assess(record)
        : { status: "PENDENTE" };
      if (result.status === "COMPLETO_PARA_REVISAO") impactCounts.completeForReview += 1;
      else impactCounts.pending += 1;
    }
    if (impactIntegrity && typeof impactIntegrity.analyzeOverlap === "function") {
      impactCounts.possibleOverlapGroups = impactIntegrity.analyzeOverlap(impacts).length;
    }

    return {
      comparisons: {
        total: indicators.length,
        baselineAvailable,
        baselineMissing: indicators.length - baselineAvailable,
        calculable: comparisonsReady,
        pending: indicators.length - comparisonsReady,
        metadataPending: baselineAvailable - comparisonsReady
      },
      causalRecords: {
        total: causes.length,
        completeForReview: causalCounts.completeForReview,
        pending: causalCounts.pending,
        validated: 0
      },
      impactRecords: {
        total: impacts.length,
        completeForReview: impactCounts.completeForReview,
        pending: impactCounts.pending,
        possibleOverlapGroups: impactCounts.possibleOverlapGroups,
        validated: 0
      },
      note: "Completude significa apenas que os campos mínimos estão presentes para revisão humana. Não representa validação documental, causal ou econômica."
    };
  }

  const api = { summarize };
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ProjectReadiness = api;
})(typeof window !== "undefined" ? window : globalThis);
