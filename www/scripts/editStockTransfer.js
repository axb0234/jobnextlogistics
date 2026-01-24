document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

// ------------------------------
// Globals used by scan / refresh
// ------------------------------
var __jnTransferIssueUID = "";
var __jnTransferFromJobUID = "";
var __jnTransferToJobUID = "";


$(document).ready(function() {
    console.log("Edit stock transfer page ready!");
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuidfromurl = urlParams.get('issueuid');
    __jnTransferIssueUID = issueuidfromurl || "";

    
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

        // Clear containers first (prevents duplicate rendering on re-entry in JQM)
        $('#FromJobInfoForIssueForEdit').empty();
        $('#ToJobInfoForIssueForEdit').empty();
        $('#StockIssueHeaderInfoForEdit').empty();
        $('#StockIssueDetailsForEdit').empty();
        $('#StockListForEdit').empty();

        // Render Source job (From)
        if (Array.isArray(jFromInfo) && jFromInfo.length) {
            var fj = jFromInfo[0];
            __jnTransferFromJobUID = (fj.job_uid || fj.JobUID || fj.jobUid || "");
            $('#FromJobInfoForIssueForEdit').append(convertJobInfoToListRole(fj, "Source", "bg-primary"));
        }

        // Render Destination job (To)
        if (Array.isArray(jToInfo) && jToInfo.length) {
            var tj = jToInfo[0];
            __jnTransferToJobUID = (tj.job_uid || tj.JobUID || tj.jobUid || "");
            $('#ToJobInfoForIssueForEdit').append(convertJobInfoToListRole(tj, "Destination", "bg-info"));
        }


    // Display issue 
    renderStockIssueHeaderInfo(stockIssueHeader);



    
    // Load fresh data in background
    if (jFromInfo.length > 0) {
        getStockedMaterial(issueuidfromurl, jFromInfo[0].job_uid);
        getStockDetail(issueuidfromurl);
    }

     editTransfer_wireNextStepButtons();
     editTransfer_wireScanButton()

});

