document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit stock list for issue to waste page ready!");

    var issueforwasteeditinfo = JSON.parse(sessionStorage.getItem("IssueToWasteForEdit"));
    var stockdetailwasteforedit = JSON.parse(sessionStorage.getItem("StockIssueDetToWasteForEdit"));
    var stocklistwasteforedit = JSON.parse(sessionStorage.getItem("StockListForWasteEdit"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   

    console.log(issueforwasteeditinfo);
    console.log(stockdetailwasteforedit);
    console.log(stocklistwasteforedit);

    if (issueforwasteeditinfo) {
        issueforwasteeditinfo.map(function(k, v) {
            $('#JobInfoForWasteIssueEdit').append(convertJobInfoForIssue(k));
        });
        
        issueforwasteeditinfo.map(function(k, v) {
            $('#IssueForWasteForEdit').append(convertStockIssueHeader(k));
        });       
    }

    if (stockdetailwasteforedit) {
        stockdetailwasteforedit.map(function(k, v) {
            $('#StockIssueDetToWasteForEdit').append(convertStockIssueDetails(k));
        });     
    }
    
    if (stocklistwasteforedit && issueforwasteeditinfo && issueforwasteeditinfo.length > 0) {
        stocklistwasteforedit.map(function(k, v) {
            $('#StockListForWasteEdit').append(convertStockIntoList(k, strissueuid, issueforwasteeditinfo[0].job_uid));
        });         
    }

    // Scan button (jQuery Mobile safe)
    $(document).off("vclick", "#btnScanLotSearchWasteEdit").on("vclick", "#btnScanLotSearchWasteEdit", function (e) {
        e.preventDefault();
        e.stopPropagation();
        wasteEdit_scanLotToSearch();
        return false;
    });

    
    setTimeout(function() {
        var count = stocklistwasteforedit ? stocklistwasteforedit.length : 0;
        console.log(count);
        $("#stockCountForProject").text(count);
    }, 1000);
});

function convertStockIssueDetails(app) {
    if (!app) return '';

    var issueDetailId = app.issue_detail_id || app.IssueDetailID || app.issueDetailId;

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
            'data-bs-toggle="collapse" href="#issued_' + issueDetailId + '" role="button" aria-expanded="false" aria-controls="issued_' + issueDetailId + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + (app.material_code || 'N/A') + '</h5>' +
                '<small>' + (app.uom_code || '') + '</small>' +
            '</div>' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<small>' + (app.material_description || '') + '</small>' +
                '<small>' + (app.quantity || '0') + '</small>' +
            '</div>' +
        '</a>' +

        '<div class="collapse" id="issued_' + issueDetailId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + (app.issue_date || '') + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<a href="#" onclick="return wasteEdit_deleteIssueLine(' + issueDetailId + ');" ' +
                           'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light">' +
                           '<i class="fa fa-trash-alt me-1"></i>Delete</a>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function convertStockIntoList(app, issueuid, jobuid) {
    if (!app) return '';

    var loc = (app.locationDesc || "").toString().trim();
    var locBadge = loc ? '<span class="badge bg-secondary mt-1">' + loc + '</span>' : '';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
            'data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="app_' + app.lotId + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + (app.lotCode || 'N/A') + '</h5>' +
                '<div class="text-end">' +
                    '<div><small>' + (app.uomCode || '') + '</small></div>' +
                    locBadge +
                '</div>' +
            '</div>' +
            '<p class="mb-1">' + (app.materialCode || '') + '</p>' +
            '<div class="d-flex w-100 justify-content-between"><small>' + (app.materialDesc || '') + '</small></div>' +
        '</a>' +

        '<div class="collapse" id="app_' + app.lotId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + (app.currentStock || '0') + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
                        '<div class="col-6">' +
                            '<input type="number" class="form-control" ' +
                                'id="qty_to_pick_' + app.lotId + '" min="0" max="' + app.currentStock + '" placeholder="0" step="0.01">' +
                        '</div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        // IMPORTANT: "return" to stop jQuery Mobile navigation and let AJAX finish
                        '<a href="#" onclick="return saveStockIssueForWasteForEdit(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\');" ' +
                           'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Save</a>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    if (!auth || !license) {
        showError("Authentication error. Please login again.");
        return false;
    }
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "IssueUID": strissueuid,
                "UserID": auth.UserID, 
                "Token": auth.Token
            },
            timeout: 30000
        }).done(function(data) {
            console.log("Stock details loaded:", data);
            sessionStorage.setItem("StockIssueDetToWasteForEdit", JSON.stringify(data));
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.log("Error loading stock details:", xhr, status, error);
            if (xhr.status === 0) {
                showError("Network error. Please check your connection.");
            } else if (xhr.status === 401) {
                showError("Authentication failed. Please login again.");
            } else {
                showError("Error loading stock details: " + (xhr.responseText || error));
            }
            reject(xhr);
        }).always(function() {
            $('body').removeClass('busy');
        });        
    });
}

