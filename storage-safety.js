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
    try {
      const storage = resolveStorage(storageSource);
      const serialized = JSON.stringify(data);
      if (typeof serialized !== "string") {
        throw new Error("Os dados locais não puderam ser serializados");
      }
      storage.setItem(key, serialized);
      return {
        success: true,
        snapshot: serialized,
        restoredData: data,
        error: null,
        restoreError: null
      };
    } catch (error) {
      let restoredData = null;
      let restoreError = null;
      try {
        if (typeof previousSnapshot === "string") {
          restoredData = JSON.parse(previousSnapshot);
        }
      } catch (failure) {
        restoreError = failure;
      }
      return {
        success: false,
        snapshot: previousSnapshot,
        restoredData,
        error,
        restoreError
      };
    }
  }

  return { readValidatedData, writeSnapshot };
});
