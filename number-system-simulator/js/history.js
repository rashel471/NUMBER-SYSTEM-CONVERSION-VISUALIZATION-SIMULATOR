/**
 * ============================================================================
 * RadixLab — Conversion History Manager (history.js)
 * ============================================================================
 * Manages persistent conversion records in browser localStorage.
 * Gracefully degrades to an in-memory array if localStorage is unavailable.
 * ============================================================================
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "ns_sim_history_v1";
  const MAX_ENTRIES = 100;

  let memoryFallback = [];

  /**
   * Read raw history array from localStorage.
   */
  function loadAll() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_err) {
      return memoryFallback.slice();
    }
  }

  /**
   * Save history array back to localStorage.
   */
  function saveAll(entries) {
    const trimmed = entries.slice(0, MAX_ENTRIES);
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (_err) {
      memoryFallback = trimmed.slice();
    }
    return trimmed;
  }

  /**
   * Generate a lightweight unique ID for a history record.
   */
  function createId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  /**
   * Format an ISO timestamp for readable display in the user's locale.
   */
  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  /**
   * Add a successful conversion record.
   * Avoids adding an identical duplicate right on top of the latest record.
   * Returns { entries, added, record }.
   */
  function add(conversion) {
    const entries = loadAll();
    const latest = entries[0];

    if (
      latest &&
      latest.normalizedInput === conversion.normalizedInput &&
      latest.sourceBase === conversion.sourceBase &&
      latest.targetBase === conversion.targetBase
    ) {
      return { entries, added: false, record: latest };
    }

    const record = {
      id: createId(),
      input: conversion.rawInput,
      normalizedInput: conversion.normalizedInput,
      sourceBase: conversion.sourceBase,
      targetBase: conversion.targetBase,
      result: conversion.result,
      timestamp: new Date().toISOString()
    };

    entries.unshift(record);
    const saved = saveAll(entries);
    return { entries: saved, added: true, record };
  }

  /**
   * Remove a single record by ID.
   */
  function remove(id) {
    const entries = loadAll().filter((item) => item.id !== id);
    return saveAll(entries);
  }

  /**
   * Clear all saved conversion history.
   */
  function clear() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_err) {
      // Ignore storage removal errors
    }
    memoryFallback = [];
    return [];
  }

  /**
   * Return filtered records matching a search query and optional base filter.
   */
  function filter(query, baseFilter) {
    const entries = loadAll();
    const q = (query || "").trim().toUpperCase();
    const bf = baseFilter && baseFilter !== "all" ? Number(baseFilter) : null;

    return entries.filter((item) => {
      if (bf !== null && item.sourceBase !== bf && item.targetBase !== bf) {
        return false;
      }
      if (!q) return true;
      return (
        item.input.toUpperCase().includes(q) ||
        item.normalizedInput.toUpperCase().includes(q) ||
        item.result.toUpperCase().includes(q)
      );
    });
  }

  /**
   * Return total count of saved records.
   */
  function count() {
    return loadAll().length;
  }

  global.HistoryManager = {
    STORAGE_KEY,
    loadAll,
    add,
    remove,
    clear,
    filter,
    count,
    formatTimestamp
  };
})(window);
