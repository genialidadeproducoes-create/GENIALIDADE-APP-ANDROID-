(function attachBackupFormat(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.BackupFormat = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createBackupFormat() {
  "use strict";

  const FORMAT = "GENIALIDADE-PROJETO-INTEGRADO";
  const VERSION = 1;

  function parseBackupText(text) {
    if (typeof text !== "string" || !text.trim()) {
      throw new Error("Arquivo de backup vazio");
    }

    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch (_) {
      throw new Error("Arquivo JSON inválido ou danificado");
    }

    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error("Estrutura do backup inválida");
    }

    const hasFormat = Object.prototype.hasOwnProperty.call(parsed, "format");
    if (hasFormat && parsed.format !== FORMAT) {
      throw new Error("Arquivo de outro sistema");
    }

    if (parsed.version !== undefined &&
        (!Number.isInteger(parsed.version) || parsed.version !== VERSION)) {
      throw new Error("Versão de backup não suportada");
    }

    // Backups atuais têm um envelope identificado. Backups antigos sem
    // "format" continuam aceitos no formato bruto usado anteriormente.
    if (hasFormat &&
        (!Object.prototype.hasOwnProperty.call(parsed, "data") ||
         !parsed.data || typeof parsed.data !== "object" || Array.isArray(parsed.data))) {
      throw new Error("Estrutura do backup inválida");
    }

    const data = parsed.data === undefined ? parsed : parsed.data;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Estrutura do backup inválida");
    }

    return {
      data,
      format: hasFormat ? FORMAT : null,
      version: parsed.version === undefined ? null : parsed.version,
      exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : null
    };
  }

  function createBackupEnvelope(data, exportedAt) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("Dados do backup inválidos");
    }

    const timestamp = exportedAt === undefined ? new Date().toISOString() : exportedAt;
    if (typeof timestamp !== "string" || !timestamp.trim()) {
      throw new Error("Data de exportação inválida");
    }

    return {
      format: FORMAT,
      version: VERSION,
      exportedAt: timestamp,
      data
    };
  }

  function stringifyBackup(data, exportedAt) {
    return JSON.stringify(createBackupEnvelope(data, exportedAt), null, 2) + "\n";
  }

  return {
    FORMAT,
    VERSION,
    parseBackupText,
    createBackupEnvelope,
    stringifyBackup
  };
});
