document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit stock list for issue page ready!");

    // Add null safety for all session storage items
    var issueforeditBBinfo = JSON.parse(sessionStorage.getItem("IssueToBBForEdit") || "[]");
    var stockdetailforBBedit = JSON.parse(sessionStorage.getItem("StockIssueDetToBBForEdit") || "[]");
    var stocklistforBB = JSON.parse(sessionStorage.getItem("StockListForBBEdit") || "[]");
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   

    console.log("Issue info:", issueforeditBBinfo);
    console.log("Stock details:", stockdetailforBBedit);
    console.log("Stock list:", stocklistforBB);
    console.log("Issue UID:", strissueuid);

    // Populate issue info if available
    if (issueforeditBBinfo && issueforeditBBinfo.length > 0) {
        issueforeditBBinfo.map(function(k, v) {
            $('#JobInfoForIssueBBEdit').append(convertJobInfoForIssue(k));
        });
        
        issueforeditBBinfo.map(function(k, v) {
            $('#IssueForBBForEdit').append(convertStockIssueHeader(k));
        });       
    } else {
        $('#JobInfoForIssueBBEdit').append('<div class="text-center p-3 text-muted">Loading issue information...</div>');
    }

    // Populate stock details if available
    if (stockdetailforBBedit && stockdetailforBBedit.length > 0) {
        stockdetailforBBedit.map(function(k, v) {
            $('#StockIssueDetToBBForEdit').append(convertStockIssueDetails(k));
        });   
    } else {
        $('#StockIssueDetToBBForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        // Try to load stock details
        if (strissueuid) {
            getStockDetail();
        }
    }

    // Populate stock list if available
    if (stocklistforBB && stocklistforBB.length > 0) {
        var jobuid = issueforeditBBinfo.length > 0 ? issueforeditBBinfo[0].job_uid : '';
        stocklistforBB.map(function(k, v) {
            $('#StockListForBBEdit').append(convertStockIntoList(k, strissueuid, jobuid));
        });         
        
        setTimeout(function() {
            $("#stockCountBBForEdit").text(stocklistforBB.length);
        }, 500);
    } else {
        $('#StockListForBBEdit').append('<div class="text-center p-3 text-muted">Loading stock items...</div>');
        // Try to reload stock data if missing
        if (strissueuid && issueforeditBBinfo.length > 0) {
            console.log("Attempting to reload stock data...");
            getStockIssueList(strissueuid, issueforeditBBinfo[0].job_uid);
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
        ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueForBarBendingForEdit('+ app.lotId +','+ app.currentStock +',\'' + issueuid +'\',\'' + jobuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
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
        sessionStorage.setItem("StockIssueDetToBBForEdit", JSON.stringify(data));
        
        // Update UI immediately
        $('#StockIssueDetToBBForEdit').empty();
        if (data && data.length > 0) {
            data.forEach(function(item) {
                $('#StockIssueDetToBBForEdit').append(convertStockIssueDetails(item));
            });
        } else {
            $('#StockIssueDetToBBForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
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

function saveStockIssueForBarBendingForEdit(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    qtypicked = parseFloat(qtypicked);

    console.log("Saving bar bending edit issue:", lotId, currentStock, issueuid, jobuid, qtypicked);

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
      
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToBarBending";
    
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
        console.log("Bar bending edit issue saved successfully:", data);
        
        // Clear the input field
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh both stock details and stock list
        getStockDetail();
        getStockIssueList(issueuid, jobuid);
        
        setTimeout(function() {
            window.location.href = "editStocklistForIssueToBarBending.html?issueuid="+issueuid;
        }, 1000);
    }).fail(function(data) {
        console.log("Error saving bar bending edit issue:", data);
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
        sessionStorage.setItem("StockListForBBEdit", JSON.stringify(data));
        
        // Update UI immediately
        $('#StockListForBBEdit').empty();
        if (data && data.length > 0) {
            var queryString = window.location.search;
            var urlParams = new URLSearchParams(queryString);
            var strissueuid = urlParams.get('issueuid');
            var issueInfo = JSON.parse(sessionStorage.getItem("IssueToBBForEdit") || "[]");
            var jobuid = issueInfo.length > 0 ? issueInfo[0].job_uid : '';
            
            data.forEach(function(item) {
                $('#StockListForBBEdit').append(convertStockIntoList(item, strissueuid, jobuid));
            });
            $("#stockCountBBForEdit").text(data.length);
        } else {
            $('#StockListForBBEdit').append('<div class="text-center p-3 text-muted">No stock items available</div>');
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
    console.log("Converting job info:", japp.short_description); // Removed annoying alert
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

function searchstockListForBBIssue() {
    var value = $("#searchstockListForBBIssue").val().toLowerCase();
    $("#StockListForBBEdit").empty();
    
    var stockListStr = sessionStorage.getItem("StockListForBBEdit");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');
        var issueInfo = JSON.parse(sessionStorage.getItem("IssueToBBForEdit") || "[]");
        var jobuid = issueInfo.length > 0 ? issueInfo[0].job_uid : '';

        aList.map(function(k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1) {
                $('#StockListForBBEdit').append(convertStockIntoList(k, strissueuid, jobuid));
            }
        });
    }
}