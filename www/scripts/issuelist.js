let currentData = [];
let currentPage = 1;
const PAGE_SIZE = 5;
let isLoading = false; 
let lastLoadTime = 0; 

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
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        console.log("Original data received:", data.length, "items");
        
        let recentData = data.sort((a, b) => parseInt(b.issue_id) - parseInt(a.issue_id)).slice(0, 1000);
        console.log("Processing recent data:", recentData.length, "items");
        
        let machineConsumables = recentData.filter(item => 
            item.issue_type === "Machine Consummables" || item.issue_type === "Machine Consumable"
        );
        
        let nonMachineItems = recentData.filter(item => 
            item.issue_type !== "Machine Consummables" && item.issue_type !== "Machine Consumable"
        );
        
        let recentMachineConsumables = machineConsumables.slice(0, 50);
        
        let filteredData = [...nonMachineItems, ...recentMachineConsumables];
        
        let uniqueIds = new Set();
        let intermediateData = filteredData.filter(element => {
            if (!uniqueIds.has(element.issue_id)) {
                uniqueIds.add(element.issue_id);
                return true;
            }
            return false;
        });
        
        console.log("After removing exact duplicates:", intermediateData.length, "items");
        
        let uniquePatterns = {};
        intermediateData.forEach(item => {
            const parts = item.issue_code.split('/');
            parts.pop();
            const codePattern = parts.join('/');
            
            if (!uniquePatterns[codePattern]) {
                uniquePatterns[codePattern] = item;
            } else {
                if (parseInt(item.issue_id) > parseInt(uniquePatterns[codePattern].issue_id)) {
                    uniquePatterns[codePattern] = item;
                }
            }
        });
        
        allData = Object.values(uniquePatterns).sort((a, b) => 
            parseInt(b.issue_id) - parseInt(a.issue_id)
        );
        
        console.log("Final deduplicated data:", allData.length, "items");
        
        currentData = allData;
        displayPage(1);
        $("#issuelistCount").text(allData.length);
        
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

function updatePaginationControls() {
    const totalPages = Math.ceil(currentData.length / PAGE_SIZE);
    const startIndex = ((currentPage - 1) * PAGE_SIZE) + 1;
    const endIndex = Math.min(currentPage * PAGE_SIZE, currentData.length);
    
    $('#pagingInfo').text(`Showing ${startIndex}-${endIndex} of ${currentData.length}`);
    $('#prevPage').prop('disabled', currentPage === 1);
    $('#nextPage').prop('disabled', currentPage >= totalPages);
}

function changePage(direction) {
    const totalPages = Math.ceil(currentData.length / PAGE_SIZE);
    let newPage = currentPage;
    
    if (direction === -1 && currentPage > 1) {
        newPage--;
    } else if (direction === 1 && currentPage < totalPages) {
        newPage++;
    }
    
    if (newPage !== currentPage) {
        displayPage(newPage);
    }
}

function searchIssueList() {
    const searchTerm = $("#searchIssueList").val().toLowerCase();
    
    if (!searchTerm) {
        currentData = allData; 
        displayPage(1);
        $("#issuelistCount").text(allData.length);
        return;
    }

    const filteredData = allData.filter(item => 
        item.issue_code.toLowerCase().includes(searchTerm) || 
        (item.Status && item.Status.toLowerCase().includes(searchTerm)) ||
        (item.issue_type && item.issue_type.toLowerCase().includes(searchTerm)) ||
        (item.disp_address && item.disp_address.toLowerCase().includes(searchTerm)) ||
        (item.dest_address && item.dest_address.toLowerCase().includes(searchTerm))
    );
    
    currentData = filteredData;
    displayPage(1);
    $("#issuelistCount").text(filteredData.length);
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
                ${disableEdit(app)}
                ${enableApproval(app)}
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
       else if (app.issue_type=="To Subcontractor"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToSubcontractor(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa" fa-pen"></span></a>';            
       }       
       else if (app.issue_type=="To Customer"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToCustomer(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }  
       else if (app.issue_type=="Bar Bending"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToBarBending(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }        
       else if (app.issue_type=="To Waste"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToWaste(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
       }         
       else if (app.issue_type=="Machine Consummables"){
            anchortag = '<a href="#" id="edit_btn_' + app.issue_id + '" onclick=editIssueToMachine(\'' + app.issue_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark" disabled="disabled" >Edit<span class="fa fa-pen"></span></a>';            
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