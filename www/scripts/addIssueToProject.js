/*
===============================================================================
  File      : scripts/addIssueToProject.js
  Purpose   : Stock Issue To Project screen (addIssueToProject.html)
              Adds optional "Issue" action per Lot to upsert issue line WITHOUT job scope.
              Existing "Select Job Scope" flow is retained unchanged.

  Author    : JobNext Developer
  Date      : 2026-01-06
===============================================================================
*/

document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

// Current screen context (set on page load)
var __jnIssueUID = null;
var __jnJobUID = null;

/* =========================================================
   Next Step buttons (Add Issue To Project)
   - Back to Issue Notes
   - Request Approval (same logic as landing_approveIssue)
   ========================================================= */

function __jn_getCurrentIssueHeader() {
    // StockIssueForProject is already used in this page
    try {
        var hdr = JSON.parse(sessionStorage.getItem("StockIssueForProject")) || [];
        if (Array.isArray(hdr) && hdr.length > 0) return hdr[0];
    } catch (e) { }
    return null;
}

function __jn_requestIssueApproval(issueCode, issueId) {
    // Prefer the existing global function if present
    if (typeof landing_approveIssue === "function") {
        return landing_approveIssue(issueCode, issueId);
    }

    // Fallback: same implementation as landing_approveIssue
    console.log("Approval request for Issue fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueApprovalRequest";

    $.ajax({
        type: "POST",
        url: url,
        data: { "Code": issueCode, "IssueID": issueId, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function (data) {
        console.log(data);
        window.location.href = "issuelist.html";
    }).fail(function (data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return true;
}


$(document).ready(function () {
    console.log("approval page ready!");
    var projectJobInfo = JSON.parse(sessionStorage.getItem("JobInfoOfProject"));
    var stockIssueHeader = JSON.parse(sessionStorage.getItem("StockIssueForProject"));





    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');
    var strjobuid   = urlParams.get('jobuid');

    // store globally for delete + refresh
    __jnIssueUID = strissueuid;
    __jnJobUID   = strjobuid;


    console.log(projectJobInfo);
    console.log(stockIssueHeader);

    // Display job info first
    projectJobInfo.map(
        function (k, v) {
            $('#JobInfoOfProject').append(convertJobInfoToList(k));
        }
    );

    stockIssueHeader.map(
        function (k, v) {
            $('#StockIssueForProject').append(convertStockIssueHeader(k, strissueuid, strjobuid));
        }
    );

    // Scan Lot button hook (same pattern as mrnlist)
    $(document).off("click", "#btnScanLotSearch").on("click", "#btnScanLotSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        addIssue_scanLotToSearch();
    });


    // Load stock items with proper sequencing
    loadStockItemsSequentially(strissueuid, strjobuid);
});

// ---------- Next Step buttons (jQuery Mobile safe) ----------
function __jn_safeInt(v) {
    var n = parseInt(v, 10);
    return isNaN(n) ? v : n;
}

// Delegated vclick handlers (works reliably with jQuery Mobile)
$(document).off("vclick", "#btnBackToIssueList").on("vclick", "#btnBackToIssueList", function (e) {
    e.preventDefault();
    e.stopPropagation();
    console.log("Back to Issue Notes clicked");
    window.location.href = "issuelist.html";
    return false;
});

$(document).off("vclick", "#btnRequestIssueApproval").on("vclick", "#btnRequestIssueApproval", function (e) {
    e.preventDefault();
    e.stopPropagation();
    console.log("Request Approval clicked");

    // Read current issue header from session (same as this page already uses)
    var hdr = null;
    try {
        var tmp = JSON.parse(sessionStorage.getItem("StockIssueForProject")) || [];
        hdr = (Array.isArray(tmp) && tmp.length > 0) ? tmp[0] : null;
    } catch (ex) { hdr = null; }

    if (!hdr) {
        $("#ErrorMessage").text("Issue header not found. Please go back and open the Issue again.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    var issueCode = hdr.IssueCode || hdr.issueCode || hdr.Code;
    var issueId   = hdr.IssueID   || hdr.issueId   || hdr.IssueId;

    if (!issueCode || !issueId) {
        $("#ErrorMessage").text("Issue details missing (IssueCode/IssueID).");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    // Use EXACT same function you referenced (must exist in landing.js)
    if (typeof landing_approveIssue !== "function") {
        $("#ErrorMessage").text("landing_approveIssue() not found. Ensure landing.js is loaded.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    return landing_approveIssue(issueCode, __jn_safeInt(issueId));
});
// -----------------------------------------------------------



function loadStockItemsSequentially(issueuid, jobuid) {
    console.log("Loading stock items for issue:", issueuid, "job:", jobuid);

    // First get stocked material
    getStockedMaterial(issueuid, jobuid).then(function () {
        console.log("Stocked material loaded, now loading stock details");

        // Then get stock details
        return getStockDetail(issueuid);
    }).then(function () {
        console.log("Stock details loaded, now populating UI");

        // Finally populate the UI
        populateStockList(issueuid, jobuid);
    }).catch(function (error) {
        console.error("Error in sequential loading:", error);
        $("#ErrorMessage").text("Error loading stock information.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

        // Try to populate with whatever data we have
        populateStockList(issueuid, jobuid);
    });
}

function populateStockList(issueuid, jobuid) {
    // Clear existing lists first
    $('#StockList').empty();
    $('#StockIssueDetails').empty();

    // Get stock list from session storage
    var stockListStr = sessionStorage.getItem("StockList");
    if (stockListStr) {
        var stockList = JSON.parse(stockListStr);
        console.log("Raw stock list from API:", stockList.length, "items");

        // Get the actual job info to find the correct job ID for filtering
        var projectJobInfo = JSON.parse(sessionStorage.getItem("JobInfoOfProject"));
        var actualJobId = null;

        if (projectJobInfo && projectJobInfo.length > 0) {
            // Extract the actual job ID from the job info
            actualJobId = projectJobInfo[0].job_id;
            console.log("Selected job ID for filtering:", actualJobId);
        }

        // Show all available job IDs in the data for debugging
        var availableJobIds = [...new Set(stockList.map(item => item.jobId || item.WarehouseJobID))];
        console.log("Available job IDs in stock data:", availableJobIds);

        // TEMPORARY CLIENT-SIDE FILTERING - Filter to only show items for the selected job
        var filteredStockList;

        if (actualJobId) {
            filteredStockList = stockList.filter(function (item) {
                // Try multiple possible job ID fields and convert to string for comparison
                var itemJobId = String(item.jobId || item.WarehouseJobID || '');
                var selectedJobId = String(actualJobId);

                return itemJobId === selectedJobId;
            });
        } else {
            // If we can't determine the job ID, show all items (fallback)
            console.log("Could not determine job ID, showing all items");
            filteredStockList = stockList;
        }

        console.log("Filtered stock list for job:", filteredStockList.length, "items");

        if (filteredStockList.length > 0) {
            console.log("Sample filtered items:", filteredStockList.slice(0, 3));
        } else if (actualJobId) {
            console.log(`No items found for job ID ${actualJobId}. This might be normal if no stock is allocated to this job.`);
            // Show all items as fallback so user can still see the interface
            console.log("Showing all items as fallback");
            filteredStockList = stockList;
        }

        filteredStockList.map(function (k, v) {
            $('#StockList').append(convertStockIntoList(k, issueuid, jobuid));
        });

        // Update stock count with filtered count
        setTimeout(function () {
            $("#stockCountForProject").text(filteredStockList.length);
        }, 500);
    } else {
        console.log("No stock list found in session storage");
    }

    // Get stock issue details from session storage
    var stockIssueDetailsStr = sessionStorage.getItem("IssueDetails");
    if (stockIssueDetailsStr) {
        var stockIssueDetails = JSON.parse(stockIssueDetailsStr);
        console.log("Populating issue details with", stockIssueDetails.length, "items");

        stockIssueDetails.map(function (k, v) {
            $('#StockIssueDetails').append(convertStockIssueDetails(k));
        });
    }
}

function getMaterialInfo(materialid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetMaterialInfo";

    return new Promise(function (resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: { "MATID": materialid, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function (data) {
            console.log("Material info loaded for material:", materialid);
            sessionStorage.setItem("MaterialInfo", JSON.stringify(data));
            resolve(data);
        }).fail(function (data) {
            console.log("Error loading material info:", data);
            $("#ErrorMessage").text("Unknown Error loading material info.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        }).always(function () {
            $('body').removeClass('busy');
        });
    });
}

function convertStockIssueDetails(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
        'data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<h5 class="mb-1">' + app.material_code + '</h5>' +
                '<small>' + app.uom_code + '</small>' +
            '</div>' +
            '<div class="d-flex w-100 justify-content-between">' +
                '<small>' + (app.material_description || '') + '</small>' +
                '<small>' + (app.quantity || '') + '</small>' +
            '</div>' +
        '</a>' +

        '<div class="collapse" id="app_' + app.issue_detail_id + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + (app.issue_date || '') + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Job Scope Code</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + (app.job_scope_code || '') + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Scope Desc</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + (app.job_scope_description || '') + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        // NEW: Delete button
                        '<div class="col-12">' +
                            '<a href="#" onclick="deleteIssueLineFromIssue(' + app.issue_detail_id + '); return false;" ' +
                            'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light">Delete</a>' +
                        '</div>' +

                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function getStockDetail(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";

    console.log("Calling getStockDetail with URL:", url);
    console.log("Parameters:", { IssueUID: issueuid, UserID: auth.UserID, Token: auth.Token });

    return new Promise(function (resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: { "IssueUID": issueuid, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function (data) {
            console.log("Stock details loaded:", data ? data.length : 0, "items");
            sessionStorage.setItem("IssueDetails", JSON.stringify(data));
            resolve(data);
        }).fail(function (data) {
            console.log("Error loading stock details:", data);
            console.log("Status:", data.status, "StatusText:", data.statusText);
            $("#ErrorMessage1").text("Unknown Error loading stock details.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        }).always(function () {
            $('body').removeClass('busy');
        });
    });
}

function convertStockIntoList(app, issueuid, jobuid) {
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
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>';
    ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="10" placeholder=0 id="qty_to_pick_' + app.lotId + '"></p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';

    /*
      NEW: Issue button (job scope optional)
      - Calls /api/mobilescmupsertissueline WITHOUT JobScopeID
      - Existing Select Job Scope flow remains unchanged
    */
    ls = ls + '<a href="#" onclick="issueLotToProjectWithoutJobScope(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\',' + app.materialId + ');" ' +
        'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-green-dark bg-green-light">Issue</a>';

    // Existing button (UNCHANGED behavior)
    ls = ls + '<a href="#" id="mr_adding" onclick="selectJobScopeForProjectDetail(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\',' + app.materialId + ');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select Job Scope</a>';
    return ls;
}

/* =========================================================================================
   NEW: Upsert issue line without JobScopeID (JobScopeID is optional/null)
   ========================================================================================= */
function issueLotToProjectWithoutJobScope(lotId, currentStock, issueuid, jobuid, materialid) {
    console.log("Issuing lot without job scope:", lotId, currentStock, issueuid, jobuid, materialid);

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    if (!auth || !license || !license.serverroot) {
        $("#ErrorMessage").text("Session not available. Please login again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    var qtypickedRaw = $("#qty_to_pick_" + lotId).val();
    var qtypicked = parseFloat(qtypickedRaw);

    if (qtypickedRaw === "" || isNaN(qtypicked) || qtypicked <= 0 || parseFloat(qtypicked) > parseFloat(currentStock)) {
        $("#ErrorMessage").text("Qty accepted should not be zero or empty. Qty to be picked up should be less than or equal to stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }

    // Best-effort resolve LotUID from cached StockList (optional, not required if LotID is provided)
    var lotUid = null;
    try {
        var stockListStr = sessionStorage.getItem("StockList");
        if (stockListStr) {
            var stockList = JSON.parse(stockListStr);
            var match = stockList.find(function (x) { return String(x.lotId) === String(lotId); });
            if (match) {
                lotUid = match.lotUID || match.lotUid || match.LotUID || match.LotUid || match.lot_uid || null;
            }
        }
    } catch (e) {
        console.log("Could not resolve LotUID (non-fatal):", e);
    }

    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/mobilescmupsertissueline";

    // IMPORTANT: Do NOT send JobScopeID at all (job scope optional; user can skip it)
    var payload = {
        "UserID": auth.UserID,
        "Token": auth.Token,
        "IssueUID": issueuid,
        "LotID": lotId,
        "MaterialID": materialid,
        "Quantity": qtypicked,
        "Mode": "ADD"
    };

    if (lotUid) {
        payload["LotUID"] = lotUid;
    }

    $.ajax({
        type: "POST",
        url: url,
        data: payload
    }).done(function (response) {
        console.log("Upsert issue line response:", response);

        var r = response;
        if (Array.isArray(response) && response.length > 0) r = response[0];

        var okVal = (r && (r.ok !== undefined)) ? r.ok : null;
        var ok = (String(okVal).toLowerCase() === "true" || okVal === true);

        if (!ok) {
            var msg = (r && (r.message || r.Message)) ? (r.message || r.Message) : "Unknown Error saving issue line.";
            $("#ErrorMessage").text(msg);
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            return;
        }

        // Clear the qty textbox after successful issue
        $("#qty_to_pick_" + lotId).val("");

        // Refresh lists (stock + issue details) to reflect new/updated line
        loadStockItemsSequentially(issueuid, jobuid);

    }).fail(function (xhr) {
        console.log("Error calling mobilescmupsertissueline:", xhr);

        var msg = "Unknown Error saving issue line.";
        try {
            // Try to surface any server error message if present
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (Array.isArray(rr) && rr.length > 0) rr = rr[0];
                msg = rr.message || rr.Message || msg;
            }
        } catch (e) { }

        $("#ErrorMessage").text(msg);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

    }).always(function () {
        $('body').removeClass('busy');
    });

    return true;
}

function deleteIssueLineFromIssue(issueDetailId) {
    //if (!confirm("Delete this item from the Issue Note?")) return false;

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    if (!auth || !license || !license.serverroot || !__jnIssueUID || !__jnJobUID) {
        $("#ErrorMessage").text("Session not available. Please login again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    // Find the line in cached IssueDetails so we can send the correct matching keys
    var details = [];
    try { details = JSON.parse(sessionStorage.getItem("IssueDetails")) || []; } catch (e) { details = []; }

    var line = details.find(function (x) { return String(x.issue_detail_id) === String(issueDetailId); });
    if (!line) {
        $("#ErrorMessage").text("Could not find issue line to delete. Please refresh and try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

  
    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/mobilescmdeleteissuedetail";

    var payload = {
        "UserID": auth.UserID,
        "Token": auth.Token,
        "IssueDetailID": String(issueDetailId)
        
    };

   
    $.ajax({
        type: "POST",
        url: url,
        data: payload
    }).done(function (response) {
        // Handle PlantAnApp wrapper styles: array, object, or {Result:"[...]"}
        var data = response;


        // Refresh BOTH: IssueDetails + StockList
        loadStockItemsSequentially(__jnIssueUID, __jnJobUID);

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
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}


function selectJobScopeForProjectDetail(lotId, currentStock, issueuid, jobuid, materialid) {
    console.log("Selecting job scope for:", lotId, currentStock, issueuid, jobuid, materialid);

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var qtypicked = $("#qty_to_pick_" + lotId).val();

    if (qtypicked == "" || qtypicked == 0 || parseFloat(qtypicked) > parseFloat(currentStock)) {
        $("#ErrorMessage").text("Qty accepted should not be zero or empty. Qty to be picked up should be less than or equal to stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobScopeList";

    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function (data) {
        console.log("Job scope list loaded:", data);
        sessionStorage.setItem("JobScopeList", JSON.stringify(data));

        // Get material info first, then navigate
        getMaterialInfo(materialid).then(function () {
            window.location.href = "jobScopeList.html?jobuid=" + jobuid + "&issueuid=" + issueuid + "&lotid=" + lotId + "&qtypicked=" + qtypicked;
        }).catch(function (error) {
            console.error("Error getting material info:", error);
            // Navigate anyway
            window.location.href = "jobScopeList.html?jobuid=" + jobuid + "&issueuid=" + issueuid + "&lotid=" + lotId + "&qtypicked=" + qtypicked;
        });
    }).fail(function (data) {
        console.log("Error loading job scope list:", data);
        $("#ErrorMessage").text("Unknown Error loading job scope list.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockedMaterial(issueUID, fromJobUID) {
    console.log("Getting stocked material for issue:", issueUID, "job:", fromJobUID);

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockedMaterial";

    console.log("Calling getStockedMaterial with URL:", url);
    console.log("Parameters:", { IssueUID: issueUID, FromJobUID: fromJobUID, UserID: auth.UserID, Token: auth.Token });

    return new Promise(function (resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: { "IssueUID": issueUID, "FromJobUID": fromJobUID, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function (data) {
            console.log("Stocked material loaded:", data ? data.length : 0, "items");
            if (data && data.length > 0) {
                console.log("Sample items from API response:", data.slice(0, 3));
            }
            sessionStorage.setItem("StockList", JSON.stringify(data));
            resolve(data);
        }).fail(function (data) {
            console.log("Error loading stocked material:", data);
            console.log("Status:", data.status, "StatusText:", data.statusText);
            $("#ErrorMessage").text("Unknown Error loading stocked material.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        }).always(function () {
            $('body').removeClass('busy');
        });
    });
}

function convertStockIssueHeader(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IssueID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode + '</h5>' +
        '<class="d-flex w-100 justify-content-end">';
    if (app.ApprovedDate == "")
        ls = ls + '<small><span class="badge bg-secondary">Created</span></small>';
    else
        ls = ls + '<small><span class = "badge bg-success"">Approved</span></small>';
    ls = ls + '</div>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate + '</small></div>';
    ls = ls + '</div></a>';
    return ls;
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

// Add search functionality
function searchMaterialForIssue() {
    var value = $("#searchMaterialForIssue").val().toLowerCase();
    $("#StockList").empty();

    var stockListStr = sessionStorage.getItem("StockList");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');
        var strjobuid = urlParams.get('jobuid');

        aList.map(function (k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 ||
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1) {
                $('#StockList').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        });
    }
}

async function addIssue_scanLotToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Open camera and scan (Code 93 barcode / lot code)
        const scannedText = await window.jnQr.scanText({
            prompt: "Scan Lot barcode"
        });

        // If barcode is like "LOT:OPEN/31" then extract only the code
        let code = scannedText;
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(scannedText);
            if (parsed && parsed.entityType === "LOT" && parsed.entityCode) {
                code = parsed.entityCode;
            }
        }

        code = (code || "").trim();
        if (!code) return;

        // Put into search box and trigger existing filter
        $("#searchMaterialForIssue").val(code);
        searchMaterialForIssue();

    } catch (e) {
        // Cancel is expected sometimes; only show message for real failures
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}
