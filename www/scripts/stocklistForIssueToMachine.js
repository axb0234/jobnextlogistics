document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    loadInitialData();
});

// Define these functions first so they're available to other functions
function convertStockIntoList(app, issueuid, jobuid) {
    console.log("Converting stock item:", app);
    
    if (!app) {
        console.error("Invalid stock item data");
        return '';
    }

    return `
        <div class="card card-style mb-2">
            <div class="content">
                <div class="d-flex justify-content-between">
                    <div>
                        <h4 class="font-14 mb-0">${app.lotCode || app.LotCode || ''}</h4>
                        <p class="color-highlight mb-0">${app.materialCode || app.MaterialCode || ''}</p>
                        <p class="font-11 mt-1 mb-0">${app.materialDesc || app.MaterialDesc || ''}</p>
                    </div>
                    <div>
                        <span class="badge bg-primary">${app.uomCode || app.UOMCode || ''}</span>
                    </div>
                </div>
                
                <div class="divider mt-2 mb-2"></div>
                
                <div class="row">
                    <div class="col-6">
                        <p class="color-theme">Available Qty:</p>
                        <p class="font-bold">${app.currentStock || app.CurrentStock || 0}</p>
                    </div>
                    <div class="col-6">
                        <p class="color-theme">Qty To Pick:</p>
                        <input type="number" 
                               class="form-control"
                               id="qty_to_pick_${app.lotId || app.LotID}"
                               min="0"
                               max="${app.currentStock || app.CurrentStock || 0}"
                               placeholder="Enter quantity">
                    </div>
                </div>

                <div class="divider mt-2 mb-2"></div>

                <div class="text-center">
                    <button onclick="saveStockIssueForMachine('${app.lotId || app.LotID}', ${app.currentStock || app.CurrentStock || 0}, '${issueuid}', '${jobuid}')"
                            class="btn btn-s rounded-s text-uppercase font-900 shadow-s bg-blue-light w-100">
                        Save
                    </button>
                </div>
            </div>
        </div>`;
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

function convertStockIssueHeader(app) {
    if (!app) return '';
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.approved_on=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.issue_date +'</small></div>';  
        ls = ls + '</div></a>';
    return ls;    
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
            <div class="collapse" id="app_${app.issue_detail_id}">
                <div class="content">
                    <div class="row mb-0">
                        <div class="col-6">
                            <p class="font-15 font-700 color-theme">Issue Date</p>
                        </div>
                        <div class="col-6">
                            <p class="font-13 color-theme">${app.issue_date}</p>
                        </div>
                    </div>
                </div>
            </div>
        </a>`;
}

function loadInitialData() {
    try {
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');   
        var strjobuid = urlParams.get('jobuid');        

        // Clear existing content
        $('#JobInfoIssueToMachine').empty();
        $('#IssueInfoForMachine').empty();
        $('#IssueDetailsForMachine').empty();
        $('#StockListForIssueToMachine').empty();

        // Display selected machine info
        displaySelectedMachineInfo();

        // Rest of your existing loadInitialData code...
        console.log("Getting stock items for:", {jobuid: strjobuid, issueuid: strissueuid});
        
        var auth = JSON.parse(sessionStorage.getItem("auth"));
        var license = JSON.parse(sessionStorage.getItem("license"));
        // Get stock items
        $.ajax({
            type: "GET",
            url: "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject",
            data: {
                "UserID": auth.UserID, 
                "Token": auth.Token, 
                "JobUID": strjobuid,
                "IssueUID": strissueuid
            }
        }).done(function(data) {
            console.log("Stock list received:", data);
            sessionStorage.setItem("StockListForIssueToMachine", JSON.stringify(data));
            
            if (Array.isArray(data)) {
                data.forEach(function(item) {
                    $('#StockListForIssueToMachine').append(convertStockIntoList(item, strissueuid, strjobuid));
                });
                $("#stockCountForMachine").text(data.length);
            } else {
                console.error("Stock data is not an array:", data);
            }
        }).fail(function(error) {
            console.error("Failed to get stock items:", error);
        });

        // Get job info
        $.ajax({
            type: "GET",
            url: "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo",
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "JobUID": strjobuid
            }
        }).done(function(data) {
            if (Array.isArray(data)) {
                data.forEach(function(item) {
                    $('#JobInfoIssueToMachine').append(convertJobInfoToList(item));
                });
            }
        });

        // Get issue info
        $.ajax({
            type: "GET",
            url: "https://" + license.serverroot + "/api/MobileProjectsGetIssueInfo",
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "IssueUID": strissueuid
            }
        }).done(function(data) {
            // Track IDs to prevent duplicates
            var addedIssueIds = new Set();
            
            if (Array.isArray(data)) {
                data.forEach(function(item) {
                    // Only add if this ID hasn't been added yet
                    if (!addedIssueIds.has(item.issue_id)) {
                        $('#IssueInfoForMachine').append(convertStockIssueHeader(item));
                        addedIssueIds.add(item.issue_id);
                    }
                });
            }
        });
        
        // Get details separately
        getStockDetail();

    } catch (error) {
        console.error("Error loading initial data:", error);
    }
}

function getIssueInfo(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetIssueInfo",
        data: {
            "IssueUID": issueuid,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function(data) {
        $('#IssueInfoForMachine').empty();
        
        var addedIssueIds = new Set();
        
        if (Array.isArray(data)) {
            data.forEach(function(item) {
                if (!addedIssueIds.has(item.issue_id)) {
                    $('#IssueInfoForMachine').append(convertStockIssueHeader(item));
                    addedIssueIds.add(item.issue_id);
                } else {
                    console.log("Skipping duplicate issue:", item.issue_id);
                }
            });
        }
        
        sessionStorage.setItem("IssueInfoForMachine", JSON.stringify(data));
    });
}

function getJobInfo(jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo",
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "JobUID": jobuid
        }
    }).done(function(data) {
        sessionStorage.setItem("JobInfoIssueToMachine", JSON.stringify(data));
        if (Array.isArray(data)) {
            data.forEach(function(k) {
                $('#JobInfoIssueToMachine').append(convertJobInfoToList(k));
            });
        }
    }).fail(function(data) {
        console.error("Failed to get job info:", data);
    });
}

function getStockListForIssueToMachine(jobuid, machineissueuid, callback) {
    if (!jobuid || !machineissueuid) {
        console.error("Missing jobuid or machineissueuid");
        return;
    }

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
            "IssueUID": machineissueuid
        }
    }).done(function(data) {
        console.log("Stock list received:", data);
        sessionStorage.setItem("StockListForIssueToMachine", JSON.stringify(data));
        if (callback) callback(data);
    }).fail(function(data) {
        console.error("Error:", data);
        $("#ErrorMessage").text("Failed to retrieve stock items.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function saveStockIssueForMachine(lotId, currentStock, issueuid, jobuid) {
    var selectedMachine = JSON.parse(sessionStorage.getItem("SelectedMachine"));
    console.log("Saving stock issue with machine:", selectedMachine);
    
    if (!selectedMachine) {
        alert("No machine selected. Please go back and select a machine first.");
        return false;
    }
    
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    console.log("Quantity picked:", qtypicked);
  
    if (!qtypicked || qtypicked == 0 || parseFloat(qtypicked) > parseFloat(currentStock)) {
        alert("Quantity should be greater than 0 and less than or equal to available stock.");
        return false;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));       
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToMachine";
    
    var machineId = selectedMachine.machine_code || selectedMachine.machine_id || selectedMachine.machine_uid;
    
    console.log("Using machine ID:", machineId);
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid,
            "LotID": lotId,
            "Quantity": qtypicked,
            "MachineID": machineId,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Stock issue saved successfully:", data);
        window.location.reload();
    }).fail(function(jqXHR) {
        console.error("Failed to save stock issue:", jqXHR.responseText);
        alert("Failed to save stock issue: " + (jqXHR.responseJSON?.message || "Unknown error"));
    });

    return true;
}

function displaySelectedMachineInfo() {
    var selectedMachine = JSON.parse(sessionStorage.getItem("SelectedMachine"));
    
    if (selectedMachine) {
        var machineInfoHtml = `
            <div class="card card-style mb-3">
                <div class="content">
                    <h4 class="color-theme">Selected Machine</h4>
                    <div class="row">
                        <div class="col-8">
                            <h5 class="mb-1">${selectedMachine.machine_name}</h5>
                            <p class="mb-0"><strong>Code:</strong> ${selectedMachine.machine_code}</p>
                        </div>
                        <div class="col-4 text-end">
                            <span class="badge bg-success">Selected</span>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Add machine info at the top of the stock list
        $('#StockListForIssueToMachine').before(machineInfoHtml);
        
        console.log("✅ Machine info displayed:", selectedMachine.machine_name);
    } else {
        console.log("⚠️ No machine selected");
        
        // Show warning if no machine selected
        var warningHtml = `
            <div class="alert alert-warning">
                <h5>No Machine Selected</h5>
                <p>Please go back and select a machine first.</p>
                <button onclick="history.back()" class="btn btn-primary btn-sm">
                    Go Back to Select Machine
                </button>
            </div>
        `;
        
        $('#StockListForIssueToMachine').before(warningHtml);
    }
}

function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    

    console.log("Getting stock details for issue:", strissueuid);

    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails",
        data: {
            "IssueUID": strissueuid,
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Stock details:", data);
        sessionStorage.setItem("IssueDetailsForMachine", JSON.stringify(data));
        if (data && Array.isArray(data)) {
            $('#IssueDetailsForMachine').empty();
            data.forEach(function(item) {
                $('#IssueDetailsForMachine').append(convertStockIssueDetails(item));
            });
        }
    }).fail(function(data) {
        console.error("Failed to get stock details:", data);
    });
}

function searchstockListForMachineIssue() {
    var value = $("#searchstockListForMachineIssue").val().toLowerCase();
    $("#StockListForIssueToMachine").empty();
    
    var aList = JSON.parse(sessionStorage.getItem("StockListForIssueToMachine"));
    if (!aList || !Array.isArray(aList)) return;

    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');

    aList.forEach(function(k) {
        if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
            k.materialDesc.toLowerCase().indexOf(value) > -1 ||
            k.uomCode.toLowerCase().indexOf(value) > -1) {
            $('#StockListForIssueToMachine').append(
                convertStockIntoList(k, strissueuid, strjobuid)
            );
        }
    });
}