function saveStockIssueForWasteForEdit(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_"+lotId).val();
    qtypicked = parseFloat(qtypicked);
  
    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        showError("Please enter a valid quantity between 0 and " + currentStock);
        return false;
    } 
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    if (!auth || !license) {
        showError("Authentication error. Please login again.");
        return false;
    }
      
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToWaste";
    
    $('body').addClass('busy');
    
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
        },
        timeout: 30000
    }).done(function(data) {
        console.log("Stock issue saved successfully");
        
        // Use Promise.all to handle multiple async operations
        Promise.all([
            getStockDetail(),
            getStockIssueList(issueuid, jobuid)
        ]).then(function() {
            window.location.href = "editStocklistForIssueToWaste.html?jobuid="+jobuid+"&issueuid="+issueuid;
        }).catch(function(error) {
            console.error("Error refreshing data:", error);
            // Still redirect even if refresh fails
            window.location.href = "editStocklistForIssueToWaste.html?jobuid="+jobuid+"&issueuid="+issueuid;
        });
    }).fail(function(xhr, status, error) {
        console.log("Error saving stock issue:", xhr, status, error);
        if (xhr.status === 0) {
            showError("Network error. Please check your connection.");
        } else if (xhr.status === 401) {
            showError("Authentication failed. Please login again.");
        } else {
            showError("Error saving stock issue: " + (xhr.responseText || error));
        }
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockIssueList(issueuid, jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    if (!auth || !license) {
        showError("Authentication error. Please login again.");
        return Promise.reject("Authentication error");
    }
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";    
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID, 
                "Token": auth.Token, 
                "IssueUID": issueuid, 
                "JobUID": jobuid
            },
            timeout: 30000
        }).done(function(data) {
            console.log("Stock list refreshed");
            sessionStorage.setItem("StockListForWasteEdit", JSON.stringify(data));
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.log("Error loading stock list:", xhr, status, error);
            if (xhr.status === 0) {
                showError("Network error loading stock list.");
            } else {
                showError("Error loading stock list: " + (xhr.responseText || error));
            }
            reject(xhr);
        });
    });
}

function convertStockIssueHeader(app) {
    if (!app) return '';
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (app.issue_code || 'N/A') +'</h5>';
        
    if (!app.approved_on || app.approved_on === "") {
        ls += '<small><span class="badge bg-secondary">Created</span></small>';
    } else {
        ls += '<small><span class="badge bg-success">Approved</span></small>';   
    }
    
    ls += '</div>' +       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + (app.issue_date || '') +'</small></div>' +
        '</div></a>';
    return ls;    
}

function convertJobInfoForIssue(japp) {
    if (!japp) return '';
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (japp.job_code || 'N/A') +
        '</h5><small>' + (japp.short_description || '') + '</small>' +
        '</div>' +
        '<p class="mb-1">' + (japp.zone_name || '') + '</p>' +
        '<div class="d-flex w-100 justify-content-end">' +
        '<span class="badge bg-success">' + (japp.job_status || 'Unknown') + '</span>' +
        '</div></a>';        
    return ls;
}

// Utility function for showing errors
function showError(message) {
    $("#ErrorMessage").text(message);
    var toastID = new bootstrap.Toast($("#ErrorDialog"));
    toastID.show();
}

function searchMaterialForIssue() {
    var value = ($("#searchMaterialForIssue").val() || "").toLowerCase().trim();

    $("#StockListForWasteEdit").empty();

    var stockListStr = sessionStorage.getItem("StockListForWasteEdit");
    var issueHdrStr = sessionStorage.getItem("IssueToWasteForEdit");

    if (!stockListStr || !issueHdrStr) return;

    var aList = [];
    var hdr = [];
    try { aList = JSON.parse(stockListStr) || []; } catch (e) { aList = []; }
    try { hdr = JSON.parse(issueHdrStr) || []; } catch (e) { hdr = []; }

    if (!hdr.length) return;

    var jobuid = hdr[0].job_uid;

    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');

    aList.forEach(function (k) {
        if (!value) {
            $('#StockListForWasteEdit').append(convertStockIntoList(k, strissueuid, jobuid));
            return;
        }

        var hit =
            (k.materialCode && k.materialCode.toLowerCase().indexOf(value) > -1) ||
            (k.materialDesc && k.materialDesc.toLowerCase().indexOf(value) > -1) ||
            (k.lotCode && k.lotCode.toLowerCase().indexOf(value) > -1) ||
            (k.uomCode && k.uomCode.toLowerCase().indexOf(value) > -1) ||
            (k.locationDesc && k.locationDesc.toLowerCase().indexOf(value) > -1);

        if (hit) {
            $('#StockListForWasteEdit').append(convertStockIntoList(k, strissueuid, jobuid));
        }
    });
}


function wasteEdit_deleteIssueLine(issueDetailId) {
    var auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
    var license = JSON.parse(sessionStorage.getItem("license") || "{}");

    if (!auth.UserID || !auth.Token || !license.serverroot) {
        showError("Session not available. Please login again.");
        return false;
    }

    // Need jobuid for refresh
    var hdr = [];
    try { hdr = JSON.parse(sessionStorage.getItem("IssueToWasteForEdit") || "[]"); } catch (e) { hdr = []; }
    var jobuid = (hdr && hdr.length > 0) ? hdr[0].job_uid : "";

    if (!jobuid) {
        showError("Job context missing. Please go back and open the Issue again.");
        return false;
    }

    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');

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
        // Reload from server so we don't use stale session data
        Promise.all([
            getStockDetail(),                 // refresh IssueDetails
            getStockIssueList(issueuid, jobuid) // refresh StockList
        ]).then(function () {
            window.location.href = "editStocklistForIssueToWaste.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
        }).catch(function () {
            window.location.reload();
        });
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
        showError(msg);
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}


async function wasteEdit_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            showError("QR scanner not available.");
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        var code = (scannedText || "").trim();
        if (!code) return;

        $("#searchMaterialForIssue").val(code);
        searchMaterialForIssue();

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) showError(msg);
    }
}
