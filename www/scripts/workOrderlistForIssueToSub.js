document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("work orders for subcontractor page ready!");
    loadInitialData();
});

function loadInitialData() {
    try {
        const queryString = window.location.search;
        const urlParams = new URLSearchParams(queryString);
        const jobuid = urlParams.get('jobuid');
        const vendoruid = urlParams.get('vendoruid');
        const vendorid = urlParams.get('vendorid');

        if (!jobuid || !vendorid) {
            showError("Missing required job or vendor information");
            setTimeout(() => window.location.href = "jobsIssueToSubcontractor.html", 2000);
            return;
        }

        // Load data
        const jobInfo = JSON.parse(sessionStorage.getItem("JobInfoIssueToSubcontractor"));
        const vendorInfo = JSON.parse(sessionStorage.getItem("VendorInfoForIssueSubcontractor"));
        const workOrderList = JSON.parse(sessionStorage.getItem("WorkOrderListOfSub"));

        // Clear existing content
        $('#JobInfoIssueToSubcontractor').empty();
        $('#VendorInfoForIssueSubcontractor').empty();
        $('#WorkOrderListOfSub').empty();

        // Render job info
        if (jobInfo && Array.isArray(jobInfo)) {
            jobInfo.forEach(job => {
                $('#JobInfoIssueToSubcontractor').append(convertJobInfoToList(job));
            });
        }

        // Render vendor info
        if (vendorInfo) {
            $('#VendorInfoForIssueSubcontractor').append(appendSubContractorForIssue(vendorInfo, jobuid));
        }

        // Render work orders
        if (workOrderList && Array.isArray(workOrderList)) {
            workOrderList.forEach(order => {
                $('#WorkOrderListOfSub').append(appendWorkOrderForIssue(order, jobuid, vendoruid, vendorid));
            });
            $("#worCntForsubcontract").text(workOrderList.length);
        }

    } catch (error) {
        console.error("Error loading initial data:", error);
        showError("Failed to load data. Please try again.");
    }
}
function appendWorkOrderForIssue(workOrder, jobuid, vendoruid, vendorid) {
    if (!workOrder) return '';
    
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start" 
           data-bs-toggle="collapse" href="#app_${workOrder.wo_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${workOrder.wo_code}</h5>
                <small>${workOrder.wo_date}</small>
            </div>
            <div class="d-flex w-100 justify-content-between">
                <small>${workOrder.wo_desc}</small>
            </div>
        </a>
        <div class="collapse" id="app_${workOrder.wo_id}">
            <div class="list-group-item">
                <div class="content">
                    <div class="row mb-1">
                        <button onclick="createIssueToSubContractor('${jobuid}', ${workOrder.wo_id}, '${vendoruid}', ${vendorid}, '${workOrder.wo_uid}')"
                                class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">
                            Select
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
}


