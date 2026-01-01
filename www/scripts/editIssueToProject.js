document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit issue to project page ready!");
    
    // Get URL parameters
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');
    
    console.log("Issue UID:", strissueuid, "Job UID:", strjobuid);
    
    // Check if we have the required data in session storage
    var projectJobInfo = JSON.parse(sessionStorage.getItem("JobInfoOfProject"));
    var stockIssueHeader = JSON.parse(sessionStorage.getItem("IssueToProjectHdr"));
    var stockIssueDetails = JSON.parse(sessionStorage.getItem("StockIssueToProjectForEdit"));
    
    if (!projectJobInfo || !stockIssueHeader) {
        console.error("Missing required data in session storage");
        $("#ErrorMessage").text("Missing required data. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }
    
    console.log("Project Job Info:", projectJobInfo);
    console.log("Stock Issue Header:", stockIssueHeader);
    console.log("Stock Issue Details:", stockIssueDetails);

    // Display job info
    projectJobInfo.map(function(k, v) {
        $('#JobInfoOfProject').append(convertJobInfoToList(k));
    });
  
    // Display stock issue header - only the one matching this issue
    if (stockIssueHeader && stockIssueHeader.length > 0) {
        // Find the specific issue that matches the current issueuid
        var matchingIssue = stockIssueHeader.find(function(issue) {
            return issue.issue_uid === strissueuid || issue.IssueUID === strissueuid;
        });
        
        if (matchingIssue) {
            $('#StockIssueForProject').append(convertStockIssueHeader(matchingIssue, strissueuid, strjobuid));
        } else {
            // If no match found, just display the first one (fallback)
            $('#StockIssueForProject').append(convertStockIssueHeader(stockIssueHeader[0], strissueuid, strjobuid));
        }
    }
    
    // Display existing issue details if available
    if (stockIssueDetails && stockIssueDetails.length > 0) {
        stockIssueDetails.map(function(k, v) {
            $('#StockIssueDetails').append(convertStockIssueDetails(k));
        });
    }
      
    // Load stock items with proper sequencing
    loadStockItemsSequentially(strissueuid, strjobuid);
});

function loadStockItemsSequentially(issueuid, jobuid) {
    console.log("Loading stock items for issue:", issueuid, "job:", jobuid);
    
    // Show loading indicator
    $('body').addClass('busy');
    
    // First get stocked material
    getStockedMaterial(issueuid, jobuid)
        .then(function() {
            console.log("Stocked material loaded, now loading stock details");
            return getStockDetail(issueuid);
        })
        .then(function() {
            console.log("Stock details loaded, now populating UI");
            populateStockList(issueuid, jobuid);
        })
        .catch(function(error) {
            console.error("Error in sequential loading:", error);
            $("#ErrorMessage").text("Error loading stock information. Please check your connection and try again.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        })
        .finally(function() {
            $('body').removeClass('busy');
        });
}

function populateStockList(issueuid, jobuid) {
    // Clear existing lists first
    $('#StockList').empty();
    
    // Get stock list from session storage
    var stockListStr = sessionStorage.getItem("StockList");
    if (stockListStr) {
        var stockList = JSON.parse(stockListStr);
        console.log("Populating stock list with", stockList.length, "items");
        
        stockList.map(function(k, v) {
            $('#StockList').append(convertStockIntoList(k, issueuid, jobuid));
        });
        
        // Update stock count
        setTimeout(function() {
            $("#stockCountForProject").text(stockList.length);
        }, 500);
    } else {
        console.log("No stock list found in session storage");
        $("#stockCountForProject").text("0");
    }
}

function getMaterialInfo(materialid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    // FIXED: Updated to new API pattern
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetMaterialInfo";
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {"MATID": materialid, "UserID": auth.UserID, "Token": auth.Token },
            timeout: 30000 // 30 second timeout
        }).done(function(data) {
            console.log("Material info loaded for material:", materialid);
            sessionStorage.setItem("MaterialInfo", JSON.stringify(data));      
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.log("Error loading material info:", xhr, status, error);
            if (xhr.status === 0) {
                $("#ErrorMessage").text("Network error. Please check your connection.");
            } else {
                $("#ErrorMessage").text("Error loading material info: " + (xhr.responseText || error));
            }
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(xhr);
        });
    });
}

function convertStockIssueDetails(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (app.material_code || 'N/A') +'</h5>' +
        '<small>' + (app.uom_code || '') + '</small>' +
        '</div>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + (app.material_description || '') +'</small>' +   
        '<small>' + (app.quantity || '0') +'</small>' +          
        '</div></a>' +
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
        '</div></div></div></div>';
    return ls;    
}

function getStockDetail(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    // FIXED: Updated to new API pattern
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {"IssueUID": issueuid, "UserID": auth.UserID, "Token": auth.Token },
            timeout: 30000 // 30 second timeout
        }).done(function(data) {
            console.log("Stock details loaded:", data.length, "items");
            sessionStorage.setItem("IssueDetails", JSON.stringify(data));
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.log("Error loading stock details:", xhr, status, error);
            if (xhr.status === 0) {
                $("#ErrorMessage").text("Network error. Please check your connection.");
            } else {
                $("#ErrorMessage").text("Error loading stock details: " + (xhr.responseText || error));
            }
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(xhr);
        });
    });
}

