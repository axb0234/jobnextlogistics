document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    var jSalesInfo = JSON.parse(sessionStorage.getItem("SalesInfo"));
    var stockIssueForsales = JSON.parse(sessionStorage.getItem("StockIssueForSales"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');

    console.log("URL Parameters:", {
        issueuid: strissueuid
    });

    console.log(jSalesInfo);
    console.log(stockIssueForsales);

    if (jSalesInfo) {
        jSalesInfo.map(
            function(k, v) {
                $('#SalesInfo').append(convertSalesInfoToList(k));
            }
        );
    }

    if (stockIssueForsales) {
        stockIssueForsales.map(
            function(k, v) {
                $('#StockIssueForSales').append(convertStockIssueHeader(k));
            }
        );
    }

    // Get initial stock data
    if (stockIssueForsales && stockIssueForsales.length > 0) {
        // Check if we have an issueuid from URL, otherwise use the first one from stockIssueForsales
        var issueUID = strissueuid || stockIssueForsales[0].IUID;
        if (issueUID) {
            wrappersales(issueUID);
        }
    }
});

function wrappersales(issueuid) {
    // Clear any existing items first
    $('#SalesItemsForIssue').empty();
    getSalesItemsForIssue(issueuid);
}

function convertSalesInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.sales_order_code +
        '</h5><small>' + app.sales_order_date + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.customer_description + '</p>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + formatCurrency(app.order_total, app.currency_code) + '</small>';

    if (app.Status == "PART-FILLED") {
        ls = ls + '<span class="badge bg-secondary">PART-FILLED</span>';
    } else {
        ls = ls + '<span class="badge bg-success">APPROVED</span>';
    }
    ls = ls + '</div></a>';
    return ls;
}

function convertStockIssueHeader(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IssueID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode + '</h5>' +
        '<class="d-flex w-100 justify-content-end">';
    
    if (app.ApprovedDate == "") {
        ls = ls + '<small><span class="badge bg-secondary">Created</span></small>';
    } else {
        ls = ls + '<small><span class="badge bg-success">Approved</span></small>';
    }
    
    ls = ls + '</div>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate + '</small></div>' +
        '</div></a>';
    return ls;
}

