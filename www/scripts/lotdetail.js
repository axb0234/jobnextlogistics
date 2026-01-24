/*
  File: lotdetail.js
  Purpose:
    - Shows selected lot summary (from session context) + transactions (from API).
    - API: GET /omni/api/MobileSCMStockLotTransactions?UserID=&Token=&LotUID=
    - Pagination: prev/next like lotlist.
    - Barcode download: placeholder until barcode API is finalized.
*/

let lotdetail_allTxns = [];
let lotdetail_filteredTxns = [];
let lotdetail_currentPage = 1;
const LOTDETAIL_PAGE_SIZE = 10;

let lotdetail_lotUid = "";
let lotdetail_lotCode = "";
let lotdetail_uom = "";
let lotdetail_currentStock = 0;
let lotdetail_rate = null;
let lotdetail_ccy = "";
let lotdetail_putaway = "";
let lotdetail_expiry = "";
let lotdetail_rateUom = "";


function lotdetail_getQueryParam(name) {
    try {
        const p = new URLSearchParams(window.location.search);
        return p.get(name);
    } catch (e) {
        return null;
    }
}

function lotdetail_showError(msg) {
    $("#ErrorMessage").text(msg || "Unknown error.");
    new bootstrap.Toast($("#ErrorDialog")).show();
}

function lotdetail_showSuccess(msg) {
    $("#SuccessMessage").text(msg || "Done.");
    new bootstrap.Toast($("#SuccessDialog")).show();
}


function lotdetail_setBusy(isBusy) {
    if (isBusy) $("body").addClass("busy");
    else $("body").removeClass("busy");
}

function lotdetail_safeStr(x) {
    if (x === null || x === undefined) return "";
    return String(x);
}

function lotdetail_fmtQty(v) {
    const n = parseFloat(v);
    if (isNaN(n)) return lotdetail_safeStr(v);
    const s = (Math.abs(n - Math.round(n)) < 1e-9) ? String(Math.round(n)) : n.toFixed(3);
    return s.replace(/\.?0+$/, "");
}

function lotdetail_getApiUrl() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/MobileSCMStockLotTransactions";
}

function lotdetail_apiGetTransactions(lotUid) {
    const auth = JSON.parse(sessionStorage.getItem("auth") || "null");
    if (!auth || !auth.UserID || !auth.Token) throw new Error("Missing auth session.");

    return $.ajax({
        type: "GET",
        url: lotdetail_getApiUrl(),
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "LotUID": lotUid
        },
        timeout: 30000
    });
}

function lotdetail_getApiUrlLotInfo() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    // Keep same base pattern as transactions (since that’s already working in your build)
    return "https://" + license.serverroot + "/api/MobileSCMStockLotInfo";
}

function lotdetail_apiGetLotInfoByCode(lotCode) {
    const auth = JSON.parse(sessionStorage.getItem("auth") || "null");
    if (!auth || !auth.UserID || !auth.Token) throw new Error("Missing auth session.");

    return $.ajax({
        type: "GET",
        url: lotdetail_getApiUrlLotInfo(),
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "LOTCODE": lotCode
        },
        timeout: 30000
    });
}

function lotdetail_applyLotInfo(lot) {
    lotdetail_expiry = lotdetail_safeStr(lot.expiry_date) || "-";
    lotdetail_putaway = lotdetail_safeStr(lot.PutawayLocation) || "-";

    const r = parseFloat(lot.stock_rate_in_jobccy);
    lotdetail_rate = isNaN(r) ? null : r;

    lotdetail_ccy = lotdetail_safeStr(lot.jobccy) || "-";
    lotdetail_rateUom = lotdetail_safeStr(lot.StockingUOM) || lotdetail_uom || "";

    // If we didn’t get UOM from transactions, take it from lot info
    if (!lotdetail_uom && lotdetail_rateUom) lotdetail_uom = lotdetail_rateUom;

    $("#ctxExpiry").text(lotdetail_expiry);
    $("#ctxPutaway").text(lotdetail_putaway);

    const rateTxt = (lotdetail_rate === null)
        ? "-"
        : `${lotdetail_fmtQty(lotdetail_rate)} / ${lotdetail_rateUom}`.trim();

    $("#ctxRate").text(rateTxt);
    $("#ctxCurrency").text(lotdetail_ccy);

    lotdetail_updateValue();
}

