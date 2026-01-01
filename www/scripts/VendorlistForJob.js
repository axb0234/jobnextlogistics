document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var jobid = urlParams.get('jobid');
    var jobuid = urlParams.get('jobuid');    
    var jobcode = urlParams.get('jobcode');
    var jobdesc = urlParams.get('jobdesc');    
    var jobzone = urlParams.get('zone');    
    var typedesc = urlParams.get('typedesc');      
    var jobstatus = urlParams.get('jobstatus'); 
    var aList = JSON.parse(sessionStorage.getItem("VendorListForJob"));

    console.log(aList);

    $('#JobInfoForMRN').append(convertJobInfoToList(jobid,jobcode,jobdesc,jobzone,typedesc,jobstatus));

    aList.map(
        function(k, v) {
            $('#VendorListForJob').append(appendVendorListForMRN(k,jobuid));
        }
    );
    setTimeout(function() {
        console.log(aList.length);
        $("#vendorCountlist").text(aList.length);
    }, 1000);


});
function convertJobInfoToList(jobid,jobcode,jobdesc,jobzone,typedesc,jobstatus)
{
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + jobid + '" role="button" aria-expanded="false" aria-controls="' + jobid + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + jobcode +
        '</h5><small>' + jobdesc + '</small>' +
        '</div>' +
        '<p class="mb-1">' + jobzone + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + typedesc + '</small>';
    if (jobstatus == "Active") {
        ls = ls + '<span class="badge bg-success">Active</span>';
    } else {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    return ls;

}

function appendVendorListForMRN(app,jobuid)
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
        '<div a href="#" id="pr_adding" onclick="getPOListForVendor(\''+ jobuid +'\',\''+ app.vendor_uid +'\');" class="btn btn-xxs mb-3  rounded-s text font-900 shadow-s border-blue-dark  bg-blue-light " target="_blank">Select</a></div></div></div></div>' ;          
    return ls;

}
function getPOListForVendor(jobuid, vendoruid) {
    console.log("Getting PO list for vendor - JobUID:", jobuid, "VendorUID:", vendoruid);
    
    if (!jobuid || !vendoruid) {
        console.error("Missing JobUID or VendorUID");
        $("#ErrorMessage").text("Missing job or vendor information. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    // Clear previous data to prevent stale info
    sessionStorage.removeItem("POListForVendor");
    // Don't remove JobInfo here as we already have it

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetPOListForVendor";
    
    // First get PO list
    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid, "VendorUID": vendoruid, "UserID": auth.UserID, "Token": auth.Token },
        timeout: 30000
    }).done(function(poData) {
        console.log("PO list data received:", poData);
        sessionStorage.setItem("POListForVendor", JSON.stringify(poData));
        
        // Get vendor info
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
        
        $.ajax({
            type: "GET",
            url: url,
            data: { "VendorUID": vendoruid, "UserID": auth.UserID, "Token": auth.Token },
            timeout: 30000
        }).done(function(vendorData) {
            console.log("Vendor info received:", vendorData);
            sessionStorage.setItem("VendorInfo", JSON.stringify(vendorData));
            
            // IMPORTANT: Pass the parameters in the URL
            window.location.href = "polistForVendor.html?jobuid=" + jobuid + "&vendoruid=" + vendoruid;
        }).fail(function(jqXHR, textStatus, errorThrown) {
            console.error("Error getting vendor info:", textStatus);
            $("#ErrorMessage").text("Failed to get vendor information.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
        });
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting PO list:", textStatus);
        $("#ErrorMessage").text("Failed to get purchase order list.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
    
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

function searchVendor(jobuid)
{
    var value = $("#searchVendor").val().toLowerCase();

    $("#VendorListForJob").empty();
    var aList = JSON.parse(sessionStorage.getItem("VendorListForJob"));
    aList.map(
        function(k, v) {
            if (k.vendor_code.toLowerCase().indexOf(value) > -1 ||
                k.vendor_description.toLowerCase().indexOf(value) > -1 ||
                k.company_code.toLowerCase().indexOf(value) > -1 ||
                k.company_desc.toLowerCase().indexOf(value) > -1 ||
                k.company_region.toLowerCase().indexOf(value) > -1)
                    $('#VendorListForJob').append(appendVendorListForMRN(k,jobuid));
        }
    );

}