document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Stock list for subcontractor page ready!");
    
    // Get URL parameters
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');
    var vendoruid = urlParams.get('vendoruid');
    var vendorid = urlParams.get('vendorid');
    
    // Load data from sessionStorage
    var projectJobInfoForSubcontractor = JSON.parse(sessionStorage.getItem("JobInfoIssueToSubcontractor"));
    var vendorInfoForSubcontractor = JSON.parse(sessionStorage.getItem("VendorInfoForIssueSubcontractor"));
    var stockIssueHdrForSubcontractor = JSON.parse(sessionStorage.getItem("IssueToSubcontractor"));
    var stockListForSubcontractor = JSON.parse(sessionStorage.getItem("StockListForIssueToSub"));
    var workorderinfo = JSON.parse(sessionStorage.getItem("WorkOrderInfoForSub"));
    
    // Log data for debugging
    console.log("Job Info:", projectJobInfoForSubcontractor);
    console.log("Vendor Info:", vendorInfoForSubcontractor);
    console.log("Issue Header:", stockIssueHdrForSubcontractor);
    console.log("Stock List:", stockListForSubcontractor);
    console.log("Work Order Info:", workorderinfo);
    
    // Render job information
    if (projectJobInfoForSubcontractor && projectJobInfoForSubcontractor.length > 0) {
        projectJobInfoForSubcontractor.map(
            function(k, v) {
                $('#JobInfoForIssueSubcontract').append(convertJobInfoToList(k));
            }
        );
    }
    
    // Render vendor information
    if (vendorInfoForSubcontractor && vendorInfoForSubcontractor.length > 0) {
        vendorInfoForSubcontractor.map(
            function(k, v) {
                $('#VendorInfoForIssueSubcontractor').append(convertSubcontractorInfoToList(k));
            }
        );
    }
    
    // Render issue header information
    if (stockIssueHdrForSubcontractor && stockIssueHdrForSubcontractor.length > 0) {
        stockIssueHdrForSubcontractor.map(
            function(k, v) {
                $('#IssueForSubcontract').append(convertStockIssueHeader(k, strissueuid, strjobuid));
            }
        );
    }
    
    // Render work order information
    if (workorderinfo && workorderinfo.length > 0) {
        workorderinfo.map(
            function(k, v) {
                $('#WorkOrderInfoForSub').append(convertWorkOrderInfo(k));
            }
        );
    }
    
    // Get issue details and render
    getStockDetail();
    
    // Render stock list items with quantity input fields
    if (stockListForSubcontractor && stockListForSubcontractor.length > 0) {
        stockListForSubcontractor.map(
            function(k, v) {
                $('#StockListForIssueToSubcontractor').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        );
    }
    
    // Update stock count in UI
    setTimeout(function() {
        if (stockListForSubcontractor) {
            console.log("Stock count:", stockListForSubcontractor.length);
            $("#stockCountForSubcontract").text(stockListForSubcontractor.length);
        } else {
            $("#stockCountForSubcontract").text("0");
        }
    }, 1000);
});

function convertWorkOrderInfo(app) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.wo_id + '" role="button" aria-expanded="false" aria-controls="' + app.wo_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.wo_code + '</h5>' +
        '<class="d-flex w-100 justify-content-end">';
        
    if(app.approved_on == "")
        ls = ls + '<small><span class="badge bg-secondary">Created</span></small>';
    else 
        ls = ls + '<small><span class="badge bg-success">Approved</span></small>';
        
    ls = ls + '</div>' +       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.wo_date + '</small></div>';
        
    ls = ls + '</div></a>';
    return ls;
}

function convertSubcontractorInfoToList(app) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.vendor_code + ' - ' + app.vendor_description + '</h5>' +
        '</div>';
        
    return ls;
}

