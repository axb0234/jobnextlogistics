let currentData = [];
let currentPage = 1;
const PAGE_SIZE = 10;
let isLoading = false; 
let lastLoadTime = 0; 

let totalRows = 0;
let totalPages = 1;
let isSearchMode = false;
let currentSearch = "";          // server-side search term
let searchDebounceTimer = null;  // debounce to avoid calling API on every keystroke


// Normalize PlantAnApp "Result" wrapper AND ensure we always get an array
function __jn_normArray(resp) {
    if (resp && typeof resp === "object" && typeof resp.Result === "string") {
        const s = (resp.Result || "").trim();
        if (s) { try { resp = JSON.parse(s); } catch (e) { /* ignore */ } }
        else { resp = []; }
    }
    return Array.isArray(resp) ? resp : [];
}


document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
    window.deviceIsReady = true; 
}

function getApiUrl() {
    var license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/MobileProjectsGetMaterialIssueList";
}

$(document).ready(function() {
    console.log("Issue list page ready!");
    loadData();

    // Scan Issue QR -> populate search + filter (jQuery Mobile safe)
    $(document).off("vclick", "#btnScanIssueSearch").on("vclick", "#btnScanIssueSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        issuelist_scanToSearch();
        return false;
    });
});


let allData = []; 

function loadData(isRefresh = false) {
    if (isLoading) {
        console.log("Already loading, skipping duplicate request");
        return;
    }
    
    const now = Date.now();
    if (isRefresh && (now - lastLoadTime) < 5000) {
        console.log("Refresh too soon, skipping");
        return;
    }
    
    isLoading = true;
    lastLoadTime = now;
    
    if (isRefresh) {
        console.log("Refreshing issue list data...");
    }
    
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    
    $.ajax({
        type: "GET",
        url: getApiUrl(),
        data: (function () {
            var req = {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "Page": currentPage,
                "PageSize": PAGE_SIZE
            };

            var s = (currentSearch || "").trim();
            if (s) req.Search = s;

            return req;
        })()
    }).done(function (resp) {

        const data = __jn_normArray(resp);
        console.log("Issue list data received:", data.length, "items");

        // IMPORTANT: do NOT collapse by code prefix (that was the bug).
        // Only remove exact duplicates by issue_id (if any).
        const seen = new Set();
        allData = data.filter(function (x) {
            const id = (x && x.issue_id) ? String(x.issue_id) : "";
            if (!id) return true;
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
        });

        // Keep your existing “recent first” display
        allData.sort(function (a, b) {
            return (parseInt(b.issue_id || "0", 10) || 0) - (parseInt(a.issue_id || "0", 10) || 0);
        });

        // Read paging metadata from API (present in your JSON)
        // total_rows/page/pagesize are returned as strings on each row.
        if (allData.length > 0) {
            totalRows = parseInt(allData[0].total_rows || "0", 10) || allData.length;
            currentPage = parseInt(allData[0].Page || String(currentPage), 10) || currentPage;

            // If API returns PageSize, prefer it; otherwise stick to PAGE_SIZE
            const apiPageSize = parseInt(allData[0].PageSize || "0", 10) || 0;
            if (apiPageSize > 0 && apiPageSize !== PAGE_SIZE) {
                // keep PAGE_SIZE constant unchanged for internal logic,
                // but compute totalPages from server page size when available.
                totalPages = Math.ceil(totalRows / apiPageSize);
            } else {
                totalPages = Math.ceil(totalRows / PAGE_SIZE);
            }
        } else {
            totalRows = 0;
            totalPages = 1;
        }

        // Server paging mode (default)
        isSearchMode = ((currentSearch || "").trim().length > 0);
        currentData = allData;

        renderIssueList(currentData);
        $("#issuelistCount").text(totalRows);

        updatePaginationControls();

    }).fail(function(data) {

        console.log(data);
        $("#ErrorMessage").text("Failed to load data.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
        isLoading = false;
    });
}

function refreshIssueList() {
    console.log("Manual refresh triggered");
    loadData(true);
}

function displayPage(pageNum) {
    const startIndex = (pageNum - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    const pageItems = currentData.slice(startIndex, endIndex);
    
    $('#issueList').empty();
    if (pageItems.length === 0) {
        $('#issueList').append('<div class="text-center p-3">No records found</div>');
    } else {
        pageItems.forEach(item => {
            $('#issueList').append(convertIssueToList(item));
        });
    }
    
    currentPage = pageNum;
    updatePaginationControls();
}

function renderIssueList(items) {
    $('#issueList').empty();

    if (!items || items.length === 0) {
        $('#issueList').append('<div class="text-center p-3">No records found</div>');
        return;
    }

    items.forEach(function (item) {
        $('#issueList').append(convertIssueToList(item));
    });
}


function updatePaginationControls() {



    // Normal server paging
    const tp = Math.max(1, (totalPages || Math.ceil((totalRows || 0) / PAGE_SIZE) || 1));

    $('#prevPage').prop('disabled', currentPage <= 1);
    $('#nextPage').prop('disabled', currentPage >= tp);
}


function changePage(direction) {

   

    const tp = Math.max(1, (totalPages || Math.ceil((totalRows || 0) / PAGE_SIZE) || 1));
    let newPage = currentPage + direction;

    if (newPage < 1) newPage = 1;
    if (newPage > tp) newPage = tp;

    if (newPage === currentPage) return;

    currentPage = newPage;
    loadData(false);
}


function searchIssueList() {
    var term = ($("#searchIssueList").val() || "").trim();

    // Debounce so we don't hit the API on every keystroke
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);

    searchDebounceTimer = setTimeout(function () {
        currentSearch = term;   // server-side search term
        currentPage = 1;        // restart paging at page 1 for new searches
        loadData(false);        // call API with Search
    }, 350);
}



function getUpdatedBillingAddress(issueUID) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetAllBillingAddressForIssue";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID": issueUID, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Billing addresses loaded:", data.length, "items");
        sessionStorage.setItem("TotalBillingAddress", JSON.stringify(data));
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function convertIssueToList(app) {
    var ls = `
        <a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_${app.issue_id}" role="button" aria-expanded="false" aria-controls="${app.issue_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.issue_code}</h5>
                <small>${app.issue_date}</small>
            </div>
            <div class="d-flex w-100 justify-content-start">
                <h5 class="mb-1">${app.disp_address || ''}</h5>
            </div>
            <div class="d-flex w-100 justify-content-start">
                <small class="d-flex w-100 justify-content-start">${app.dest_address || ''}</small>
            </div>
            <div class="d-flex w-100 justify-content-between">
                <p class="mb-1">${app.issue_type || ''}</p>
                <div class="d-flex w-100 justify-content-end">
                    ${
                        app.Status === "Created"
                            ? '<small><span class="badge bg-green-light">' + app.Status + '</span></small>'
                            : app.Status === "Approved"
                            ? '<small><span class="badge bg-success">' + app.Status + '</span></small>'
                            : ''
                    }
                </div>
            </div>
        </a>
        <div class="collapse" id="app_${app.issue_id}">
            <div class="card card-body">
                <a href="#" onclick="downloadIssue('${app.issue_id}')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light" target="_blank">
                    Download <span class="fa fa-download"></span>
                </a>
                ${enableReturnButton(app)}
                ${disableEdit(app)}
                ${enableApproval(app)}
                ${enableDeleteIssue(app)}
            </div>

        </div>
    `;

    return ls;
}

function downloadIssue(id) {
    console.log("Request ID passed to downloadIssue:", id);

    const baseUrl = 'https://jobnext.aspirtek.com/omni/ReportDownload.aspx';
    const url = `${baseUrl}?ReportPath=/JOBNEXT-DEV/SCMView/MaterialIssueNote&id=${id}&UserID=2&MagicToken=CDB629AC-5249-452A-BA0F-B8A7F47FF1C3&IsTabular=False`;

    console.log("Generated URL for download:", url);
    
    if (window.deviceIsReady) {
        console.log("Using InAppBrowser to open document");
        
        var ref = cordova.InAppBrowser.open(url, '_system', 'location=yes');
        
        ref.addEventListener('loaderror', function(event) {
            console.error('Error loading document:', event.message);
            $("#ErrorMessage").text("Could not open document: " + event.message);
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        });
    } else {
        console.log("Using browser's window.open fallback");
        window.open(url, '_blank');
    }
    
    return false;
}

function enableApproval(app){
    var anchortag;
    
    if (app.Status != "Approved")
    {
        anchortag = '<a href="#" id="app_btn_' + app.issue_id + '" onclick=landing_approveIssue(\'' + app.issue_code + '\','+app.issue_id+') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-light  bg-green-light" disabled="disabled" >Request Approval <span class="fa fa-thumbs-up"></span></a>';
    }
    else
    {
        anchortag="";
    }    
    return anchortag;
}

function enableDeleteIssue(app){
    // Show ONLY for Created
    if (app.Status !== "Created") return "";

    return '<a href="#" ' +
           'onclick="return deleteIssue(' + app.issue_id + ');" ' +
           'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-light">' +
           'Delete <span class="fa fa-trash-alt"></span></a>';
}

function enableReturnButton(app) {
    // Show Return button ONLY for Approved issues
    if (app.Status !== "Approved") return "";

    return '<a href="#" ' +
           'onclick="event.preventDefault(); event.stopPropagation(); createStockReturn(\'' + app.issue_uid + '\'); return false;" ' +
           'class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-yellow-dark bg-yellow-light">' +
           'Return <span class="fa fa-undo"></span></a>';
}

function createStockReturn(issueUid) {
    console.log("Creating stock return for issue UID:", issueUid);
    
    if (!issueUid) {
        $("#ErrorMessage").text("Issue UID is missing.");
        new bootstrap.Toast($("#ErrorDialog")).show();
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
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueUID": issueUid
        }
    }).done(function(response) {
        console.log("Create stock return response:", response);
        
        // Handle response - can be array or object
        var result = response;
        if (Array.isArray(response) && response.length > 0) {
            result = response[0];
        }
        
        // Check for error
        var isError = parseInt(result.IsError || 0);
        
        if (isError === 1) {
            // Show error message
            var errorMsg = result.ErrorMsg || "Failed to create stock return.";
            $("#ErrorMessage").text(errorMsg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        } else {
            // Success - redirect to edit issue return page
            var issueReturnId = result.IssueReturnID;
            
            if (issueReturnId) {
                // Store in sessionStorage (same pattern as editIssueReturn)
                sessionStorage.setItem("editIssueReturnId", issueReturnId);
                console.log("Stored IssueReturnID in sessionStorage:", issueReturnId);
                
                // Navigate to edit issue return page
                window.location.href = "editissuereturn.html";
            } else {
                $("#ErrorMessage").text("Stock return created but no ID returned.");
                new bootstrap.Toast($("#ErrorDialog")).show();
            }
        }
        
    }).fail(function(xhr, status, error) {
        console.error("Error creating stock return:", xhr, status, error);
        
        var msg = "Failed to create stock return.";
        try {
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (Array.isArray(rr) && rr.length > 0) rr = rr[0];
                msg = rr.ErrorMsg || rr.message || rr.Message || msg;
            }
        } catch (e) {}
        
        $("#ErrorMessage").text(msg);
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return false;
}


function disableEdit(app)
{
    var anchortag;
    if (app.Status == "Created")
    {
        if (app.issue_type=="Stock Transfer")
        {
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueForStockTransfer(\'' + app.issue_uid + '\',\'' + app.fromjobuid + '\',\'' + app.destjobuid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';
        }
       else if (app.issue_type=="Against Sales Order")
       {
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueAgainstSales(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';           
       }
       else if (app.issue_type=="To Project"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToProject(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }
       else if (app.issue_type=="Return to Vendor"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueReturnToVendor(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }
       /*else if (app.issue_type=="To Subcontractor"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToSubcontractor(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa" fa-pen"></span></a>';            
       } */      
/*else if (app.issue_type=="To Customer"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToCustomer(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }  */
/*else if (app.issue_type=="Bar Bending"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToBarBending(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }        */
       else if (app.issue_type=="To Waste"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToWaste(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }         
      /* else if (app.issue_type=="Machine Consummables"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToMachine(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }*/    
        else
        {
            anchortag="";
        }      
    }
    else
    {
        anchortag="";
    }    
    return anchortag;
}

function editIssueToWaste(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        if (!data || data.length === 0) {
            console.log("No issue data returned");
            $("#ErrorMessage").text("Error loading issue data. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToWasteForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueDetToWasteForEdit", JSON.stringify(data));
            getStockListForRaisedIssue(issueuid,"WASTE");
            window.location.href = "editStocklistForIssueToWaste.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueToMachine(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        if (!data || data.length === 0) {
            console.log("No issue data returned");
            $("#ErrorMessage").text("Error loading issue data. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToMachineForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueDetToMachineForEdit", JSON.stringify(data));
            getStockListForRaisedIssue(issueuid,"MAC");
            window.location.href = "editStocklistForIssueToMachine.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueToBarBending(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        if (!data || data.length === 0) {
            console.log("No issue data returned");
            $("#ErrorMessage").text("Error loading issue data. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToBBForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueDetToBBForEdit", JSON.stringify(data));
            getStockListForRaisedIssue(issueuid,"BB");
            window.location.href = "editStocklistForIssueToBarBending.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueToCustomer(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        if (!data || data.length === 0) {
            console.log("No issue data returned");
            $("#ErrorMessage").text("Error loading issue data. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToCustomerForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueDetToCustForEdit", JSON.stringify(data));
            getStockListForRaisedIssue(issueuid,"CUST");
            window.location.href = "editStocklistForIssueToCustomer.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueToSubcontractor(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        if (!data || data.length === 0) {
            console.log("No issue data returned");
            $("#ErrorMessage").text("Error loading issue data. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToSubcontractorForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueToSubForEdit", JSON.stringify(data));
            getStockListForRaisedIssue(issueuid,"SUB");
            window.location.href = "editStocklistForIssueToSubcontractor.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function getStockListForRaisedIssue(issueuid, issuetype) {
    var issueinfo;
    
    if (issuetype == "SUB") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToSubcontractorForEdit"));
    } else if (issuetype == "CUST") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToCustomerForEdit"));
    } else if (issuetype == "BB") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToBBForEdit"));
    } else if (issuetype == "WASTE") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToWasteForEdit"));
    } else if (issuetype == "MAC") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToMachineForEdit"));
    } else if (issuetype == "PROJECT") {
        issueinfo = JSON.parse(sessionStorage.getItem("IssueToProjectHdr"));
    }

    if (!issueinfo || issueinfo.length === 0) {
        console.log("No issue info available for stock list");
        $("#ErrorMessage").text("Error: Missing issue information.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    var jobuid = issueinfo[0].job_uid;
   
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";    
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid, "JobUID":jobuid}
    }).done(function(data) {
        if (issuetype == "SUB") {
            sessionStorage.setItem("StockListForSubcontractEdit", JSON.stringify(data));
        } else if (issuetype == "CUST") {
            sessionStorage.setItem("StockListForCustomerEdit", JSON.stringify(data));
        } else if (issuetype == "BB") {
            sessionStorage.setItem("StockListForBBEdit", JSON.stringify(data));
        } else if (issuetype == "WASTE") {
            sessionStorage.setItem("StockListForWasteEdit", JSON.stringify(data));
        } else if (issuetype == "MAC") {
            sessionStorage.setItem("StockListForMachineEdit", JSON.stringify(data));
        } else if (issuetype == "PROJECT") {
            sessionStorage.setItem("StockList", JSON.stringify(data));
        }                               
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function editIssueReturnToVendor(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        sessionStorage.setItem("IssueReturnHdrForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
        }).done(function(data) {
            sessionStorage.setItem("StockIssueReturnForEdit", JSON.stringify(data));
            window.location.href = "editIssueReturn.html?issueuid="+issueuid;  
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function landing_addMRNForJob() {
    console.log("Jobs fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueType";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        sessionStorage.setItem("IssueTypeList", JSON.stringify(data));
        window.location.href = "addMaterialIssue.html";
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueToProject(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueForEdit";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        console.log("Issue info loaded:", data);
        
        if (!data || data.length === 0) {
            console.log("No issue info returned from API");
            $("#ErrorMessage").text("Error loading issue info. No data returned.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
            return;
        }
        
        sessionStorage.setItem("IssueToProjectHdr", JSON.stringify(data));
        
        var jobuid = data[0].job_uid;
        console.log("Extracted job UID:", jobuid);
        
        var jobUrl = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
        $.ajax({
            type: "GET",
            url: jobUrl,
            data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid}
        }).done(function(jobData) {
            console.log("Job info loaded:", jobData);
            sessionStorage.setItem("JobInfoOfProject", JSON.stringify(jobData));
            
            var detailsUrl = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
            $.ajax({
                type: "GET",
                url: detailsUrl,
                data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
            }).done(function(detailsData) {
                console.log("Issue details loaded:", detailsData);
                sessionStorage.setItem("StockIssueToProjectForEdit", JSON.stringify(detailsData));
                
                getStockListForRaisedIssue(issueuid, "PROJECT");
                
                window.location.href = "editIssueToProject.html?issueuid="+issueuid+"&jobuid="+jobuid;  
            }).fail(function(data) {
                console.log(data);
                $("#ErrorMessage").text("Error loading issue details.");
                var toastID = new bootstrap.Toast($("#ErrorDialog"));
                toastID.show();
            });
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Error loading job info.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Error loading issue info.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return true;
}

function editIssueForStockTransfer(issueuid, fromjobuid, destjobuid) {
    console.log("Jobs fired");
    $('body').addClass('busy');
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID":issueuid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        sessionStorage.setItem("StockIssueHeaderInfoForEdit", JSON.stringify(data));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
        $.ajax({
            type: "GET",
            url: url,
            data: {"JobUID":fromjobuid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            console.log(data);
            sessionStorage.setItem("FromJobInfoEdit", JSON.stringify(data));
            
            var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
            $.ajax({
                type: "GET",
                url: url,
                data: {"JobUID":destjobuid,"UserID": auth.UserID, "Token": auth.Token }
            }).done(function(data) {
                console.log(data);
                sessionStorage.setItem("ToJobInfoEdit", JSON.stringify(data));
                
                var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
                $.ajax({
                    type: "GET",
                    url: url,
                    data: {"IssueUID":issueuid,"UserID": auth.UserID, "Token": auth.Token }
                }).done(function(data) {
                    console.log(data);
                    sessionStorage.setItem("IssueDetailsForEdit", JSON.stringify(data));
                    window.location.href = "editStockTransfer.html?issueuid="+issueuid;  
                }).fail(function(data) {
                    console.log(data);
                    $("#ErrorMessage1").text("Unknown Error.");
                    var toastID = new bootstrap.Toast($("#ErrorDialog"));
                    toastID.show();
                }).always(function() {
                    $('body').removeClass('busy');
                });        
            }).fail(function(data) {
                console.log(data);
                $("#ErrorMessage1").text("Unknown Error.");
                var toastID = new bootstrap.Toast($("#ErrorDialog"));
                toastID.show();
            }).always(function() {
                $('body').removeClass('busy');
            });        
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage1").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });        
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage1").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });        

    return true;
}

function editIssueAgainstSales(issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":issueuid}
    }).done(function(data) {
        sessionStorage.setItem("StockIssueForSalesForEdit", JSON.stringify(data));
        window.location.href = "editIssueFromSales.html?issueuid="+issueuid;  
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function landing_approveIssue(issuecode, issueid) {
    console.log("Approval request for Issue fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueApprovalRequest";
    
    $.ajax({
        type: "POST",
        url: url,
        data: { "Code":issuecode,"IssueID":issueid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        window.location.href = "issuelist.html";          
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage2").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function searchMRNReqList() 
{
    var value = $("#searchMatReqList").val().toLowerCase();
    $("#mrnList").empty();
    var aList = JSON.parse(sessionStorage.getItem("MRNList"));
    aList.map(
        function(k, v) {
            if (k.mrn_code.toLowerCase().indexOf(value) > -1 || k.status.toLowerCase().indexOf(value) > -1)
                $('#mrnList').append(convertMRNToList(k));
        }
    );
}

function jobs_landing(jobid,job_uid,jobcode,jobdesc) 
{
    return true;
}

function process(reqId, type) {
    $("#" + type + "_btn_" + reqId).prop('disabled', true);
    console.log(type + " fired! " + reqId);
    var cmns = $("#app_comments_" + reqId).val();
    console.log(cmns);

    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var a = getApprovalObject(reqId);

    var url = "https://" + license.serverroot + "/api/MobileProjectsProcessDocument";
    
    $.ajax({
        type: "POST",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token, "RequestID": reqId, "DocID": a.document_id, "DocTypeCode": a.document_type_code, "Comments": cmns, "ProcessType": type }
    }).done(function(data) {
        console.log(data);
        
        url = "https://" + license.serverroot + "/api/MobileApprovalsGetApprovals";
        $.ajax({
            type: "GET",
            url: url,
            data: { "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            sessionStorage.setItem("approvalsList", JSON.stringify(data));
            window.location.href = "approval.html";
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
            $("#" + type + "_btn_" + reqId).prop('disabled', false);
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
        $("#" + type + "_btn_" + reqId).prop('disabled', false);
    });
    
    return true;
}

function getApprovalObject(reqId) {
    var aList = JSON.parse(sessionStorage.getItem("approvalsList"));
    for (var a in aList) {
        if (aList[a].approval_request_id == reqId) return aList[a];
    }
    return null;
}

function searchList() {
    var value = $("#searchList").val().toLowerCase();

    $("#jobsList").empty();
    var aList = JSON.parse(sessionStorage.getItem("jobList"));

    aList.map(
        function(k, v) {
            if (k.job_code.toLowerCase().indexOf(value) > -1 || k.bu_description.toLowerCase().indexOf(value) > -1 ||
                k.type_description.toLowerCase().indexOf(value) > -1 ||
                k.status_desc.toLowerCase().indexOf(value) > -1 ||
                k.short_description.toLowerCase().indexOf(value) > -1 ||
                k.Zone.toLowerCase().indexOf(value) > -1 ||
                k.contract_code.toLowerCase().indexOf(value) > -1 ||
                k.customer_code.toLowerCase().indexOf(value) > -1 ||
                k.customer_description.toLowerCase().indexOf(value) > -1)
                $('#jobsList').append(convertJobToList(k));
        }
    );
}

async function issuelist_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const scannedText = await window.jnQr.scanText({ prompt: "Scan Issue Note QR code" });
        let code = (scannedText || "").trim();

        // If helper supports parsing, use it
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(code);
            if (parsed && (parsed.entityType === "IN" || parsed.entityType === "ISSUE") && parsed.entityCode) {
                code = parsed.entityCode;
            }
        }

        // Fallback: extract IN/<job>/<type>/<number> if embedded in string
        const m = (code || "").match(/IN\/[A-Z0-9\-]+\/[A-Z]+\/\d+/i);
        if (m && m[0]) code = m[0];

        code = (code || "").trim();
        if (!code) return;

        $("#searchIssueList").val(code);
        searchIssueList();

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan QR.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}

function __jn_normResult(resp) {
    // PlantAnApp sometimes wraps JSON in {Result:"..."}
    if (resp && typeof resp === "object" && typeof resp.Result === "string") {
        const s = (resp.Result || "").trim();
        if (s) { try { resp = JSON.parse(s); } catch(e) {} }
        else { resp = {}; }
    }
    if (Array.isArray(resp)) return resp[0] || {};
    return resp || {};
}

function deleteIssue(issueId) {
    if (!issueId) return false;

    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileSCMDeleteIssue";

    $.ajax({
        type: "POST",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token, "IssueID": issueId }
    }).done(function(resp) {
        var r = __jn_normResult(resp);

        // Be defensive: many APIs return ok/message
        var ok = (String(r.ok).toLowerCase() === "true" || r.ok === true || String(r.OK).toLowerCase() === "true");

        if (!ok && (r.message || r.Message)) {
            $("#ErrorMessage").text(r.message || r.Message);
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Reload list
        loadData(true);

    }).fail(function() {
        $("#ErrorMessage").text("Failed to delete Issue Note.");
        new bootstrap.Toast($("#ErrorDialog")).show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return false;
}
