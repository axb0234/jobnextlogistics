document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var jobuid = urlParams.get('jobuid');    
    var aList = JSON.parse(sessionStorage.getItem("VendorListForIssueReturn"));
    var joblistForIssueReturn = JSON.parse(sessionStorage.getItem("JobInfoForIssueReturn"));

    console.log(aList);
    joblistForIssueReturn.map(
        function(k, v) {
            $('#JobForIssueReturn').append(convertJobInfoToList(k));
        }
    );

    aList.map(
        function(k, v) {
            $('#VendorListForIssueReturn').append(appendVendorListForIssueReturn(k,jobuid));
        }
    );
    setTimeout(function() {
        console.log(aList.length);
        $("#vendorCntForIssueReturn").text(aList.length);
    }, 1000);


});
function convertJobInfoToList(app)
{

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.job_id + '" role="button" aria-expanded="false" aria-controls="' + app.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.job_code +
        '</h5><small>' + app.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.Zone + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.type_description + '</small>';
    if (app.status_desc == "Active") {
        ls = ls + '<span class="badge bg-success">Active</span>';
    } else {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.job_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Business Unit</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.bu_description + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Contract</p></div><div class="col-6"><p class="font-13 color-theme">' + app.contract_code + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Customer Code</p></div><div class="col-6"><p class="font-13 color-theme">' + app.customer_code + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Customer</p></div><div class="col-6"><p class="font-13 color-theme">' + app.customer_description + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '</div></div></div></div>';
    return ls;


}

function appendVendorListForIssueReturn(app,jobuid)
{
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.vendor_code +' - '+ app.vendor_description + '</h5>' +
        '</div>' +
        '<p class="mb-1">' + app.company_code + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.company_desc + '</small>';
        ls = ls + '<span><small>'+app.company_region+'</small></span>';
        ls = ls + '</div></a><div class="collapse" id="app_' + app.vendor_id + '">'+'<div class="list-group-item list-group-item-action flex-column align-items-start"><div class="content"><div class="row mb-1">'+        
        '<div a href="#" id="pr_adding" onclick="createIssueReturnToVendor(\''+ jobuid +'\','+app.vendor_id+',\''+ app.vendor_uid +'\');" class="btn btn-xxs mb-3  rounded-s text font-900 shadow-s border-blue-dark  bg-blue-light " target="_blank">Select</a></div></div></div></div>' ;          
    return ls;

}
function getVendorInfo(vendoruid)
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "VendorUID":vendoruid}
        }).done(function(data) {
            // process response
            sessionStorage.setItem("VendorInfoForIssue", JSON.stringify(data));
            //alert("vendor"+JSON.stringify(data));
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
function createIssueReturnToVendor(job_uid,vendorid,vendoruid) 
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateIssueReturnToVendor";
    // now we will authenticate the user
    $.ajax({
        type: "POST",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":job_uid,"VendorID":vendorid}
        }).done(function(data) {
            // process response
            sessionStorage.setItem("IssueReturnForVendor", JSON.stringify(data));
            //alert(JSON.stringify(data));
            getVendorInfo(vendoruid);      
            var issue_uid = getStockListForIssueReturn(job_uid,vendoruid);
            window.location.href = "stocklistForIssueReturn.html?jobuid="+job_uid+"&issueuid="+issue_uid;
            //getStockItemlist(job_uid);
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

function getStockListForIssueReturn(jobuid,vendoruid) 
{
    //alert("hello");

    console.log("Jobs fired");
    $('body').addClass('busy');
    var issueInfoForReturn = JSON.parse(sessionStorage.getItem("IssueReturnForVendor"));
    var returnIssueUID = issueInfoForReturn[0].IUID;
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid,"IssueUID":returnIssueUID}
    }).done(function(data) {
        // process response
        sessionStorage.setItem("StockListForIssueReturn", JSON.stringify(data));
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
        // now we will authenticate the user
        $.ajax({
            type: "GET",
            url: url,
            data: { "VendorUID": vendoruid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            sessionStorage.setItem("VendorInfoForIssueReturn", JSON.stringify(data));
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
    return returnIssueUID;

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