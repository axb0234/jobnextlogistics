document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    loadInitialData();
});

function loadInitialData() {
    var projectJobToWaste = JSON.parse(sessionStorage.getItem("JobInfoIssueToWaste"));
    var stockIssueHdrToWaste = JSON.parse(sessionStorage.getItem("IssueToWaste"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');  

    console.log("Project Job:", projectJobToWaste);
    console.log("Stock Issue:", stockIssueHdrToWaste);

    $('#JobInfoIssueToWaste').empty();
    $('#IssueToWaste').empty();
    $('#IssueDetailsToWaste').empty();
    $('#StockListForIssueToWaste').empty();

    if (projectJobToWaste && Array.isArray(projectJobToWaste)) {
        projectJobToWaste.forEach(function(k) {
            $('#JobInfoIssueToWaste').append(convertJobInfoToList(k));
        });
    }

    if (stockIssueHdrToWaste && Array.isArray(stockIssueHdrToWaste)) {
        stockIssueHdrToWaste.forEach(function(k) {
            $('#IssueToWaste').append(convertStockIssueHeader(k));
        });
    }

    // First get stock details
    getStockDetail();
    
    // Then get the stock list
    getStockListForIssueToWaste(strjobuid, strissueuid, function(stockList) {
        if (stockList && Array.isArray(stockList)) {
            $('#StockListForIssueToWaste').empty();
            stockList.forEach(function(k) {
                $('#StockListForIssueToWaste').append(convertStockIntoList(k, strissueuid, strjobuid));
            });
        }
    });

    setTimeout(function() {
        if (stockIssueHdrToWaste && Array.isArray(stockIssueHdrToWaste)) {
            $("#stockCountForWaste").text(stockIssueHdrToWaste.length);
        }
    }, 1000);
}

function getStockListForIssueToWaste(jobuid, issueuid, callback) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $('body').addClass('busy');

    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "JobUID": jobuid,
            "IssueUID": issueuid
        }
    }).done(function(data) {
        console.log("Stock list received:", data);
        sessionStorage.setItem("StockListForIssueToWaste", JSON.stringify(data));
        if (callback) callback(data);
    }).fail(function(data) {
        console.error("Error getting stock list:", data);
        $("#ErrorMessage").text("Failed to get stock list.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function convertStockIntoList(app, issueuid, jobuid) {
    if (!app) return '';
    
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start" 
           data-bs-toggle="collapse" href="#app_${app.lotId}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.lotCode}</h5>
                <small>${app.uomCode}</small>
            </div>
            <p class="mb-1">${app.materialCode}</p>
            <div class="d-flex w-100 justify-content-between">
                <small>${app.materialDesc}</small>
            </div>
        </a>
        <div class="collapse" id="app_${app.lotId}">
            <div class="card card-style">
                <div class="content">
                    <div class="row mb-0">
                        <div class="col-6">
                            <p class="font-15 font-700 color-theme">Available Qty</p>
                        </div>
                        <div class="col-6">
                            <p class="font-13 color-theme">${app.currentStock}</p>
                        </div>
                        <div class="divider divider-margins w-100 mt-2 mb-2"></div>
                        <div class="col-6">
                            <p class="font-15 font-700 color-theme">Qty To Pick</p>
                        </div>
                        <div class="col-6">
                            <input type="number" class="form-control" id="qty_to_pick_${app.lotId}" 
                                   min="0" max="${app.currentStock}" placeholder="0">
                        </div>
                        <div class="divider divider-margins w-100 mt-2 mb-2"></div>
                        <a href="#" onclick="return saveStockIssueToWaste(${app.lotId}, ${app.currentStock}, '${issueuid}', '${jobuid}');" 
                           class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">
                            Save
                        </a>
                    </div>
                </div>
            </div>
        </div>`;
}

function saveStockIssueToWaste(lotId, currentStock, issueuid, jobuid) {
    var qtypicked = $("#qty_to_pick_" + lotId).val();
    qtypicked = parseFloat(qtypicked);

    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock) {
        $("#ErrorMessage").text("Please enter a valid quantity (greater than 0 and not exceeding available stock).");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    $.ajax({
        type: "POST",
        url: "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToWaste",
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid,
            "LotID": lotId,
            "Quantity": qtypicked,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock issue saved successfully");
        getStockListForIssueToWaste(jobuid, issueuid, function() {
            window.location.reload();
        });
    }).fail(function(data) {
        console.error("Error saving stock issue:", data);
        $("#ErrorMessage").text("Failed to save stock issue.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return false;
}

function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    

    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails",
        data: {
            "IssueUID": strissueuid,
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Stock details received:", data);
        sessionStorage.setItem("IssueDetailsToWaste", JSON.stringify(data));
        if (data && Array.isArray(data)) {
            $('#IssueDetailsToWaste').empty();
            data.forEach(function(k) {
                $('#IssueDetailsToWaste').append(convertStockIssueDetails(k));
            });
        }
    }).fail(function(data) {
        console.error("Error:", data);
        $("#ErrorMessage").text("Failed to get stock details.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function convertStockIssueDetails(app) {
    if (!app) return '';
    
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.material_code}</h5>
                <small>${app.uom_code}</small>
            </div>
            <div class="d-flex w-100 justify-content-between">
                <small>${app.material_description}</small>
                <small>${app.quantity}</small>
            </div>
        </a>`;
}

function convertStockIssueHeader(app) {
    if (!app) return '';
    
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.IssueCode}</h5>
                <small class="badge ${app.ApprovedOn ? 'bg-success' : 'bg-secondary'}">
                    ${app.ApprovedOn ? 'Approved' : 'Created'}
                </small>
            </div>
            <div class="d-flex w-100 justify-content-between">
                <div><small>${app.IssueDate}</small></div>
            </div>
        </a>`;
}

function convertJobInfoToList(japp) {
    if (!japp) return '';
    
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${japp.job_code}</h5>
                <small>${japp.short_description}</small>
            </div>
            <p class="mb-1">${japp.Zone}</p>
            <div class="d-flex w-100 justify-content-between">
                <small>${japp.type_description}</small>
                <span class="badge ${japp.status_desc === "Active" ? 'bg-success' : 'bg-danger'}">
                    ${japp.status_desc}
                </span>
            </div>
        </a>`;
}