function renderStockIssueHeaderInfo(stockIssueHeader) {
    $('#StockIssueHeaderInfoForEdit').empty();

    if (!Array.isArray(stockIssueHeader)) stockIssueHeader = [];
    if (!stockIssueHeader.length) return;

    // FIX: some responses/session caches contain duplicates; render only the first row
    $('#StockIssueHeaderInfoForEdit').append(convertStockIssueHeader(stockIssueHeader[0]));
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
        var stockListForEdit = data;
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


    }).fail(function(data) {
        console.log("Error refreshing stock:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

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
            // Display issue details (already transferred materials)
            var stockIssueDetails = data;
        if (stockIssueDetails && stockIssueDetails.length > 0) {
            stockIssueDetails.map(function(k, v) {
                $('#StockIssueDetailsForEdit').append(convertStockIssueDetails(k, issueuid,
                __jnTransferFromJobUID,
                __jnTransferToJobUID));
            });
            $("#stockdetCount").text(stockIssueDetails.length);
        } else {
            $('#StockIssueDetailsForEdit').append('<div class="text-center p-3 text-muted">No materials transferred yet</div>');
            $("#stockdetCount").text("0");
        }
    
    }).fail(function(data) {
        console.log("Error refreshing stock details:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });        

    return true;
}

function convertStockIssueDetails(k) {
    var issueDetId = k.issue_detail_id;

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#detail_' + issueDetId + '" role="button" aria-expanded="false" aria-controls="detail_' + issueDetId + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + k.material_code + '</h5>' +
                '<small>' + k.uom_code + '</small>' +
            '</div>' +
            '<p class="mb-1">' + k.material_description + '</p>' +
            '<div class="d-flex w-100 justify-content-between"><small></small><strong>' + k.quantity + '</strong></div>' +
        '</a>' +
        '<div class="collapse" id="detail_' + issueDetId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<a href="#" onclick="editTransfer_deleteIssueDetail(' + issueDetId + '); return false;" ' +
                       'class="btn btn-xxs rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-dark text-white">' +
                        '<i class="fa fa-trash-alt me-2"></i>DELETE</a>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function convertStockIntoList(app, issueuid, jobuid, tojobuid) {
    var loc = (app.locationDesc || "").toString().trim();
    var locBadge = loc ? '<span class="badge bg-secondary mt-1">' + loc + '</span>' : '';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
           'data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + app.lotCode + '</h5>' +
                '<div class="text-end">' +
                    '<div><small>' + app.uomCode + '</small></div>' +
                    locBadge +
                '</div>' +
            '</div>' +
            '<p class="mb-1">' + app.materialCode + '</p>' +
            '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>' +
        '</a>' +

        '<div class="collapse" id="app_' + app.lotId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + app.currentStock + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">' +
                            '<input type="number" size="10" placeholder="0" min="0" max="' + app.currentStock + '" id="qty_to_pick_' + app.lotId + '">' +
                        '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<a href="#" onclick="save_stockTransfer_detail(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\',\'' + tojobuid + '\');" ' +
                           'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Save</a>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function save_stockTransfer_detail(lotId, currentStock, issueUID, fromjobUID, tojobUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var qtypicked = $("#qty_to_pick_"+lotId).val();    
    
    qtypicked = parseFloat(qtypicked);
    
    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        $("#ErrorMessage").text("Please enter a valid quantity between 1 and " + currentStock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    issueUID = __jnTransferIssueUID;
    fromjobUID = __jnTransferFromJobUID;
    
    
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

function convertJobInfoToListRole(japp, roleText, roleClass) {
    if (!japp) return "";

    var jobCode = (japp.job_code || japp.jobCode || "").toString();
    var region = (japp.region_name || japp.region || "").toString();
    var jobName = (japp.job_name || japp.jobName || "").toString();
    var status = (japp.job_status || japp.jobStatus || "").toString();
    var office = (japp.office_name || japp.officeName || "").toString();

    var badge = roleText
        ? '<span class="badge ' + (roleClass || "bg-primary") + ' ms-2" style="font-size:11px;">' + roleText + '</span>'
        : "";

    var ls =
        '<div class="card card-style mt-3 mb-1">' +
          '<div class="content">' +
            '<div class="d-flex w-100 justify-content-between">' +
              '<h5 class="mb-1">' + jobCode + ' ' + badge + '</h5>' +
              '<small>' + office + '</small>' +
            '</div>' +
            '<p class="mb-1">' + region + '</p>' +
            '<div class="d-flex w-100 justify-content-between">' +
              '<small><a href="#">' + jobName + '</a></small>' +
              '<span class="badge bg-success">' + status + '</span>' +
            '</div>' +
          '</div>' +
        '</div>';

    return ls;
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

function editTransfer_deleteIssueDetail(issueDetailId) {
    var auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
    var license = JSON.parse(sessionStorage.getItem("license") || "{}");

    if (!auth.UserID || !auth.Token || !license.serverroot) {
        $("#ErrorMessage").text("Session not available. Please login again.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/mobilescmdeleteissuedetail";

    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueDetailID": String(issueDetailId)
        }
    }).done(function () {
        // Refresh from server so UI is never stale
        editTransfer_refreshIssueDetailsAndStock();
    }).fail(function (xhr) {
        var msg = "Unknown Error deleting issue line.";
        try {
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (rr && typeof rr.Result === "string" && rr.Result) {
                    try { rr = JSON.parse(rr.Result); } catch (e) {}
                }
                if (Array.isArray(rr) && rr.length) rr = rr[0];
                msg = rr.message || rr.Message || msg;
            }
        } catch (e) {}

        $("#ErrorMessage").text(msg);
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}

function editTransfer_refreshIssueDetailsAndStock() {
    var auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
    var license = JSON.parse(sessionStorage.getItem("license") || "{}");
    if (!license.serverroot || !__jnTransferIssueUID) return;

    // Refresh data
        getStockedMaterial(__jnTransferIssueUID, __jnTransferFromJobUID);
        getStockDetail(__jnTransferIssueUID);
        
        // Reload page after delay
        setTimeout(function() {
            window.location.href = "editStockTransfer.html?issueuid="+__jnTransferIssueUID;
        }, 1000);

   
}


function editTransfer_wireNextStepButtons() {
    $(document).off("vclick", "#btnBackToIssueList").on("vclick", "#btnBackToIssueList", function (e) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = "issuelist.html";
        return false;
    });

    $(document).off("vclick", "#btnRequestIssueApproval").on("vclick", "#btnRequestIssueApproval", function (e) {
        e.preventDefault();
        e.stopPropagation();

        var hdr = null;
        try {
            var arr = JSON.parse(sessionStorage.getItem("StockIssueHeaderInfoForEdit") || "[]");
            hdr = (Array.isArray(arr) && arr.length) ? arr[0] : null;
        } catch (ex) { hdr = null; }

        if (!hdr) {
            $("#ErrorMessage").text("Issue header not found. Please go back and open the Issue again.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        var issueCode = hdr.issue_code || hdr.IssueCode || hdr.issueCode || hdr.Code;
        var issueId = hdr.issue_id || hdr.IssueID || hdr.issueId || hdr.IssueId;

        if (!issueCode || !issueId) {
            $("#ErrorMessage").text("Issue details missing (IssueCode/IssueID).");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return false;
        }

        if (typeof window.landing_approveIssue === "function") {
            landing_approveIssue(issueCode, issueId);
        } else {
            $("#ErrorMessage").text("Approval function not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
        }

        return false;
    });
}

function editTransfer_wireScanButton() {
    $(document).off("vclick", "#btnScanLotSearchTransferEdit").on("vclick", "#btnScanLotSearchTransferEdit", function (e) {
        e.preventDefault();
        e.stopPropagation();
        editTransfer_scanLotToSearch();
        return false;
    });
}

async function editTransfer_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        var code = (scannedText || "").trim();
        if (!code) return;

        $("#searchstockListForStockTransfer").val(code);
        searchstockListForStockTransfer();

        var el = document.getElementById("StockListForEdit");
        if (el && typeof el.scrollIntoView === "function") {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}
