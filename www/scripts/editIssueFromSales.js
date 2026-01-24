/* =============================================================================
   PATCH (JobNext) : editIssueFromSales.js
   Purpose:
     Make Edit Issue From Sales follow the SAME pattern as the “Add/Fill Issue
     From Sales” flow:
       1) Scan Lot barcode (qr.js) -> filter preloaded lots + validate item state
       2) Show items already in Issue Note + Delete (MobileSCMDeleteIssueDetail)
       3) Next Steps block wiring (issuelist.js landing_approveIssue)
       4) Show lots ONLY after selecting item OR scanning
   Notes:
     - jQuery Mobile safe bindings use vclick + delegated handlers
     - Uses same APIs already in your app
============================================================================= */

document.addEventListener("deviceready", function () {
    // Cordova ready
}, false);

// ------------------------------
// Globals (page scope)
// ------------------------------
window.__editSales_issueuid = null;
window.__editSales_issueCode = null;
window.__editSales_issueId = null;
window.__editSales_selectedSalesDetailId = null; // last selected sales order detail

// ------------------------------
// Small helpers
// ------------------------------
function editSales_s(v) { return (v === null || v === undefined) ? "" : String(v); }

function editSales_safeParseInt(v) {
    var n = parseInt(v, 10);
    return isNaN(n) ? 0 : n;
}

function editSales_safeParseFloat(v) {
    var n = parseFloat(v);
    return isNaN(n) ? 0 : n;
}

function editSales_pick(obj, keys) {
    if (!obj) return "";
    for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") return obj[k];
    }
    return "";
}

function editSales_esc(s) {
    s = editSales_s(s);
    return s.replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
}

function editSales_getAuth() {
    return JSON.parse(sessionStorage.getItem("auth") || "{}");
}

function editSales_getLicense() {
    return JSON.parse(sessionStorage.getItem("license") || "{}");
}

function editSales_apiUrl(apiName) {
    var license = editSales_getLicense();
    return "https://" + license.serverroot + "/api/" + apiName;
}

function editSales_showToast(msg) {
    msg = editSales_s(msg) || "Unknown Error.";
    if ($("#ErrorMessage").length) {
        $("#ErrorMessage").text(msg);
        new bootstrap.Toast($("#ErrorDialog")).show();
    } else if ($("#ErrorMessage1").length) {
        $("#ErrorMessage1").text(msg);
        new bootstrap.Toast($("#ErrorDialog")).show();
    } else {
        alert(msg);
    }
}

function editSales_setCounts(issueCount, lotCount) {
    if ($("#issueitemsCount").length) $("#issueitemsCount").text(editSales_s(issueCount));
    if ($("#lotitemlistCount").length) $("#lotitemlistCount").text(editSales_s(lotCount));
    if ($("#stocklistsalesCount").length) $("#stocklistsalesCount").text(editSales_s(issueCount)); // safe no-op if absent
}

// ------------------------------
// Init
// ------------------------------
$(document).ready(function () {
    // PATCH: derive IssueUID from URL
    var urlParams = new URLSearchParams(window.location.search || "");
    window.__editSales_issueuid = urlParams.get("issueuid");

    // PATCH: render top header blocks (SalesInfo + Issue header) from session
    editSales_renderSalesInfoHeaderFromSession();
    editSales_renderIssueHeaderFromSession();

    // PATCH: wire JQM-safe handlers
    editSales_bindHandlers();

    // PATCH: load everything from APIs (no stale session mapping)
    editSales_loadAllFromServer();
});

