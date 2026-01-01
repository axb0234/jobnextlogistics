document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit fill issue from sales page ready!");
    
    var queryString = window.location.search;
    // var urlParams = new URLSearchParams(queryString);
    // var issueUID = urlParams.get('issueuid');

    var jSalesInfoForEdit = JSON.parse(sessionStorage.getItem("StockIssueForSalesForEdit"));
    var stockIssueForsalesForEdit = JSON.parse(sessionStorage.getItem("StockIssueForSalesForEdit"));
    var salesItemsForIssueForEdit = JSON.parse(sessionStorage.getItem("SalesItemForEdit"));
    var jSalesDetInfoForEdit = JSON.parse(sessionStorage.getItem("SalesIssueDetailsForEdit"));
    console.log(jSalesDetInfoForEdit);     
    var lotItems = JSON.parse(sessionStorage.getItem("SalesLotOfItems"));
    getIssueDetailForSale(stockIssueForsalesForEdit[0].issue_uid); 
    
    console.log(jSalesInfoForEdit);
    console.log(stockIssueForsalesForEdit);
    console.log(salesItemsForIssueForEdit);
    console.log(lotItems);

    jSalesInfoForEdit.map(function(k, v) {
        $('#SalesInfoForEdit').append(convertSalesInfoToList(k));
    });
    
    stockIssueForsalesForEdit.map(function(k, v) {
        $('#StockIssueForSalesDetForEdit').append(convertStockIssueHeader(k));
    });
    
    salesItemsForIssueForEdit.map(function(k, v) {
        $('#SalesItemsForIssueDetForEdit').append(convertSalesItemsInfo(k));
    });
    
    jSalesDetInfoForEdit.map(function(k, v) {
        $('#SalesIssueDetailsForEdit').append(convertSalesDetailsItemsInfo(k));
    });   

    lotItems.map(function(k, v) {
        $('#LotItems').append(convertIssueFromSales(k, stockIssueForsalesForEdit[0].issue_uid));
    });
    
    setTimeout(function() {
        console.log(lotItems.length);
        $("#LotItemsCnt").text(lotItems.length);
    }, 1000);
});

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

function convertIssueFromSales(app, issueuid) {
    alert(issueuid);
    alert(app.lot_code);
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lot_id + '" role="button" aria-expanded="false" aria-controls="' + app.lot_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lot_code +
        '</h5><small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.location_desc + '</p>' ;
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.lot_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Stock</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.AvailableStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Filled Qty</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="10" placeholder=0 id="qty_to_fill_'+ app.lot_id+'"></p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;
    ls = ls +
         '<a href="#" id="savelot" onclick="saveLotItem('+ app.lot_id +',' + app.sales_order_detail_id +',\'' + issueuid +'\','+ app.AvailableStock+');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save<span class="fa fa-info-circle"></span> </a>'  +
         '</div></div></div></div>';

    return ls;
}

function saveLotItem(lotId, salesorderdetailid, issueuid, availablestock) {
    alert(lotId);
    alert(salesorderdetailid +'-'+issueuid);
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var qtytofill = $("#qty_to_fill_"+lotId).val();   
    var license = JSON.parse(sessionStorage.getItem("license"));   
    
    if (qtytofill==0 || qtytofill > availablestock) {
        $("#ErrorDialog").text("Qty filled should not be zero and qty to be filled should be less than available stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }    
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddSalesItemForIssue";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "IssueUID": issueuid,
            "FillQty": qtytofill,
            "SalesOrderDetailID": salesorderdetailid,
            "LotID": lotId
        }
    }).done(function(data) {
        // Process response
        getIssueDetailForSale(issueuid);
        selectSalesItemForIssue(salesorderdetailid, issueuid);
        window.location.href = "editfillIssueFromSales.html?issueuid="+issueuid;        
        console.log(data);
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

function getSalesItemsForIssue(issueuid) {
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
        sessionStorage.setItem("SalesItemsForIssue", JSON.stringify(data));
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

function convertSalesItemsInfo(app) {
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
         '</div></div></div></div>';

    return ls;
}

function selectSalesItemForIssue(salesorderdetailid, issueuid) {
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
        // Process response
        sessionStorage.setItem("SalesLotOfItems", JSON.stringify(data));
        window.location.href = "editfillIssueFromSales.html";          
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
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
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