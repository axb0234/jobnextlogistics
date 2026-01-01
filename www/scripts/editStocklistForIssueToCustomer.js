document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit stock list for customer issue page ready!");

    // Add null safety for all session storage items
    var issueforedit = JSON.parse(sessionStorage.getItem("IssueToCustomerForEdit") || "[]");
    var stockdetailforeditcust = JSON.parse(sessionStorage.getItem("StockIssueDetToCustForEdit") || "[]");
    var stocklistforeditcust = JSON.parse(sessionStorage.getItem("StockListForCustomerEdit") || "[]");
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   

    console.log("Issue info:", issueforedit);
    console.log("Stock details:", stockdetailforeditcust);
    console.log("Stock list:", stocklistforeditcust);
    console.log("Issue UID:", strissueuid);

    // Populate issue info if available
    if (issueforedit && issueforedit.length > 0) {
        issueforedit.map(function(k, v) {
            $('#JobInfoForIssueEdit').append(convertJobInfoForIssue(k));
        });
        
        issueforedit.map(function(k, v) {
            $('#IssueForCustomerForEdit').append(convertStockIssueHeader(k));
        });       
    } else {
        $('#JobInfoForIssueEdit').append('<div class="text-center p-3 text-muted">Loading issue information...</div>');
    }

    // Populate stock details if available
    if (stockdetailforeditcust && stockdetailforeditcust.length > 0) {
        stockdetailforeditcust.map(function(k, v) {
            $('#StockIssueDetToCustForEdit').append(convertStockIssueDetails(k));
        });   
    } else {
        $('#StockIssueDetToCustForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        // Try to load stock details
        if (strissueuid) {
            getStockDetail();
        }
    }

    // Populate stock list if available
    if (stocklistforeditcust && stocklistforeditcust.length > 0) {
        var jobuid = issueforedit.length > 0 ? issueforedit[0].job_uid : '';
        stocklistforeditcust.map(function(k, v) {
            $('#StockListForCustomerEdit').append(convertStockIntoList(k, strissueuid, jobuid));
        });         
        
        setTimeout(function() {
            $("#stockCountForCustomerEdit").text(stocklistforeditcust.length);
        }, 500);
    } else {
        $('#StockListForCustomerEdit').append('<div class="text-center p-3 text-muted">Loading stock items...</div>');
        // Try to reload stock data if missing
        if (strissueuid && issueforedit.length > 0) {
            console.log("Attempting to reload stock data...");
            getStockIssueList(strissueuid, issueforedit[0].job_uid);
        }
    }
});

function convertStockIssueDetails(app) {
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
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.issue_date + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '</div></div></div></div>'
        return ls;    
}

function convertStockIntoList(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lotCode + '</h5>' +
        '<small>'+ app.uomCode + '</small></div>'+              
        '<p class="mb-1">' + app.materialCode + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>';
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="number" size="10" placeholder="0" min="0" max="' + app.currentStock + '" id="qty_to_pick_'+ app.lotId+'"></p></div>'+      
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';               
        ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueForCustomerForEdit('+ app.lotId +','+ app.currentStock +',\'' + issueuid +'\',\'' + jobuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
        return ls;  
}

function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": strissueuid,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock details loaded:", data);
        sessionStorage.setItem("StockIssueDetToCustForEdit", JSON.stringify(data));
        
        // Update UI immediately
        $('#StockIssueDetToCustForEdit').empty();
        if (data && data.length > 0) {
            data.forEach(function(item) {
                $('#StockIssueDetToCustForEdit').append(convertStockIssueDetails(item));
            });
        } else {
            $('#StockIssueDetToCustForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        }
    }).fail(function(data) {
        console.log("Error loading stock details:", data);
        $("#ErrorMessage1").text("Error loading stock details.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });        

    return true;
}

function saveStockIssueForCustomerForEdit(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    qtypicked = parseFloat(qtypicked);

    console.log("Saving customer edit issue:", lotId, currentStock, issueuid, jobuid, qtypicked);

    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        $("#ErrorMessage").text("Qty accepted should not be zero or empty. Qty to be picked up should be less than or equal to stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    } 
    
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));     
      
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToCustomer";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid, 
            "LotID": lotId,
            "Quantity": qtypicked,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Customer edit issue saved successfully:", data);
        
        // Clear the input field
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh both stock details and stock list
        getStockDetail();
        getStockIssueList(issueuid, jobuid);
        
        // Redirect after a delay to allow data refresh
        setTimeout(function() {
            window.location.href = "editStocklistForIssueToCustomer.html?issueuid="+issueuid;
        }, 1000);
    }).fail(function(data) {
        console.log("Error saving customer edit issue:", data);
        $("#ErrorMessage").text("Error saving stock issue. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockIssueList(issueuid, jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    // FIXED: Changed to correct API endpoint matching Bar Bending version
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";    
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "IssueUID": issueuid, 
            "JobUID": jobuid
        }
    }).done(function(data) {
        console.log("Stock list loaded for edit:", data.length, "items");
        sessionStorage.setItem("StockListForCustomerEdit", JSON.stringify(data));
        
        // Update UI immediately
        $('#StockListForCustomerEdit').empty();
        if (data && data.length > 0) {
            var queryString = window.location.search;
            var urlParams = new URLSearchParams(queryString);
            var strissueuid = urlParams.get('issueuid');
            var issueInfo = JSON.parse(sessionStorage.getItem("IssueToCustomerForEdit") || "[]");
            var jobuid = issueInfo.length > 0 ? issueInfo[0].job_uid : '';
            
            data.forEach(function(item) {
                $('#StockListForCustomerEdit').append(convertStockIntoList(item, strissueuid, jobuid));
            });
            $("#stockCountForCustomerEdit").text(data.length);
        } else {
            $('#StockListForCustomerEdit').append('<div class="text-center p-3 text-muted">No stock items available</div>');
        }
    }).fail(function(data) {
        console.log("Error loading stock list:", data);
        $("#ErrorMessage").text("Error loading stock items.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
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

function convertJobInfoForIssue(japp) {
    console.log("Converting job info:", japp.short_description);
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + japp.job_code +
        '</h5><small>' + japp.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + japp.zone_name + '</p>' +
        '<div class="d-flex w-100 justify-content-end"><span class="badge bg-success">' + japp.job_status + '</span></div>';        
    return ls;
}

function searchMaterialForIssue() {
    var value = $("#searchMaterialForIssue").val().toLowerCase();
    $("#StockListForCustomerEdit").empty();
    
    var stockListStr = sessionStorage.getItem("StockListForCustomerEdit");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');
        var issueInfo = JSON.parse(sessionStorage.getItem("IssueToCustomerForEdit") || "[]");
        var jobuid = issueInfo.length > 0 ? issueInfo[0].job_uid : '';

        aList.map(function(k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1) {
                $('#StockListForCustomerEdit').append(convertStockIntoList(k, strissueuid, jobuid));
            }
        });
    }
}