// ------------------------------
// Event wiring (JQM safe)
// ------------------------------
function editSales_bindHandlers() {

    // Scan Lot (Code93 barcode text)
    $(document).off("vclick", "#btnScanLotSearchSalesEdit").on("vclick", "#btnScanLotSearchSalesEdit", function (e) {
        e.preventDefault();
        e.stopPropagation();
        editSales_scanLotToSearch();
        return false;
    });

    // Next Steps buttons
    $(document).off("vclick", "#btnBackToIssueList").on("vclick", "#btnBackToIssueList", function (e) {
        e.preventDefault();
        window.location.href = "issuelist.html";
        return false;
    });

    $(document).off("vclick", "#btnRequestIssueApproval").on("vclick", "#btnRequestIssueApproval", function (e) {
        e.preventDefault();

        if (!window.__editSales_issueCode || !window.__editSales_issueId) {
            editSales_renderIssueHeaderFromSession(); // try again
        }

        if (!window.__editSales_issueCode || !window.__editSales_issueId) {
            editSales_showToast("Issue details missing (IssueCode/IssueID).");
            return false;
        }

        if (typeof window.landing_approveIssue !== "function") {
            editSales_showToast("Approval function not loaded (issuelist.js).");
            return false;
        }

        window.landing_approveIssue(window.__editSales_issueCode, window.__editSales_issueId);
        return false;
    });

    // Keyup search (filters items + currently shown lots)
    $(document).off("keyup", "#searchMaterialForIssue").on("keyup", "#searchMaterialForIssue", function () {
        editSales_searchMaterialForIssue();
    });
}

// ------------------------------
// API Load (always refresh from server)
// ------------------------------
function editSales_loadAllFromServer() {
    var issueuid = window.__editSales_issueuid;
    if (!issueuid) {
        editSales_showToast("Missing IssueUID in URL.");
        return;
    }

    var auth = editSales_getAuth();
    var license = editSales_getLicense();
    if (!auth.UserID || !auth.Token || !license.serverroot) {
        editSales_showToast("Session not available. Please login again.");
        return;
    }

    $('body').addClass('busy');

    // (A) Issue Details (items already picked) + delete
    var p1 = $.ajax({
        type: "GET",
        url: editSales_apiUrl("MobileProjectsGetIssueDetails"),
        data: { "UserID": auth.UserID, "Token": auth.Token, "IssueUID": issueuid }
    }).done(function (data) {
        sessionStorage.setItem("SalesIssueDetailsForEdit", JSON.stringify(data || []));
        editSales_renderIssueDetails(data || []);
    }).fail(function () {
        editSales_showToast("Error loading Issue details.");
        editSales_renderIssueDetails([]);
    });

    // (B) Sales items for this Issue (shows InThisIssue/BalanceRemaining etc)
    var p2 = $.ajax({
        type: "GET",
        url: editSales_apiUrl("MobileProjectsGetSalesItemForIssue"),
        data: { "UserID": auth.UserID, "Token": auth.Token, "IssueUID": issueuid }
    }).done(function (data) {
        sessionStorage.setItem("SalesItemsForEdit", JSON.stringify(data || []));
        editSales_renderSalesItems(data || []);
    }).fail(function () {
        editSales_showToast("Error loading Sales items.");
        editSales_renderSalesItems([]);
    });

    // (C) Stock lots for Sales Order (preload -> scan/filter/selection)
    var salesOrderId = editSales_getSalesOrderIdFromSession();
    var payload = { "UserID": auth.UserID, "Token": auth.Token };
    if (salesOrderId) payload.SalesOrderID = salesOrderId;
    payload.IssueUID = issueuid; // safe extra (ignored if API doesn’t need it)

    var p3 = $.ajax({
        type: "GET",
        url: editSales_apiUrl("MobileProjectsGetStockItemsForSalesOrder"),
        data: payload
    }).done(function (data) {
        sessionStorage.setItem("StockListForIssueToSales", JSON.stringify(data || []));
        // PATCH: DO NOT render lots initially (only after Select / Scan)
        $("#LotItemsFromSalesForIssueDet").empty();
        editSales_setCounts(
            (JSON.parse(sessionStorage.getItem("SalesIssueDetailsForEdit") || "[]") || []).length,
            0
        );
    }).fail(function () {
        // If this API is not present in some tenants, keep scan logic safe
        sessionStorage.setItem("StockListForIssueToSales", JSON.stringify([]));
        $("#LotItemsFromSalesForIssueDet").empty();
        editSales_setCounts(
            (JSON.parse(sessionStorage.getItem("SalesIssueDetailsForEdit") || "[]") || []).length,
            0
        );
    });

    $.when(p1, p2, p3).always(function () {
        $('body').removeClass('busy');
    });
}

