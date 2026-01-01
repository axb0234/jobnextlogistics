document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Bar Bending stock list page ready!");
    
    var jobInfoBB = JSON.parse(sessionStorage.getItem("JobInfoIssueToBarBending") || "[]");
    var stockIssueHdrToBB = JSON.parse(sessionStorage.getItem("IssueToBarBending") || "[]");
    var stockListToBB = JSON.parse(sessionStorage.getItem("StockListForIssueToBarBending") || "[]");
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');        

    console.log("Initial data:", {
        jobInfoBB: jobInfoBB,
        stockIssueHdrToBB: stockIssueHdrToBB,
        stockListToBB: stockListToBB,
        issueuid: strissueuid,
        jobuid: strjobuid
    });

    // Populate job info if available
    if (jobInfoBB && jobInfoBB.length > 0) {
        jobInfoBB.map(function(k, v) {
            $('#JobInfoIssueToBarBending').append(convertJobInfoToList(k));
        });
    } else {
        $('#JobInfoIssueToBarBending').append('<div class="text-center p-3 text-muted">Loading job information...</div>');
    }

    // Populate issue header if available
    if (stockIssueHdrToBB && stockIssueHdrToBB.length > 0) {
        stockIssueHdrToBB.map(function(k, v) {
            $('#IssueToBarBending').append(convertStockIssueHeader(k, strissueuid, strjobuid));
        });
    }

    // Get stock details
    getStockDetail();  

    // Wait for stock details to load before displaying them
    setTimeout(function() {
        var stockIssueDetailsToBarBending = JSON.parse(sessionStorage.getItem("IssueDetailsToBarBending") || "[]");
        if (stockIssueDetailsToBarBending && stockIssueDetailsToBarBending.length > 0) {
            stockIssueDetailsToBarBending.map(function(k, v) {
                $('#IssueDetailsToBarBending').append(convertStockIssueDetails(k));
            });
        } else {
            $('#IssueDetailsToBarBending').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        }
    }, 1000);

    // Populate stock list if available
    if (stockListToBB && stockListToBB.length > 0) {
        stockListToBB.map(function(k, v) {
            $('#StockListForIssueToBarBending').append(convertStockIntoList(k, strissueuid, strjobuid));
        });
        setTimeout(function() {
            $("#stockCountForBarBending").text(stockListToBB.length);
        }, 500);
    } else {
        $('#StockListForIssueToBarBending').append('<div class="text-center p-3 text-muted">Loading stock items...</div>');
        // Try to reload stock data if missing
        if (strjobuid && strissueuid) {
            console.log("Attempting to reload stock data...");
            getStockListForIssueBarBending(strjobuid, strissueuid);
        }
    }
});

function wrapperForStockItems(strissueuid, strjobuid) {
    getStockDetail();    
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
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.issue_date + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '</div></div></div></div>'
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
        data: {"IssueUID": strissueuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Stock details loaded:", data);
        sessionStorage.setItem("IssueDetailsToBarBending", JSON.stringify(data));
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
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;
        ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueToBarBending('+ app.lotId +','+ app.currentStock +',\'' + issueuid +'\',\'' + jobuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
        return ls;  
}

function getStockListForIssueBarBending(jobuid, barbendingissueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    console.log("Making API call with params:", {
        jobuid: jobuid,
        barbendingissueuid: barbendingissueuid,
        userid: auth.UserID
    });

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "JobUID": jobuid,
            "IssueUID": barbendingissueuid
        }
    }).done(function(data) {
        console.log("Stock items loaded:", data.length, "items");
        sessionStorage.setItem("StockListForIssueToBarBending", JSON.stringify(data));
        
        // Update UI immediately
        $('#StockListForIssueToBarBending').empty();
        if (data && data.length > 0) {
            var queryString = window.location.search;
            var urlParams = new URLSearchParams(queryString);
            var strissueuid = urlParams.get('issueuid');   
            var strjobuid = urlParams.get('jobuid');
            
            data.forEach(function(item) {
                $('#StockListForIssueToBarBending').append(convertStockIntoList(item, strissueuid, strjobuid));
            });
            $("#stockCountForBarBending").text(data.length);
        } else {
            $('#StockListForIssueToBarBending').append('<div class="text-center p-3 text-muted">No stock items available</div>');
        }
        
    }).fail(function(data) {
        console.log("API Error:", data);
        $("#ErrorMessage").text("Error fetching stock items. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function saveStockIssueToBarBending(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    qtypicked = parseFloat(qtypicked);

    console.log("Saving bar bending issue:", lotId, currentStock, issueuid, jobuid, qtypicked);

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
        data: {"IssueUID": issueuid, "JobUID": jobuid, "LotID": lotId, "Quantity": qtypicked, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Bar bending issue saved successfully:", data);
        
        // Clear the input field
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh data and reload page
        getStockListForIssueBarBending(jobuid, issueuid);
        getStockDetail();
        
        setTimeout(function() {
            window.location.href = "stocklistForIssueToBarBending.html?jobuid="+jobuid+"&issueuid="+issueuid;
        }, 1000);
        
    }).fail(function(data) {
        console.log("Error saving bar bending issue:", data);
        $("#ErrorMessage").text("Error saving stock issue. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function convertStockIssueHeader(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IUID + '" role="button" aria-expanded="false" aria-controls="' + app.IUID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.ApprovedOn=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate +'</small></div>';  
        ls = ls + '</div></a>';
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
    return ls;
}

function searchstockListForBarBIssue() {
    var value = $("#searchstockListForBarBIssue").val().toLowerCase();
    $("#StockListForIssueToBarBending").empty();
    
    var stockListStr = sessionStorage.getItem("StockListForIssueToBarBending");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');   
        var strjobuid = urlParams.get('jobuid');
        
        aList.map(function(k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1) {
                $('#StockListForIssueToBarBending').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        });
    }
}