function getSalesItemsForIssue(issueuid) {
    if (!issueuid) {
        console.error("No issue UID provided to getSalesItemsForIssue");
        return;
    }

    $('body').addClass('busy');
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetSalesItemForIssue";

    console.log("Requesting sales items for issue:", issueuid);

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid
        }
    }).done(function(data) {
        console.log("Received sales items:", data);
        if (Array.isArray(data)) {
            sessionStorage.setItem("SalesItemsForIssue", JSON.stringify(data));
            refreshSalesItemsDisplay(data, issueuid);
        } else {
            console.error("Received non-array data from sales items API:", data);
            $("#ErrorMessage").text("Error: Invalid data format received");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }
    }).fail(function(error) {
        console.error("Error retrieving sales items:", error);
        $("#ErrorMessage").text("Error retrieving sales items: " + (error.statusText || "Unknown error"));
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function refreshSalesItemsDisplay(salesItems, issueuid) {
    $('#SalesItemsForIssue').empty();
    if (salesItems && salesItems.length > 0) {
        console.log("Refreshing sales items display with " + salesItems.length + " items");
        salesItems.forEach(function(item) {
            $('#SalesItemsForIssue').append(convertSalesItemsInfo(item, issueuid));
        });
        $("#stocklistsalesCount").text(salesItems.length);
    } else {
        console.log("No sales items to display");
        $("#stocklistsalesCount").text("0");
    }
}

function convertSalesItemsInfo(app, issueuid) {
    if (!app || !issueuid) {
        console.error("Invalid data for sales item:", app);
        return '';
    }

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +
        '</h5><small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.material_description + '</p>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<div class="col-12">' +
        '<a href="#" onclick="selectSalesItemForIssue(' + app.sales_order_detail_id + ', \'' + issueuid + '\');" ' +
        'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Select Lots</a>' +
        '</div>' +
        '</div>' +
        '</div></a>' + 
        '<div class="collapse" id="app_' + app.sales_order_detail_id + '">' +
        '<div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Order Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + app.qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Filled Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + app.NumFilled + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Balance Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + app.BalanceRemaining + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '</div></div></div></div>';

    return ls;
}

function convertLotItemsInfo(app, issueuid, salesorderdetailid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_lot_' + app.lot_id + '" role="button" aria-expanded="false" aria-controls="app_lot_' + app.lot_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lot_code + '</h5>' +
        '<small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.location_desc + '</p>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>Available Stock: ' + app.AvailableStock + '</small>' +
        '</div></a>' +
        '<div class="collapse" id="app_lot_' + app.lot_id + '">' +
        '<div class="card card-style">' +
        '<div class="content">' +
        '<div class="row mb-0">' +
        '<div class="col-12 mb-3">' +
        '<div class="input-style has-borders no-icon validate-field">' +
        '<input type="number" class="form-control validate-text" id="qty_to_fill_' + app.lot_id + '" ' +
        'placeholder="Enter quantity (max: ' + app.AvailableStock + ')" ' +
        'min="0" max="' + app.AvailableStock + '" step="0.01">' +
        '<label for="qty_to_fill_' + app.lot_id + '" class="color-blue-dark">Quantity to Fill</label>' +
        '<i class="fa fa-times disabled invalid color-red-dark"></i>' +
        '<i class="fa fa-check disabled valid color-green-dark"></i>' +
        '<em>(required)</em>' +
        '</div>' +
        '</div>' +
        '<div class="col-12">' +
        '<a href="#" onclick="saveLotItemFromSalesForIssue(' + app.lot_id + ', ' + salesorderdetailid + ', \'' + issueuid + '\', ' + app.AvailableStock + ');" ' +
        'class="btn btn-full btn-m rounded-s text-uppercase font-900 shadow-s bg-blue-light">Save Quantity</a>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '</div>';

    return ls;
}

function saveLotItemFromSalesForIssue(lotId, salesorderdetailid, issueuid, availablestock) {
    var qtytofill = $("#qty_to_fill_" + lotId).val();
    
    if (!qtytofill || parseFloat(qtytofill) <= 0) {
        $("#ErrorMessage").text("Please enter a valid quantity greater than zero");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    if (parseFloat(qtytofill) > parseFloat(availablestock)) {
        $("#ErrorMessage").text("Quantity cannot exceed available stock of " + availablestock);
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
        
        // Refresh the page with current issue
        window.location.href = "fillIssueFromSales.html?issueuid=" + issueuid;
    }).fail(function(error) {
        console.error("Save failed:", error);
        $("#ErrorMessage").text("Error saving quantity: " + (error.responseJSON?.message || "Unknown error"));
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function selectSalesItemForIssue(salesorderdetailid, issueuid) {
    if (!salesorderdetailid || !issueuid) {
        console.error("Missing required parameters:", { salesorderdetailid, issueuid });
        $("#ErrorMessage").text("Missing required parameters for selection");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    $('body').addClass('busy');
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetLotItemFromSalesForIssue";

    console.log("Selecting sales item with detail ID:", salesorderdetailid, "and issue UID:", issueuid);

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid,
            "SalesOrderDetailID": salesorderdetailid
        }
    }).done(function(data) {
        console.log("Received lot items for sales detail:", data);
        sessionStorage.setItem("LotItemsFromSalesForIssue", JSON.stringify(data));
        sessionStorage.setItem("CurrentSalesOrderDetailID", salesorderdetailid);
        window.location.href = "fillIssueFromSales.html?issueuid=" + issueuid + "&salesorderdetailid=" + salesorderdetailid;
    }).fail(function(error) {
        console.error("Error retrieving lot items:", error);
        $("#ErrorMessage").text("Error retrieving lot items: " + (error.statusText || "Unknown error"));
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

// Helper function for currency formatting
function formatCurrency(amount, currency) {
    if (!amount) return "0.00";
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency || 'USD'
        }).format(amount);
    } catch (error) {
        console.error("Error formatting currency:", error);
        return amount;
    }
}