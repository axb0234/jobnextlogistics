document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    
    try {
        var projectJobInfoForReturn = JSON.parse(sessionStorage.getItem("JobInfoForIssueReturn"));
        var stockIssueHdrForReturn = JSON.parse(sessionStorage.getItem("IssueReturnForVendor"));
        var vendorInfoForissue = JSON.parse(sessionStorage.getItem("VendorInfoForIssue"));
        
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');   
        var strjobuid = urlParams.get('jobuid');        

        console.log("Project Job Info:", projectJobInfoForReturn);
        console.log("Stock Issue Header:", stockIssueHdrForReturn);        
        console.log("Vendor Info:", vendorInfoForissue);

        // this is the job details
        if (projectJobInfoForReturn && projectJobInfoForReturn.length > 0) {
            projectJobInfoForReturn.map(k => $('#JobInfoForIssueReturn').append(convertJobInfoToList(k)));
        }
        
        // this is the issue note
        if (stockIssueHdrForReturn && stockIssueHdrForReturn.length > 0) {
            stockIssueHdrForReturn.map(k => $('#IssueReturnForVendor').append(convertStockIssueHeader(k, strissueuid, strjobuid)));
        }
        
        // these are the items in the issue note
        if (strissueuid) {
            getStockDetail(strissueuid);
        }
        // get the items that we want to return
        loadStockItemsForVendor();
        
          
        // this is the vendor information
        if (vendorInfoForissue && vendorInfoForissue.length > 0) {
            vendorInfoForissue.map(k => $('#VendorInfoForIssue').append(convertVendorIssueInfo(k)));
        }
        
       
        
    } catch (error) {
        console.error("Error initializing page:", error);
        $("#ErrorMessage").text("Error loading page data");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }

    // --- NEW: Button wiring (delegated - works even if DOM changes)
        // Scan button (jQuery Mobile safe)
        $(document).off("click", "#btnScanLotForReturn").on("click", "#btnScanLotForReturn", function (e) {
            e.preventDefault();
            e.stopPropagation();
            issueReturn_scanToSearch();
            return false;
        });


        $(document).off("click", "#btnBackToIssueList").on("click", "#btnBackToIssueList", function(e){
            e.preventDefault();
            window.location.href = "issuelist.html";
            return false;
        });

        $(document).off("click", "#btnRequestIssueApproval").on("click", "#btnRequestIssueApproval", function(e){
            e.preventDefault();
            issueReturn_requestApproval();
            return false;
        });

});

// displays the details of the vendor
function convertVendorIssueInfo(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.vendor_code + ' - ' + app.vendor_description + '</h5>' +
        '</div>' +
        '<p class="mb-1">' + app.company_code + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.company_desc + '</small>' +
        '<span><small>' + app.company_region + '</small></span></div></a>';
    
    ls = ls + '<div class="collapse" id="app_' + app.vendor_id + '"><div class="card card-style"><div class="content">' +
        '<a href="#" onclick="loadStockItemsForVendor(' + app.vendor_id + ')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Show Stock Items</a>' +
        '</div></div></div>';
        
    return ls;
}

