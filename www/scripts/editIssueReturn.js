document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit issue return page ready!");
    
    // Get URL parameters
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueUIDStr = urlParams.get('issueuid');
    
    // Add null safety for session storage
    var stockIssueReturnEdit = JSON.parse(sessionStorage.getItem("IssueReturnHdrForEdit") || "[]");
    var stockIssueReturnDetailsForEdit = JSON.parse(sessionStorage.getItem("StockIssueReturnForEdit") || "[]");
    
    console.log("Issue Return Header:", stockIssueReturnEdit);
    console.log("Issue UID:", issueUIDStr);
    
    // Check if we have the required data
    if (!stockIssueReturnEdit || stockIssueReturnEdit.length === 0) {
        console.error("Missing issue return header data");
        $("#ErrorMessage").text("Missing required data. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }
    
    var jobuid = stockIssueReturnEdit[0].job_uid;
    
    // Display ONLY the matching issue header, not all of them
    if (stockIssueReturnEdit && stockIssueReturnEdit.length > 0) {
        // Find the specific issue that matches the current issueuid
        var matchingIssue = stockIssueReturnEdit.find(function(issue) {
            return issue.issue_uid === issueUIDStr || issue.IssueUID === issueUIDStr || issue.IUID === issueUIDStr;
        });

        var hdr = matchingIssue || stockIssueReturnEdit[0];

        // Render header
        $('#IssueReturnHdrForEdit').append(convertStockIssueHdr(hdr));

        // Store for Next Steps approval
        window.__editReturn_issueCode = (hdr.issue_code || hdr.IssueCode || hdr.Code || "").toString();
        window.__editReturn_issueId = parseInt((hdr.issue_id || hdr.IssueID || hdr.IssueId || "0").toString(), 10) || 0;

    }
    
    // Load and display issue details
    loadIssueDetails(issueUIDStr, jobuid);

    // --- NEW: Button wiring (delegated - jQuery Mobile safe)
    $(document).off("vclick", "#btnScanLotForReturnEdit").on("vclick", "#btnScanLotForReturnEdit", function (e) {
        e.preventDefault();
        e.stopPropagation();
        editReturn_scanToSearch();
        return false;
    });

    $(document).off("vclick", "#btnBackToIssueList").on("vclick", "#btnBackToIssueList", function (e) {
        e.preventDefault();
        window.location.href = "issuelist.html";
        return false;
    });

    $(document).off("vclick", "#btnRequestIssueApproval").on("vclick", "#btnRequestIssueApproval", function (e) {
        e.preventDefault();
        editReturn_requestApproval();
        return false;
    });

});

