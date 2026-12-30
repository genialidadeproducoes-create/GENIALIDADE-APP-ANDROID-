"use strict";

/**
 * Normaliza rótulos apenas para diagnóstico de equivalência textual.
 * Não escolhe nomes oficiais, não altera registros e não funde entidades.
 */
function normalizeEntityLabel(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .trim()
    .replace(/\\s+/gu, " ")
    .toLocaleLowerCase("pt-BR");
}

function inspectEntityLabels(labels, dataKeys = []) {
  const groups = new Map();
  for (const label of labels) {
    const normalized = normalizeEntityLabel(label);
    if (!normalized) continue;
    if (!groups.has(normalized)) groups.set(normalized, new Set());
    groups.get(normalized).add(String(label));
  }

  const normalizedCollisions = [...groups.entries()]
    .filter(([, variants]) => variants.size > 1)
    .map(([normalizedLabel, variants]) => ({
      normalizedLabel,
      labels: [...variants].sort((a, b) => a.localeCompare(b, "pt-BR"))
    }));

  const listedByNormalized = new Map(
    [...groups.entries()].map(([key, variants]) => [key, [...variants]])
  );
  const keyNormalizationMismatches = [];
  const orphanDataKeys = [];

  for (const dataKey of dataKeys) {
    const normalized = normalizeEntityLabel(dataKey);
    const matches = listedByNormalized.get(normalized) || [];
    if (matches.length === 0) {
      orphanDataKeys.push(String(dataKey));
    } else if (!matches.includes(String(dataKey))) {
      keyNormalizationMismatches.push({
        dataKey: String(dataKey),
        matchingListedLabels: matches
      });
    }
  }

  return { normalizedCollisions, keyNormalizationMismatches, orphanDataKeys };
}

module.exports = { normalizeEntityLabel, inspectEntityLabels };