function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');
    
    if (!strissueuid) {
        console.error("Missing issue UID for getting stock details");
        return false;
    }
    
    // Call API to get issue details
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": strissueuid, "UserID": auth.UserID, "Token": auth.Token}
    }).done(function(data) {
        console.log("Issue details:", data);
        sessionStorage.setItem("IssueDetailsForSubcontractor", JSON.stringify(data));
        
        // Render issue details after successful retrieval
        var stockIssueDetailsForSubcontractor = data;
        $('#IssueDetailsForSubcontractor').empty();
        
        if (stockIssueDetailsForSubcontractor && stockIssueDetailsForSubcontractor.length > 0) {
            stockIssueDetailsForSubcontractor.map(
                function(k, v) {
                    $('#IssueDetailsForSubcontractor').append(convertStockIssueDetails(k));
                }
            );
        }
    }).fail(function(data) {
        console.error("Error fetching issue details:", data);
        $("#ErrorMessage1").text("Failed to get issue details. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function convertStockIssueDetails(app) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code + '</h5>' +
        '<class="d-flex w-100 justify-content-end">';
        
    ls = ls + '<small>' + app.uom_code + '</small>';
    ls = ls + '</div>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + app.material_description + '</small>' +   
        '<small>' + app.quantity + '</small>';
        
    ls = ls + '</div></a>';
    ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div><div class="col-6"><p class="font-13 color-theme">' + app.issue_date + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        
    if (app.work_item_code) {
        ls = ls + 
            '<div class="col-6"><p class="font-15 font-700 color-theme">Work Item Code</p></div><div class="col-6"><p class="font-13 color-theme">' + app.work_item_code + '</p></div>' +     
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    }
    
    if (app.work_item_desc) {
        ls = ls + 
            '<div class="col-6"><p class="font-15 font-700 color-theme">Work Item Desc</p></div><div class="col-6"><p class="font-13 color-theme">' + app.work_item_desc + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    }
            
    ls = ls + '</div></div></div></div>';
    return ls;
}

function convertStockIntoList(app, issueuid, jobuid) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lotCode + '</h5>' +
        '<small>' + app.uomCode + '</small></div>' +              
        '<p class="mb-1">' + app.materialCode + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>';
        
    ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div><div class="col-6"><p class="font-13 color-theme">' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="10" placeholder=0 id="qty_to_pick_' + app.lotId + '"></p></div>' +      
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        
    // Add work item dropdown for this stock item
    ls = ls + dropWorkItemList(issueuid, app.materialId); 
    ls = ls + '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    
    // Add Save button with proper click handler
    ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueForSubcontractor(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light" target="_blank">Save</a>';
    
    return ls;
}

function dropWorkItemList(issueuid, materialid) {
    if (!issueuid || !materialid) {
        return '<div class="alert alert-warning">Missing issue or material ID for work items</div>';
    }
    
    // Fetch work item list if not already in session storage
    getWorkItemList(issueuid, materialid);
    
    // Get work items from session storage
    var workItemList = JSON.parse(sessionStorage.getItem("WorkItemList"));
    
    if (!workItemList || workItemList.length === 0) {
        return '<div class="alert alert-warning">No work items available</div>';
    }
    
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-8"><p class="font-15 font-700 color-theme">Work Item</p></div>' +
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="workitem"><option selected></option>';
    
    for (var i = 0; i < workItemList.length; i++) {
        ls = ls + '<option value=' + workItemList[i].wo_item_id + ' class="form-select form-select-sm font-13 font-500">' + workItemList[i].wDesc + '</option>'; 
    }
    
    ls = ls + '</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function getWorkItemList(issueuid, materialid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    // Check if we already have the work item list for this issue/material
    var existingList = JSON.parse(sessionStorage.getItem("WorkItemList"));
    if (existingList && existingList.length > 0) {
        return true;
    }
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetWorkItemList";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueuid, "MaterialID": materialid, "UserID": auth.UserID, "Token": auth.Token},
        async: false // Make synchronous to ensure the dropdown has the data
    }).done(function(data) {
        console.log("Work item list:", data);
        sessionStorage.setItem("WorkItemList", JSON.stringify(data));
    }).fail(function(data) {
        console.error("Error fetching work item list:", data);
        $("#ErrorMessage").text("Failed to get work items. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function saveStockIssueForSubcontractor(lotId, currentStock, issueuid, jobuid) {
    console.log("Save stock issue:", lotId, currentStock, issueuid, jobuid);
    
    // Get work order info
    var workorder = JSON.parse(sessionStorage.getItem("WorkOrderInfoForSub"));
    if (!workorder || workorder.length === 0) {
        showError("Work order information is missing");
        return false;
    }
    
    // Get selected work item and quantity
    var workitem = $("#workitem").val();
    var qtypicked = $("#qty_to_pick_" + lotId).val();
    
    // Validate inputs
    if (!workitem) {
        showError("Please select the work item");
        return false;
    }
    
    if (!qtypicked || qtypicked <= 0 || qtypicked > currentStock) {
        showError("Quantity should be greater than zero and less than available stock quantity");
        return false;
    }
    
    // Get auth info
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    // Show loading indicator
    $('body').addClass('busy');
    
    // Call API to save stock issue
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToSubcontractor";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid,
            "LotID": lotId,
            "Quantity": qtypicked,
            "WorkItemID": workitem,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock issue saved successfully:", data);
        
        // Refresh data
        getStockDetail();
        getStockListForIssueToSubcontractor(jobuid, workorder[0].wo_uid);
        
        // Show success message
        showSuccess("Stock added successfully");
        
        // Reload page to show updated stock list
        window.location.href = "stocklistForIssueToSubcontractor.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
    }).fail(function(data) {
        console.error("Error saving stock issue:", data);
        showError("Failed to save stock issue. Please try again.");
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockListForIssueToSubcontractor(jobuid, wouid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    // Get issue UID from session storage
    var issueInfo = JSON.parse(sessionStorage.getItem("IssueToSubcontractor"));
    if (!issueInfo || !issueInfo[0] || !issueInfo[0].IUID) {
        console.error("Missing issue UID for getting stock list");
        return false;
    }
    
    var issueuid = issueInfo[0].IUID;
    
    // Call API to get stock items
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid, "IssueUID": issueuid}
    }).done(function(data) {
        console.log("Stock list updated:", data);
        sessionStorage.setItem("StockListForIssueToSub", JSON.stringify(data));
    }).fail(function(data) {
        console.error("Error fetching stock list:", data);
        showError("Failed to update stock list. Please try again.");
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertStockIssueHeader(app, issueuid, jobuid) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IssueID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode + '</h5>' +
        '<class="d-flex w-100 justify-content-end">';
        
    if(app.ApprovedDate == "")
        ls = ls + '<small><span class="badge bg-secondary">Created</span></small>';
    else 
        ls = ls + '<small><span class="badge bg-success">Approved</span></small>';
        
    ls = ls + '</div>' +       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate + '</small></div>';
        
    ls = ls + '</div></a>';
    return ls;
}

function convertJobInfoToList(app) {
    if (!app) return "";
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.job_id + '" role="button" aria-expanded="false" aria-controls="' + app.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.job_code +
        '</h5><small>' + app.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.Zone + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.type_description + '</small>';
        
    if (app.status_desc == "Active") {
        ls = ls + '<span class="badge bg-success">Active</span>';
    } else {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    
    ls = ls + '</div></a>';
    return ls;
}

function searchStockListForSubcontractorIssue() {
    var value = $("#searchStockListForSubcontractorIssue").val().toLowerCase();
    
    $("#StockListForIssueToSubcontractor").empty();
    var stockList = JSON.parse(sessionStorage.getItem("StockListForIssueToSub"));
    
    if (!stockList) return;
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');
    
    stockList.map(
        function(k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1) {
                $('#StockListForIssueToSubcontractor').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        }
    );
}

function showError(message) {
    $("#ErrorMessage").text(message);
    var toastID = new bootstrap.Toast($("#ErrorDialog"));
    toastID.show();
}

function showSuccess(message) {
    $("#SuccessMessage").text(message);
    var toastID = new bootstrap.Toast($("#SuccessDialog"));
    toastID.show();
}