function convertJobInfoToList(job) {
    if (!job) return '';
    
    const statusBadge = job.status_desc === "Active" 
        ? '<span class="badge bg-success">Active</span>'
        : '<span class="badge bg-danger">Inactive</span>';

    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start" 
           data-bs-toggle="collapse" href="#app_${job.job_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${job.job_code}</h5>
                <small>${job.short_description}</small>
            </div>
            <p class="mb-1">${job.Zone}</p>
            <div class="d-flex w-100 justify-content-between">
                <small>${job.type_description}</small>
                ${statusBadge}
            </div>
        </a>
        <div class="collapse" id="app_${job.job_id}">
            <div class="card card-style">
                <div class="content">
                    <div class="row mb-0">
                        <div class="col-6"><p class="font-15 font-700 color-theme">Business Unit</p></div>
                        <div class="col-6"><p class="font-13 color-theme">${job.bu_description}</p></div>
                        <div class="divider divider-margins w-100 mt-2 mb-2"></div>
                        <div class="col-6"><p class="font-15 font-700 color-theme">Contract</p></div>
                        <div class="col-6"><p class="font-13 color-theme">${job.contract_code}</p></div>
                        <div class="divider divider-margins w-100 mt-2 mb-2"></div>
                        <div class="col-6"><p class="font-15 font-700 color-theme">Customer Code</p></div>
                        <div class="col-6"><p class="font-13 color-theme">${job.customer_code}</p></div>
                        <div class="divider divider-margins w-100 mt-2 mb-2"></div>
                        <div class="col-6"><p class="font-15 font-700 color-theme">Customer</p></div>
                        <div class="col-6"><p class="font-13 color-theme">${job.customer_description}</p></div>
                    </div>
                </div>
            </div>
        </div>`;
}


function appendSubContractorForIssue(vendorInfo, jobuid) {
    if (!vendorInfo || !vendorInfo[0]) return '';
    
    const vendor = vendorInfo[0];
    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start" 
           data-bs-toggle="collapse" href="#app_${vendor.vendor_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${vendor.vendor_code} - ${vendor.vendor_description}</h5>
            </div>
        </a>`;
}
function createIssueToSubContractor(jobuid, workorderid, vendoruid, vendorid, workorderuid) {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));

    $('body').addClass('busy');

    // Create subcontractor issue
    $.ajax({
        type: "POST",
        url: `https://${license.serverroot}/api/MobileProjectsCreateIssueToSubcontractor`,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "JobUID": jobuid,
            "VendorID": vendorid,
            "WorkOrderID": workorderid
        }
    }).then(data => {
        // Store issue data and get subcontract issue UID
        sessionStorage.setItem("IssueToSubcontractor", JSON.stringify(data));
        const subcontractIssueUID = data[0].IUID;

        // Get stock list
        return $.ajax({
            type: "GET",
            url: `https://${license.serverroot}/api/MobileProjectsGetStockItemsForProject`,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "JobUID": jobuid,
                "IssueUID": subcontractIssueUID
            }
        }).then(stockData => {
            sessionStorage.setItem("StockListForIssueToSub", JSON.stringify(stockData));
            return { subcontractIssueUID, workorderuid };
        });
    }).then(({ subcontractIssueUID, workorderuid }) => {
        // Get work order info
        return $.ajax({
            type: "GET",
            url: `https://${license.serverroot}/api/MobileProjectsGetWorkOrderInfo`,
            data: {
                "WorkOrderUID": workorderuid,
                "UserID": auth.UserID,
                "Token": auth.Token
            }
        }).then(workOrderData => {
            sessionStorage.setItem("WorkOrderInfoForSub", JSON.stringify(workOrderData));
            return subcontractIssueUID;
        });
    }).then(subcontractIssueUID => {
        // Navigate to stock list page
        window.location.href = `stocklistForIssueToSubcontractor.html?jobuid=${jobuid}&vendoruid=${vendoruid}&vendorid=${vendorid}&issueuid=${subcontractIssueUID}`;
    }).catch(error => {
        console.error("Error creating subcontractor issue:", error);
        showError("Failed to create subcontractor issue. Please try again.");
    }).always(() => {
        $('body').removeClass('busy');
    });

    return false;
}
function getStockListForIssueToSubcontractor(jobuid,workorderuid) 
{
    //alert(jobuid);

    console.log("Jobs fired");
    $('body').addClass('busy');
    var issueInfoForSubcontractor = JSON.parse(sessionStorage.getItem("IssueToSubcontractor"));
    var subcontractIssueUID = issueInfoForSubcontractor[0].IUID;
    //alert(subcontractIssueUID);
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);
   // alert(subcontractIssueUID);
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid,"IssueUID":subcontractIssueUID}
    }).done(function(data) {
        // process response

        sessionStorage.setItem("StockListForIssueToSub", JSON.stringify(data));
       // alert(JSON.stringify(data));        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetWorkOrderInfo";
        // now we will authenticate the user
        $.ajax({
            type: "GET",
            url: url,
            data: { "WorkOrderUID": workorderuid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            //alert("work order");            
            sessionStorage.setItem("WorkOrderInfoForSub", JSON.stringify(data));
            //window.location.href = "stocklistForIssueToSubcontractor.html?jobuid="+jobuid+"&issueuid="+subcontractIssueUID;            
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            // turn off the spinner
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

    }).always(function() {
        // turn off the spinner
        $('body').removeClass('busy');
    });
    return subcontractIssueUID;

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

    var url = "https://" + license.serverroot + "/api/MobileApprovalsProcessDocument";
    // now we will process the document
    $.ajax({
        type: "POST",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token, "RequestID": reqId, "DocID": a.document_id, "DocTypeCode": a.document_type_code, "Comments": cmns, "ProcessType": type }
    }).done(function(data) {
        // process response
        console.log(data);
        // fire another request to reload the approvals
        url = "https://" + license.serverroot + "/api/MobileApprovalsGetApprovals";
        $.ajax({
            type: "GET",
            url: url,
            data: { "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            sessionStorage.setItem("approvalsList", JSON.stringify(data));
            window.location.href = "approval.html";
        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();

        }).always(function() {
            // turn off the spinner
            $('body').removeClass('busy');
            $("#" + type + "_btn_" + reqId).prop('disabled', false);
        });
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

    }).always(function() {
        // turn off the spinner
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

function popLink(lnk, fName) {
    $('body').addClass('busy');
    console.log(lnk);
    var fileTransfer = new FileTransfer();
    var store = cordova.file.dataDirectory;
    var fileURL = store + fName;
    console.log(fileURL);
    var uri = encodeURI(lnk);
    console.log(uri);
    fileTransfer.download(
        uri,
        fileURL,
        function(entry) {
            console.log("download complete: " + entry.toURL());
            $('body').removeClass('busy');
            cordova.plugins.fileOpener2.open(
                entry.toURL(), // You can also use a Cordova-style file uri: cdvfile://localhost/persistent/Downloads/starwars.pdf
                'application/pdf', {
                    error: function(e) {
                        console.log('Error status: ' + e.status + ' - Error message: ' + e.message);
                    },
                    success: function() {
                        console.log('file opened successfully');
                    }
                });
        },
        function(error) {
            $('body').removeClass('busy');
            console.log("download error source " + error.source);
            console.log("download error target " + error.target);
            console.log("download error code" + error.code);
        }
    );

}

function searchVendorForReturn(jobuid)
{
    var value = $("#searchVendorForReturn").val().toLowerCase();

    $("#VendorListForIssueReturn").empty();
    var aList = JSON.parse(sessionStorage.getItem("VendorListForIssueReturn"));
    aList.map(
        function(k, v) {
            if (k.vendor_code.toLowerCase().indexOf(value) > -1 ||
                k.vendor_description.toLowerCase().indexOf(value) > -1 ||
                k.company_code.toLowerCase().indexOf(value) > -1 ||
                k.company_desc.toLowerCase().indexOf(value) > -1 ||
                k.company_region.toLowerCase().indexOf(value) > -1)
                    $('#VendorListForIssueReturn').append(appendVendorListForIssueReturn(k,jobuid));
        }
    );

}

function showError(message) {
    $("#ErrorMessage").text(message);
    var toastID = new bootstrap.Toast($("#ErrorDialog"));
    toastID.show();
}