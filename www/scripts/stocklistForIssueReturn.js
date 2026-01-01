document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    
    try {
        var projectJobInfoForReturn = JSON.parse(sessionStorage.getItem("JobInfoForIssueReturn"));
        var stockIssueHdrForReturn = JSON.parse(sessionStorage.getItem("IssueReturnForVendor"));
        var stockListForReturn = JSON.parse(sessionStorage.getItem("StockListForIssueReturn"));
        var vendorInfoForissue = JSON.parse(sessionStorage.getItem("VendorInfoForIssue"));
        
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');   
        var strjobuid = urlParams.get('jobuid');        

        console.log("Project Job Info:", projectJobInfoForReturn);
        console.log("Stock Issue Header:", stockIssueHdrForReturn);
        console.log("Stock List:", stockListForReturn);
        console.log("Vendor Info:", vendorInfoForissue);

        if (projectJobInfoForReturn && projectJobInfoForReturn.length > 0) {
            projectJobInfoForReturn.map(k => $('#JobInfoForIssueReturn').append(convertJobInfoToList(k)));
        }
        
        if (stockIssueHdrForReturn && stockIssueHdrForReturn.length > 0) {
            stockIssueHdrForReturn.map(k => $('#IssueReturnForVendor').append(convertStockIssueHeader(k, strissueuid, strjobuid)));
        }
        
        if (strissueuid) {
            getStockDetail(strissueuid);
        }
        
        var stockIssueDetailsForReturn = JSON.parse(sessionStorage.getItem("IssueDetailsForReturn"));    
        if (stockIssueDetailsForReturn && stockIssueDetailsForReturn.length > 0) {
            stockIssueDetailsForReturn.map(k => $('#IssueDetailsForReturn').append(convertStockIssueDetails(k)));
        }
        
        if (vendorInfoForissue && vendorInfoForissue.length > 0) {
            vendorInfoForissue.map(k => $('#VendorInfoForIssue').append(convertVendorIssueInfo(k)));
        }
        
        if (stockListForReturn && stockListForReturn.length > 0) {
            stockListForReturn.map(k => $('#StockListForIssueReturn').append(convertStockIntoList(k, strissueuid, strjobuid)));
        }
        
        setTimeout(() => {
            console.log("Stock List Length:", stockListForReturn ? stockListForReturn.length : 0);
            $("#stockCountForReturn").text(stockListForReturn ? stockListForReturn.length : 0);
        }, 1000);
        
    } catch (error) {
        console.error("Error initializing page:", error);
        $("#ErrorMessage").text("Error loading page data");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
});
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

function loadStockItemsForVendor(vendorId) {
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
            "IssueUID": issueuid,
            "VendorID": vendorId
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
function wrapperForStockItems(strissueuid,strjobuid)
{
    //getStockedMaterial(strissueuid,strjobuid);
    getStockDetail(strissueuid);    
    return true;
}
function convertStockIssueDetails(app) {
    var ls = 
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code + '</h5>' +
        '<div class="d-flex w-100 justify-content-end">' +
        '<small>' + app.uom_code + '</small>' +
        '</div>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + app.material_description + '</small>' +
        '<small>' + app.quantity + '</small>' +
        '</div></a>';
    ls += 
        '<div class="collapse" id="app_' + app.issue_detail_id + '">' +
        '<div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + app.issue_date + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '</div></div></div></div>';
    return ls;
}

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