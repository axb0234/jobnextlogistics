/*!
 * JobNext Logistics Mobile - UI Helpers
 * File: www/scripts/ui-helpers.js
 * Purpose:
 *   Shared UI utility functions for:
 *     - Busy/spinner handling
 *     - Toasts (Error/Success/Info)
 *     - Safe text/HTML helpers
 *     - Simple list rendering + empty states
 *     - Debounce + small formatting helpers
 *
 * Author: JobNext Developer
 * Created: 2026-01-01
 *
 * Assumptions (matches current app):
 *   - Bootstrap 5 is loaded on pages that use toasts/modals
 *   - Most pages include:
 *       #ErrorDialog  (toast)  + #ErrorMessage (span)
 *       #SuccessDialog(toast)  + #SuccessMessage (span)
 *       #spinner (overlay) optional
 *   - Many screens toggle body.busy already; this helper keeps it consistent
 */

(function (window, $) {
  "use strict";

  const DEFAULTS = {
    spinnerId: "spinner",
    busyClass: "busy",

    // Toast defaults (existing markup in your HTML)
    errorToastId: "ErrorDialog",
    errorMessageId: "ErrorMessage",
    successToastId: "SuccessDialog",
    successMessageId: "SuccessMessage",
  };

  function logDebug(...args) {
    try {
      if (window.jnApi && window.jnApi.isDebugEnabled && window.jnApi.isDebugEnabled()) {
        console.log("[jnUi]", ...args);
      }
    } catch (_) {
      // ignore
    }
  }

  /**
   * Escape HTML to avoid injection when rendering dynamic text into HTML strings
   * @param {any} value
   * @returns {string}
   */
  function escapeHtml(value) {
    const s = value == null ? "" : String(value);
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  /**
   * Safely set text into an element (no HTML)
   * @param {string|Element|jQuery} elOrSelector
   * @param {any} text
   */
  function setText(elOrSelector, text) {
    const s = text == null ? "" : String(text);

    if (window.jQuery && elOrSelector && elOrSelector.jquery) {
      elOrSelector.text(s);
      return;
    }

    if (typeof elOrSelector === "string") {
      const el = document.querySelector(elOrSelector.startsWith("#") ? elOrSelector : `#${elOrSelector}`);
      if (el) el.textContent = s;
      return;
    }

    if (elOrSelector && elOrSelector.nodeType === 1) {
      elOrSelector.textContent = s;
    }
  }

  /**
   * Ensure spinner overlay exists. If not present in page, create a minimal one.
   * @param {string} spinnerId
   * @returns {HTMLElement}
   */
  function ensureSpinnerOverlay(spinnerId) {
    const id = spinnerId || DEFAULTS.spinnerId;
    let el = document.getElementById(id);

    if (el) return el;

    // Create minimal overlay
    el = document.createElement("div");
    el.id = id;
    el.className = "spinner overlay";
    el.style.position = "fixed";
    el.style.top = "0";
    el.style.left = "0";
    el.style.right = "0";
    el.style.bottom = "0";
    el.style.display = "none";
    el.style.zIndex = "9999";
    el.style.background = "rgba(0,0,0,0.25)";
    el.innerHTML =
      '<div class="d-flex justify-content-center align-items-center" style="height:100%;">' +
      '<span class="spinner-border text-primary" role="status" aria-hidden="true"></span>' +
      "</div>";

    document.body.appendChild(el);
    return el;
  }

  /**
   * Show/hide busy overlay + body class
   * @param {boolean} isBusy
   * @param {{spinnerId?:string, busyClass?:string}} [options]
   */
  function setBusy(isBusy, options) {
    const opt = options || {};
    const spinnerId = opt.spinnerId || DEFAULTS.spinnerId;
    const busyClass = opt.busyClass || DEFAULTS.busyClass;

    try {
      const spinner = ensureSpinnerOverlay(spinnerId);

      if (isBusy) {
        document.body.classList.add(busyClass);
        spinner.style.display = "block";
      } else {
        document.body.classList.remove(busyClass);
        spinner.style.display = "none";
      }
    } catch (e) {
      logDebug("setBusy failed", e);
    }
  }

  /**
   * Get bootstrap Toast instance safely
   * @param {HTMLElement} toastEl
   * @returns {any|null}
   */
  function getBootstrapToast(toastEl) {
    if (!toastEl) return null;
    if (!window.bootstrap || !window.bootstrap.Toast) return null;

    // Try existing instance first
    try {
      const existing = window.bootstrap.Toast.getInstance(toastEl);
      if (existing) return existing;
    } catch (_) {
      // ignore
    }

    try {
      return new window.bootstrap.Toast(toastEl);
    } catch (e) {
      logDebug("bootstrap.Toast init failed", e);
      return null;
    }
  }

  /**
   * Show toast by IDs (matches existing HTML structure)
   * @param {string} toastId
   * @param {string} messageSpanId
   * @param {string} message
   */
  function showToastById(toastId, messageSpanId, message) {
    const toastEl = document.getElementById(toastId);
    const msgEl = document.getElementById(messageSpanId);

    if (msgEl) msgEl.textContent = message == null ? "" : String(message);

    // If no toast markup exists, fallback to alert
    if (!toastEl) {
      window.alert(message == null ? "" : String(message));
      return;
    }

    const toast = getBootstrapToast(toastEl);
    if (toast) {
      toast.show();
    } else {
      // Fallback: show element if bootstrap missing
      toastEl.style.display = "block";
      setTimeout(() => {
        toastEl.style.display = "none";
      }, 2500);
    }
  }

  /**
   * Show error toast
   * @param {string} message
   * @param {{toastId?:string, messageId?:string}} [options]
   */
  function showError(message, options) {
    const opt = options || {};
    showToastById(
      opt.toastId || DEFAULTS.errorToastId,
      opt.messageId || DEFAULTS.errorMessageId,
      message || "Something went wrong."
    );
  }

  /**
   * Show success toast
   * @param {string} message
   * @param {{toastId?:string, messageId?:string}} [options]
   */
  function showSuccess(message, options) {
    const opt = options || {};
    showToastById(
      opt.toastId || DEFAULTS.successToastId,
      opt.messageId || DEFAULTS.successMessageId,
      message || "Done."
    );
  }

  /**
   * Create status badge HTML (consistent with existing MRN/Issue list pattern)
   * @param {string} status
   * @returns {string} HTML string
   */
  function statusBadge(status) {
    const s = (status || "").toString().trim();
    if (!s) return "";

    const normalized = s.toLowerCase();
    let cls = "bg-secondary";

    if (normalized === "created") cls = "bg-green-light";
    else if (normalized === "approved") cls = "bg-success";
    else if (normalized === "rejected") cls = "bg-danger";
    else if (normalized === "partly filled" || normalized === "partially filled") cls = "bg-info";
    else if (normalized === "pending") cls = "bg-warning text-dark";

    return `<small><span class="badge ${cls}">${escapeHtml(s)}</span></small>`;
  }

  /**
   * Render an empty state inside a container
   * @param {string|Element|jQuery} container
   * @param {string} message
   */
  function renderEmpty(container, message) {
    const html = `<div class="text-center p-3">${escapeHtml(message || "No records found")}</div>`;
    if (window.jQuery && container && container.jquery) {
      container.empty().append(html);
      return;
    }

    const el =
      typeof container === "string"
        ? document.querySelector(container.startsWith("#") ? container : `#${container}`)
        : container;

    if (el) el.innerHTML = html;
  }

  /**
   * Render a list into a container using a renderer function that returns HTML strings.
   * @param {string|Element|jQuery} container
   * @param {Array<any>} items
   * @param {(item:any, index:number)=>string} itemRenderer
   * @param {{emptyMessage?:string}} [options]
   */
  function renderList(container, items, itemRenderer, options) {
    const opt = options || {};
    const arr = Array.isArray(items) ? items : [];

    if (!itemRenderer || typeof itemRenderer !== "function") {
      throw new Error("renderList requires an itemRenderer(item, index) => html string");
    }

    if (!arr.length) {
      renderEmpty(container, opt.emptyMessage || "No records found");
      return;
    }

    const html = arr.map((it, idx) => itemRenderer(it, idx)).join("");

    if (window.jQuery && container && container.jquery) {
      container.empty().append(html);
      return;
    }

    const el =
      typeof container === "string"
        ? document.querySelector(container.startsWith("#") ? container : `#${container}`)
        : container;

    if (el) el.innerHTML = html;
  }

  /**
   * Debounce helper
   * @param {Function} fn
   * @param {number} waitMs
   * @returns {Function}
   */
  function debounce(fn, waitMs) {
    let t = null;
    const wait = typeof waitMs === "number" ? waitMs : 250;
    return function debounced(...args) {
      if (t) clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  /**
   * Bind a search input with debounce
   * @param {string} inputSelector
   * @param {(value:string)=>void} onChange
   * @param {number} [waitMs]
   */
  function bindSearch(inputSelector, onChange, waitMs) {
    const el = document.querySelector(inputSelector);
    if (!el) return;

    const handler = debounce(() => {
      const v = (el.value || "").toString().trim().toLowerCase();
      onChange(v);
    }, waitMs);

    el.addEventListener("input", handler);
  }

  /**
   * Scroll to top of content (useful after navigation / paging)
   */
  function scrollToTop() {
    try {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (_) {
      window.scrollTo(0, 0);
    }
  }

  /**
   * Simple confirm wrapper (async-friendly)
   * @param {string} message
   * @returns {Promise<boolean>}
   */
  function confirmAsync(message) {
    return Promise.resolve(window.confirm(message || "Are you sure?"));
  }

  /**
   * Safe number parse
   * @param {any} value
   * @param {number} [defaultValue]
   * @returns {number}
   */
  function toNumber(value, defaultValue) {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
    return Number.isFinite(defaultValue) ? defaultValue : 0;
  }

  /**
   * Format number with fixed decimals (when needed)
   * @param {any} value
   * @param {number} decimals
   * @returns {string}
   */
  function formatNumber(value, decimals) {
    const n = toNumber(value, 0);
    const d = typeof decimals === "number" ? decimals : 0;
    try {
      return n.toFixed(d);
    } catch (_) {
      return String(n);
    }
  }

  /**
   * Format money with currency (very lightweight; no locale assumptions)
   * @param {any} amount
   * @param {string} currency
   * @returns {string}
   */
  function formatMoney(amount, currency) {
    const c = currency ? String(currency).trim() : "";
    const v = formatNumber(amount, 2);
    return c ? `${escapeHtml(c)} ${escapeHtml(v)}` : escapeHtml(v);
  }

  // Export
  window.jnUi = {
    DEFAULTS,

    escapeHtml,
    setText,

    ensureSpinnerOverlay,
    setBusy,

    showToastById,
    showError,
    showSuccess,

    statusBadge,
    renderEmpty,
    renderList,

    debounce,
    bindSearch,
    scrollToTop,
    confirmAsync,

    toNumber,
    formatNumber,
    formatMoney,
  };
})(window, window.jQuery);
