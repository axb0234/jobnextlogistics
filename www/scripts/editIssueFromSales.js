document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit issue from sales page ready!");
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueUIDStr = urlParams.get('issueuid');
    getIssueDetailForSale(issueUIDStr); 
    
    var stockIssueForsalesEdit = JSON.parse(sessionStorage.getItem("StockIssueForSalesForEdit"));
    var jSalesInfoEdit = JSON.parse(sessionStorage.getItem("StockIssueForSalesForEdit"));
    console.log(jSalesInfoEdit);
    console.log(stockIssueForsalesEdit);

    jSalesInfoEdit.map(function(k, v) {
        $('#StockIssueForSalesForEdit').append(convertSalesInfoToList(k));
    });
    
    stockIssueForsalesEdit.map(function(k, v) {
        $('#SalesInfoForEdit').append(convertStockIssueHeader(k));
    }); 
    
    saleswrapper(issueUIDStr);  
    var salesItemsForEdit = JSON.parse(sessionStorage.getItem("SalesItemsForEdit"));    
    
    console.log(salesItemsForEdit);    
    salesItemsForEdit.map(function(k, v) {
        $('#SalesItemsForEdit').append(convertSalesItems(k, issueUIDStr));
    });
});

function getIssueDetailForSale(issueuid) {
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
        // Process response
        console.log(data);
        sessionStorage.setItem("SalesIssueDetailsForEdit", JSON.stringify(data));
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage1").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });        

    return true;
}

function saleswrapper(issueuid) {
    getSalesItems(issueuid);
    return true;
}

function getSalesItems(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetSalesItemForIssue";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "IssueUID": issueuid
        }
    }).done(function(data) {
        // Process response
        sessionStorage.setItem("SalesItemsForEdit", JSON.stringify(data));
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // Turn off the spinner
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertSalesItems(app) {
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +
        '</h5><small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.material_description + '</p>' ;
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.sales_order_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Order Qty</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Filled Qty</p></div><div class="col-6"><p class="font-13 color-theme">' + app.NumFilled + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Balance Qty</p></div><div class="col-6"><p class="font-13 color-theme">' + app.BalanceRemaining + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;
    ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.sales_order_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<a href="#" id="ChooseIssueType" onclick="selectSalesItemForIssueEdit('+ app.sales_order_detail_id +',\'' + issueuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'  +
        '</div></div></div></div>';
    
    return ls;
}

function selectSalesItemForIssueEdit(salesorderdetailid, issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetLotItemFromSalesForIssue";
    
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
        sessionStorage.setItem("SalesLotOfItems", JSON.stringify(data));
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetSelectedSalesItemForIssue";
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID, 
                "Token": auth.Token, 
                "IssueUID": issueuid,
                "SalesItemDetailID": salesorderdetailid
            }
        }).done(function(data) {
            // Process response
            sessionStorage.setItem("SalesItemForEdit", JSON.stringify(data));
            window.location.href = "editfillIssueFromSales.html?issueuid="+issueuid;          
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            // Turn off the spinner
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // Turn off the spinner
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertStockIssueHeader(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.approved_on=="")
            ls = ls+ '<small><span class="badge bg-green-light">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.issue_date +'</small></div>';  
        ls = ls + '</div></a>';   
    return  ls;    
}

function convertSalesInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1"> '+ app.sales_order_code +' </h5>'+
        '<small><span class="badge bg-primary">' + app.Status + '</span></small>' +
        '</div>' +
        '<p class="mb-1">' + app.customer_description + '</p>' ;
        ls = ls + '<div><small>'+app.sales_order_date+'</small></div>';
    return ls;
}