function lotdetail_updateValue() {
    // value = rate * current stock
    if (lotdetail_rate === null) {
        $("#ctxValue").text("-");
        return;
    }
    const val = lotdetail_rate * (lotdetail_currentStock || 0);
    const txt = `${lotdetail_fmtQty(val)} ${lotdetail_ccy}`.trim();
    $("#ctxValue").text(txt || "-");
}

async function lotdetail_loadLotInfo() {
    try {
        // Prefer cached lot info if present (from Scan Lot flow) and matches this lot
        const cached = JSON.parse(sessionStorage.getItem("LotDetailInfo") || "null");
        if (cached && cached.lot_uid && lotdetail_lotUid && String(cached.lot_uid).toLowerCase() === String(lotdetail_lotUid).toLowerCase()) {
            lotdetail_applyLotInfo(cached);
            return;
        }

        if (!lotdetail_lotCode) return;

        const resp = await lotdetail_apiGetLotInfoByCode(lotdetail_lotCode);

        if (!Array.isArray(resp) || resp.length === 0) {
            // valid call but not a valid lot code
            $("#ctxExpiry").text("-");
            $("#ctxPutaway").text("-");
            $("#ctxRate").text("-");
            $("#ctxCurrency").text("-");
            $("#ctxValue").text("-");
            return;
        }

        const lot = resp[0];
        sessionStorage.setItem("LotDetailInfo", JSON.stringify(lot)); // cache
        lotdetail_applyLotInfo(lot);

    } catch (e) {
        console.error("lotdetail lotinfo load error:", e);
        // Don’t block the page; just show placeholders
        $("#ctxExpiry").text("-");
        $("#ctxPutaway").text("-");
        $("#ctxRate").text("-");
        $("#ctxCurrency").text("-");
        $("#ctxValue").text("-");
    }
}


function lotdetail_renderHeaderContext() {
    const ctx = JSON.parse(sessionStorage.getItem("LotWiseContext") || "null");
    const selected = JSON.parse(sessionStorage.getItem("SelectedLot") || "null");

    // Material + Job
    if (ctx) {
        $("#ctxMaterial").html(ctx.item || "Material");
        $("#ctxJob").html(ctx.jobDesc || "Job");
    } else {
        $("#ctxMaterial").text("Material");
        $("#ctxJob").text("Job");
    }

    // Lot
    lotdetail_lotCode = (selected && selected.lot_code) ? selected.lot_code : "";
    $("#ctxLotCode").text(lotdetail_lotCode || "-");

    // Current stock (filled after API)
    $("#ctxCurrentStock").text(" ");

    // extra details (filled by MobileSCMStockLotInfo)
    $("#ctxExpiry").text("-");
    $("#ctxPutaway").text("-");
    $("#ctxRate").text("-");
    $("#ctxCurrency").text("-");
    $("#ctxValue").text("-");

}

function lotdetail_applyFilter() {
    const f = ($("#searchTxnFilter").val() || "").trim().toLowerCase();

    if (!f) {
        lotdetail_filteredTxns = lotdetail_allTxns.slice();
    } else {
        lotdetail_filteredTxns = lotdetail_allTxns.filter(t => {
            const type = (t.transaction_type || "").toString().toLowerCase();
            const by = (t.TransactionBy || "").toString().toLowerCase();
            const ref = (t.DocRef || "").toString().toLowerCase();
            const dt = (t.transaction_date || "").toString().toLowerCase();
            return (type.includes(f) || by.includes(f) || ref.includes(f) || dt.includes(f));
        });
    }

    lotdetail_currentPage = 1;
    lotdetail_displayPage(1);
}

function lotdetail_updatePagination() {
    const total = lotdetail_filteredTxns.length;
    const totalPages = Math.ceil(total / LOTDETAIL_PAGE_SIZE);

    if (total === 0) {
        $("#pagingInfo").text("");
        $("#prevPage").prop("disabled", true);
        $("#nextPage").prop("disabled", true);
        return;
    }

    const startIndex = ((lotdetail_currentPage - 1) * LOTDETAIL_PAGE_SIZE) + 1;
    const endIndex = Math.min(lotdetail_currentPage * LOTDETAIL_PAGE_SIZE, total);

    $("#pagingInfo").text(`Showing ${startIndex}-${endIndex} of ${total}`);
    $("#prevPage").prop("disabled", lotdetail_currentPage === 1);
    $("#nextPage").prop("disabled", lotdetail_currentPage >= totalPages);
}

