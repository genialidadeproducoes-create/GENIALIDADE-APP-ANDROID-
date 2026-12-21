"use strict";
(function attachLegacyMigrationTransaction(root, factory) {
  const api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.LegacyMigrationTransaction = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function createLegacyMigrationTransaction(root) {
  const FORMAT = "GENIALIDADE-ICEH-STAGED-MIGRATION";
  const VERSION = 1;
  const TARGET_KEY = "genialidade-projeto-integrado-core-migration-v1";
  const LOCK_KEY = "genialidade-projeto-integrado-core-migration-lock-v1";
  const COLLECTIONS = ["events", "evidences", "causes", "impacts", "assessments", "countryStudies"];
  const ABSENT_SOURCE = "__GENIALIDADE_SOURCE_ABSENT__";

  function isRecord(value) {
    return value !== null && typeof value === "object" && !Array.isArray(value);
  }

  function getCrypto() {
    if (root.crypto && root.crypto.subtle) return root.crypto;
    if (typeof require === "function") {
      try { return require("node:crypto").webcrypto; } catch (_) {}
    }
    throw new Error("SHA-256 indisponível neste ambiente; operação bloqueada.");
  }

  async function sha256(value) {
    const bytes = new TextEncoder().encode(String(value));
    const digest = await getCrypto().subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest)).map(byte => byte.toString(16).padStart(2, "0")).join("");
  }

  function makeId() {
    const crypto = root.crypto;
    if (crypto && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    return "migration-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }

  function readStorage(storage, key) {
    if (!storage || typeof storage.getItem !== "function" || typeof storage.setItem !== "function" ||
        typeof storage.removeItem !== "function") {
      throw new Error("Armazenamento incompatível ou indisponível.");
    }
    return storage.getItem(key);
  }

  function archiveFromRaw(rawJson) {
    if (rawJson === null) return Object.fromEntries(COLLECTIONS.map(key => [key, []]));
    let parsed;
    try { parsed = JSON.parse(rawJson); }
    catch (_) { throw new Error("A origem contém JSON inválido; migração bloqueada."); }
    if (!isRecord(parsed)) throw new Error("A estrutura original não é um objeto; migração bloqueada.");
    const result = {};
    for (const key of COLLECTIONS) {
      if (parsed[key] !== undefined && !Array.isArray(parsed[key])) {
        throw new Error("Coleção original inválida: " + key);
      }
      result[key] = parsed[key] || [];
    }
    return result;
  }

  function sameJson(left, right) {
    return JSON.stringify(left) === JSON.stringify(right);
  }

  async function makeIntegrity(sourceRawJson, archive, workspace, blockers, sourceKey) {
    const sourceSha256 = await sha256(sourceRawJson === null ? ABSENT_SOURCE : sourceRawJson);
    const archiveJson = JSON.stringify(archive);
    const workspaceJson = JSON.stringify(workspace);
    const blockersJson = JSON.stringify(blockers);
    const archiveSha256 = await sha256(archiveJson);
    const workspaceSha256 = await sha256(workspaceJson);
    const blockersSha256 = await sha256(blockersJson);
    const previewToken = await sha256([
      sourceKey, sourceSha256, archiveSha256, workspaceSha256, blockersSha256
    ].join("\n"));
    return {
      sourceSha256,
      archiveSha256,
      workspaceSha256,
      blockersSha256,
      previewToken
    };
  }

  async function prepareMigration(options) {
    if (!options || !options.storage || !options.sourceKey || !options.plan || !options.core) {
      throw new Error("Parâmetros da prévia transacional incompletos.");
    }
    if (options.plan.sourceUnchanged !== true || options.plan.archiveIntegrity?.verified !== true) {
      throw new Error("A prévia base não confirmou integridade da origem e do arquivo.");
    }
    if (!options.plan.legacyArchive || !isRecord(options.plan.candidateWorkspace) ||
        !Array.isArray(options.plan.blockers)) {
      throw new Error("A prévia base não contém arquivo, workspace ou bloqueios verificáveis.");
    }
    const sourceRawJson = readStorage(options.storage, options.sourceKey);
    const fromStorage = archiveFromRaw(sourceRawJson);
    const archive = {};
    for (const key of COLLECTIONS) {
      const rows = options.plan.legacyArchive[key];
      if (!Array.isArray(rows) || !sameJson(rows, fromStorage[key])) {
        throw new Error("Os dados em memória diferem da origem persistida na coleção " + key + ".");
      }
      archive[key] = rows;
    }
    options.core.validateWorkspace(options.plan.candidateWorkspace);
    const integrity = await makeIntegrity(
      sourceRawJson, archive, options.plan.candidateWorkspace, options.plan.blockers, options.sourceKey
    );
    return Object.freeze({
      status: options.plan.blockers.length ? "review_required" : "verified_candidate",
      sourceKey: options.sourceKey,
      targetKey: TARGET_KEY,
      sourceRawJson,
      archive,
      candidateWorkspace: options.plan.candidateWorkspace,
      blockers: options.plan.blockers,
      counts: options.plan.counts,
      integrity,
      transactionId: makeId(),
      preparedAt: new Date().toISOString(),
      activated: false
    });
  }

  function integrityFields(record) {
    return {
      sourceSha256: record.integrity.sourceSha256,
      archiveSha256: record.integrity.archiveSha256,
      workspaceSha256: record.integrity.workspaceSha256,
      blockersSha256: record.integrity.blockersSha256,
      previewToken: record.integrity.previewToken
    };
  }

  async function verifyRecord(record, storage, core) {
    if (!isRecord(record) || record.format !== FORMAT || record.version !== VERSION ||
        record.activated !== false || !isRecord(record.source) || !isRecord(record.archive) ||
        !isRecord(record.candidateWorkspace) || !isRecord(record.integrity) ||
        !Array.isArray(record.blockers)) {
      throw new Error("Registro transacional ausente, incompleto ou incompatível.");
    }
    if (typeof record.source.key !== "string" || !record.source.key ||
        !(record.source.rawJson === null || typeof record.source.rawJson === "string")) {
      throw new Error("Referência à origem inválida.");
    }
    const currentRaw = readStorage(storage, record.source.key);
    if (currentRaw !== record.source.rawJson) {
      throw new Error("A origem mudou desde a criação do pacote. O rollback automático foi bloqueado.");
    }
    const archived = {};
    for (const key of COLLECTIONS) {
      if (!Array.isArray(record.archive.collections?.[key])) {
        throw new Error("Coleção ausente no arquivo: " + key);
      }
      archived[key] = record.archive.collections[key];
    }
    const fromRaw = archiveFromRaw(record.source.rawJson);
    if (!sameJson(archived, fromRaw)) {
      throw new Error("O arquivo de segurança não corresponde à origem.");
    }
    core.validateWorkspace(record.candidateWorkspace);
    const computed = await makeIntegrity(
      record.source.rawJson, archived, record.candidateWorkspace, record.blockers, record.source.key
    );
    const expected = integrityFields(record);
    if (!sameJson(computed, expected) ||
        record.archive.serializedJson !== JSON.stringify(archived) ||
        record.archive.sha256 !== computed.archiveSha256 ||
        record.status !== (record.blockers.length ? "review_required" : "verified_candidate")) {
      throw new Error("Falha na verificação SHA-256 do pacote transacional.");
    }
    const unsignedRecord = { ...record };
    delete unsignedRecord.recordSha256;
    if (typeof record.recordSha256 !== "string" ||
        await sha256(JSON.stringify(unsignedRecord)) !== record.recordSha256) {
      throw new Error("Falha no hash integral dos metadados do pacote staged.");
    }
    const currentAgain = readStorage(storage, record.source.key);
    if (currentAgain !== record.source.rawJson) {
      throw new Error("A origem mudou durante a verificação do pacote.");
    }
    return {
      valid: true,
      sourceUnchanged: true,
      status: record.status,
      blockers: record.blockers.length,
      transactionId: record.transactionId,
      integrity: computed
    };
  }

  async function inspectMigration(options) {
    const storage = options?.storage;
    const targetKey = options?.targetKey || TARGET_KEY;
    if (!storage || typeof storage.getItem !== "function") {
      throw new Error("Armazenamento indisponível para inspeção.");
    }
    const raw = storage.getItem(targetKey);
    if (raw === null) return { exists: false, valid: false, status: "not_created" };
    let record;
    try { record = JSON.parse(raw); }
    catch (_) { return { exists: true, valid: false, status: "invalid_json" }; }
    try {
      const verification = await verifyRecord(record, storage, options.core);
      return { exists: true, ...verification };
    } catch (error) {
      return {
        exists: true,
        valid: false,
        sourceUnchanged: false,
        status: "verification_failed",
        error: error && error.message ? error.message : "Falha de integridade"
      };
    }
  }

  async function commitMigration(options) {
    if (!options || options.approvalText !== "MIGRAR" || options.confirmed !== true) {
      return { success: false, status: "approval_required", message: "Digite MIGRAR e marque a confirmação explícita." };
    }
    const storage = options.storage;
    const preview = options.preview;
    const core = options.core;
    if (!storage || !preview || !core) throw new Error("Dados da transação incompletos.");
    if (preview.activated !== false || !preview.integrity || !preview.transactionId) {
      throw new Error("Prévia transacional inválida.");
    }
    const lockOwner = preview.transactionId;
    const existingLock = readStorage(storage, LOCK_KEY);
    if (existingLock !== null) {
      return { success: false, status: "locked", message: "Outra operação de migração está marcada como ativa. Atualize a inspeção antes de tentar novamente." };
    }
    storage.setItem(LOCK_KEY, lockOwner);
    if (readStorage(storage, LOCK_KEY) !== lockOwner) {
      return { success: false, status: "locked", message: "Não foi possível obter o bloqueio local da operação." };
    }
    let serialized = null;
    let writeAttempted = false;
    try {
      if (readStorage(storage, preview.sourceKey) !== preview.sourceRawJson) {
        throw new Error("A origem mudou depois da prévia. Gere uma nova prévia.");
      }
      if (readStorage(storage, TARGET_KEY) !== null) {
        throw new Error("Já existe um pacote staged. Não será sobrescrito.");
      }
      const archived = {};
      for (const key of COLLECTIONS) archived[key] = preview.archive[key];
      const recomputed = await makeIntegrity(
        preview.sourceRawJson, archived, preview.candidateWorkspace, preview.blockers, preview.sourceKey
      );
      if (!sameJson(recomputed, preview.integrity)) {
        throw new Error("A prévia foi alterada depois da preparação.");
      }
      core.validateWorkspace(preview.candidateWorkspace);
      const status = preview.blockers.length ? "review_required" : "verified_candidate";
      const record = {
        format: FORMAT,
        version: VERSION,
        transactionId: preview.transactionId,
        createdAt: new Date().toISOString(),
        status,
        activated: false,
        source: { key: preview.sourceKey, rawJson: preview.sourceRawJson },
        archive: {
          collections: archived,
          serializedJson: JSON.stringify(archived),
          sha256: recomputed.archiveSha256
        },
        candidateWorkspace: preview.candidateWorkspace,
        blockers: preview.blockers,
        counts: preview.counts,
        integrity: recomputed
      };
      record.recordSha256 = await sha256(JSON.stringify(record));
      serialized = JSON.stringify(record);
      writeAttempted = true;
      storage.setItem(TARGET_KEY, serialized);
      const persisted = readStorage(storage, TARGET_KEY);
      if (persisted !== serialized) throw new Error("A leitura de retorno não corresponde ao pacote gravado.");
      const parsed = JSON.parse(persisted);
      const verified = await verifyRecord(parsed, storage, core);
      if (!verified.valid) throw new Error("O pacote gravado não passou na verificação de integridade.");
      if (readStorage(storage, preview.sourceKey) !== preview.sourceRawJson) {
        throw new Error("A origem mudou durante a gravação; operação não confirmada.");
      }
      return {
        success: true,
        status,
        activated: false,
        storedKey: TARGET_KEY,
        blockers: preview.blockers.length,
        message: status === "review_required"
          ? "Cópia transacional criada e verificada. Os registros bloqueados permanecem no arquivo; o núcleo não foi ativado."
          : "Cópia transacional criada e verificada. O núcleo permanece staged e não foi ativado."
      };
    } catch (error) {
      let rollbackVerified = false;
      let rollbackError = null;
      if (writeAttempted && serialized !== null) {
        try {
          if (readStorage(storage, TARGET_KEY) === serialized) {
            storage.removeItem(TARGET_KEY);
            rollbackVerified = readStorage(storage, TARGET_KEY) === null;
          }
        } catch (failure) {
          rollbackError = failure && failure.message ? failure.message : "Falha ao verificar limpeza do candidato.";
        }
      }
      return {
        success: false,
        status: "rolled_back_or_preserved",
        message: error && error.message ? error.message : "Falha na transação.",
        rollbackVerified,
        rollbackError,
        sourcePreserved: readStorage(storage, preview.sourceKey) === preview.sourceRawJson
      };
    } finally {
      if (readStorage(storage, LOCK_KEY) === lockOwner) storage.removeItem(LOCK_KEY);
    }
  }

  async function rollbackMigration(options) {
    if (!options || options.approvalText !== "REVERTER" || options.confirmed !== true) {
      return { success: false, status: "approval_required", message: "Digite REVERTER e marque a confirmação explícita." };
    }
    const storage = options.storage;
    const core = options.core;
    const owner = makeId();
    if (readStorage(storage, LOCK_KEY) !== null) {
      return { success: false, status: "locked", message: "Outra operação está usando o armazenamento de migração." };
    }
    storage.setItem(LOCK_KEY, owner);
    if (readStorage(storage, LOCK_KEY) !== owner) {
      return { success: false, status: "locked", message: "Não foi possível obter o bloqueio local do rollback." };
    }
    try {
      const raw = readStorage(storage, TARGET_KEY);
      if (raw === null) return { success: false, status: "not_found", message: "Não existe pacote staged para remover." };
      let record;
      try { record = JSON.parse(raw); }
      catch (_) { return { success: false, status: "invalid_record", message: "Registro inválido preservado para inspeção manual." }; }
      try {
        await verifyRecord(record, storage, core);
      } catch (error) {
        return {
          success: false,
          status: "verification_failed",
          message: error && error.message ? error.message : "Falha de integridade; registro preservado."
        };
      }
      storage.removeItem(TARGET_KEY);
      const removed = readStorage(storage, TARGET_KEY) === null;
      return {
        success: removed,
        status: removed ? "rolled_back" : "rollback_unverified",
        sourcePreserved: readStorage(storage, record.source.key) === record.source.rawJson,
        message: removed
          ? "Pacote staged removido e ausência confirmada. A origem legada permaneceu intacta."
          : "Não foi possível confirmar a remoção do pacote staged."
      };
    } finally {
      if (readStorage(storage, LOCK_KEY) === owner) storage.removeItem(LOCK_KEY);
    }
  }

  return Object.freeze({
    FORMAT, VERSION, TARGET_KEY, LOCK_KEY,
    prepareMigration, commitMigration, inspectMigration, rollbackMigration
  });
});
