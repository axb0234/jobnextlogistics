/* ============================================================
   lotsinlocation.js
   - Screen: lotsinlocation.html
   - Purpose: Show stock lots for a selected warehouse location.
   - Pattern: Copied from locationlist.js (same classes + UI behaviour)
   ============================================================ */

/* ------------------------------
   Page state (client-side paging)
   ------------------------------ */
var currentPage = 1;
var pageSize = 10;

var allLots = [];
var filteredLots = [];

/* ------------------------------
   Utilities (same pattern as locationlist.js)
   ------------------------------ */
function lots_setBusy(isBusy) {
    try {
        if (isBusy) $("#spinner").show();
        else $("#spinner").hide();
    } catch (e) { }
}

function lots_showToast(msg) {
    $("#ErrorMessage").text(msg || "Unknown Error.");
    try { new bootstrap.Toast($("#ErrorDialog")).show(); } catch (e) { }
}

function lots_esc(v) {
    return String(v == null ? "" : v)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

/* Query-string helper (kept local so we don't depend on utils.js) */
function lots_getQueryParam(name) {
    name = String(name || "").trim();
    var qs = (window.location && window.location.search) ? window.location.search.substring(1) : "";
    if (!qs) return "";
    var parts = qs.split("&");
    for (var i = 0; i < parts.length; i++) {
        var kv = parts[i].split("=");
        var k = decodeURIComponent(kv[0] || "");
        if (k === name) return decodeURIComponent(kv.slice(1).join("=") || "");
    }
    return "";
}

/* ------------------------------
   Render: Location header card
   ------------------------------ */
function lots_renderLocationInfo() {
    var locationId = lots_getQueryParam("location_id");
    var locationCode = lots_getQueryParam("location_code");
    var locationDesc = lots_getQueryParam("location_desc");
    var parentDesc = lots_getQueryParam("ParentLocationDesc");
    var jobCode = lots_getQueryParam("job_code");

    var $info = $("#lotsinlocationInfo");
    if (!$info.length) return;

    var parentLine = parentDesc ? ('<div class="font-12 opacity-70">Parent: ' + lots_esc(parentDesc) + '</div>') : "";

    var html =
        '<div class="list-group-item">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<div>' +
                    '<div class="font-14 font-700">' + lots_esc(jobCode) + '</div>' +
                    '<div class="font-12 opacity-70">Location: ' + lots_esc(locationCode) + '</div>' +
                    '<div class="font-12">' + lots_esc(locationDesc) + '</div>' +
                    parentLine +
                '</div>' +
                '<div class="text-end">' +
                    '<div class="font-12 opacity-70">ID</div>' +
                    '<div class="font-14 font-700">' + lots_esc(locationId) + '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    $info.empty().append(html);
}

/* ------------------------------
   Render: Lots list (list-group)
   ------------------------------ */
function lots_renderLotsList() {
    var $list = $("#lotsInLocationList");
    if (!$list.length) return;

    $list.empty();

    // badge count (like locationlist)
    $("#lotsinlocationCount").text(String(filteredLots.length || 0));

    if (!filteredLots.length) {
        $list.append('<div class="list-group-item"><div class="font-12 opacity-70">No lots found.</div></div>');
        $("#prevPage").prop("disabled", true);
        $("#nextPage").prop("disabled", true);
        return;
    }

    // paging slice
    var totalPages = Math.max(1, Math.ceil(filteredLots.length / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    var startIdx = (currentPage - 1) * pageSize;
    var pageItems = filteredLots.slice(startIdx, startIdx + pageSize);

    pageItems.forEach(function (x) {
        var lotCode = x.lot_code || x.lotCode || "";
        var matCode = x.material_code || x.materialCode || "";
        var matDesc = x.material_description || x.materialDesc || "";
        var qty = x.StockQTY || x.stockQty || x.qty || "";
        var uom = x.UOM || x.uom || x.uomCode || "";

        var receivedOn = x.ReceivedOn || x.receivedOn || "";
        var expiryDate = x.ExpiryDate || x.expiryDate || "";
        var lastTxn = x.LastTransaction || x.lastTransaction || "";

        // Dates: show only if present, keep layout consistent.
        var dateLines = '';
        if (receivedOn) dateLines += '<div class="font-11 opacity-70">Received: ' + lots_esc(receivedOn) + '</div>';
        if (expiryDate) dateLines += '<div class="font-11 opacity-70">Expiry: ' + lots_esc(expiryDate) + '</div>';
        if (lastTxn) dateLines += '<div class="font-11 opacity-70">Last Txn: ' + lots_esc(lastTxn) + '</div>';

        var row =
            '<div class="list-group-item">' +
                '<div class="d-flex w-100 justify-content-between">' +
                    '<div>' +
                        '<div class="font-14 font-700">' + lots_esc(lotCode) + '</div>' +
                        '<div class="font-12 opacity-70">' + lots_esc(matCode) + '</div>' +
                        '<div class="font-12">' + lots_esc(matDesc) + '</div>' +
                    '</div>' +
                    '<div class="text-end">' +
                        '<div class="font-12">' + lots_esc(uom) + '</div>' +
                        '<div class="font-14 font-700">' + lots_esc(qty) + '</div>' +
                    '</div>' +
                '</div>' +
                (dateLines ? ('<div class="mt-2">' + dateLines + '</div>') : '') +
            '</div>';

        $list.append(row);
    });

    // Enable/disable paging buttons
    $("#prevPage").prop("disabled", currentPage <= 1);
    $("#nextPage").prop("disabled", currentPage >= totalPages);
}

/* ------------------------------
   Search/filter (Lot Code + Material Code/Desc)
   ------------------------------ */
function searchLotsInLocation() {
    var term = ($("#searchLotsInLocation").val() || "").toString().trim().toUpperCase();

    if (!term) {
        filteredLots = allLots.slice(0);
    } else {
        filteredLots = allLots.filter(function (x) {
            var lotCode = ((x.lot_code || x.lotCode || "") + "").toUpperCase();
            var matCode = ((x.material_code || x.materialCode || "") + "").toUpperCase();
            var matDesc = ((x.material_description || x.materialDesc || "") + "").toUpperCase();
            return (lotCode.indexOf(term) >= 0) || (matCode.indexOf(term) >= 0) || (matDesc.indexOf(term) >= 0);
        });
    }

    currentPage = 1;
    lots_renderLotsList();
}

/* ------------------------------
   Paging controls (same signature as locationlist)
   ------------------------------ */
function changePage(direction) {
    var totalPages = Math.max(1, Math.ceil((filteredLots.length || 0) / pageSize));
    currentPage += direction;

    if (currentPage < 1) currentPage = 1;
    if (currentPage > totalPages) currentPage = totalPages;

    lots_renderLotsList();
}

/* ------------------------------
   Scan lot barcode -> put in search + filter
   ------------------------------ */
async function lots_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            lots_showToast("QR scanner not available.");
            return;
        }

        // For lots, the barcode value is the lot code (Code 93 text)
        var scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        var code = (scannedText || "").trim();
        if (!code) return;

        $("#searchLotsInLocation").val(code);
        searchLotsInLocation();

    } catch (e) {
        var msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) lots_showToast(msg);
    }
}