function lotdetail_changePage(direction) {
    const totalPages = Math.ceil(lotdetail_filteredTxns.length / LOTDETAIL_PAGE_SIZE);
    let newPage = lotdetail_currentPage;

    if (direction === -1 && lotdetail_currentPage > 1) newPage--;
    if (direction === 1 && lotdetail_currentPage < totalPages) newPage++;

    if (newPage !== lotdetail_currentPage) lotdetail_displayPage(newPage);
}

function lotdetail_displayPage(pageNum) {
    const startIndex = (pageNum - 1) * LOTDETAIL_PAGE_SIZE;
    const endIndex = startIndex + LOTDETAIL_PAGE_SIZE;
    const pageItems = lotdetail_filteredTxns.slice(startIndex, endIndex);

    $("#txnList").empty();

    if (pageItems.length === 0) {
        $("#txnList").append('<div class="text-center p-3">No transactions found</div>');
    } else {
        pageItems.forEach(t => $("#txnList").append(lotdetail_renderTxnRow(t)));
    }

    lotdetail_currentPage = pageNum;
    lotdetail_updatePagination();
}

function lotdetail_renderTxnRow(t) {
    const type = lotdetail_safeStr(t.transaction_type);
    const qtyNum = lotdetail_fmtQty(t.quantity);
    const uom = lotdetail_safeStr(t.uom_code);
    const by = lotdetail_safeStr(t.TransactionBy);
    const dt = lotdetail_safeStr(t.transaction_date);
    const ref = lotdetail_safeStr(t.DocRef);

    const qtyVal = parseFloat(t.quantity);
    const qtyBadgeClass = (!isNaN(qtyVal) && qtyVal < 0) ? "bg-danger" : "bg-success";
    const qtyText = `${qtyNum} ${uom}`.trim();

    // collapse id
    const cid = ("tx_" + (t.transaction_id || Math.random().toString(16).slice(2))).replace(/[^a-zA-Z0-9_-]/g, "_");

    return `
      <a class="list-group-item list-group-item-action flex-column align-items-start"
         data-bs-toggle="collapse"
         href="#${cid}"
         role="button"
         aria-expanded="false"
         aria-controls="${cid}">
        <div class="d-flex w-100 justify-content-between align-items-center">
            <div class="fw-bold">${type || "(Transaction)"}</div>
            <span class="badge ${qtyBadgeClass}">${qtyText || qtyNum}</span>
        </div>
        <div class="d-flex w-100 justify-content-between mt-1">
            <small class="text-muted">${dt || "-"}</small>
            <small class="text-muted">${ref || "-"}</small>
        </div>
      </a>

      <div class="collapse" id="${cid}">
        <div class="card card-body">
            <div class="row g-2">
                <div class="col-6"><small><b>By</b><br/>${by || "-"}</small></div>
                <div class="col-6"><small><b>UOM</b><br/>${uom || "-"}</small></div>
                <div class="col-12"><small><b>Reference</b><br/>${ref || "-"}</small></div>
            </div>
        </div>
      </div>
    `;
}

function lotdetail_computeAndShowCurrentStock() {
    let sum = 0;
    let uom = "";

    lotdetail_allTxns.forEach(t => {
        const n = parseFloat(t.quantity);
        if (!isNaN(n)) sum += n;
        if (!uom && t.uom_code) uom = String(t.uom_code);
    });

    lotdetail_currentStock = sum;

    lotdetail_uom = uom || lotdetail_uom;
    const txt = `${lotdetail_fmtQty(sum)} ${lotdetail_uom}`.trim();

    $("#ctxCurrentStock").text(txt || lotdetail_fmtQty(sum));

    // recompute value if rate already loaded
    lotdetail_updateValue();
}

function lotdetail_getApiUrlLotBarcode() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    // NOTE: this endpoint is under /omni/api (per your spec)
    return "https://" + license.serverroot + "/api/MobileSCMStockLotBarcode";
}