function loadIssueDetails(issueUIDStr, jobuid) {
    console.log("Loading issue details for:", issueUIDStr, jobuid);
    
    // Show loading indicator
    $('body').addClass('busy');
    
    // First get the issue details
    getStockDetail(issueUIDStr)
        .then(function() {
            // Then get stock items for return
            return getStockIssueForReturn(issueUIDStr, jobuid);
        })
        .then(function() {
            // Display the loaded data
            displayLoadedData(issueUIDStr, jobuid);
        })
        .catch(function(error) {
            console.error("Error loading issue details:", error);
            $("#ErrorMessage").text("Error loading issue information. Please try again.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        })
        .finally(function() {
            $('body').removeClass('busy');
        });
}

function displayLoadedData(issueUIDStr, jobuid) {
    // Clear existing content first
    $('#IssueReturnDetailsForEdit').empty();
    $('#ItemsForIssueReturnForEdit').empty();
    
    // Display issue details
    var stockIssueReturnDetailsForEdit = JSON.parse(sessionStorage.getItem("IssueReturnDetailsForEdit") || "[]");
    console.log("Issue Return Details:", stockIssueReturnDetailsForEdit);
    
    if (stockIssueReturnDetailsForEdit && stockIssueReturnDetailsForEdit.length > 0) {
        stockIssueReturnDetailsForEdit.forEach(function(item) {
            $('#IssueReturnDetailsForEdit').append(convertStockIssueDetailsForEdit(item));
        });
    } else {
        $('#IssueReturnDetailsForEdit').append('<div class="text-center p-3 text-muted">No materials returned yet</div>');
    }
    
    // Display stock items
    var issueReturnForEdit = JSON.parse(sessionStorage.getItem("ItemsForIssueReturnForEdit") || "[]");
    console.log("Items for Return:", issueReturnForEdit);
    
    if (issueReturnForEdit && issueReturnForEdit.length > 0) {
        issueReturnForEdit.forEach(function(item) {
            $('#ItemsForIssueReturnForEdit').append(convertStockItemsToProj(item, issueUIDStr, jobuid));
        });
        
        // Update stock count
        setTimeout(function() {
            $("#stocklistCount").text(issueReturnForEdit.length);
        }, 500);
    } else {
        $('#ItemsForIssueReturnForEdit').append('<div class="text-center p-3 text-muted">Loading stock items...</div>');
        $("#stockCountForReturn").text("0");
    }
}

function convertStockIssueDetailsForEdit(app) {
    var issueDetailId = app.issue_detail_id;

    var lotCode = (app.lot_code || app.lotCode || app.LotCode || "").toString().trim();
    var lotLine = lotCode
        ? ('<div class="font-11 opacity-70 mt-1">Lot: <span class="font-700">' + lotCode + '</span></div>')
        : '';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
            'data-bs-toggle="collapse" href="#app_' + issueDetailId + '" role="button" aria-expanded="false" aria-controls="' + issueDetailId + '">' +

            '<div class="d-flex w-100 justify-content-between align-items-start">' +
                '<div class="pe-2">' +
                    '<div class="font-14 font-700 mb-0">' + app.material_code + '</div>' +
                    '<div class="font-12 opacity-70">' + app.material_description + '</div>' +
                    lotLine +
                '</div>' +
                '<div class="text-end">' +
                    '<div class="font-11 opacity-70">' + app.uom_code + '</div>' +
                    '<div class="font-14 font-700">' + app.quantity + '</div>' +
                '</div>' +
            '</div>' +

            // Delete button (big, inside card, doesn’t toggle collapse)
            '<div class="mt-2">' +
                '<a href="#" ' +
                   'class="btn btn-xxs rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light w-100" ' +
                   'onclick="event.preventDefault(); event.stopPropagation(); return editReturn_deleteIssueDetail(' + issueDetailId + ');">' +
                   'Delete Item <i class="fa fa-trash-alt ms-1"></i>' +
                '</a>' +
            '</div>' +

        '</a>' +

        '<div class="collapse" id="app_' + issueDetailId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme text-end">' + (app.issue_date || "") + '</p></div>' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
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
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "IssueUID": issueuid,
                "UserID": auth.UserID, 
                "Token": auth.Token
            }
        }).done(function(data) {
            console.log("Stock details loaded:", data);
            sessionStorage.setItem("IssueReturnDetailsForEdit", JSON.stringify(data));
            resolve(data);
        }).fail(function(data) {
            console.log("Error loading stock details:", data);
            $("#ErrorMessage1").text("Error loading stock details.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        });
    });
}

function convertStockItemsToProj(app, issueuid, jobuid) {
    var loc = (app.locationDesc || "").toString().trim();
    var locBadge = loc ? '<span class="badge bg-secondary mt-1">' + loc + '</span>' : '';

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
            'data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +

            // Row 1: Lot code (left) + UOM + Location (right)
            '<div class="d-flex w-100 justify-content-between align-items-start">' +
                '<h5 class="mb-1">' + app.lotCode + '</h5>' +
                '<div class="text-end">' +
                    '<div><small>' + app.uomCode + '</small></div>' +
                    locBadge +
                '</div>' +
            '</div>' +

            // Row 2: Material code
            '<p class="mb-1">' + app.materialCode + '</p>' +

            // Row 3: Material description
            '<div class="d-flex w-100 justify-content-between">' +
                '<small>' + app.materialDesc + '</small>' +
            '</div>' +
        '</a>' +

        // Collapsible details
        '<div class="collapse" id="app_' + app.lotId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme text-end">' + app.currentStock + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
                        '<div class="col-6">' +
                            '<p class="font-15 font-700 color-theme text-end">' +
                                '<input type="number" size="10" placeholder="0" min="0" max="' + app.currentStock + '" id="qty_to_pick_' + app.lotId + '">' +
                            '</p>' +
                        '</div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +

                        '<div class="col-12">' +
                            '<a href="#" id="mr_adding" ' +
                               'onclick="saveIssueReturnForEdit(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\');" ' +
                               'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Save</a>' +
                        '</div>' +

                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    return ls;
}


function saveIssueReturnForEdit(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    qtypicked = parseFloat(qtypicked);
    
    console.log("Saving return to vendor issue:", lotId, currentStock, issueuid, jobuid, qtypicked);
    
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
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToReturn";
    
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
        console.log("Return to vendor issue saved successfully:", data);
        
        // Clear the input field
        $("#qty_to_pick_" + lotId).val('');
        
        // Refresh the data
        loadIssueDetails(issueuid, jobuid);
        
        // Reload page after a short delay
        setTimeout(function() {
            window.location.href = "editIssueReturn.html?issueuid="+issueuid;
        }, 1000);
    }).fail(function(data) {
        console.log("Error saving return issue:", data);
        $("#ErrorMessage").text("Error saving stock issue. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockIssueForReturn(issueuid, jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID, 
                "Token": auth.Token, 
                "JobUID": jobuid,
                "IssueUID": issueuid
            }
        }).done(function(data) {
            console.log("Stock items for return loaded:", data.length, "items");
            sessionStorage.setItem("ItemsForIssueReturnForEdit", JSON.stringify(data));
            resolve(data);
        }).fail(function(data) {
            console.log("Error loading stock items:", data);
            $("#ErrorMessage").text("Error loading stock items.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        });
    });
}