/* ------------------------------
   Load lots from API (MobileSCMGetStockLotsInLocation)
   ------------------------------ */
function lots_loadLots() {
    var auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
    var license = JSON.parse(sessionStorage.getItem("license") || "{}");

    var locationId = lots_getQueryParam("location_id");
    if (!locationId) {
        lots_showToast("Location not provided.");
        return;
    }

    if (!auth || !auth.UserID || !auth.Token || !license || !license.serverroot) {
        lots_showToast("Session not available. Please login again.");
        return;
    }

    lots_setBusy(true);

    var url = "https://" + license.serverroot + "/api/MobileSCMGetStockLotsInLocation";

    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token, "LocationID": locationId }
    }).done(function (resp) {
        // Handle PlantAnApp wrapper styles: array, object, or {Result:"[...]"}
        var data = resp;

        if (data && typeof data.Result === "string" && data.Result) {
            try { data = JSON.parse(data.Result); } catch (e) { }
        }

        if (!Array.isArray(data)) {
            // Sometimes API returns {Result:{...}}; normalize to []
            data = [];
        }

        allLots = data.slice(0);
        filteredLots = allLots.slice(0);
        currentPage = 1;

        lots_renderLotsList();
    }).fail(function (xhr) {
        var msg = "Error loading lots.";
        try {
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (rr && typeof rr.Result === "string" && rr.Result) {
                    try { rr = JSON.parse(rr.Result); } catch (e) { }
                }
                if (Array.isArray(rr) && rr.length) rr = rr[0];
                msg = rr.message || rr.Message || msg;
            }
        } catch (e) { }
        lots_showToast(msg);
    }).always(function () {
        lots_setBusy(false);
    });
}

/* ------------------------------
   Wire events (JQM-safe)
   ------------------------------ */
$(document).on("pageshow", function () {
    // Render the header card content from query string every time
    lots_renderLocationInfo();

    // Load lots from server
    lots_loadLots();
});

// Scan button (jQuery Mobile safe)
$(document).off("vclick", "#btnScanLotInLocation").on("vclick", "#btnScanLotInLocation", function (e) {
    e.preventDefault();
    e.stopPropagation();
    lots_scanToSearch();
    return false;
});
