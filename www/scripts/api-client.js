/*!
 * JobNext Logistics Mobile - API Client
 * File: www/scripts/api-client.js
 * Purpose: Centralized wrapper around JobNext (PlantAnApp) REST API calls.
 * Author: JobNext Developer
 * Created: 2026-01-01
 */

(function (window, $) {
  "use strict";

  if (!$ || !$.ajax) {
    // jQuery is required for this client
    console.error("[jnApi] jQuery not found. api-client.js requires jQuery.");
    return;
  }

  const STORAGE_KEYS = {
    AUTH: "auth",
    LICENSE: "license",
    DEBUG: "jn_debug_api",
  };

  /**
   * Safe JSON parse helper
   * @param {string|null} value
   * @returns {any|null}
   */
  function safeJsonParse(value) {
    if (!value) return null;
    try {
      return JSON.parse(value);
    } catch (e) {
      return null;
    }
  }

  function isDebugEnabled() {
    return String(localStorage.getItem(STORAGE_KEYS.DEBUG) || "").toLowerCase() === "true";
  }

  function setDebugEnabled(enabled) {
    localStorage.setItem(STORAGE_KEYS.DEBUG, enabled ? "true" : "false");
  }

  function logDebug(...args) {
    if (isDebugEnabled()) console.log("[jnApi]", ...args);
  }

  function logWarn(...args) {
    console.warn("[jnApi]", ...args);
  }

  function logError(...args) {
    console.error("[jnApi]", ...args);
  }

  /**
   * @returns {{UserID:number|string, Token:string}|null}
   */
  function getAuth() {
    const auth = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.AUTH));
    if (!auth || auth.UserID == null || !auth.Token) return null;
    return auth;
  }

  /**
   * @returns {{serverroot:string}|null}
   */
  function getLicense() {
    const license = safeJsonParse(sessionStorage.getItem(STORAGE_KEYS.LICENSE));
    if (!license || !license.serverroot) return null;
    return license;
  }

  /**
   * Builds a full API URL.
   * Accepts:
   *  - "MobileProjectsGetMRNList"
   *  - "/api/MobileProjectsGetMRNList"
   *  - "api/MobileProjectsGetMRNList"
   *  - "https://server/omni/api/MobileProjectsGetMRNList"
   * @param {string} endpointOrUrl
   * @returns {string}
   */
  function buildUrl(endpointOrUrl) {
    if (!endpointOrUrl || typeof endpointOrUrl !== "string") {
      throw new Error("buildUrl requires a non-empty string endpointOrUrl");
    }

    // Full URL already
    if (/^https?:\/\//i.test(endpointOrUrl)) return endpointOrUrl;

    const license = getLicense();
    if (!license || !license.serverroot) {
      throw new Error("Missing license.serverroot in sessionStorage. User may not be logged in.");
    }

    // Normalize to "MobileXxx"
    let endpoint = endpointOrUrl.trim();

    // Strip leading slashes
    endpoint = endpoint.replace(/^\/+/, "");

    // Strip "api/" prefix if present
    if (endpoint.toLowerCase().startsWith("api/")) {
      endpoint = endpoint.substring(4);
    }

    // If still starts with "/api/" after earlier trim, strip it
    if (endpoint.toLowerCase().startsWith("/api/")) {
      endpoint = endpoint.substring(5);
    }

    return `https://${license.serverroot}/api/${endpoint}`;
  }

  /**
   * Detect likely auth/session failure.
   * @param {jqXHR} xhr
   * @param {any} response
   * @returns {boolean}
   */
  function isAuthFailure(xhr, response) {
    const status = xhr && xhr.status;
    if (status === 401 || status === 403) return true;

    // Some backends return 200 with an error message
    const text =
      (typeof response === "string" ? response : "") ||
      (response && typeof response.message === "string" ? response.message : "") ||
      (xhr && typeof xhr.responseText === "string" ? xhr.responseText : "");

    if (!text) return false;

    const t = text.toLowerCase();
    return (
      t.includes("invalid token") ||
      t.includes("token expired") ||
      t.includes("unauthorized") ||
      t.includes("access denied") ||
      t.includes("login") && t.includes("required")
    );
  }

  /**
   * Clear session and optionally redirect to login.
   */
  function handleAuthFailure() {
    logWarn("Auth failure detected; clearing sessionStorage auth/license.");
    try {
      sessionStorage.removeItem(STORAGE_KEYS.AUTH);
      sessionStorage.removeItem(STORAGE_KEYS.LICENSE);
    } catch (e) {
      // ignore
    }
    // Redirect to login page if we're not already on it
    try {
      const path = String(window.location && window.location.pathname ? window.location.pathname : "");
      if (path && !/index\.html$/i.test(path)) {
        window.location.href = "index.html";
      }
    } catch (e) {
      // ignore
    }
  }

  /**
   * @typedef {Object} RequestOptions
   * @property {string} [endpoint] - e.g. "MobileProjectsGetMRNList" (preferred)
   * @property {string} [url] - full url or relative endpoint (alternate to endpoint)
   * @property {"GET"|"POST"|"PUT"|"DELETE"} [method]
   * @property {Object} [data] - sent as form fields by default
   * @property {boolean} [includeAuth] - default true
   * @property {boolean} [jsonBody] - if true, send JSON body instead of form fields
   * @property {number} [timeoutMs] - default 30000
   * @property {boolean} [showBusy] - default false: toggles body.busy during call
   * @property {Object} [headers]
   * @property {string} [contentType]
   * @property {string} [dataType] - default "json"
   */

  /**
   * Standard API error wrapper.
   */
  class ApiError extends Error {
    /**
     * @param {string} message
     * @param {number|null} status
     * @param {any} details
     */
    constructor(message, status, details) {
      super(message);
      this.name = "ApiError";
      this.status = status;
      this.details = details;
    }
  }

  /**
   * Convert jQuery ajax fail params into a useful message.
   * @param {jqXHR} xhr
   * @param {string} textStatus
   * @param {string} errorThrown
   */
  function buildErrorMessage(xhr, textStatus, errorThrown) {
    const status = xhr && xhr.status ? xhr.status : null;
    const respText = xhr && xhr.responseText ? String(xhr.responseText) : "";

    if (textStatus === "timeout") return "Request timed out. Please check network and try again.";
    if (status === 0) return "Network error. Please check internet connectivity.";

    // Try to extract a short message from responseText (without dumping huge HTML)
    const short = respText
      ? respText.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240)
      : "";

    if (status) {
      if (short) return `Request failed (${status}). ${short}`;
      return `Request failed (${status}).`;
    }

    if (errorThrown) return `Request failed. ${errorThrown}`;
    return "Request failed due to an unknown error.";
  }

  /**
   * Main request function (Promise-based)
   * @param {RequestOptions} options
   * @returns {Promise<any>}
   */
  function request(options) {
    const opt = options || {};
    const method = String(opt.method || "GET").toUpperCase();
    const includeAuth = opt.includeAuth !== false; // default true
    const jsonBody = opt.jsonBody === true;
    const timeoutMs = typeof opt.timeoutMs === "number" ? opt.timeoutMs : 30000;
    const showBusy = opt.showBusy === true;
    const dataType = opt.dataType || "json";

    const finalUrl = opt.endpoint ? buildUrl(opt.endpoint) : buildUrl(opt.url);

    // Merge in auth fields by default
    let data = opt.data && typeof opt.data === "object" ? { ...opt.data } : {};
    if (includeAuth) {
      const auth = getAuth();
      if (!auth) {
        // If caller expects auth but it's missing, fail fast
        const err = new ApiError("Not logged in or session expired.", 401, { url: finalUrl });
        handleAuthFailure();
        return Promise.reject(err);
      }
      if (data.UserID == null) data.UserID = auth.UserID;
      if (!data.Token) data.Token = auth.Token;
    }

    // Busy UI hook (existing app uses body.busy)
    if (showBusy) $("body").addClass("busy");

    const ajaxOptions = {
      type: method,
      url: finalUrl,
      timeout: timeoutMs,
      headers: opt.headers || undefined,
      dataType: dataType,
    };

    if (jsonBody) {
      ajaxOptions.contentType = opt.contentType || "application/json; charset=UTF-8";
      ajaxOptions.data = JSON.stringify(data);
      ajaxOptions.processData = false;
    } else {
      // Default jQuery behavior: x-www-form-urlencoded; works with existing API calls
      ajaxOptions.contentType = opt.contentType || "application/x-www-form-urlencoded; charset=UTF-8";
      ajaxOptions.data = data;
    }

    logDebug("Request", { method, url: finalUrl, data, jsonBody });

    return new Promise((resolve, reject) => {
      $.ajax(ajaxOptions)
        .done((response) => {
          logDebug("Response OK", { url: finalUrl, response });
          resolve(response);
        })
        .fail((xhr, textStatus, errorThrown) => {
          const status = xhr && xhr.status ? xhr.status : null;
          const responseText = xhr && xhr.responseText ? xhr.responseText : null;

          logError("Response FAIL", {
            url: finalUrl,
            status,
            textStatus,
            errorThrown,
            responseText,
          });

          // Try detect auth failure and redirect
          try {
            if (isAuthFailure(xhr, responseText)) {
              handleAuthFailure();
            }
          } catch (e) {
            // ignore auth handling errors
          }

          const message = buildErrorMessage(xhr, textStatus, errorThrown);
          reject(new ApiError(message, status, { xhr, textStatus, errorThrown }));
        })
        .always(() => {
          if (showBusy) $("body").removeClass("busy");
        });
    });
  }

  function get(endpoint, data, options) {
    return request({
      ...(options || {}),
      endpoint,
      method: "GET",
      data: data || {},
    });
  }

  function post(endpoint, data, options) {
    return request({
      ...(options || {}),
      endpoint,
      method: "POST",
      data: data || {},
    });
  }

  /**
   * Extracts a user-friendly message from ApiError / unknown error.
   * @param {any} err
   * @returns {string}
   */
  function getErrorMessage(err) {
    if (!err) return "Unknown error.";
    if (typeof err === "string") return err;
    if (err instanceof ApiError) return err.message || "Request failed.";
    if (err && typeof err.message === "string") return err.message;
    return "Request failed due to an unknown error.";
  }

  // Expose globally
  window.jnApi = {
    ApiError,
    request,
    get,
    post,
    buildUrl,
    getAuth,
    getLicense,
    getErrorMessage,
    isDebugEnabled,
    setDebugEnabled,
  };
})(window, window.jQuery);
