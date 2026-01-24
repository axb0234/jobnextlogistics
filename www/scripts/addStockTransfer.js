document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Stock transfer page ready!");
    
    // Get data from session storage with null checks
    var jFromInfo = JSON.parse(sessionStorage.getItem("FromJobInfo") || "[]");
    var jToInfo = JSON.parse(sessionStorage.getItem("ToJobInfo") || "[]");
    var stockIssueHeader = JSON.parse(sessionStorage.getItem("StockIssueHeader") || "[]");
    
    console.log("From Job Info:", jFromInfo);
    console.log("To Job Info:", jToInfo);
    console.log("Stock Issue Header:", stockIssueHeader);

    // Check if we have the required data
    if (!stockIssueHeader || stockIssueHeader.length === 0) {
        console.error("Stock Issue Header not found in session storage");
        $("#ErrorMessage").text("Stock transfer information not found. Please start the process again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    if (!jFromInfo || jFromInfo.length === 0) {
        console.error("From Job Info not found in session storage");
        $("#ErrorMessage").text("Source job information not found. Please start the process again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    if (!jToInfo || jToInfo.length === 0) {
        console.error("To Job Info not found in session storage");
        $("#ErrorMessage").text("Destination job information not found. Please start the process again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    // Populate job information first
        jFromInfo.map(function(k, v) {
            $('#FromJobInfoForIssue').append(convertJobInfoToListRole(k, "Source"));
        });

        jToInfo.map(function(k, v) {
            $('#ToJobInfoForIssue').append(convertJobInfoToListRole(k, "Destination"));
        });

    
    // Load billing addresses and stock details
    getBillingAddress(stockIssueHeader[0].IUID);
    getStockDetail(stockIssueHeader[0].IUID);
    getStockedMaterial(stockIssueHeader[0].IUID, jFromInfo[0].job_uid);
    
    // Load the issue header with billing addresses after a short delay
    setTimeout(function() {
        var jDispatchAdd = JSON.parse(sessionStorage.getItem("DispatchAddress") || "[]");
        var jDestinationAdd = JSON.parse(sessionStorage.getItem("DestinationAddress") || "[]");   
        
        stockIssueHeader.map(function(k, v) {
            $('#StockIssueHeaderInfo').append(convertStockIssueHeader(k, jDispatchAdd, jDestinationAdd));
        });   
    }, 500);
    
    // Load issue details and stock list after data is ready
    setTimeout(function() {
        var stockIssueDetails = JSON.parse(sessionStorage.getItem("IssueDetails") || "[]");
        var stockList = JSON.parse(sessionStorage.getItem("StockList") || "[]");
        
        console.log("Stock Issue Details:", stockIssueDetails);      
        console.log("Stock List:", stockList);      
        
        // Clear existing content first
        $('#StockIssueDetails').empty();
        $('#StockList').empty();
        
        // Populate issue details (transferred materials)
        if (stockIssueDetails && stockIssueDetails.length > 0) {
            stockIssueDetails.map(function(k, v) {
                $('#StockIssueDetails').append(convertStockIssueDetails(k));
            });        
        } else {
            $('#StockIssueDetails').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        }
        
        // Populate available stock list
        if (stockList && stockList.length > 0) {
            stockList.map(function(k, v) {
                $('#StockList').append(convertStockIntoList(k));
            });  
            $("#stocklistCount").text(stockList.length);
        } else {
            $('#StockList').append('<div class="text-center p-3 text-muted">No stock available</div>');
            $("#stocklistCount").text("0");
        }
    }, 1500); // Increased delay to ensure all data is loaded

        // Next step buttons - use jQuery Mobile safe vclick
    $(document).off("vclick", "#btnBackToIssueListTransfer").on("vclick", "#btnBackToIssueListTransfer", function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = "issuelist.html";
        return false;
    });

    $(document).off("vclick", "#btnScanLotSearchTransfer").on("vclick", "#btnScanLotSearchTransfer", function (e) {
        e.preventDefault();
        e.stopPropagation();
        addStockTransfer_scanLotToSearch();
        return false;
    });


    $(document).off("vclick", "#btnRequestIssueApprovalTransfer").on("vclick", "#btnRequestIssueApprovalTransfer", function (e) {
        e.preventDefault();
        e.stopPropagation();

        var issueInfo = JSON.parse(sessionStorage.getItem("StockIssueHeader") || "[]");
        if (!issueInfo || issueInfo.length === 0) {
            $("#ErrorMessage").text("Issue header not found.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        var hdr = issueInfo[0];
        var issueCode = hdr.IssueCode;
        var issueId = hdr.IssueID;

        if (!issueCode || !issueId) {
            $("#ErrorMessage").text("Issue details missing (IssueCode/IssueID).");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        if (typeof landing_approveIssue !== "function") {
            $("#ErrorMessage").text("landing_approveIssue() not found. Ensure landing.js is loaded.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        return landing_approveIssue(issueCode, parseInt(issueId, 10));
    });


});

function convertStockIssueDetails(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
        'data-bs-toggle="collapse" href="#iss_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + app.material_code + '</h5>' +
                '<small>' + app.uom_code + '</small>' +
            '</div>' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<small>' + (app.material_description || '') + '</small>' +
                '<small>' + (app.quantity || '') + '</small>' +
            '</div>' +
        '</a>' +
        '<div class="collapse" id="iss_' + app.issue_detail_id + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<a href="#" onclick="delete_stockTransfer_issueLine(' + app.issue_detail_id + '); return false;" ' +
                    'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light">Delete</a>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function getStockDetail(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID":issueuid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Stock details loaded:", data);
        sessionStorage.setItem("IssueDetails", JSON.stringify(data));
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

function convertStockIntoList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lotCode + '</h5>' +
        '<div class="text-end">' +
            '<small class="d-block">' + app.uomCode + '</small>' +
            (app.locationDesc ? '<span class="badge bg-secondary d-inline-block mt-1">' + app.locationDesc + '</span>' : '') +
        '</div>' +
        '</div>' +
           
        '<p class="mb-1">' + app.materialCode + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>' +
        '</div></a>' + 
        '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">' +
        '<input type="number" class="form-control" min="0" max="' + app.currentStock + '" id="qty_to_pick_'+ app.lotId + '" placeholder="0"></p></div>' +      
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<a href="#" id="mr_adding" onclick="save_stockTransfer_detail(' + app.lotId + ',' + app.currentStock + ');" ' +
        'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Save</a>' +
        '</div></div></div></div>';
    return ls;
}

function save_stockTransfer_detail(lotId, currentStock) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var qtypicked = $("#qty_to_pick_" + lotId).val();    
    var jobInfo = JSON.parse(sessionStorage.getItem("FromJobInfo"));
    var issueInfo = JSON.parse(sessionStorage.getItem("StockIssueHeader"));    
    
    if (!jobInfo || !jobInfo[0] || !issueInfo || !issueInfo[0]) {
        $("#ErrorMessage").text("Missing job or issue information");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    var fromjobUID = jobInfo[0].job_uid;
    var issueUID = issueInfo[0].IUID;

    // Validate quantity
    qtypicked = parseInt(qtypicked);
    if (isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        $("#ErrorMessage").text("Please enter a valid quantity (between 1 and " + currentStock + ")");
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
        console.log("Stock transfer saved successfully");
        
        // Clear the input field
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh both stock list and issue details
        refreshStockDataAndUI(issueUID, fromjobUID);
        
    }).fail(function(data) {
        console.log("Error saving stock transfer:", data);
        $("#ErrorMessage").text("Failed to save stock transfer");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
    return true;
}

function refreshStockDataAndUI(issueUID, fromjobUID) {
    // First get updated stock details (transferred items)
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueUID, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(stockDetails) {
        console.log("Updated stock details loaded:", stockDetails);
        sessionStorage.setItem("IssueDetails", JSON.stringify(stockDetails));
        
        // Update the Issue Details UI
        $('#StockIssueDetails').empty();
        if (stockDetails && stockDetails.length > 0) {
            stockDetails.forEach(function(item) {
                $('#StockIssueDetails').append(convertStockIssueDetails(item));
            });
            console.log("Issue Details UI updated with", stockDetails.length, "items");
        } else {
            $('#StockIssueDetails').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
        }
        
        // Then get updated stock list (available items)
        getUpdatedStockList(issueUID, fromjobUID);
        
    }).fail(function(data) {
        console.log("Error loading updated stock details:", data);
        $('body').removeClass('busy');
    });
}

function getUpdatedStockList(issueUID, fromjobUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockedMaterial";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueUID, "FromJobUID": fromjobUID, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(stockList) {
        console.log("Updated stock list received:", stockList.length, "items");
        sessionStorage.setItem("StockList", JSON.stringify(stockList));
        
        // Update the Stock List UI
        $('#StockList').empty();
        if (stockList && stockList.length > 0) {
            stockList.forEach(function(item) {
                $('#StockList').append(convertStockIntoList(item));
            });
            $("#stocklistCount").text(stockList.length);
            console.log("Stock List UI updated with", stockList.length, "items");
        } else {
            $('#StockList').append('<div class="text-center p-3 text-muted">No stock available</div>');
            $("#stocklistCount").text("0");
        }
        
        $('body').removeClass('busy');
        console.log("UI refresh completed successfully");
        
    }).fail(function(data) {
        console.log("Error loading updated stock list:", data);
        $('body').removeClass('busy');
    });
}

function getStockedMaterial(issueUID, fromJobUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockedMaterial";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueUID, "FromJobUID": fromJobUID, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Stock data received:", data);
        sessionStorage.setItem("StockList", JSON.stringify(data));
        
        // Clear and rebuild stock list
        $('#StockList').empty();
        data.forEach(function(item) {
            $('#StockList').append(convertStockIntoList(item));
        });
        
        $("#stocklistCount").text(data.length);
    }).fail(function(data) {
        console.log("Error loading stock data:", data);
        $("#ErrorMessage").text("Failed to load stock items");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function getBillingAddress(issueUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetDispatchBilling";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueUID, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        sessionStorage.setItem("DispatchAddress", JSON.stringify(data));
        
        var url2 = "https://" + license.serverroot + "/api/MobileProjectsGetDestinationBilling";
        $.ajax({
            type: "GET",
            url: url2,
            data: {"IssueUID": issueUID, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            sessionStorage.setItem("DestinationAddress", JSON.stringify(data));
        }).fail(function(data) {
            console.log("Error loading destination billing:", data);
            $("#ErrorMessage").text("Error loading destination billing address.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log("Error loading dispatch billing:", data);
        $("#ErrorMessage").text("Error loading dispatch billing address.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function convertStockIssueHeader(app, billingaddress, destinationaddress) {
    var jFromJob = JSON.parse(sessionStorage.getItem("FromJobInfo"));
    getStockedMaterial(app.IUID, jFromJob[0].job_uid);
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
    return ls;
}

function convertJobInfoToListRole(japp, roleText) {
    // Same structure as convertJobInfoToList, only adds a role badge next to job_code
    var roleBadge =
        (roleText === "Source")
            ? '<span class="badge bg-primary ms-2">Source</span>'
            : '<span class="badge bg-info text-dark ms-2">Destination</span>';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + japp.job_code + roleBadge + '</h5>' +
            '<small>' + japp.short_description + '</small>' +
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


function convertStockTransferBillingAddress(app, billingaddress, destinationaddress) {
    var ls =
        '<div class="d-flex w-100 justify-content-between">' 
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.IssueID + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        dropdown_billingaddress(billingaddress) + dropdown_destinationaddress(destinationaddress); 
        ls = ls+'<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        ls = ls + '<a href="#" onclick="updateStockTransferIssue('+ app.IssueID +')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Update</a>';             
    return  ls;    
}

function updateStockTransferIssue(issueID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var dispatch = $("#dispatchid").val();    
    var destination = $("#destinationid").val();  
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsUpdateIssueBillingAddress";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {"IssueID": issueID,"DispatchID":dispatch,"DestinationID":destination,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Issue billing updated:", data);
        
        var url2 = "https://" + license.serverroot + "/api/MobileProjectsGetMaterialIssueList";
        $.ajax({
            type: "GET",
            url: url2,
            data: { "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            sessionStorage.setItem("IssueList", JSON.stringify(data));
            window.location.href = "issuelist.html";
        }).fail(function(data) {
            console.log("Error loading issue list:", data);
            $("#ErrorMessage").text("Error loading issue list.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log("Error updating issue billing:", data);
        $("#ErrorMessage").text("Error updating billing address.");
        var toastID1 = new bootstrap.Toast($("#ErrorDialog"));
        toastID1.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function dropdown_billingaddress(app) {
    var ls= '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Dispatch Address</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="dispatchid"><option selected></option>'
        for (var i=0; i<app.length;i++)
            ls = ls+'<option value='+ app[i].billing_address_id +' class="form-select form-select-sm font-13 font-500">'+app[i].bill_address+'</option>'; 
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function dropdown_destinationaddress(app) {
    var ls= '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Destination Address</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="destinationid"><option selected></option>'
        for (var i=0; i<app.length;i++)
            ls = ls+'<option value='+ app[i].billing_address_id +' class="form-select form-select-sm font-13 font-500">'+app[i].destination_address+'</option>'; 
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function searchstockListTransferIssue() {
    var value = $("#searchstockListTransferIssue").val().toLowerCase();

    $("#StockList").empty();
    var aList = JSON.parse(sessionStorage.getItem("StockList") || "[]");

    aList.map(function(k, v) {
        if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
            k.materialDesc.toLowerCase().indexOf(value) > -1 ||
            k.lotCode.toLowerCase().indexOf(value) > -1 ||
            k.uomCode.toLowerCase().indexOf(value) > -1) {
            $('#StockList').append(convertStockIntoList(k));
        }
    });
}

function __jn_normResult(resp) {
    // Handle PlantAnApp wrappers: {Result:"[...]"} or array/object
    if (resp && typeof resp === "object" && typeof resp.Result === "string") {
        var s = (resp.Result || "").trim();
        if (s) {
            try { resp = JSON.parse(s); } catch (e) { /* keep */ }
        } else {
            resp = {};
        }
    }
    if (Array.isArray(resp)) return resp[0] || {};
    return resp || {};
}

function delete_stockTransfer_issueLine(issueDetailId) {
    if (!confirm("Delete this item from the Issue Note?")) return false;

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var jobInfo = JSON.parse(sessionStorage.getItem("FromJobInfo") || "[]");
    var issueInfo = JSON.parse(sessionStorage.getItem("StockIssueHeader") || "[]");

    if (!jobInfo || !jobInfo[0] || !issueInfo || !issueInfo[0]) {
        $("#ErrorMessage").text("Missing job or issue information");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    var fromjobUID = jobInfo[0].job_uid;
    var issueUID = issueInfo[0].IUID;

    // Find matching line in cached IssueDetails to get LotID/MaterialID (+ optional keys)
    var details = JSON.parse(sessionStorage.getItem("IssueDetails") || "[]");
    var line = details.find(function (x) { return String(x.issue_detail_id) === String(issueDetailId); });

    if (!line) {
        $("#ErrorMessage").text("Issue line not found. Please refresh and try again.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    var lotId = line.lot_id || line.lotId || line.LotID;
    var materialId = line.material_id || line.materialId || line.MaterialID;

    if (!lotId || !materialId) {
        $("#ErrorMessage").text("Lot/Material not found for this line. Cannot delete.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    var jobScopeId = line.job_scope_id || line.jobScopeId || line.JobScopeID || null;
    var woItemId = line.wo_item_id || line.woItemId || line.WOItemID || null;
    var soDetailId = line.sales_order_detail_id || line.salesOrderDetailId || line.SalesOrderDetailID || null;

    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/mobilescmupsertissueline";

    var payload = {
        "UserID": auth.UserID,
        "Token": auth.Token,
        "IssueUID": issueUID,
        "LotID": lotId,
        "MaterialID": materialId,
        "Quantity": 0,
        "Mode": "SET"
    };

    // Include optional match keys only when present (NULL-safe matching)
    if (jobScopeId !== null && jobScopeId !== "" && jobScopeId !== 0) payload.JobScopeID = jobScopeId;
    if (woItemId !== null && woItemId !== "" && woItemId !== 0) payload.WOItemID = woItemId;
    if (soDetailId !== null && soDetailId !== "" && soDetailId !== 0) payload.SalesOrderDetailID = soDetailId;

    $.ajax({
        type: "POST",
        url: url,
        data: payload
    }).done(function (resp) {
        var r = __jn_normResult(resp);
        var ok = (String(r.ok).toLowerCase() === "true" || r.ok === true);

        if (!ok) {
            $("#ErrorMessage").text(r.message || r.Message || "Unknown Error deleting issue line.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Refresh both lists using existing refresh method
        refreshStockDataAndUI(issueUID, fromjobUID);

    }).fail(function (xhr) {
        $("#ErrorMessage").text("Failed to delete item.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}

async function addStockTransfer_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const scannedText = await window.jnQr.scanText({
            prompt: "Scan Lot barcode"
        });

        let code = (scannedText || "").trim();
        if (!code) return;

        // Put into search box and run existing filter
        $("#searchstockListTransferIssue").val(code);
        searchstockListTransferIssue();

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}