// ------------------------------
// Header rendering (from session)
// ------------------------------
function editSales_renderSalesInfoHeaderFromSession() {
    var salesInfo = [];
    try {
        salesInfo = JSON.parse(sessionStorage.getItem("SalesInfoForEdit") || sessionStorage.getItem("SalesInfo") || "[]");
    } catch (e) { salesInfo = []; }

    if (!Array.isArray(salesInfo)) salesInfo = [salesInfo];

    if ($("#SalesInfoForEdit").length) {
        $("#SalesInfoForEdit").empty();
        salesInfo.forEach(function (k) {
            $("#SalesInfoForEdit").append(editSales_convertSalesInfoToList(k));
        });
    }
}

function editSales_renderIssueHeaderFromSession() {
    var hdr = [];
    try {
        hdr = JSON.parse(sessionStorage.getItem("StockIssueForSalesForEdit") || sessionStorage.getItem("StockIssueForSales") || "[]");
    } catch (e) { hdr = []; }

    if (!Array.isArray(hdr)) hdr = [hdr];

    // capture IssueCode + IssueID for Next Steps approval
    if (hdr.length) {
        var h = hdr[0];
        window.__editSales_issueCode = editSales_s(editSales_pick(h, ["IssueCode", "issue_code", "Code"])).trim();
        window.__editSales_issueId = editSales_safeParseInt(editSales_pick(h, ["IssueID", "issue_id", "IssueId"]));
    }

    if ($("#StockIssueForSalesForEdit").length) {
        $("#StockIssueForSalesForEdit").empty();
        hdr.forEach(function (k) {
            $("#StockIssueForSalesForEdit").append(editSales_convertStockIssueHeader(k));
        });
    }
}

function editSales_getSalesOrderIdFromSession() {
    var salesInfo = [];
    try {
        salesInfo = JSON.parse(sessionStorage.getItem("SalesInfoForEdit") || sessionStorage.getItem("SalesInfo") || "[]");
    } catch (e) { salesInfo = []; }

    var first = Array.isArray(salesInfo) ? (salesInfo[0] || {}) : salesInfo;
    var sid = editSales_pick(first, ["sales_order_id", "SalesOrderID", "salesOrderId"]);
    return editSales_s(sid).trim();
}

// ------------------------------
// Render: Issue Details (picked lines) + delete
// ------------------------------
function editSales_renderIssueDetails(details) {
    if (!Array.isArray(details)) details = [];

    var $c = $("#SalesIssueDetailsForEdit");
    if (!$c.length) return;

    $c.empty();

    details.forEach(function (d) {
        var issueDetailId = editSales_pick(d, ["issue_detail_id", "IssueDetailID", "issueDetailId"]);
        var lotCode = editSales_pick(d, ["lot_code", "LotCode", "lotCode"]);
        var matCode = editSales_pick(d, ["material_code", "MaterialCode", "materialCode"]);
        var matDesc = editSales_pick(d, ["material_description", "MaterialDescription", "materialDesc"]);
        var uom = editSales_pick(d, ["uom_code", "UOM", "uomCode"]);
        var qty = editSales_pick(d, ["quantity", "Quantity", "qty"]);

        var row =
            '<div class="list-group-item">' +
              '<div class="d-flex w-100 justify-content-between">' +
                '<div>' +
                  '<div class="font-14 font-700">' + editSales_esc(matCode) + '</div>' +
                  '<div class="font-12 opacity-70">' + editSales_esc(matDesc) + '</div>' +
                  '<div class="font-11 mt-1"><span class="badge bg-secondary">' + editSales_esc(lotCode) + '</span></div>' +
                '</div>' +
                '<div class="text-end">' +
                  '<div class="font-12">' + editSales_esc(uom) + '</div>' +
                  '<div class="font-14 font-700">' + editSales_esc(qty) + '</div>' +
                '</div>' +
              '</div>' +
              '<div class="mt-2">' +
               '<a href="#" data-role="none" data-enhance="false" ' +
                'class="btn btn-xxs rounded-s font-900 shadow-s border-red-dark bg-red-dark w-100" ' +
                'onclick="editSales_deleteIssueDetail(' + editSales_safeParseInt(issueDetailId) + '); return false;">' +
                'DELETE' +
                '</a>'

              '</div>' +
            '</div>';

        $c.append(row);
    });

    editSales_setCounts(details.length, ($("#LotItemsFromSalesForIssueDet .list-group-item").length || 0));
}

