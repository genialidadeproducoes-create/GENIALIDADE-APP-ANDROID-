(function attachStorageSafety(root, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.StorageSafety = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function createStorageSafety() {
  "use strict";

  function resolveStorage(storageSource) {
    return typeof storageSource === "function" ? storageSource() : storageSource;
  }

  function readValidatedData(storageSource, key, validate, createEmpty) {
    let raw;
    try {
      const storage = resolveStorage(storageSource);
      raw = storage.getItem(key);
      if (raw === null) {
        const data = createEmpty();
        return {
          data,
          issue: null,
          raw: null,
          snapshot: JSON.stringify(data),
          error: null
        };
      }

      const parsed = JSON.parse(raw);
      const data = validate(parsed);
      return {
        data,
        issue: null,
        raw: null,
        snapshot: JSON.stringify(data),
        error: null
      };
    } catch (error) {
      const data = createEmpty();
      return {
        data,
        issue: error && error.message ? error.message : "Falha ao ler ou validar os dados locais",
        raw: raw === undefined ? null : raw,
        snapshot: JSON.stringify(data),
        error
      };
    }
  }

  function writeSnapshot(storageSource, key, data, previousSnapshot) {
    let storage = null;
    let writeAttempted = false;
    try {
      storage = resolveStorage(storageSource);
      const serialized = JSON.stringify(data);
      if (typeof serialized !== "string") {
        throw new Error("Os dados locais não puderam ser serializados");
      }

      writeAttempted = true;
      storage.setItem(key, serialized);
      const persisted = storage.getItem(key);
      if (persisted !== serialized) {
        throw new Error("A verificação da gravação local não corresponde ao snapshot solicitado");
      }

      return {
        success: true,
        snapshot: serialized,
        restoredData: data,
        error: null,
        restoreError: null,
        storageRestored: false,
        storageVerified: true
      };
    } catch (error) {
      let restoredData = null;
      let restoreError = null;
      let storageRestored = false;

      try {
        if (typeof previousSnapshot === "string") {
          restoredData = JSON.parse(previousSnapshot);
        }
      } catch (failure) {
        restoreError = failure;
      }

      if (storage) {
        try {
          if (writeAttempted) {
            if (typeof previousSnapshot === "string") {
              storage.setItem(key, previousSnapshot);
            } else if (typeof storage.removeItem === "function") {
              storage.removeItem(key);
            } else {
              throw new Error("O armazenamento não permite remover a gravação sem snapshot anterior");
            }
          }
          const actual = storage.getItem(key);
          const expected = typeof previousSnapshot === "string" ? previousSnapshot : null;
          if (actual !== expected) {
            throw new Error("A verificação da restauração local não corresponde ao snapshot anterior");
          }
          storageRestored = true;
        } catch (failure) {
          restoreError = failure;
        }
      }

      return {
        success: false,
        snapshot: previousSnapshot,
        restoredData,
        error,
        restoreError,
        storageRestored,
        storageVerified: false
      };
    }
  }

  return { readValidatedData, writeSnapshot };
});
