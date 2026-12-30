"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeEntityLabel, inspectEntityLabels } = require("../scripts/entity-label-normalization");

test("normalizes Unicode compatibility, case, and repeated whitespace for comparison only", () => {
  assert.equal(normalizeEntityLabel("  PAÍSES   Baixos "), "países baixos");
  assert.equal(normalizeEntityLabel("ＡＢＣ"), "abc");
});

test("reports textual collisions without merging or changing the source labels", () => {
  const labels = ["Brasil", " BRASIL ", "Países Baixos"];
  const result = inspectEntityLabels(labels);
  assert.deepEqual(result.normalizedCollisions, [
    { normalizedLabel: "brasil", labels: [" BRASIL ", "Brasil"] }
  ]);
  assert.deepEqual(labels, ["Brasil", " BRASIL ", "Países Baixos"]);
});

test("distinguishes normalized key mismatches from truly orphan keys", () => {
  const result = inspectEntityLabels(["Brasil", "Japão"], [" brasil ", "Canadá"]);
  assert.deepEqual(result.keyNormalizationMismatches, [
    { dataKey: " brasil ", matchingListedLabels: ["Brasil"] }
  ]);
  assert.deepEqual(result.orphanDataKeys, ["Canadá"]);
});
