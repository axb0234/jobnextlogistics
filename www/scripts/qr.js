/*!
 * JobNext Logistics Mobile - QR Utilities (Monaca + Cordova compatible)
 * File: www/scripts/qr.js
 * Purpose:
 *   - Scan QR codes (Monaca Barcode Scanner plugin preferred)
 *   - Fallback to Cordova barcodeScanner if present
 *   - Fallback to prompt() in browser/preview
 *   - Resolve / Generate via backend APIs (MobileQRCodeResolve / MobileQRCodeGenerate)
 *
 * Author: JobNext Developer
 * Updated: 2026-01-01
 */

(function (window) {
  "use strict";

  class QrError extends Error {
    /**
     * @param {string} message
     * @param {string} code
     * @param {any} details
     */
    constructor(message, code, details) {
      super(message);
      this.name = "QrError";
      this.code = code || "QR_ERROR";
      this.details = details;
    }
  }

  // ---------------------------
  // Device readiness (Cordova/Monaca)
  // ---------------------------
  let _deviceReady = false;
  document.addEventListener(
    "deviceready",
    function () {
      _deviceReady = true;
    },
    false
  );

  function waitForDeviceReady(timeoutMs) {
    const ms = typeof timeoutMs === "number" ? timeoutMs : 2000;
    if (_deviceReady) return Promise.resolve(true);

    // If not in Cordova environment, don't wait
    if (!window.cordova) return Promise.resolve(false);

    return new Promise((resolve) => {
      const t = setTimeout(() => resolve(false), ms);
      document.addEventListener(
        "deviceready",
        function () {
          clearTimeout(t);
          resolve(true);
        },
        { once: true }
      );
    });
  }

  // ---------------------------
  // Scanner detection
  // ---------------------------
  function hasMonacaScanner() {
    return !!(
      window.monaca &&
      window.monaca.BarcodeScanner &&
      typeof window.monaca.BarcodeScanner.scan === "function"
    );
  }

  function hasCordovaScanner() {
    return !!(
      window.cordova &&
      window.cordova.plugins &&
      window.cordova.plugins.barcodeScanner &&
      typeof window.cordova.plugins.barcodeScanner.scan === "function"
    );
  }

  // ---------------------------
  // Helpers
  // ---------------------------
  function toDataUrl(base64, mimeType) {
    const mt = mimeType || "image/png";
    return `data:${mt};base64,${base64}`;
  }

  /**
   * Fast local parse (optional)
   * Supports:
   *   "LOT:ABC"
   *   "MRN:MRN/PO/..."
   *   "PO:PO/..."
   *   URL ?type=LOT&code=ABC
   */
  function parseQrText(text) {
    if (!text || typeof text !== "string") return null;
    const raw = text.trim();
    if (!raw) return null;

    const m = raw.match(/^(LOT|MRN|PO)\s*:\s*(.+)$/i);
    if (m && m[1] && m[2]) {
      return { entityType: m[1].toUpperCase(), entityCode: m[2].trim() };
    }

    try {
      if (/^https?:\/\//i.test(raw)) {
        const u = new URL(raw);
        const type = (u.searchParams.get("type") || u.searchParams.get("t") || "").toUpperCase();
        const code = (u.searchParams.get("code") || u.searchParams.get("c") || "").trim();
        if (type && code) return { entityType: type, entityCode: code };
      }
    } catch (_) {
      // ignore
    }

    return null;
  }

  /**
   * Normalize output to:
   *  { text, format, cancelled, raw }
   */
  function normalizeScanResult(result) {
    // Monaca plugin shape:
    // { data: { text: "...", format: "QR_CODE" }, cancelled: false }
    if (result && typeof result === "object" && result.data && typeof result.data === "object") {
      return {
        text: result.data.text ? String(result.data.text) : "",
        format: result.data.format ? String(result.data.format) : "",
        cancelled: !!result.cancelled,
        raw: result,
      };
    }

    // Cordova-plugin-barcodescanner shape:
    // { text: "...", format: "QR_CODE", cancelled: false }
    return {
      text: result && result.text ? String(result.text) : "",
      format: result && result.format ? String(result.format) : "",
      cancelled: !!(result && result.cancelled),
      raw: result || null,
    };
  }

  /**
   * Map our generic options to Monaca options.
   * Monaca supports:
   *  oneShot (boolean)
   *  timeoutPrompt: { show, timeout, prompt }
   *  torch: { enable, defaultOn }
   *  debug.preview (android only)
   * plus other options (detectionArea etc) — pass-through supported via opt.monacaOptions
   */
  function buildMonacaOptions(opt) {
    const o = opt || {};
    const monacaOpt = (o.monacaOptions && typeof o.monacaOptions === "object") ? { ...o.monacaOptions } : {};

    // Sensible defaults for JobNext: one-shot scanning is faster
    if (typeof monacaOpt.oneShot !== "boolean") monacaOpt.oneShot = true;

    // Torch support if requested
    const wantsTorchUI = o.showTorchButton !== false; // default true in our previous API
    if (!monacaOpt.torch) monacaOpt.torch = {};
    if (typeof monacaOpt.torch.enable !== "boolean") monacaOpt.torch.enable = !!wantsTorchUI;
    if (typeof monacaOpt.torch.defaultOn !== "boolean") monacaOpt.torch.defaultOn = !!o.torchOn;

    // Optional timeout prompt
    if (o.timeoutPrompt && typeof o.timeoutPrompt === "object") {
      monacaOpt.timeoutPrompt = {
        show: !!o.timeoutPrompt.show,
        timeout: typeof o.timeoutPrompt.timeout === "number" ? o.timeoutPrompt.timeout : undefined,
        prompt: typeof o.timeoutPrompt.prompt === "string" ? o.timeoutPrompt.prompt : undefined,
      };
    }

    // Debug preview (android)
    if (typeof o.debugPreview === "number") {
      monacaOpt.debug = monacaOpt.debug || {};
      monacaOpt.debug.preview = o.debugPreview;
    }

    return monacaOpt;
  }

  /**
   * Scan a QR code.
   * In Cloud IDE preview, falls back to prompt().
   *
   * @param {Object} [options]
   * @returns {Promise<{ text: string, format: string, cancelled: boolean, raw: any }>}
   */
  async function scan(options) {
    const opt = options || {};

    // If in Cordova environment, wait briefly for deviceready (helps Monaca Debugger builds)
    await waitForDeviceReady(2000);

    // 1) Prefer Monaca Barcode Scanner plugin
    if (hasMonacaScanner()) {
      const monacaOptions = buildMonacaOptions(opt);

      return new Promise((resolve, reject) => {
        try {
          window.monaca.BarcodeScanner.scan(
            function onSuccess(result) {
              resolve(normalizeScanResult(result));
            },
            function onFail(err) {
              const msg = err ? String(err) : "QR scan failed.";
              reject(new QrError(msg, msg.toLowerCase().includes("permission") ? "PERMISSION" : "SCAN_FAILED", err));
            },
            monacaOptions
          );
        } catch (e) {
          reject(new QrError("QR scan failed.", "SCAN_FAILED", e));
        }
      });
    }

    // 2) Fallback to Cordova barcodeScanner plugin (if ever used)
    if (hasCordovaScanner()) {
      const scanOptions = {
        preferFrontCamera: !!opt.preferFrontCamera,
        showFlipCameraButton: opt.showFlipCameraButton !== false,
        showTorchButton: opt.showTorchButton !== false,
        torchOn: !!opt.torchOn,
        saveHistory: opt.saveHistory !== false,
        prompt: opt.prompt || "Place the QR code inside the scan area",
        resultDisplayDuration: typeof opt.resultDisplayDuration === "number" ? opt.resultDisplayDuration : 0,
        formats: opt.formats || "QR_CODE",
        disableAnimations: !!opt.disableAnimations,
        disableSuccessBeep: !!opt.disableSuccessBeep,
      };

      return new Promise((resolve, reject) => {
        window.cordova.plugins.barcodeScanner.scan(
          function onSuccess(result) {
            resolve(normalizeScanResult(result));
          },
          function onError(err) {
            reject(new QrError("QR scan failed.", "SCAN_FAILED", err));
          },
          scanOptions
        );
      });
    }

    // 3) Browser/preview fallback
    return new Promise((resolve) => {
      const input = window.prompt("Enter QR text (browser mode):", "");
      if (!input) {
        resolve({ text: "", format: "BROWSER", cancelled: true, raw: null });
        return;
      }
      resolve({ text: String(input), format: "BROWSER", cancelled: false, raw: null });
    });
  }

  /**
   * Convenience: scan and return text only.
   * Rejects on cancel to simplify callers.
   * @param {Object} [options]
   * @returns {Promise<string>}
   */
  async function scanText(options) {
    const res = await scan(options);
    if (res.cancelled || !res.text) {
      throw new QrError("Scan cancelled.", "CANCELLED", res);
    }
    return res.text.trim();
  }

  // ---------------------------
  // Backend helpers (unchanged)
  // ---------------------------

  async function resolve(scannedText, options) {
    const opt = options || {};
    const text = (scannedText || "").trim();
    if (!text) throw new QrError("Empty QR text.", "EMPTY", { scannedText });

    if (window.jnApi && typeof window.jnApi.post === "function") {
      const payload = { ScannedText: text };
      if (opt.extra && typeof opt.extra === "object") Object.assign(payload, opt.extra);

      try {
        const resp = await window.jnApi.post("MobileQRCodeResolve", payload, {
          showBusy: opt.showBusy === true,
          timeoutMs: typeof opt.timeoutMs === "number" ? opt.timeoutMs : 30000,
        });

        if (resp && resp.EntityType && resp.EntityCode) return resp;

        const entityType = resp && (resp.entityType || resp.type || resp.EntityType);
        const entityCode = resp && (resp.entityCode || resp.code || resp.EntityCode);
        const entityId = resp && (resp.entityId || resp.id || resp.EntityId);

        if (entityType && entityCode) {
          return {
            EntityType: String(entityType).toUpperCase(),
            EntityCode: String(entityCode),
            EntityId: entityId != null ? entityId : null,
            MetaJson: resp.MetaJson || resp.metaJson || resp.meta || null,
            _raw: resp,
          };
        }

        const parsed = parseQrText(text);
        if (parsed) {
          return {
            EntityType: parsed.entityType,
            EntityCode: parsed.entityCode,
            EntityId: null,
            MetaJson: null,
            _fallback: true,
          };
        }

        throw new QrError("QR resolve returned an unexpected response.", "RESOLVE_BAD_RESPONSE", resp);
      } catch (e) {
        if (opt.allowFallbackParse !== false) {
          const parsed = parseQrText(text);
          if (parsed) {
            return {
              EntityType: parsed.entityType,
              EntityCode: parsed.entityCode,
              EntityId: null,
              MetaJson: null,
              _fallback: true,
              _apiError: e,
            };
          }
        }
        throw e;
      }
    }

    const parsed = parseQrText(text);
    if (parsed) {
      return { EntityType: parsed.entityType, EntityCode: parsed.entityCode, EntityId: null, MetaJson: null, _fallback: true };
    }

    throw new QrError("Unable to resolve QR text.", "RESOLVE_FAILED", { scannedText: text });
  }

  async function generate(entityType, entityCode, sizePx, options) {
    const opt = options || {};
    const type = String(entityType || "").trim().toUpperCase();
    const code = String(entityCode || "").trim();
    const px = typeof sizePx === "number" && sizePx > 0 ? sizePx : 256;

    if (!type) throw new QrError("EntityType is required.", "BAD_INPUT", { entityType });
    if (!code) throw new QrError("EntityCode is required.", "BAD_INPUT", { entityCode });
    if (!window.jnApi || typeof window.jnApi.post !== "function") {
      throw new QrError("API client not available (jnApi).", "NO_API_CLIENT", null);
    }

    const payload = { EntityType: type, EntityCode: code, SizePx: px };
    if (opt.extra && typeof opt.extra === "object") Object.assign(payload, opt.extra);

    const resp = await window.jnApi.post("MobileQRCodeGenerate", payload, {
      showBusy: opt.showBusy === true,
      timeoutMs: typeof opt.timeoutMs === "number" ? opt.timeoutMs : 30000,
    });

    const base64 =
      (resp && (resp.ImageBase64Png || resp.imageBase64Png || resp.base64 || resp.ImageBase64)) || "";
    const mimeType = (resp && (resp.MimeType || resp.mimeType)) || "image/png";
    const fileName = (resp && (resp.FileName || resp.fileName)) || `${type}-${code}.png`;

    if (!base64) throw new QrError("QR generate did not return image data.", "GENERATE_NO_IMAGE", resp);

    return {
      dataUrl: toDataUrl(base64, mimeType),
      imageBase64: base64,
      mimeType,
      fileName,
      raw: resp,
    };
  }

  async function scanAndResolve(scanOptions, resolveOptions) {
    const text = await scanText(scanOptions);
    return resolve(text, resolveOptions);
  }

  // Expose
  window.jnQr = {
    QrError,
    hasMonacaScanner,
    hasCordovaScanner,

    scan,
    scanText,
    scanAndResolve,

    resolve,
    generate,

    parseQrText,
    toDataUrl,
  };
})(window);