function lotdetail_apiGetLotBarcode(lotUid) {
    const auth = JSON.parse(sessionStorage.getItem("auth") || "null");
    if (!auth || !auth.UserID || !auth.Token) throw new Error("Missing auth session.");

    return $.ajax({
        type: "GET",
        url: lotdetail_getApiUrlLotBarcode(),
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "LOTUID": lotUid
        },
        timeout: 30000
    });
}

function lotdetail_guessMimeFromUrl(url) {
    const u = (url || "").toLowerCase();
    if (u.includes(".png")) return "image/png";
    if (u.includes(".jpg") || u.includes(".jpeg")) return "image/jpeg";
    if (u.includes(".gif")) return "image/gif";
    return "image/jpeg";
}

function lotdetail_getExtFromUrl(url) {
    try {
        const clean = (url || "").split("?")[0];
        const ext = clean.substring(clean.lastIndexOf(".") + 1).toLowerCase();
        if (ext && ext.length <= 5) return ext;
    } catch (e) {}
    return "jpg";
}

function lotdetail_fetchBlob(url) {
    // Prefer fetch; fallback to XHR for older webviews
    return new Promise((resolve, reject) => {
        if (window.fetch) {
            fetch(url, { cache: "no-store" })
                .then(r => {
                    if (!r.ok) throw new Error("HTTP " + r.status);
                    return r.blob();
                })
                .then(resolve)
                .catch(() => {
                    // XHR fallback
                    const xhr = new XMLHttpRequest();
                    xhr.open("GET", url, true);
                    xhr.responseType = "blob";
                    xhr.onload = function () {
                        if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
                        else reject(new Error("HTTP " + xhr.status));
                    };
                    xhr.onerror = () => reject(new Error("Network error"));
                    xhr.send();
                });
        } else {
            const xhr = new XMLHttpRequest();
            xhr.open("GET", url, true);
            xhr.responseType = "blob";
            xhr.onload = function () {
                if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response);
                else reject(new Error("HTTP " + xhr.status));
            };
            xhr.onerror = () => reject(new Error("Network error"));
            xhr.send();
        }
    });
}

function lotdetail_isCordova() {
    return !!(window.cordova && window.resolveLocalFileSystemURL && window.cordova.file);
}

function lotdetail_ensureDir(parentDirEntry, dirName) {
    return new Promise((resolve, reject) => {
        parentDirEntry.getDirectory(dirName, { create: true }, resolve, reject);
    });
}

async function lotdetail_getBarcodeDir() {
    // App-specific external directory is best on Android (no runtime permission, still share/openable)
    // Fallback to internal app dir.
    const baseUrl =
        (window.cordova && cordova.file && (cordova.file.externalDataDirectory || cordova.file.dataDirectory)) ||
        null;

    if (!baseUrl) throw new Error("File system directory not available.");

    const rootDir = await new Promise((resolve, reject) => {
        window.resolveLocalFileSystemURL(baseUrl, resolve, reject);
    });

    // Create: JobNext/LotBarcodes
    const jobNextDir = await lotdetail_ensureDir(rootDir, "JobNext");
    const barcodeDir = await lotdetail_ensureDir(jobNextDir, "LotBarcodes");
    return barcodeDir;
}

async function lotdetail_saveBlobToFile(blob, fileName) {
    const dirEntry = await lotdetail_getBarcodeDir();

    const fileEntry = await new Promise((resolve, reject) => {
        dirEntry.getFile(fileName, { create: true, exclusive: false }, resolve, reject);
    });

    await new Promise((resolve, reject) => {
        fileEntry.createWriter(writer => {
            writer.onwriteend = resolve;
            writer.onerror = reject;
            writer.write(blob);
        }, reject);
    });

    return fileEntry;
}

function lotdetail_openFileUrl(fileUrl, mimeType) {
    // If file opener plugin exists -> open/share via native apps (print available in many viewers)
    if (window.cordova && window.cordova.plugins && window.cordova.plugins.fileOpener2) {
        window.cordova.plugins.fileOpener2.open(
            fileUrl,
            mimeType || "image/jpeg",
            {
                error: function (e) { console.error("fileOpener2 error", e); },
                success: function () {}
            }
        );
        return;
    }

    // Fallback: open in system (works in many cases)
    window.open(fileUrl, "_system");
}


