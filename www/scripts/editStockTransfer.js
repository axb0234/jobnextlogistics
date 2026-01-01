document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit stock transfer page ready!");
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuidfromurl = urlParams.get('issueuid');
    
    var jFromInfo = JSON.parse(sessionStorage.getItem("FromJobInfoEdit") || "[]");
    var jToInfo = JSON.parse(sessionStorage.getItem("ToJobInfoEdit") || "[]");
    var stockIssueHeader = JSON.parse(sessionStorage.getItem("StockIssueHeaderInfoForEdit") || "[]");
    var stockIssueDetails = JSON.parse(sessionStorage.getItem("IssueDetailsForEdit") || "[]");
    var stockListForEdit = JSON.parse(sessionStorage.getItem("StockListForEdit") || "[]");

    console.log("From Job:", jFromInfo.length, "items");
    console.log("To Job:", jToInfo.length, "items");
    console.log("Issue Header:", stockIssueHeader.length, "items");
    console.log("Issue Details:", stockIssueDetails.length, "items");
    console.log("Stock list from storage:", stockListForEdit.length, "items");

    // Check if we have required data
    if (!jFromInfo || jFromInfo.length === 0) {
        console.error("From Job Info missing");
        $("#ErrorMessage").text("Source warehouse information not found.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    // Display From Job
    jFromInfo.map(function(k, v) {
        $('#FromJobInfoForIssueForEdit').append(convertJobInfoToList(k));
    });
    
    // Display To Job placeholder
    $('#ToJobInfoForIssueForEdit').append(
        '<div class="list-group-item"><p class="text-muted mb-0">Destination: Same as original transfer</p></div>'
    );
    
    // Get billing addresses for display
    var jDispatchAdd = JSON.parse(sessionStorage.getItem("DispatchAddress") || "[]");
    var jDestinationAdd = JSON.parse(sessionStorage.getItem("DestinationAddress") || "[]");
    
    // Display issue header
    if (stockIssueHeader && stockIssueHeader.length > 0) {
        stockIssueHeader.map(function(k, v) {
            $('#StockIssueHeaderInfoForEdit').append(convertStockIssueHeader(k, jDispatchAdd, jDestinationAdd));
        });      
    }
    
    // Display issue details (already transferred materials)
    if (stockIssueDetails && stockIssueDetails.length > 0) {
        stockIssueDetails.map(function(k, v) {
            $('#StockIssueDetailsForEdit').append(convertStockIssueDetails(k));
        });
        $("#stockdetCount").text(stockIssueDetails.length);
    } else {
        $('#StockIssueDetailsForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        $("#stockdetCount").text("0");
    }
    
    // Display stock list (available materials to add)
    if (stockListForEdit && stockListForEdit.length > 0) {
        console.log("Displaying", stockListForEdit.length, "stock items");
        stockListForEdit.map(function(k, v) {
            $('#StockListForEdit').append(convertStockIntoList(k));
        });
    } else {
        console.log("No stock items available");
        $('#StockListForEdit').append('<div class="text-center p-3 text-muted">No stock available</div>');
    }
    
    // Load fresh data in background
    if (jFromInfo.length > 0) {
        getBillingAddress(issueuidfromurl);
        getStockedMaterial(issueuidfromurl, jFromInfo[0].job_uid);
        getStockDetail(issueuidfromurl);
    }
});

function getStockDetail(issueuid) {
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
        console.log("Stock details refreshed");
        sessionStorage.setItem("IssueDetailsForEdit", JSON.stringify(data));
    }).fail(function(data) {
        console.log("Error refreshing stock details:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });        

    return true;
}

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
        return ls;    
}

function convertStockIntoList(app) {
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
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;               
        ls = ls + '<a href="#" id="mr_adding" onclick="save_stockTransfer_detail('+ app.lotId +','+ app.currentStock +');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
        return ls;  
}

function save_stockTransfer_detail(lotId, currentStock) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var qtypicked = $("#qty_to_pick_"+lotId).val();    
    var jobInfo = JSON.parse(sessionStorage.getItem("FromJobInfoEdit"));
    var issueInfo = JSON.parse(sessionStorage.getItem("StockIssueHeaderInfoForEdit"));
    
    if (!jobInfo || jobInfo.length === 0 || !issueInfo || issueInfo.length === 0) {
        $("#ErrorMessage").text("Missing required information. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    var fromjobUID = jobInfo[0].job_uid;
    var issueUID = issueInfo[0].issue_uid;

    qtypicked = parseFloat(qtypicked);
    
    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        $("#ErrorMessage").text("Please enter a valid quantity between 1 and " + currentStock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    $('body').addClass('busy');
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueInStockTransfer";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueUID,
            "FromJobUID": fromjobUID, 
            "LotID": lotId,
            "Quantity": qtypicked,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock transfer detail saved");
        
        // Clear input
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh data
        getStockedMaterial(issueUID, fromjobUID);
        getStockDetail(issueUID);
        
        // Reload page after delay
        setTimeout(function() {
            window.location.href = "editStockTransfer.html?issueuid="+issueUID;
        }, 1000);
    }).fail(function(data) {
        console.log("Error saving:", data);
        $("#ErrorMessage").text("Error saving transfer. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function getStockedMaterial(issueUID, fromJobUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockedMaterial";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": issueUID,
            "FromJobUID": fromJobUID, 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock list refreshed:", data.length, "items");
        sessionStorage.setItem("StockListForEdit", JSON.stringify(data));
    }).fail(function(data) {
        console.log("Error refreshing stock:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function getBillingAddress(issueUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetDispatchBilling";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": issueUID, 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        sessionStorage.setItem("DispatchAddress", JSON.stringify(data));
        
        var url2 = "https://" + license.serverroot + "/api/MobileProjectsGetDestinationBilling";
        $.ajax({
            type: "GET",
            url: url2,
            data: {
                "IssueUID": issueUID, 
                "UserID": auth.UserID, 
                "Token": auth.Token
            }
        }).done(function(data) {
            sessionStorage.setItem("DestinationAddress", JSON.stringify(data));
        }).fail(function(data) {
            console.log("Error loading destination billing");
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log("Error loading dispatch billing");
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertStockIssueHeader(app, billingaddress, destinationaddress) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.Status=="Created")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><h5>' + app.issue_date +'</h5></div></div>'+
        '<div class="d-flex w-100 justify-content-start">' +
        '<small class="mb-1">' + app.disp_address +'</small></div>' +
        '<div><small class="d-flex w-100 justify-content-start">' + app.dest_address +'</small>' +
        '</div>' ;
        ls = ls + '</div></a>';
        ls = ls + convertStockTransferBillingAddress(app, billingaddress, destinationaddress)    
    return  ls;    
}

function convertJobInfoToList(japp) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + japp.job_code +
        '</h5><small>' + japp.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + japp.Zone + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + japp.type_description + '</small>';
    if (japp.status_desc == "Active") {
        ls = ls + '<span class="badge bg-success">Active</span>';
    } else {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    ls = ls + '</div></a>';
    return ls;
}

function convertStockTransferBillingAddress(app, billingaddress, destinationaddress) {
    var ls =
        '<div class="d-flex w-100 justify-content-between">' 
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.issue_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        dropdown_billingaddress(billingaddress, app) + dropdown_destinationaddress(destinationaddress, app); 
        ls = ls+'<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        ls = ls + '<a href="#" onclick="updateStockTransferIssueEdit('+ app.issue_id +');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Update</a>';             
    return  ls;    
}

function updateStockTransferIssueEdit(issueID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var dispatch = $("#dispatchid").val();    
    var destination = $("#destinationid").val();  
    
    if (dispatch=="" || destination =="") {
        $("#ErrorMessage").text("Please select both dispatch and destination address");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    $('body').addClass('busy');
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsUpdateIssueBillingAddress";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueID": issueID,
            "DispatchID": dispatch,
            "DestinationID": destination,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Billing address updated");
        
        // Reload issue list
        var listUrl = "https://" + license.serverroot + "/api/MobileProjectsGetMaterialIssueList";
        $.ajax({
            type: "GET",
            url: listUrl,
            data: { 
                "UserID": auth.UserID, 
                "Token": auth.Token 
            }
        }).done(function(data) {
            sessionStorage.setItem("IssueList", JSON.stringify(data));
            window.location.href = "issuelist.html";
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Error reloading issue list.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Error updating billing address.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
    
    return true;
}

function dropdown_billingaddress(app, issapp) {
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Dispatch Address</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="dispatchid"><option selected></option>'
        for (var i=0; i<app.length; i++)
            ls = ls+'<option value='+ app[i].billing_address_id +' class="form-select form-select-sm font-13 font-500">'+app[i].bill_address+'</option>'; 
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function dropdown_destinationaddress(app, issapp) {
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Destination Address</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="destinationid"><option selected></option>'
        for (var i=0; i<app.length; i++)
            ls = ls+'<option value='+ app[i].billing_address_id +' class="form-select form-select-sm font-13 font-500">'+app[i].destination_address+'</option>';            
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function searchstockListForStockTransfer() {
    var value = $("#searchstockListForStockTransfer").val().toLowerCase();

    $("#StockListForEdit").empty();
    var aList = JSON.parse(sessionStorage.getItem("StockListForEdit") || "[]");

    aList.map(function(k, v) {
        if (k.materialCode.toLowerCase().indexOf(value) > -1 || k.materialDesc.toLowerCase().indexOf(value) > -1 ||
            k.uomCode.toLowerCase().indexOf(value) > -1 || k.lotCode.toLowerCase().indexOf(value) > -1) {
            $('#StockListForEdit').append(convertStockIntoList(k));
        }
    });
}