// DELETE issue detail (exact same API you used elsewhere)
function editSales_deleteIssueDetail(issueDetailId) {
    var auth = editSales_getAuth();
    var license = editSales_getLicense();
    if (!auth.UserID || !auth.Token || !license.serverroot) {
        editSales_showToast("Session not available. Please login again.");
        return false;
    }

    $('body').addClass('busy');

    $.ajax({
        type: "POST",
        url: editSales_apiUrl("MobileSCMDeleteIssueDetail"),
        data: { "UserID": auth.UserID, "Token": auth.Token, "IssueDetailID": String(issueDetailId) }
    }).done(function () {
        // PATCH: reload from server so session never goes stale
        window.__editSales_selectedSalesDetailId = null;
        $("#LotItemsFromSalesForIssueDet").empty();
        editSales_loadAllFromServer();
    }).fail(function (xhr) {
        var msg = "Unknown Error deleting issue line.";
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
        editSales_showToast(msg);
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}

// ------------------------------
// Render: Sales items list (with state + Select Lots)
// ------------------------------
function editSales_renderSalesItems(items) {
    if (!Array.isArray(items)) items = [];

    var $c = $("#SalesItemsForEdit");
    if (!$c.length) return;

    $c.empty();

    items.forEach(function (it) {
        $c.append(editSales_convertSalesItemRow(it));
    });
}

function editSales_convertSalesItemRow(app) {
    var detailId = editSales_pick(app, ["sales_order_detail_id", "SalesOrderDetailID", "salesOrderDetailId"]);
    var matCode = editSales_pick(app, ["material_code", "MaterialCode", "materialCode"]);
    var matDesc = editSales_pick(app, ["material_description", "MaterialDescription", "materialDesc"]);
    var uom = editSales_pick(app, ["uom_code", "UOM", "uomCode"]);

    var orderQty = editSales_pick(app, ["SalesOrderQty", "qty", "orderQty"]);
    var bal = editSales_safeParseFloat(editSales_pick(app, ["BalanceRemaining", "balanceRemaining", "BalanceQty"]));
    var inThisIssue = editSales_safeParseInt(editSales_pick(app, ["InThisIssue", "inThisIssue"]));
    var pickedInThis = editSales_pick(app, ["PickedInThisIssued", "pickedInThisIssued"]);

    // State badge rules (as per your intent)
    var stateText = "AVAILABLE";
    var stateClass = "bg-danger";
    if (bal <= 0) { stateText = "ISSUED"; stateClass = "bg-warning text-dark"; }
    else if (inThisIssue === 1) { stateText = "PICKED"; stateClass = "bg-success"; }

    var showSelectLots = !(bal <= 0 || inThisIssue === 1);

    var pickedLine = "";
    if (editSales_s(pickedInThis).trim() !== "" && editSales_safeParseFloat(pickedInThis) !== 0) {
        pickedLine = '<div class="font-12 mt-1"><span class="color-blue-dark">Picked in this Issue:</span> ' + editSales_esc(pickedInThis) + '</div>';
    }

    var btn = "";
    if (showSelectLots) {
        btn =
            '<div class="mt-2">' +
              '<a href="#" class="btn btn-xxs rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light w-100" ' +
                 'onclick="editSales_selectLotsForSalesItem(' + editSales_safeParseInt(detailId) + ','+orderQty+'); return false;">' +
                 'SELECT AVAILABLE LOTS</a>' +
            '</div>';
    }

    var row =
        '<div class="list-group-item">' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<div>' +
              '<div class="font-14 font-700">' + editSales_esc(matCode) + '</div>' +
              '<div class="font-12 opacity-70">' + editSales_esc(matDesc) + '</div>' +
            '</div>' +
            '<div class="text-end">' +
              '<div class="font-12">' + editSales_esc(uom) + '</div>' +
              '<div><span class="badge ' + stateClass + '">' + stateText + '</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="d-flex w-100 justify-content-between mt-1">' +
            '<div class="font-12">Order Qty: <span class="font-700">' + editSales_esc(orderQty) + '</span></div>' +
            '<div class="font-12">Balance: <span class="font-700">' + editSales_esc(bal) + '</span></div>' +
          '</div>' +
          pickedLine +
          btn +
        '</div>';

    return row;
}

// ------------------------------
// Lots: show only after selecting item OR scanning
// ------------------------------
function editSales_selectLotsForSalesItem(salesOrderDetailId,orderQty) {
    window.__editSales_selectedSalesDetailId = salesOrderDetailId;

    // Filter lots from preloaded session list by lastTransactionId == salesOrderDetailId
    editSales_renderLotsForSalesDetail(salesOrderDetailId, orderQty);

    // scroll to lots area
    var el = document.getElementById("LotItemsFromSalesForIssueDet");
    if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function editSales_renderLotsForSalesDetail(salesOrderDetailId,orderQty, optionalSearchTermUpper) {
    var lots = [];
    try { lots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]"); } catch (e) { lots = []; }
    if (!Array.isArray(lots)) lots = [];

    var sid = editSales_s(salesOrderDetailId).trim();
    var filtered = lots.filter(function (l) {
        var lastId = editSales_s(editSales_pick(l, ["lastTransactionId", "LastTransactionId", "last_transaction_id"])).trim();
        return lastId === sid;
    });

    // optional extra filter by search text (lot/material)
    var term = editSales_s(optionalSearchTermUpper).trim();
    if (term) {
        filtered = filtered.filter(function (l) {
            var lotCode = editSales_s(editSales_pick(l, ["lotCode", "lot_code"])).toUpperCase();
            var matCode = editSales_s(editSales_pick(l, ["materialCode", "material_code"])).toUpperCase();
            var matDesc = editSales_s(editSales_pick(l, ["materialDesc", "material_desc"])).toUpperCase();
            return (lotCode.indexOf(term) >= 0 || matCode.indexOf(term) >= 0 || matDesc.indexOf(term) >= 0);
        });
    }

    var $c = $("#LotItemsFromSalesForIssueDet");
    if (!$c.length) return;

    $c.empty();

    filtered.forEach(function (lot) {
        $c.append(editSales_convertLotRow(lot, window.__editSales_issueuid, salesOrderDetailId, orderQty));
    });

    editSales_setCounts(
        (JSON.parse(sessionStorage.getItem("SalesIssueDetailsForEdit") || "[]") || []).length,
        filtered.length
    );
}

function editSales_convertLotRow(app, issueuid, salesorderdetailid, orderQty) {
    var lotId = editSales_safeParseInt(editSales_pick(app, ["lotId", "lot_id", "LotID"]));
    var lotCode = editSales_pick(app, ["lotCode", "lot_code"]);
    var uom = editSales_pick(app, ["uomCode", "uom_code"]);
    var matCode = editSales_pick(app, ["materialCode", "material_code"]);
    var matDesc = editSales_pick(app, ["materialDesc", "material_desc"]);
    var stock = editSales_pick(app, ["currentStock", "AvailableStock", "available_stock"]);
    var loc = editSales_s(editSales_pick(app, ["locationDesc", "location_desc"])).trim();
    var exp = editSales_s(editSales_pick(app, ["expiryDate", "expiry_date"])).trim();

    var locBadge = loc ? '<span class="badge bg-secondary mt-1">' + editSales_esc(loc) + '</span>' : '';
    var expBadge = exp ? '<span class="badge bg-warning text-dark mt-1 ms-1">' + editSales_esc(exp) + '</span>' : '';

    var collapseId = "lot_" + lotId;

    var html =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
           'data-bs-toggle="collapse" href="#' + collapseId + '" role="button" aria-expanded="false" aria-controls="' + collapseId + '">' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<div>' +
              '<h5 class="mb-1">' + editSales_esc(lotCode) + '</h5>' +
              '<p class="mb-1">' + editSales_esc(matCode) + '</p>' +
              '<div><small>' + editSales_esc(matDesc) + '</small></div>' +
            '</div>' +
            '<div class="text-end">' +
              '<div><small>' + editSales_esc(uom) + '</small></div>' +
              '<div>' + locBadge + expBadge + '</div>' +
            '</div>' +
          '</div>' +
        '</a>' +

        '<div class="collapse" id="' + collapseId + '">' +
          '<div class="card card-style">' +
            '<div class="content">' +
              '<div class="row mb-0">' +
                '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
                '<div class="col-6"><p class="font-13 color-theme text-end">' + editSales_esc(stock) + '</p></div>' +
                '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
                '<div class="col-6 text-end">' +
                  '<input type="number" class="form-control" ' +
                         'id="qty_to_pick_' + lotId + '" placeholder="0" min="0" max="' + editSales_esc(stock) + '">' +
                '</div>' +
                '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                '<div class="col-12">' +
                  '<a href="#" class="btn btn-full btn-m rounded-s text-uppercase font-900 shadow-s bg-blue-light" ' +
                     'onclick="editSales_saveLotItem(' + lotId + ',' + editSales_safeParseInt(salesorderdetailid) + ',\'' + editSales_esc(issueuid) + '\',\'' + editSales_esc(stock) +  '\',\'' + editSales_esc(orderQty) + '\'); return false;">' +
                     'Save</a>' +
                '</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>';

    return html;
}

function editSales_saveLotItem(lotId, salesorderdetailid, issueuid, availablestock, orderQty) {
    var qty = $("#qty_to_pick_" + lotId).val();
    var qtyNum = editSales_safeParseFloat(qty);
    var maxNum = editSales_safeParseFloat(availablestock);

    if (!qtyNum || qtyNum <= 0) {
        editSales_showToast("Please enter a valid quantity greater than zero");
        return false;
    }
    if (qtyNum > maxNum) {
        editSales_showToast("Quantity cannot exceed available stock of " + availablestock);
        return false;
    }

    if (qtyNum > orderQty) {
        editSales_showToast("Quantity cannot exceed Order Qty of " + orderQty);
        return false;
    }

    var auth = editSales_getAuth();
    var license = editSales_getLicense();
    if (!auth.UserID || !auth.Token || !license.serverroot) {
        editSales_showToast("Session not available. Please login again.");
        return false;
    }

    $('body').addClass('busy');

    $.ajax({
        type: "POST",
        url: editSales_apiUrl("MobileProjectsAddSalesItemForIssue"),
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid,
            "FillQty": qtyNum,
            "SalesOrderDetailID": salesorderdetailid,
            "LotID": lotId
        }
    }).done(function () {
        // PATCH: always reload from server to avoid stale session
        editSales_loadAllFromServer();
    }).fail(function (xhr) {
        var msg = "Error saving quantity.";
        try {
            if (xhr && xhr.responseJSON) {
                msg = xhr.responseJSON.message || xhr.responseJSON.Message || msg;
            }
        } catch (e) { }
        editSales_showToast(msg);
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}

// ------------------------------
// Search filter (items + shown lots)
// ------------------------------
function editSales_searchMaterialForIssue() {
    var term = editSales_s($("#searchMaterialForIssue").val()).trim().toUpperCase();

    // Filter sales items
    var items = [];
    try { items = JSON.parse(sessionStorage.getItem("SalesItemsForEdit") || "[]"); } catch (e) { items = []; }
    if (!Array.isArray(items)) items = [];

    var filteredItems = items;
    if (term) {
        filteredItems = items.filter(function (i) {
            var m1 = editSales_s(editSales_pick(i, ["material_code", "materialCode"])).toUpperCase();
            var m2 = editSales_s(editSales_pick(i, ["material_description", "materialDesc"])).toUpperCase();
            return (m1.indexOf(term) >= 0 || m2.indexOf(term) >= 0);
        });
    }
    editSales_renderSalesItems(filteredItems);

    // If lots are being shown for a selected item, filter those too
    if (window.__editSales_selectedSalesDetailId) {
        editSales_renderLotsForSalesDetail(window.__editSales_selectedSalesDetailId, term);
    }
}

// ------------------------------
// Scan Lot barcode -> show ONLY that lot (if VALID + item AVAILABLE)
// ------------------------------
async function editSales_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            editSales_showToast("QR scanner not available.");
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        let code = (scannedText || "").trim();
        if (!code) return;

        // Must be preloaded
        var lots = [];
        try { lots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]"); } catch (e) { lots = []; }
        if (!Array.isArray(lots) || lots.length === 0) {
            editSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        var codeNorm = code.toUpperCase();
        var lot = lots.find(function (l) {
            return (editSales_s(editSales_pick(l, ["lotCode", "lot_code"])).trim().toUpperCase() === codeNorm);
        });

        if (!lot) {
            editSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        // Validate sales item is AVAILABLE (BalanceRemaining > 0 AND InThisIssue != 1)
        var items = [];
        try { items = JSON.parse(sessionStorage.getItem("SalesItemsForEdit") || "[]"); } catch (e) { items = []; }

        var sid = editSales_s(editSales_pick(lot, ["lastTransactionId", "LastTransactionId"])).trim();
        var item = (Array.isArray(items) ? items.find(function (i) {
            var did = editSales_s(editSales_pick(i, ["sales_order_detail_id", "SalesOrderDetailID"])).trim();
            return did === sid;
        }) : null);

        if (!item) {
            editSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        var bal = editSales_safeParseFloat(editSales_pick(item, ["BalanceRemaining", "balanceRemaining"]));
        var inThisIssue = editSales_safeParseInt(editSales_pick(item, ["InThisIssue", "inThisIssue"]));

        if (!(bal > 0 && inThisIssue !== 1)) {
            editSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        // Show ONLY this lot so user can type qty + Save
        window.__editSales_selectedSalesDetailId = editSales_safeParseInt(sid);

        var $c = $("#LotItemsFromSalesForIssueDet");
        $c.empty();
        $c.append(editSales_convertLotRow(lot, window.__editSales_issueuid, window.__editSales_selectedSalesDetailId));
        editSales_setCounts(
            (JSON.parse(sessionStorage.getItem("SalesIssueDetailsForEdit") || "[]") || []).length,
            1
        );

        // Put scanned code into search box and apply filter
        $("#searchMaterialForIssue").val(code);
        editSales_searchMaterialForIssue();

        // scroll to lots area
        var el = document.getElementById("LotItemsFromSalesForIssueDet");
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
        }

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) editSales_showToast(msg);
    }
}

// ------------------------------
// Basic cards copied from your existing style
// ------------------------------
function editSales_convertSalesInfoToList(app) {
    var salesCode = editSales_pick(app, ["sales_order_code", "SalesOrderCode"]);
    var salesDate = editSales_pick(app, ["sales_order_date", "SalesOrderDate"]);
    var cust = editSales_pick(app, ["customer_description", "Customer"]);
    var total = editSales_pick(app, ["order_total", "OrderTotal"]);
    var ccy = editSales_pick(app, ["currency_code", "Currency"]);

    var status = editSales_pick(app, ["Status", "status"]);
    var badge = (status === "PART-FILLED")
        ? '<span class="badge bg-secondary">PART-FILLED</span>'
        : '<span class="badge bg-success">APPROVED</span>';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start">' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + editSales_esc(salesCode) + '</h5>' +
            '<small>' + editSales_esc(salesDate) + '</small>' +
          '</div>' +
          '<p class="mb-1">' + editSales_esc(cust) + '</p>' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<small>' + editSales_esc(total) + ' ' + editSales_esc(ccy) + '</small>' +
            badge +
          '</div>' +
        '</a>';

    return ls;
}

function editSales_convertStockIssueHeader(app) {
    var issueCode = editSales_pick(app, ["IssueCode", "issue_code"]);
    var issueDate = editSales_pick(app, ["IssueDate", "issue_date"]);
    var approved = editSales_pick(app, ["ApprovedDate", "approved_on"]);

    var badge = (!approved)
        ? '<small><span class="badge bg-secondary">Created</span></small>'
        : '<small><span class="badge bg-success">Approved</span></small>';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start">' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + editSales_esc(issueCode) + '</h5>' +
            badge +
          '</div>' +
          '<div class="d-flex w-100 justify-content-between">' +
            '<div><small>' + editSales_esc(issueDate) + '</small></div>' +
          '</div>' +
        '</a>';

    return ls;
}
