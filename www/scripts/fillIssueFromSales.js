var __fillSales_issueuid;

$(document).ready(function() {
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var salesorderid = urlParams.get('salesorderid');

    // keep issueuid available for scan-to-show-lot
    window.__fillSales_issueuid = strissueuid;

    // Scan button (jQuery Mobile safe)
    $(document).off("vclick", "#btnScanLotSearchSales").on("vclick", "#btnScanLotSearchSales", function (e) {
        e.preventDefault();
        e.stopPropagation();
        fillSales_scanLotToSearch();
        return false;
    });


    console.log("URL Parameters:", {
        issueuid: strissueuid,
        salesorderid: salesorderid
    });
    var jSalesInfo = JSON.parse(sessionStorage.getItem("SalesInfo")) || [];
    var stockIssueForsales = JSON.parse(sessionStorage.getItem("StockIssueForSales")) || [];
    

    // Display sales info
    if (Array.isArray(jSalesInfo)) {
        jSalesInfo.forEach(function(k) {
            $('#SalesInfoDet').append(convertSalesInfoToList(k));
        });
    }

    // Display stock issue header
    if (Array.isArray(stockIssueForsales)) {
        stockIssueForsales.forEach(function(k) {
            $('#StockIssueForSalesDet').append(convertStockIssueHeader(k));
        });
    }

    // shows the sales order items
    getSalesItemsForIssue(strissueuid);

    // Do NOT show stock lots on initial load (new UX)
    // We'll preload the lots into sessionStorage, and only render filtered lots after user clicks "Select Available Lots".
    $('#LotItemsFromSalesForIssueDet').empty();
    $("#lotitemlistCount").text('0');

    if (strissueuid && salesorderid) {
        getStockListForIssueToSales(strissueuid, false); // preload only, no render
    }

    // Delete picked sales item from Issue Note (jQM-safe)
    $(document).off("vclick", ".jn-delete-picked").on("vclick", ".jn-delete-picked", function (e) {
        e.preventDefault();
        e.stopPropagation();

        const issueDetailId = ($(this).data("issuedetailid") || "").toString().trim();
        if (!issueDetailId) {
            $("#ErrorMessage").text("Cannot delete: IssueDetailID not found.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        fillSales_deleteIssueDetail(issueDetailId);
        return false;
    });

    // Next step buttons (jQuery Mobile safe)
    $(document).off("vclick", "#btnBackToIssueList").on("vclick", "#btnBackToIssueList", function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = "issuelist.html";
        return false;
    });

    $(document).off("vclick", "#btnRequestIssueApproval").on("vclick", "#btnRequestIssueApproval", function (e) {
        e.preventDefault();
        e.stopPropagation();

        // Issue header is already stored and used on this page
        var stockIssueForsales = JSON.parse(sessionStorage.getItem("StockIssueForSales")) || [];
        if (!Array.isArray(stockIssueForsales) || stockIssueForsales.length === 0) {
            $("#ErrorMessage").text("Issue header not found.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        var hdr = stockIssueForsales[0];
        var issueCode = hdr.IssueCode || hdr.issueCode || hdr.Code;
        var issueId = hdr.IssueID || hdr.issueId || hdr.IssueId;

        if (!issueCode || !issueId) {
            $("#ErrorMessage").text("Issue details missing (IssueCode/IssueID).");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        if (typeof landing_approveIssue !== "function") {
            $("#ErrorMessage").text("landing_approveIssue() not found. Ensure issuelist.js is included.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        return landing_approveIssue(issueCode, parseInt(issueId, 10));
    });




});

function getStockListForIssueToSales(issueuid, renderNow, afterLoad) {
    renderNow = (renderNow === true);
    if (typeof afterLoad !== "function") afterLoad = null;


    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    

    // Get the sales order ID from URL
    var urlParams = new URLSearchParams(window.location.search);
    var salesorderid = urlParams.get('salesorderid');

    console.log("Getting stock items with:", {
        UserID: auth.UserID,
        Token: auth.Token,
        SalesOrderID: salesorderid,  // Changed this from JobUID
        IssueUID: issueuid
    });
    
    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForSalesOrder",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "SalesOrderID": salesorderid,  // Changed this from JobUID
            "IssueUID": issueuid
        }
    }).done(function(data) {
        console.log("Stock items response:", data);
        sessionStorage.setItem("StockListForIssueToSales", JSON.stringify(data));
        
       if (Array.isArray(data)) {
            // Always store full list for filtering later
            sessionStorage.setItem("StockListForIssueToSales", JSON.stringify(data));

            // Only render if explicitly asked
            if (renderNow) {
                $('#LotItemsFromSalesForIssueDet').empty();
                data.forEach(function(item) {
                    $('#LotItemsFromSalesForIssueDet').append(convertLotItemsInfo(item, issueuid));
                });
                $("#lotitemlistCount").text(data.length);
            }

            // Optional callback (used by selectSalesItemForIssue)
            if (afterLoad) afterLoad(data);

        } else {
            $("#ErrorMessage").text("No stock items available");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }

    }).fail(function(error) {
        console.error("Failed to get stock items:", error);
        $("#ErrorMessage").text("Error retrieving stock items");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function convertSalesDetailsItemsInfo(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        ls = ls+ '<small>'+app.uom_code+'</small>';
        ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + app.material_description +'</small>'+   
        '<small>' + app.quantity +'</small>';          
        ls = ls + '</div></a>' ;
        return ls;    
}

function convertLotItemsInfo(app, issueuid) {
    const loc = (app.locationDesc || "").toString().trim();
    const exp = (app.expiryDate || "").toString().trim();

    const locBadge = loc ? `<span class="badge bg-secondary">${loc}</span>` : ``;
    const expLine = exp ? `<div class="d-flex w-100 justify-content-between mb-2"><small>Expiry: ${exp}</small></div>` : ``;

    return `
        <div class="list-group-item">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.lotCode}</h5>
                <small>${app.uomCode}</small>
            </div>

            <div class="d-flex w-100 justify-content-between align-items-center">
                <p class="mb-1">${app.materialDesc}</p>
                ${locBadge}
            </div>

            ${expLine}

            <div class="d-flex w-100 justify-content-between mb-2">
                <small>Balance to Fill: ${app.BalanceQty}</small>
            </div>
            <div class="d-flex w-100 justify-content-between mb-2">
                <small>Available: ${app.currentStock}</small>
            </div>

            <div class="row">
                <div class="col-8">
                    <input type="number"
                        class="form-control"
                        id="qty_to_fill_${app.lotId}"
                        placeholder="Enter quantity"
                        min="0"
                        max="${app.currentStock}"
                        step="0.01">
                </div>
                <div class="col-4">
                    <button onclick="saveSalesOrderQuantity(${app.lotId},${app.lastTransactionId},${app.BalanceQty},${app.currentStock}, '${issueuid}')"
                        class="btn btn-primary btn-sm w-100">
                        Save
                    </button>
                </div>
            </div>
        </div>`;
}




function saveSalesOrderQuantity(lotId, salesorderdetailid,balanceQty, availablestock, issueuid) {
    var qtytofill = $("#qty_to_fill_" + lotId).val();
    
    if (!qtytofill || parseFloat(qtytofill) <= 0) {
        $("#ErrorMessage").text("Please enter a valid quantity greater than zero");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    if (parseFloat(qtytofill) > availablestock) {
        $("#ErrorMessage").text("Quantity cannot exceed available stock of " + availablestock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    if (parseFloat(qtytofill) > balanceQty) {
        $("#ErrorMessage").text("Quantity cannot exceed Balance to Fill of " + availablestock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    
    $.ajax({
        type: "POST",
        url: "https://" + license.serverroot + "/api/MobileProjectsAddSalesItemForIssue",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid,
            "FillQty": qtytofill,
            "SalesOrderDetailID": salesorderdetailid,
            "LotID": lotId
        }
    }).done(function(data) {
        console.log("Save successful:", data);
        // Clear the input
        $("#qty_to_fill_" + lotId).val('');
        // Refresh the display
        window.location.reload();
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Error saving quantity");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}


function getSalesItemsForIssue(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    
    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetSalesItemForIssue",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid
        }
    }).done(function(data) {
        console.log("Sales items received:", data);
        // store for search + scan validation
        sessionStorage.setItem("SalesItemsForIssueList", JSON.stringify(Array.isArray(data) ? data : []));

        if (Array.isArray(data)) {
            $('#SalesItemsForIssueDet').empty();
            data.forEach(function(k) {
                $('#SalesItemsForIssueDet').append(convertSalesItemsInfo(k, issueuid));
            });
        }


    }).fail(function(error) {
        console.error("Error getting sales items:", error);
        $("#ErrorMessage").text("Error retrieving sales items");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function convertSalesItemsInfo(app, issueuid) {
    if (!app || !issueuid) {
        console.error("Invalid data for sales item:", { app, issueuid });
        return '';
    }

    const salesOrderDetailId = app.sales_order_detail_id || app.SalesOrderDetailID;
    if (!salesOrderDetailId) {
        console.error("Missing sales order detail ID:", app);
        return '';
    }

    const balance = parseFloat(app.BalanceRemaining || 0) || 0;
    const inThisIssue = parseInt(app.InThisIssue || 0, 10) || 0;

    const isPicked = (inThisIssue === 1);

    // IssueDetailID is needed by MobileSCMDeleteIssueDetail
    const issueDetailId =
        app.IssueDetailID || app.issue_detail_id || app.issueDetailId || app.IssueDetailId || "";


    // PickedInThisIssued can be "" / "0" / number
    const pickedRaw = (app.PickedInThisIssued || "").toString().trim();
    const pickedVal = parseFloat(pickedRaw || "0") || 0;
    const showPicked = pickedRaw !== "" && pickedVal !== 0;

    // Badge rules:
    // - PICKED (success) if InThisIssue=1
    // - ISSUED (warning) if BalanceRemaining <= 0
    // - AVAILABLE (danger) if BalanceRemaining > 0 AND InThisIssue=0
    let badgeClass = "bg-danger";
    let badgeText = "AVAILABLE";

    if (inThisIssue === 1) {
        badgeClass = "bg-success";
        badgeText = "PICKED";
    } else if (balance <= 0) {
        badgeClass = "bg-warning text-dark";
        badgeText = "ISSUED";
    }

    // Button visibility rules:
    // Do NOT show button when BalanceRemaining <= 0 OR InThisIssue=1
    const showButton = (balance > 0 && inThisIssue !== 1);

    return `<a class="list-group-item list-group-item-action flex-column align-items-start" data-sales-detail="${salesOrderDetailId}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.material_code || 'No Code'}</h5>
                <small>${app.uom_code || ''}</small>
            </div>

            <div class="d-flex w-100 justify-content-between align-items-center">
                <small>${app.material_description || 'No Description'}</small>
                <span class="badge ${badgeClass}">${badgeText}</span>
            </div>

            <div class="d-flex w-100 justify-content-between mt-1">
                <small>Order Qty: ${app.SalesOrderQty || 0}</small>
                <small>Balance: ${balance}</small>
            </div>

            ${(isPicked || showPicked) ? `
            <div class="mt-2 d-flex align-items-center justify-content-between w-100">
                <small class="opacity-75">Picked in this Issue: ${showPicked ? pickedVal : (pickedRaw || 0)}</small>

                ${isPicked && issueDetailId ? `
                    <button type="button"
                            class="btn btn-xxs rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light jn-delete-picked"
                            data-role="none" data-enhance="false"
                            data-issuedetailid="${issueDetailId}">
                        Delete <i class="fa fa-trash-alt ms-1"></i>
                    </button>
                ` : ``}
            </div>
        ` : ``}



            ${showButton ? `
                <div class="mt-2">
                    <button onclick="selectSalesItemForIssue(${salesOrderDetailId}, '${issueuid}');"
                            class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light"
                            data-sales-detail="${salesOrderDetailId}"
                            data-issue="${issueuid}">
                        Select Available Lots
                    </button>
                </div>
            ` : ``}
        </a>`;
}




function convertSalesInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.sales_order_code +
        '</h5><small>' + app.sales_order_date + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.customer_description + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + formatCurrency(app.order_total,app.currency_code) + '</small>';
    if (app.Status == "PART-FILLED") {
        ls = ls + '<span class="badge bg-secondary">PART-FILLED</span>';
    } else {
        ls = ls + '<span class="badge bg-success">APPROVED</span>';
    }
    return ls;
}

function convertStockIssueHeader(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IssueID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.ApprovedDate=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate +'</small></div>';  
        ls = ls + '</div></a>';   
    return  ls;    
}


function selectSalesItemForIssue(salesOrderDetailId, issueuid) {
    // Render only matching lots where lastTransactionId == clicked sales_order_detail_id
    const tryRender = function() {
        const allLots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]");
        __jn_renderLotsForSalesDetail(allLots, salesOrderDetailId, issueuid);
    };

    const existingLots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]");
    if (Array.isArray(existingLots) && existingLots.length > 0) {
        tryRender();
        return;
    }

    // If not loaded yet, fetch then render
    $('body').addClass('busy');
    getStockListForIssueToSales(issueuid, false, function() {
        $('body').removeClass('busy');
        tryRender();
    });
}

function __jn_renderLotsForSalesDetail(allLots, salesOrderDetailId, issueuid) {
    const sid = String(salesOrderDetailId);

    const filtered = (Array.isArray(allLots) ? allLots : []).filter(function(x) {
        return String(x.lastTransactionId || "") === sid;
    });

    $('#LotItemsFromSalesForIssueDet').empty();

    if (filtered.length === 0) {
        $("#lotitemlistCount").text('0');
        $("#ErrorMessage").text("No available lots found for this Sales Order item.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return;
    }

    filtered.forEach(function(item) {
        $('#LotItemsFromSalesForIssueDet').append(convertLotItemsInfo(item, issueuid));
    });

    $("#lotitemlistCount").text(filtered.length);

    // Optional: scroll the lots list into view
    const el = document.getElementById("LotItemsFromSalesForIssueDet");
    if (el && typeof el.scrollIntoView === "function") {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function fillSales_showToast(msg) {
    $("#ErrorMessage").text(msg || "Unknown Error.");
    new bootstrap.Toast($("#ErrorDialog")).show();
}

// (1) Search filter: filters Sales Order items + currently shown lots.
// Also: if the query matches a lotCode in preloaded lots, the related Sales Order item(s) are shown too.
function fillSales_searchMaterialForIssue() {
    var q = ($("#searchMaterialForIssue").val() || "").trim().toLowerCase();

    // Preloaded lots (used to link lotCode search -> sales_order_detail_id)
    var lots = [];
    try { lots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]"); } catch (e) { lots = []; }

    var detailIdSet = {};
    if (q && Array.isArray(lots) && lots.length > 0) {
        lots.forEach(function (l) {
            var lotCode = ((l.lotCode || "") + "").trim().toLowerCase();
            if (lotCode && lotCode.indexOf(q) >= 0) {
                var sid = (l.lastTransactionId || "");
                if (sid !== null && sid !== undefined && (sid + "").trim() !== "") {
                    detailIdSet[(sid + "").trim()] = true;
                }
            }
        });
    }

    // Filter Sales Order items list
    $("#SalesItemsForIssueDet").children().each(function () {
        var $el = $(this);
        if (!q) { $el.show(); return; }

        var text = ($el.text() || "").toLowerCase();
        var sid = ($el.data("sales-detail") || "") + "";
        sid = sid.trim();

        var match = (text.indexOf(q) >= 0) || (sid && detailIdSet[sid] === true);
        $el.toggle(match);
    });

    // Filter LOTS list currently shown (do not change which lots are loaded/shown; just hide non-matching)
    $("#LotItemsFromSalesForIssueDet").children().each(function () {
        var $el = $(this);
        if (!q) { $el.show(); return; }
        var text = ($el.text() || "").toLowerCase();
        $el.toggle(text.indexOf(q) >= 0);
    });

    // update visible count (safe)
    var visibleLots = $("#LotItemsFromSalesForIssueDet").children(":visible").length;
    if ($("#lotitemlistCount").length) $("#lotitemlistCount").text(String(visibleLots));
}

// (2) Scan LotCode barcode -> show that lot only (from preloaded session list) if Sales Item is AVAILABLE.
async function fillSales_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            fillSales_showToast("QR scanner not available.");
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        let code = (scannedText || "").trim();
        if (!code) return;

        // Must be preloaded
        var lots = [];
        try { lots = JSON.parse(sessionStorage.getItem("StockListForIssueToSales") || "[]"); } catch (e) { lots = []; }

        if (!Array.isArray(lots) || lots.length === 0) {
            fillSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        var codeNorm = code.toUpperCase();
        var lot = lots.find(function (l) {
            return (((l.lotCode || "") + "").trim().toUpperCase() === codeNorm);
        });

        if (!lot) {
            fillSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        // Validate sales item is AVAILABLE (BalanceRemaining > 0 AND InThisIssue != 1)
        var items = [];
        try { items = JSON.parse(sessionStorage.getItem("SalesItemsForIssueList") || "[]"); } catch (e) { items = []; }

        var sid = (lot.lastTransactionId || "") + "";
        sid = sid.trim();

        var item = (Array.isArray(items) ? items.find(function (i) {
            var did = (i.sales_order_detail_id || i.SalesOrderDetailID || "") + "";
            return did.trim() === sid;
        }) : null);

        if (!item) {
            fillSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        var bal = parseFloat(item.BalanceRemaining || 0) || 0;
        var inThisIssue = parseInt(item.InThisIssue || 0, 10) || 0;

        if (!(bal > 0 && inThisIssue !== 1)) {
            fillSales_showToast("Invalid Lot / Item already picked or not in sales order.");
            return;
        }

        // Show ONLY this lot so user can type qty + Save
        $("#LotItemsFromSalesForIssueDet").empty();
        $("#LotItemsFromSalesForIssueDet").append(convertLotItemsInfo(lot, window.__fillSales_issueuid));
        if ($("#lotitemlistCount").length) $("#lotitemlistCount").text("1");

        // Put scanned code into search box and apply filter (also shows matching sales item)
        $("#searchMaterialForIssue").val(code);
        fillSales_searchMaterialForIssue();

        // scroll to lots area
        var el = document.getElementById("LotItemsFromSalesForIssueDet");
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
        }

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) fillSales_showToast(msg);
    }
}

function __jn_normResult(resp) {
    // Handles PlantAnApp wrappers: {Result:"[...]"} or direct objects/arrays
    if (resp && typeof resp === "object" && typeof resp.Result === "string") {
        const s = (resp.Result || "").trim();
        if (s) { try { resp = JSON.parse(s); } catch (e) {} }
        else { resp = {}; }
    }
    if (Array.isArray(resp)) return resp[0] || {};
    return resp || {};
}

function fillSales_deleteIssueDetail(issueDetailId) {
    $('body').addClass('busy');

    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    const url = "https://" + license.serverroot + "/api/MobileSCMDeleteIssueDetail";

    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueDetailID": issueDetailId
        }
    }).done(function (resp) {
        const r = __jn_normResult(resp);

        // Most JobNext APIs return ok/message, but be defensive
        const ok = (String(r.ok).toLowerCase() === "true" || r.ok === true || String(r.OK).toLowerCase() === "true");
        if (!ok && (r.message || r.Message)) {
            $("#ErrorMessage").text(r.message || r.Message);
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Reload: clears filtered view; shows all items again (default behavior)
        window.location.href = window.location.pathname + window.location.search;

    }).fail(function () {
        $("#ErrorMessage").text("Invalid Lot / Item already picked or not in sales order.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}
