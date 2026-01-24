/*
  File: lotwisebreakup.js
  Purpose:
    - Shows lots that make up the stock position for a specific Material+Job.
    - API: GET /api/SCMGetStockLotWise?mid=<materialId>&jid=<jobId>
    - UI changes:
        * Hide Lot ID / Lot UID
        * Show stock in each lot with UOM
        * Show total stock (sum of lots) with UOM in header
*/

let lotwise_allLots = [];
let lotwise_filteredLots = [];
let lotwise_currentPage = 1;
const LOTWISE_PAGE_SIZE = 10;

let lotwise_uom = "";
let lotwise_ctxClosingStock = "";

function lotwise_getQueryParam(name) {
    try {
        const p = new URLSearchParams(window.location.search);
        return p.get(name);
    } catch (e) {
        return null;
    }
}

function lotwise_getApiUrl() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/SCMGetStockLotWise";
}

function lotwise_showError(msg) {
    $("#ErrorMessage").text(msg || "Unknown error.");
    new bootstrap.Toast($("#ErrorDialog")).show();
}

function lotwise_setBusy(isBusy) {
    if (isBusy) $("body").addClass("busy");
    else $("body").removeClass("busy");
}

function lotwise_safeStr(x) {
    if (x === null || x === undefined) return "";
    return String(x);
}

function lotwise_fmtQty(v) {
    const n = parseFloat(v);
    if (isNaN(n)) return lotwise_safeStr(v);
    // trim trailing zeros but keep up to 3 decimals when needed
    const s = (Math.abs(n - Math.round(n)) < 1e-9) ? String(Math.round(n)) : n.toFixed(3);
    return s.replace(/\.?0+$/, "");
}

function lotwise_apiGetLots(mid, jid) {
    const url = lotwise_getApiUrl();
    const data = { mid: mid, jid: jid };

    // Optional: include auth if server accepts/ignores
    const auth = JSON.parse(sessionStorage.getItem("auth") || "null");
    if (auth && auth.UserID && auth.Token) {
        data.UserID = auth.UserID;
        data.Token = auth.Token;
    }

    return $.ajax({
        type: "GET",
        url: url,
        data: data,
        timeout: 30000
    });
}

function lotwise_renderContext(mid, jid) {
    const ctx = JSON.parse(sessionStorage.getItem("LotWiseContext") || "null");

    if (ctx) {
        $("#ctxMaterial").html(ctx.item || ("Material ID: " + mid));
        $("#ctxJob").html(ctx.jobDesc || ("Job ID: " + jid));

        lotwise_uom = lotwise_safeStr(ctx.uom || "");
        lotwise_ctxClosingStock = lotwise_safeStr(ctx.closingStock || "");

        // Show something immediately if we have closing stock from lotlist
        if (lotwise_ctxClosingStock) {
            const t = `${lotwise_fmtQty(lotwise_ctxClosingStock)} ${lotwise_uom}`.trim();
            $("#ctxTotalStock").text(t || " ");
            $("#ctxTotalHint").text("Closing Stock");
        } else {
            $("#ctxTotalStock").text(" ");
            $("#ctxTotalHint").text("Total Stock");
        }
    } else {
        $("#ctxMaterial").text("Material ID: " + mid);
        $("#ctxJob").text("Job ID: " + jid);
        lotwise_uom = "";
        lotwise_ctxClosingStock = "";
        $("#ctxTotalStock").text(" ");
        $("#ctxTotalHint").text("Total Stock");
    }
}

function lotwise_setTotalFromLots() {
    let sum = 0;
    lotwise_allLots.forEach(x => {
        const n = parseFloat(x.InStock);
        if (!isNaN(n)) sum += n;
    });

    const totalText = `${lotwise_fmtQty(sum)} ${lotwise_uom}`.trim();
    $("#ctxTotalStock").text(totalText || lotwise_fmtQty(sum));
    $("#ctxTotalHint").text("Total Stock");
}

function lotwise_applyFilter() {
    const f = ($("#searchLotFilter").val() || "").trim().toLowerCase();

    if (!f) {
        lotwise_filteredLots = lotwise_allLots.slice();
    } else {
        lotwise_filteredLots = lotwise_allLots.filter(x => {
            const code = (x.lot_code || "").toString().toLowerCase();
            return code.indexOf(f) >= 0;
        });
    }

    lotwise_currentPage = 1;
    lotwise_displayPage(1);
}

function lotwise_updatePagination() {
    const total = lotwise_filteredLots.length;
    const totalPages = Math.ceil(total / LOTWISE_PAGE_SIZE);

    if (total === 0) {
        $("#pagingInfo").text("");
        $("#prevPage").prop("disabled", true);
        $("#nextPage").prop("disabled", true);
        return;
    }

    const startIndex = ((lotwise_currentPage - 1) * LOTWISE_PAGE_SIZE) + 1;
    const endIndex = Math.min(lotwise_currentPage * LOTWISE_PAGE_SIZE, total);

    $("#pagingInfo").text(`Showing ${startIndex}-${endIndex} of ${total}`);
    $("#prevPage").prop("disabled", lotwise_currentPage === 1);
    $("#nextPage").prop("disabled", lotwise_currentPage >= totalPages);
}

function lotwise_changePage(direction) {
    const totalPages = Math.ceil(lotwise_filteredLots.length / LOTWISE_PAGE_SIZE);
    let newPage = lotwise_currentPage;

    if (direction === -1 && lotwise_currentPage > 1) newPage--;
    if (direction === 1 && lotwise_currentPage < totalPages) newPage++;

    if (newPage !== lotwise_currentPage) lotwise_displayPage(newPage);
}

