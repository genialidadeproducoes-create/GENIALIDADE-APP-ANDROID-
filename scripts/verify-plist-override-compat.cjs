#!/usr/bin/env node
"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");

function packageVersionFromEntry(entryPath, expectedName) {
  let directory = path.dirname(entryPath);
  while (true) {
    const manifestPath = path.join(directory, "package.json");
    if (fs.existsSync(manifestPath)) {
      const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
      if (manifest.name === expectedName) return manifest.version;
    }
    const parent = path.dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  throw new Error(`Could not find package.json for ${expectedName} from ${entryPath}`);
}

const simplePlistEntry = require.resolve("simple-plist");
const plistEntry = require.resolve("plist", {
  paths: [path.dirname(simplePlistEntry)]
});
const plistVersion = packageVersionFromEntry(plistEntry, "plist");
assert.equal(
  plistVersion,
  "5.2.2",
  `simple-plist resolves plist@${plistVersion}; expected the isolated override 5.2.2`
);

const simplePlist = require("simple-plist");
const xcode = require("xcode");
assert.equal(typeof simplePlist.readFileSync, "function");
assert.equal(typeof simplePlist.stringify, "function");
assert.equal(typeof simplePlist.parse, "function");
assert.equal(typeof xcode.project, "function");

const temporaryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "iceh-plist-compat-"));
try {
  const dataModelDirectory = path.join(temporaryRoot, "Sample.xcdatamodeld");
  const modelDirectory = path.join(dataModelDirectory, "Model.xcdatamodel");
  const currentVersionPath = path.join(dataModelDirectory, ".xccurrentversion");
  fs.mkdirSync(modelDirectory, { recursive: true });

  const currentVersion = {
    _XCCurrentVersionName: "Model.xcdatamodel"
  };
  const xml = simplePlist.stringify(currentVersion);
  assert.equal(typeof xml, "string");
  assert.deepEqual(simplePlist.parse(xml), currentVersion);
  fs.writeFileSync(currentVersionPath, xml, "utf8");
  assert.deepEqual(simplePlist.readFileSync(currentVersionPath), currentVersion);

  // Exercise the exact xcode consumer that reads .xccurrentversion through
  // simple-plist.readFileSync, while stubbing unrelated project mutations.
  const project = xcode.project(path.join(temporaryRoot, "fixture.pbxproj"));
  let uuidCounter = 0;
  Object.assign(project, {
    getPBXGroupByKey: () => ({ children: [] }),
    hasFile: () => false,
    generateUuid: () => String(++uuidCounter).padStart(24, "0"),
    addToPbxGroup: () => {},
    addToPbxBuildFileSection: () => {},
    addToPbxSourcesBuildPhase: () => {},
    addToPbxFileReferenceSection: () => {},
    addToXcVersionGroupSection: () => {}
  });

  const addedModel = project.addDataModelDocument(dataModelDirectory);
  assert.ok(addedModel, "xcode did not add the synthetic data model");
  assert.equal(addedModel.models.length, 1);
  assert.equal(
    addedModel.currentModel.basename,
    "Model.xcdatamodel",
    "xcode did not select the version declared by .xccurrentversion"
  );

  console.log(JSON.stringify({
    status: "passed",
    plistVersion,
    simplePlist: "parse/stringify/readFileSync passed",
    xcodeConsumer: "addDataModelDocument selected .xccurrentversion",
    sourceFilesModified: false
  }));
} finally {
  fs.rmSync(temporaryRoot, { recursive: true, force: true });
}
