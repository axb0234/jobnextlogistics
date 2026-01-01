$(document).ready(function() {
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var salesorderid = urlParams.get('salesorderid');

    console.log("URL Parameters:", {
        issueuid: strissueuid,
        salesorderid: salesorderid
    });
    var jSalesInfo = JSON.parse(sessionStorage.getItem("SalesInfo")) || [];
    var stockIssueForsales = JSON.parse(sessionStorage.getItem("StockIssueForSales")) || [];
    var salesItemsForIssue = JSON.parse(sessionStorage.getItem("SalesItemsForIssue")) || [];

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

    // Display sales items
    if (Array.isArray(salesItemsForIssue)) {
        salesItemsForIssue.forEach(function(k) {
            $('#SalesItemsForIssueDet').append(convertSalesItemsInfo(k, strissueuid));
        });
    }

    // Get available stock for this sales order
    if (strissueuid && salesorderid) {
        getAvailableStock(strissueuid, salesorderid);
    }
});

function getStockListForIssueToSales(jobuid, issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var salesInfo = JSON.parse(sessionStorage.getItem("SalesInfo"))[0];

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
        url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject",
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
            $('#LotItemsFromSalesForIssueDet').empty();
            data.forEach(function(item) {
                $('#LotItemsFromSalesForIssueDet').append(convertLotItemsInfo(item, issueuid));
            });
            $("#lotitemlistCount").text(data.length);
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
    return `
        <div class="list-group-item">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.lotCode}</h5>
                <small>${app.uomCode}</small>
            </div>
            <p class="mb-1">${app.materialDesc}</p>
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
                    <button onclick="saveSalesOrderQuantity(${app.lotId}, ${app.currentStock}, '${issueuid}')" 
                        class="btn btn-primary btn-sm w-100">
                        Save
                    </button>
                </div>
            </div>
        </div>`;
}

function validateQuantity(input, maxQty) {
    var value = parseFloat(input.value);
    if (isNaN(value) || value < 0) {
        input.value = 0;
    } else if (value > maxQty) {
        input.value = maxQty;
        $("#ErrorMessage").text("Quantity cannot exceed available stock of " + maxQty);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
}

function saveLotItemFromSalesForIssue(lotId, salesorderdetailid, issueuid, availablestock) {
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

function getIssueDetailForSale(issueuid, callback) {
    if (!issueuid) {
        console.error("No issue UID provided");
        return;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": issueuid,
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Issue details:", data);
        sessionStorage.setItem("SalesIssueDetails", JSON.stringify(data));
        if (callback) callback();
    }).fail(function(data) {
        console.error("Error getting issue details:", data);
        $("#ErrorMessage").text("Error retrieving issue details");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function getSalesItemsForIssue(issueuid, callback) {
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
        if (callback && Array.isArray(data)) {
            callback(data);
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
        console.error("Invalid data for sales item:", {app, issueuid});
        return '';
    }

    const salesOrderDetailId = app.sales_order_detail_id || app.SalesOrderDetailID;
    if (!salesOrderDetailId) {
        console.error("Missing sales order detail ID:", app);
        return '';
    }

    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.material_code || 'No Code'}</h5>
                <small>${app.uom_code || ''}</small>
            </div>
            <p class="mb-1">${app.material_description || 'No Description'}</p>
            <div class="d-flex w-100 justify-content-between">
                <small>Order Qty: ${app.qty || 0}</small>
                <small>Balance: ${app.BalanceRemaining || app.qty || 0}</small>
            </div>
            <div class="mt-2">
                <button onclick="selectSalesItemForIssue(${salesOrderDetailId}, '${issueuid}');" 
                        class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light"
                        data-sales-detail="${salesOrderDetailId}"
                        data-issue="${issueuid}">
                    Select Available Lots
                </button>
            </div>
        </a>`;
}

function selectSalesItemForIssue(salesorderdetailid, issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var salesInfo = JSON.parse(sessionStorage.getItem("SalesInfo"))[0]; // Get sales order info
    
    // Log all data to verify values
    console.log("Request Parameters:", {
        UserID: auth.UserID,
        Token: auth.Token,
        JobUID: salesInfo.sales_order_uid,  // Using sales order UID instead of stock header
        IssueUID: issueuid
    });

    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "JobUID": salesInfo.sales_order_uid,  // Changed this
            "IssueUID": issueuid
        }
    }).done(function(data) {
        console.log("Stock items response:", data);
        
        if (data && Array.isArray(data) && data.length > 0) {
            $('#LotItemsFromSalesForIssueDet').empty();
            data.forEach(function(k) {
                $('#LotItemsFromSalesForIssueDet').append(convertLotItemsInfo(k, issueuid));
            });
            $("#lotitemlistCount").text(data.length);
        } else {
            $("#ErrorMessage").text("No stock items available");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }
    }).fail(function(error) {
        console.error("Error getting stock items:", error);
        $("#ErrorMessage").text("Error retrieving stock items");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function getStockItemsByMaterial(salesorderdetailid, issueuid, stockHeaderUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    
    // Get material info from sales items
    var salesItems = JSON.parse(sessionStorage.getItem("SalesItemsForIssue")) || [];
    var selectedItem = salesItems.find(item => item.sales_order_detail_id === salesorderdetailid);
    
    if (!selectedItem) {
        console.error("Could not find material info for sales order detail:", salesorderdetailid);
        return;
    }

    console.log("Trying with material info:", selectedItem);

    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsByMaterial",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueuid,
            "StockHeaderUID": stockHeaderUID,
            "MaterialID": selectedItem.material_id,
            "MaterialCode": selectedItem.material_code
        }
    }).done(function(data) {
        console.log("Stock items by material response:", data);
        if (data && Array.isArray(data) && data.length > 0) {
            $('#LotItemsFromSalesForIssueDet').empty();
            data.forEach(function(k) {
                $('#LotItemsFromSalesForIssueDet').append(convertLotItemsInfo(k, issueuid));
            });
            $("#lotitemlistCount").text(data.length);
        } else {
            $("#ErrorMessage").text("No stock items available for this material");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }
    });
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