function lotwise_displayPage(pageNum) {
    const startIndex = (pageNum - 1) * LOTWISE_PAGE_SIZE;
    const endIndex = startIndex + LOTWISE_PAGE_SIZE;
    const pageItems = lotwise_filteredLots.slice(startIndex, endIndex);

    $("#lotBreakupList").empty();

    if (pageItems.length === 0) {
        $("#lotBreakupList").append('<div class="text-center p-3">No lots found</div>');
    } else {
        pageItems.forEach(l => $("#lotBreakupList").append(lotwise_renderLotRow(l)));
    }

    lotwise_currentPage = pageNum;
    lotwise_updatePagination();
}

function lotwise_renderLotRow(l) {
    const lotCode = lotwise_safeStr(l.lot_code);
    const inStockNum = lotwise_fmtQty(l.InStock);
    const lotDate = lotwise_safeStr(l.LotDate);
    const exp = lotwise_safeStr(l.ExpiryDate);
    const loc = lotwise_safeStr(l.PutawayLocation);
    const rate = lotwise_safeStr(l.StockRate);

    const expText = exp ? exp : "-";
    const locText = loc ? loc : "-";
    const rateText = rate ? rate : "-";
    const stockText = `${inStockNum} ${lotwise_uom}`.trim();

    const lotUid = lotwise_safeStr(l.lot_uid);
    const lotId = lotwise_safeStr(l.lot_id);
    const cid = ("lot_" + (lotId || lotUid || lotCode)).replace(/[^a-zA-Z0-9_-]/g, "_");

    return `
      <a class="list-group-item list-group-item-action flex-column align-items-start"
         data-bs-toggle="collapse"
         href="#${cid}"
         role="button"
         aria-expanded="false"
         aria-controls="${cid}">
        <div class="d-flex w-100 justify-content-between align-items-center">
            <div class="fw-bold">${lotCode || "(No Lot Code)"}</div>
            <span class="badge bg-success">${stockText || inStockNum}</span>
        </div>
        <div class="d-flex w-100 justify-content-between mt-1">
            <small class="text-muted"><b>Lot Date:</b> ${lotDate || "-"}</small>
            <small class="text-muted"><b>Expiry:</b> ${expText}</small>
        </div>
      </a>

      <div class="collapse" id="${cid}">
        <div class="card card-body">

            <div class="row g-2">
                <div class="col-6"><small><b>Stock in Lot</b><br/>${stockText || "-"}</small></div>
                <div class="col-6"><small><b>Rate</b><br/>${rateText}</small></div>
                <div class="col-12"><small><b>Putaway</b><br/>${locText}</small></div>
            </div>

            <div class="mt-3">
                <button type="button"
                        data-role="none"
                        data-enhance="false"
                        class="btn btn-primary btn-sm font-800 shadow-s bg-blue-light w-100 d-flex align-items-center justify-content-center gap-2"
                        onclick="return lotwise_openLotDetail('${lotUid}', '${lotId}', '${encodeURIComponent(lotCode)}');">
                    <span>Open Lot</span>
                    <i class="fa fa-arrow-right" style="font-size:18px; line-height:1;"></i>
                </button>
            </div>
        </div>
      </div>
    `;
}

function lotwise_openLotDetail(lotUid, lotId, lotCodeEnc) {
    const lotCode = decodeURIComponent(lotCodeEnc || "");
    sessionStorage.setItem("SelectedLot", JSON.stringify({
        lot_uid: lotUid || null,
        lot_id: lotId || null,
        lot_code: lotCode || null
    }));

    window.location.href =
        "lotdetail.html?lotuid=" + encodeURIComponent(lotUid || "") +
        "&lotid=" + encodeURIComponent(lotId || "");

    return false;
}

async function lotwise_load() {
    const mid = lotwise_getQueryParam("mid");
    const jid = lotwise_getQueryParam("jid");

    if (!mid || !jid) {
        $("#lotCountBadge").text("0");
        $("#lotBreakupList").empty().append('<div class="text-center p-3">Missing material/job context.</div>');
        lotwise_updatePagination();
        return;
    }

    lotwise_renderContext(mid, jid);

    try {
        lotwise_setBusy(true);
        const data = await lotwise_apiGetLots(mid, jid);

        if (!Array.isArray(data) || data.length === 0) {
            lotwise_allLots = [];
            lotwise_filteredLots = [];
            $("#lotCountBadge").text("0");
            $("#lotBreakupList").empty().append('<div class="text-center p-3">No lots found</div>');
            lotwise_updatePagination();
            return;
        }

        lotwise_allLots = data;

        // If UOM wasn't passed from context, keep empty (API does not provide it)
        $("#lotCountBadge").text(String(lotwise_allLots.length));

        // Compute total from lots and show in header
        lotwise_setTotalFromLots();

        lotwise_applyFilter();

    } catch (e) {
        console.error("Lotwise load error:", e);
        $("#lotCountBadge").text("0");
        $("#lotBreakupList").empty().append('<div class="text-center p-3">Failed to load lots</div>');
        lotwise_showError("Failed to load lot breakup.");
        lotwise_updatePagination();
    } finally {
        lotwise_setBusy(false);
    }
}

$(document).ready(function () {
    $(document).off("input", "#searchLotFilter").on("input", "#searchLotFilter", function () {
        lotwise_applyFilter();
    });

    lotwise_load();
});
