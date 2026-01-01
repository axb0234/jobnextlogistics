document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");

    var aList = JSON.parse(sessionStorage.getItem("jobListForIssue"));

    console.log(aList);

    aList.map(
        function(k, v) {
            $('#jobListForIssue').append(convertJobToList(k));
        }
    );

    setTimeout(function() {
        console.log(aList.length);
        $("#jobCountForMRN").text(aList.length);
    }, 1000);


});
function getDestinationJobListForStockTransfer(jobID,jobUID)
{
    console.log("Jobs fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("destJobListForIssue", JSON.stringify(data));
        window.location.href = "destJoblistForIssue.html?from_job_uid="+jobUID+"&from_job_id="+jobID;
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
function convertJobToList(app) {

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
        //'<a href="#" onclick="popLink(\'' + app.job_id + '\',\'' + app.job_uid + '\')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">View <span class="fa fa-info-circle"></span> </a>' 
        '<a href="#" id="ChooseIssueType" onclick="getDestinationJobListForStockTransfer('+ app.job_id +',\'' + app.job_uid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'     
        +
        '</div></div></div></div>';

    return ls;

}
function ChooseIssueType(jobid,job_uid,jobcode,jobdesc,zone,typedesc,jobstatus) 
{

    console.log("Jobs fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"JobUID": job_uid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("JobInfo", JSON.stringify(data));
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockIssueType";
        // now we will authenticate the user --
        $.ajax({
            type: "GET",
            url: url,
            data: { "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            //alert("got po items");
            console.log(data);
            sessionStorage.setItem("IssueTypeList", JSON.stringify(data));
            window.location.href = "addMaterialIssue.html?jobid="+jobid+"&jobuid="+job_uid+"&jobcode="+jobcode+"&jobdesc="+jobdesc+"&zone="+zone+"&typedesc="+typedesc+"&jobstatus="+jobstatus;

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

function searchjobListForIssue() {
    var value = $("#searchjobListForIssue").val().toLowerCase();

    $("#jobListForIssue").empty();
    var aList = JSON.parse(sessionStorage.getItem("jobListForIssue"));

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
                $('#jobListForIssue').append(convertJobToList(k));
        }
    );

}