async function lotdetail_downloadBarcode() {
    if (!lotdetail_lotUid) {
        lotdetail_showError("LotUID is missing.");
        return;
    }

    try {
        lotdetail_setBusy(true);

        // 1) Call barcode API
        const resp = await lotdetail_apiGetLotBarcode(lotdetail_lotUid);

        if (!Array.isArray(resp) || resp.length === 0) {
            lotdetail_showError("Barcode not available for this Lot.");
            return;
        }

        const lot = resp[0];
        const imageUrl = lot.lot_bar_code_image_path;
        const codeType = lot.lot_bar_code_type || "";
        if (!imageUrl) {
            lotdetail_showError("Barcode image path not returned by API.");
            return;
        }

        // 2) If not running on device (Monaca preview), just open the URL
        if (!lotdetail_isCordova()) {
            window.open(imageUrl, "_blank");
            lotdetail_showSuccess("Opened barcode image (preview mode).");
            return;
        }

        // 3) Download image as blob
        const blob = await lotdetail_fetchBlob(imageUrl);

        // 4) Save to device storage (JobNext/LotBarcodes)
        const ext = lotdetail_getExtFromUrl(imageUrl);
        const fileName = `LotBarcode_${lotdetail_lotUid}.${ext}`;
        const mime = lotdetail_guessMimeFromUrl(imageUrl);

        const fileEntry = await lotdetail_saveBlobToFile(blob, fileName);

        // Cache last saved path for reuse
        sessionStorage.setItem("LastLotBarcodeFile", JSON.stringify({
            lot_uid: lotdetail_lotUid,
            lot_code: lot.lot_code || "",
            file_name: fileName,
            file_url: fileEntry.toURL(),
            mime: mime,
            barcode_type: codeType
        }));

        lotdetail_showSuccess(`Saved barcode (${codeType || "barcode"}): ${fileName}`);

        // 5) Open via native viewer (so user can print/share from viewer)
        lotdetail_openFileUrl(fileEntry.toURL(), mime);

    } catch (e) {
        console.error("Download barcode error:", e);
        lotdetail_showError("Failed to download/save barcode.");
    } finally {
        lotdetail_setBusy(false);
    }
}


async function lotdetail_load() {
    // LotUID from querystring or session
    const qLotUid = lotdetail_getQueryParam("lotuid") || lotdetail_getQueryParam("LotUID") || "";
    const selected = JSON.parse(sessionStorage.getItem("SelectedLot") || "null");

    lotdetail_lotUid = qLotUid || (selected && selected.lot_uid) || "";

    lotdetail_renderHeaderContext();
    const lotInfoPromise = lotdetail_loadLotInfo(); // load expiry/putaway/rate/ccy in parallel

    if (!lotdetail_lotUid) {
        $("#txnCountBadge").text("0");
        $("#txnList").empty().append('<div class="text-center p-3">Missing LotUID.</div>');
        lotdetail_updatePagination();
        return;
    }

    try {
        lotdetail_setBusy(true);

        const data = await lotdetail_apiGetTransactions(lotdetail_lotUid);

        if (!Array.isArray(data) || data.length === 0) {
            lotdetail_allTxns = [];
            lotdetail_filteredTxns = [];
            $("#txnCountBadge").text("0");
            $("#txnList").empty().append('<div class="text-center p-3">No transactions found</div>');
            $("#ctxCurrentStock").text(`0 ${lotdetail_uom}`.trim());
            lotdetail_updatePagination();
            return;
        }

        lotdetail_allTxns = data;
        $("#txnCountBadge").text(String(lotdetail_allTxns.length));

        lotdetail_computeAndShowCurrentStock();
        lotdetail_applyFilter();
        await lotInfoPromise;


    } catch (e) {
        console.error("lotdetail load error:", e);
        $("#txnCountBadge").text("0");
        $("#txnList").empty().append('<div class="text-center p-3">Failed to load transactions</div>');
        lotdetail_showError("Failed to load lot transactions.");
        lotdetail_updatePagination();
    } finally {
        lotdetail_setBusy(false);
    }
}

$(document).ready(function () {
    // filter
    $(document).off("input", "#searchTxnFilter").on("input", "#searchTxnFilter", function () {
        lotdetail_applyFilter();
    });

    // barcode download
    $(document).off("click", "#btnDownloadBarcode").on("click", "#btnDownloadBarcode", function (e) {
        e.preventDefault();
        e.stopPropagation();
        lotdetail_downloadBarcode();
    });

    lotdetail_load();
});
