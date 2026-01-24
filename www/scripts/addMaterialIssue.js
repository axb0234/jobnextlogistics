document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    var issueType = JSON.parse(sessionStorage.getItem("IssueTypeList"));
    console.log("Issue types available:", issueType);
    $('#IssueType').append(convertIssueTypes(issueType));      
});

function convertIssueTypes(issueType) {
    var ls =
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+ dropdown_issueTypeList(issueType);
        ls = ls+'<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        ls = ls + '<a href="#" onclick="addIssueHeaderForSelectedIssueType();" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Select</a>';             
    return ls;    
}

function dropdown_issueTypeList(issuelist) {
    var ls= '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Choose Issue Type</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="issueType"><option selected></option>'
        for (var i=0; i<issuelist.length;i++)
            ls = ls+'<option value='+ issuelist[i].issue_type_id +' class="form-select form-select-sm font-13 font-500">'+ issuelist[i].issue_type+'</option>';  
    ls = ls + '</select>';
    return ls;
}

function addIssueHeaderForSelectedIssueType() {
    console.log("=== SELECT BUTTON CLICKED ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var issueTypeId = $("#issueType").val();   
    
    console.log("Selected Issue Type ID:", issueTypeId);
    
    if (issueTypeId=="") {
        console.log("ERROR: No issue type selected");
        showError("Please select the Issue Type.");
        return false;
    }
    // add the issue type ID to the session because we need to use it downstream
    sessionStorage.setItem("IssueTypeID", issueTypeId);
    var issueTypeList = JSON.parse(sessionStorage.getItem("IssueTypeList"));
    var selectedIssueType = null;
    
    for (var i = 0; i < issueTypeList.length; i++) {
        if (issueTypeList[i].issue_type_id == issueTypeId) {
            selectedIssueType = issueTypeList[i];
            break;
        }
    }
    
    if (!selectedIssueType) {
        console.log("ERROR: Could not find issue type in list");
        showError("Invalid issue type selected.");
        return false;
    }
    
    var issueTypeName = selectedIssueType.issue_type.trim().toLowerCase();
    console.log("Issue Type Name:", issueTypeName);
    console.log("Processing issue type:", issueTypeName);
    
    if (issueTypeName.includes("stock transfer") || issueTypeName.includes("stocktransfer")) {
        getFromJobListForStockTransfer(issueTypeId);
    }
    else if (issueTypeName.includes("against sales") || issueTypeName.includes("sales order")) {
        getSalesForStockIssue();
    }
    else if (issueTypeName.includes("to project") || issueTypeName.includes("project")) {
        getProjectForStockIssue();
    }
    else if (issueTypeName.includes("return to vendor") || issueTypeName.includes("vendor")) {
        getReturnToVendorStockIssue();        
    }  
    else if (issueTypeName.includes("subcontractor")) {
        getIssueToSubcontractor();        
    }  
    else if (issueTypeName.includes("machine") || issueTypeName.includes("consumable")) {
        getIssueToMachineConsummables();
    }    
    else if (issueTypeName.includes("waste")) {
        getIssueToWaste();
    }    
    else if (issueTypeName.includes("customer")) {
        getStockIssueToCustomer();        
    }  
    else if (issueTypeName.includes("bar bending") || issueTypeName.includes("bending")) {
        getIssueToBarBending();
    }
    else {
        // Unknown issue type
        console.log("ERROR: Unknown issue type:", issueTypeName);
        showError("Issue type '" + selectedIssueType.issue_type + "' is not supported yet. Please contact your administrator.");
    }
    
    return true;
}

function showError(message) {
    console.error("ERROR:", message);
    $('body').removeClass('busy'); 
    $("#ErrorMessage").text(message);
    var toastID = new bootstrap.Toast($("#ErrorDialog"));
    toastID.show();
}

function getIssueToMachineConsummables() {
    console.log("=== MACHINE CONSUMABLES ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    console.log("API URL:", url);
    console.log("UserID:", auth.UserID);
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("=== API RESPONSE RECEIVED ===");
        console.log("Response length:", data ? data.length : "null/undefined");
        
        // VALIDATION: Check if data exists and is an array
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.log("VALIDATION FAILED: No jobs available");
            showError("No jobs available for Machine Consumables issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        console.log("VALIDATION PASSED: Found", data.length, "jobs");
        sessionStorage.setItem("jobsIssueToMachine", JSON.stringify(data));
        console.log("Navigating to jobsIssueToMachine.html");
        window.location.href = "jobsIssueToMachine.html";
    }).fail(function(xhr, status, error) {
        console.error("=== API REQUEST FAILED ===");
        console.error("Status:", status);
        console.error("Error:", error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        console.log("=== REQUEST COMPLETE ===");
        $('body').removeClass('busy');
    });
    return true;
}

function getIssueToWaste() {
    console.log("=== WASTE ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Waste issue - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Waste issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobsIssueToWaste", JSON.stringify(data));
        window.location.href = "jobsIssueToWaste.html";
    }).fail(function(xhr, status, error) {
        console.error("Waste issue failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getIssueToBarBending() {
    console.log("=== BAR BENDING ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Bar Bending - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Bar Bending issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobsIssueToBarBending", JSON.stringify(data));
        window.location.href = "jobsIssueToBarBending.html";
    }).fail(function(xhr, status, error) {
        console.error("Bar Bending failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getStockIssueToCustomer() {
    console.log("=== CUSTOMER ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');

    $.ajax({
        type: "GET",
        url: url,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Customer issue - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Customer issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobsIssueToCustomer", JSON.stringify(data));
        window.location.href = "jobsIssueToCustomer.html";
    }).fail(function(xhr, status, error) {
        console.error("Customer issue failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getIssueToSubcontractor() {
    console.log("=== SUBCONTRACTOR ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Subcontractor - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Subcontractor issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobsIssueToSubcontractor", JSON.stringify(data));
        window.location.href = "jobsIssueToSubcontractor.html";
    }).fail(function(xhr, status, error) {
        console.error("Subcontractor failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getReturnToVendorStockIssue() {
    console.log("=== RETURN TO VENDOR START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Return to Vendor - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Return to Vendor. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobsForReturnToVendor", JSON.stringify(data));
        window.location.href = "jobsForReturnToVendor.html";
    }).fail(function(xhr, status, error) {
        console.error("Return to Vendor failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getProjectForStockIssue() {
    console.log("=== PROJECT ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    console.log("API URL:", url);
    console.log("UserID:", auth.UserID);
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("=== PROJECT ISSUE API RESPONSE ===");
        console.log("Response length:", data ? data.length : "null/undefined");
        
        // VALIDATION: Check if data exists and is an array
        if (!data || !Array.isArray(data) || data.length === 0) {
            console.log("VALIDATION FAILED: No jobs available");
            showError("No jobs available for Project issue. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        console.log("VALIDATION PASSED: Found", data.length, "jobs");
        sessionStorage.setItem("jobsForProjectIssue", JSON.stringify(data));
        console.log("Navigating to jobsForProjectIssue.html");
        window.location.href = "jobsForProjectIssue.html";
    }).fail(function(xhr, status, error) {
        console.error("=== PROJECT ISSUE API FAILED ===");
        console.error("Status:", status);
        console.error("Error:", error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        console.log("=== PROJECT ISSUE REQUEST COMPLETE ===");
        $('body').removeClass('busy');
    });
    return true;
}

function getSalesForStockIssue() {
    console.log("=== SALES ORDER ISSUE START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetSalesOrderForIssue";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Sales orders - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No sales orders available. You may not have permission to access sales orders. Please contact your administrator.");
            return false;
        }
        
        try {
            clearUnnecessaryStorage();
            var optimizedData = optimizeSalesData(data);
            sessionStorage.setItem("salesForIssue", JSON.stringify(optimizedData));
            console.log("Successfully stored optimized sales data");
            window.location.href = "salesForIssue.html";
        } catch (error) {
            if (error.name === 'QuotaExceededError') {
                console.error("Storage quota exceeded");
                handleStorageQuotaExceeded(data);
            } else {
                console.error("Error storing sales data:", error);
                showError("Error processing sales data: " + error.message);
            }
        }
    }).fail(function(xhr, status, error) {
        console.error("Sales order failed:", status, error);
        showError("Error loading sales orders. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

// Helper function to clear unnecessary sessionStorage items
function clearUnnecessaryStorage() {
    const itemsToKeep = [
        'auth', 'license', 'IssueTypeList', 'JobInfo', 
        'currentUser', 'appSettings', 'IssueTypeID'
    ];
    
    for (var i = sessionStorage.length - 1; i >= 0; i--) {
        var key = sessionStorage.key(i);
        if (key && !itemsToKeep.includes(key)) {
            sessionStorage.removeItem(key);
        }
    }
}

// Helper function to optimize sales data
function optimizeSalesData(data) {
    if (!Array.isArray(data)) {
        return data;
    }
    
    return data.map(function(item) {
        return {
            sales_order_id: item.sales_order_id,
            sales_order_uid: item.sales_order_uid,
            sales_order_code: item.sales_order_code,
            sales_order_date: item.sales_order_date,
            customer_description: item.customer_description,
            order_total: item.order_total,
            currency_code: item.currency_code,
            Status: item.Status || item.status
        };
    });
}

// Fallback strategy when storage quota is exceeded
function handleStorageQuotaExceeded(originalData) {
    var limitedData = optimizeSalesData(originalData.slice(0, 100));
    
    try {
        sessionStorage.setItem("salesForIssue", JSON.stringify(limitedData));
        sessionStorage.setItem("salesDataTruncated", "true");
        sessionStorage.setItem("totalSalesRecords", originalData.length.toString());
        window.location.href = "salesForIssue.html";
    } catch (error) {
        showError("Sales order dataset is too large. Please contact support.");
    }
}

function getFromJobListForStockTransfer(issuetype) {
    console.log("=== STOCK TRANSFER START ===");
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Stock Transfer - Response length:", data ? data.length : "null");
        
        if (!data || !Array.isArray(data) || data.length === 0) {
            showError("No jobs available for Stock Transfer. You may not have permission to access jobs. Please contact your administrator.");
            return false;
        }
        
        sessionStorage.setItem("jobListForIssue", JSON.stringify(data));
        window.location.href = "joblistForIssue.html";
    }).fail(function(xhr, status, error) {
        console.error("Stock Transfer failed:", status, error);
        showError("Failed to load jobs. Error: " + error);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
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