function convertStockIssueHdr(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>';
        
    if(app.approved_on == "" || !app.approved_on) {
        ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
    } else {
        ls = ls+ '<small><span class="badge bg-success">Approved</span></small>';   
    }
    
    ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.issue_date +'</small></div>' +
        '</div></a>' +
        '<div class="collapse" id="app_' + app.issue_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Job Code</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.job_code + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Description</p></div><div class="col-6"><p class="font-13 color-theme">' + app.short_description + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +          
        '</div></div></div></div>';
    return  ls;    
}

// Search functionality
function searchMaterialForIssue() {
    var value = $("#searchMaterialForIssue").val().toLowerCase();
    $("#ItemsForIssueReturnForEdit").empty();
    
    var stockListStr = sessionStorage.getItem("ItemsForIssueReturnForEdit");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var issueUIDStr = urlParams.get('issueuid');
        var stockIssueReturnEdit = JSON.parse(sessionStorage.getItem("IssueReturnHdrForEdit") || "[]");
        var jobuid = stockIssueReturnEdit.length > 0 ? stockIssueReturnEdit[0].job_uid : '';

        aList.forEach(function(k) {
            if ((k.materialCode && k.materialCode.toLowerCase().indexOf(value) > -1) || 
                (k.materialDesc && k.materialDesc.toLowerCase().indexOf(value) > -1) ||
                (k.lotCode && k.lotCode.toLowerCase().indexOf(value) > -1) ||
                (k.uomCode && k.uomCode.toLowerCase().indexOf(value) > -1)) {
                $('#ItemsForIssueReturnForEdit').append(convertStockItemsToProj(k, issueUIDStr, jobuid));
            }
        });
    }
}

// --- NEW: Scan Lot barcode -> populate search -> filter list
async function editReturn_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot barcode" });
        const code = (scannedText || "").trim();
        if (!code) return;

        // Validate against preloaded list (optional but useful for better UX)
        let all = [];
        try { all = JSON.parse(sessionStorage.getItem("ItemsForIssueReturnForEdit") || "[]"); } catch (e) { all = []; }

        const codeNorm = code.toUpperCase();
        const match = Array.isArray(all) ? all.find(function (x) {
            return (((x.lotCode || "") + "").trim().toUpperCase() === codeNorm);
        }) : null;

        if (!match) {
            $("#ErrorMessage").text("Invalid Lot.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        $("#searchMaterialForIssue").val(code);
        searchMaterialForIssue();

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}

// --- NEW: Delete an issue detail line and reload
function editReturn_deleteIssueDetail(issueDetailId) {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    const issueuid = urlParams.get('issueuid');

    if (!issueDetailId) {
        $("#ErrorMessage").text("Issue detail id missing.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    $('body').addClass('busy');

    const url = "https://" + license.serverroot + "/api/MobileSCMDeleteIssueDetail";

    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueDetailID": issueDetailId
        }
    }).done(function () {
        window.location.href = "editIssueReturn.html?issueuid=" + issueuid;
    }).fail(function (err) {
        console.log(err);
        $("#ErrorMessage").text("Failed to delete item from issue note.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}

// --- NEW: Request approval (same behavior as other screens)
function editReturn_requestApproval() {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    const issuecode = (window.__editReturn_issueCode || "").trim();
    const issueid = parseInt(window.__editReturn_issueId || 0, 10) || 0;

    if (!issuecode || !issueid) {
        $("#ErrorMessage").text("Issue details missing (IssueCode/IssueID).");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }

    $('body').addClass('busy');

    const url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueApprovalRequest";

    $.ajax({
        type: "POST",
        url: url,
        data: { "Code": issuecode, "IssueID": issueid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function () {
        window.location.href = "issuelist.html";
    }).fail(function (data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function () {
        $('body').removeClass('busy');
    });

    return false;
}