// these are the items that can be returned
function loadStockItemsForVendor() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');
    var jobuid = urlParams.get('jobuid');

    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    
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
        sessionStorage.setItem("StockListForIssueReturn", JSON.stringify(data));
        $('#StockListForIssueReturn').empty();
        data.map(function(k, v) {
            $('#StockListForIssueReturn').append(convertStockIntoList(k, issueuid, jobuid));
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to load stock items.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function saveVendorQuantity(vendorId) {
    // Get quantity value
    var qtypicked = parseInt($("#qty_" + vendorId).val());
    
    // Validate quantity
    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0) {
        // Use a more reliable way to show error
        showErrorMessage("Please enter a valid quantity greater than zero");
        return false;
    }

    // Show loading
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');   
    var jobuid = urlParams.get('jobuid');

    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToReturn";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid,
            "VendorID": vendorId,
            "Quantity": qtypicked,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function(data) {
        showSuccessMessage("Quantity saved successfully");
        getStockDetail(issueuid);
        setTimeout(() => {
            window.location.href = `stocklistForIssueReturn.html?jobuid=${jobuid}&issueuid=${issueuid}`;
        }, 1000);
    }).fail(function(error) {
        console.error("Error saving quantity:", error);
        showErrorMessage("Failed to save quantity. Please try again.");
    }).always(function() {
        $('body').removeClass('busy');
    });
}
function getMaterialInfo (materialid)
{
        var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetMaterialInfo";
        // now we will authenticate the user
        $.ajax({
            type: "GET",
            url: url,
            data: {"MATID": materialid, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            //alert("success");
            sessionStorage.setItem("MaterialInfoForReturn", JSON.stringify(data));      
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            // turn off the spinner
            $('body').removeClass('busy');
        });

    return true;    
}

// this renders the items in the issue note
function convertStockIssueDetails(app) {
    var lotCode = (app.lot_code || app.lotCode || app.LotCode || "").trim();
    var lotLine = lotCode ? ('<div class="font-11 opacity-70 mt-1">Lot: <span class="font-700">' + lotCode + '</span></div>') : '';

    var issueDetailId = app.issue_detail_id;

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

            // Delete button row (big enough + does not toggle collapse)
            '<div class="mt-2">' +
                '<a href="#" ' +
                   'class="btn btn-xxs rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light w-100" ' +
                   'onclick="event.preventDefault(); event.stopPropagation(); return issueReturn_deleteIssueDetail(' + issueDetailId + ');">' +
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


// this gets the items in the issue note
function getStockDetail(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = `https://${license.serverroot}/api/MobileProjectsGetIssueDetails`;
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "IssueUID": issueuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(data => {
        console.log("Stock details received:", data);
        sessionStorage.setItem("IssueDetailsForReturn", JSON.stringify(data));
        $('#IssueDetailsForReturn').empty();
        data.forEach(item => $('#IssueDetailsForReturn').append(convertStockIssueDetails(item)));
    }).fail(() => {
        $("#ErrorMessage").text("Failed to load stock details");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(() => $('body').removeClass('busy'));
}
function convertStockIntoList(app, issueuid, jobuid) {
    var loc = (app.locationDesc || "").trim();
    var locBadge = loc ? '<span class="badge bg-secondary mt-1">' + loc + '</span>' : '';
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between align-items-start">' +
            '<h5 class="mb-1">' + app.lotCode + '</h5>' +
            '<div class="text-end">' +
                '<div><small>' + app.uomCode + '</small></div>' +
                locBadge +
            '</div>' +
        '</div>' +
        '<p class="mb-1">' + app.materialCode + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>';

    ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div><div class="col-6"><p class="font-13 color-theme">' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">' +
        '<input type="number" class="form-control" min="0" max="' + app.currentStock + '" id="qty_to_pick_' + app.lotId + '" placeholder="0"></p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';

    ls = ls + '<a href="#" onclick="saveStockReturn(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\')" ' +
        'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Save</a>';

    ls = ls + '</div></div></div>';
    return ls;
}
function saveStockReturn(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = parseInt($("#qty_to_pick_" + lotId).val());

    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0) {
        $("#ErrorMessage").text("Please enter a valid quantity greater than zero");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    if (qtypicked > currentStock) {
        $("#ErrorMessage").text("Quantity cannot exceed available stock of " + currentStock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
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
        getStockDetail(issueuid);
        window.location.href = "stocklistForIssueReturn.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to save stock return");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

// --- NEW: Scan Lot barcode -> populate search -> trigger filter
// Scan LotCode barcode -> put in search box -> trigger existing filter
async function issueReturn_scanToSearch() {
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

        // Put scanned lot code into search box and trigger the existing filter
        $("#searchMaterialForIssue").val(code);

        if (typeof window.searchMaterialForIssue === "function") {
            window.searchMaterialForIssue();
        } else {
            // fallback if the page doesn't have searchMaterialForIssue
            issueReturn_filterStockListFallback(code);
        }

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}


// Fallback filter if searchMaterialForIssue doesn't exist on this page
function issueReturn_filterStockListFallback(searchText) {
    const all = JSON.parse(sessionStorage.getItem("StockListForIssueReturn") || "[]");
    const q = (searchText || "").toLowerCase();

    const filtered = all.filter(x => {
        const lot = (x.lotCode || "").toLowerCase();
        const mc = (x.materialCode || "").toLowerCase();
        const md = (x.materialDesc || "").toLowerCase();
        const loc = (x.locationDesc || "").toLowerCase();
        return lot.includes(q) || mc.includes(q) || md.includes(q) || loc.includes(q);
    });

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    const issueuid = urlParams.get('issueuid');
    const jobuid = urlParams.get('jobuid');

    $('#StockListForIssueReturn').empty();
    filtered.forEach(k => $('#StockListForIssueReturn').append(convertStockIntoList(k, issueuid, jobuid)));
}

// --- NEW: Delete an issue detail line (remove item from issue note) and reload
function issueReturn_deleteIssueDetail(issueDetailId) {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    const queryString = window.location.search;
    const urlParams = new URLSearchParams(queryString);
    const issueuid = urlParams.get('issueuid');
    const jobuid = urlParams.get('jobuid');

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
    }).done(function(resp) {
        // Reload screen (and lists will refresh normally)
        window.location.href = "stocklistForIssueReturn.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
    }).fail(function(err) {
        console.log(err);
        $("#ErrorMessage").text("Failed to delete item from issue note.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return false;
}

// --- NEW: Request approval for this Issue Note (same behavior as landing_approveIssue)
function issueReturn_requestApproval() {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    const hdrArr = JSON.parse(sessionStorage.getItem("IssueReturnForVendor") || "[]");
    const hdr = (hdrArr && hdrArr.length) ? hdrArr[0] : null;

    const issuecode = hdr ? (hdr.IssueCode || hdr.issueCode || hdr.Code) : null;
    const issueidRaw = hdr ? (hdr.IssueID || hdr.issueId || hdr.IssueId) : null;
    const issueid = parseInt(issueidRaw, 10);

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
    }).done(function(data) {
        window.location.href = "issuelist.html";
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return false;
}


function convertStockIssueHeader(app,issueuid,jobuid)
{
    //getStockedMaterial(issueuid,jobuid);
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
    return  ls;    
}
function convertJobInfoToList(japp)
{
    //alert(japp.short_description);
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
    } else
    {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    return ls;

}