function convertStockIntoList(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (app.lotCode || 'N/A') + '</h5>' +
        '<small>' + (app.uomCode || '') + '</small>' +
        '</div>' +              
        '<p class="mb-1">' + (app.materialCode || '') + '</p>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + (app.materialDesc || '') + '</small>' +
        '</div>' +
        '</a>' +
        '<div class="collapse" id="app_' + app.lotId + '">' +
        '<div class="card card-style">' +
        '<div class="content">' +
        '<div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme">' + (app.currentStock || '0') + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">' +
        '<input type="number" size="10" placeholder="0" id="qty_to_pick_' + app.lotId + '" min="0" max="' + app.currentStock + '" step="0.01">' +
        '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<a href="#" onclick="selectJobScopeForProjectDetail(' + app.lotId + ',' + app.currentStock + ',\'' + issueuid + '\',\'' + jobuid + '\',' + app.materialId + ');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">Select Job Scope</a>' +         
        '</div></div></div>';
    return ls;  
}

function selectJobScopeForProjectDetail(lotId, currentStock, issueuid, jobuid, materialid) {
    console.log("Selecting job scope for:", lotId, currentStock, issueuid, jobuid, materialid);
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var qtypicked = $("#qty_to_pick_" + lotId).val();    

    if (!qtypicked || qtypicked == "" || parseFloat(qtypicked) <= 0 || parseFloat(qtypicked) > parseFloat(currentStock)) {
        $("#ErrorMessage").text("Please enter a valid quantity between 0 and " + currentStock);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }   
    
    $('body').addClass('busy');
    
    // FIXED: Updated to new API pattern
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobScopeList";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"JobUID": jobuid, "UserID": auth.UserID, "Token": auth.Token },
        timeout: 30000
    }).done(function(data) {
        console.log("Job scope list loaded:", data);
        sessionStorage.setItem("JobScopeList", JSON.stringify(data));    
        
        // Get material info first, then navigate
        getMaterialInfo(materialid).then(function() {
            window.location.href = "jobScopeList.html?jobuid=" + jobuid + "&issueuid=" + issueuid + "&lotid=" + lotId + "&qtypicked=" + qtypicked;  
        }).catch(function(error) {
            console.error("Error getting material info:", error);
            // Navigate anyway
            window.location.href = "jobScopeList.html?jobuid=" + jobuid + "&issueuid=" + issueuid + "&lotid=" + lotId + "&qtypicked=" + qtypicked;  
        });
    }).fail(function(xhr, status, error) {
        console.log("Error loading job scope list:", xhr, status, error);
        if (xhr.status === 0) {
            $("#ErrorMessage").text("Network error. Please check your connection.");
        } else {
            $("#ErrorMessage").text("Error loading job scope list: " + (xhr.responseText || error));
        }
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockedMaterial(issueUID, fromJobUID) {
    console.log("Getting stocked material for issue:", issueUID, "job:", fromJobUID);
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    // FIXED: Updated to new API pattern
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockedMaterial";
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {"IssueUID": issueUID, "FromJobUID": fromJobUID, "UserID": auth.UserID, "Token": auth.Token },
            timeout: 30000
        }).done(function(data) {
            console.log("Stocked material loaded:", data.length, "items");
            sessionStorage.setItem("StockList", JSON.stringify(data));
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.log("Error loading stocked material:", xhr, status, error);
            if (xhr.status === 0) {
                $("#ErrorMessage").text("Network error. Please check your connection and try again.");
            } else {
                $("#ErrorMessage").text("Error loading stocked material: " + (xhr.responseText || error));
            }
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(xhr);
        });
    });
}

function convertStockIssueHeader(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IssueID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (app.IssueCode || 'N/A') +'</h5>';
        
    if (app.ApprovedDate == "" || !app.ApprovedDate) {
        ls += '<small><span class="badge bg-secondary">Created</span></small>';
    } else {
        ls += '<small><span class="badge bg-success">Approved</span></small>';   
    }
    
    ls += '</div>' +       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + (app.IssueDate || '') +'</small></div>' +
        '</div></a>';
        
    return ls;    
}

function convertJobInfoToList(japp) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (japp.job_code || 'N/A') +
        '</h5><small>' + (japp.short_description || '') + '</small>' +
        '</div>' +
        '<p class="mb-1">' + (japp.Zone || '') + '</p>' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + (japp.type_description || '') + '</small>';
        
    if (japp.status_desc == "Active") {
        ls += '<span class="badge bg-success">Active</span>';
    } else {
        ls += '<span class="badge bg-danger">Inactive</span>';
    }
    
    ls += '</div></a>';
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
        
        aList.map(function(k, v) {
            if ((k.materialCode && k.materialCode.toLowerCase().indexOf(value) > -1) || 
                (k.materialDesc && k.materialDesc.toLowerCase().indexOf(value) > -1) ||
                (k.lotCode && k.lotCode.toLowerCase().indexOf(value) > -1) ||
                (k.uomCode && k.uomCode.toLowerCase().indexOf(value) > -1)) {
                $('#StockList').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        });
    }
}