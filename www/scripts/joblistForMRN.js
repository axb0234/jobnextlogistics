// ------------------------------
// Job List for MRN - Pagination
// ------------------------------
let joblist_all = [];
let joblist_filtered = [];
let joblist_pageSize = 15;      // change to 10/20 if you want
let joblist_currentPage = 1;

$(document).ready(function () {
    joblist_all = JSON.parse(sessionStorage.getItem("jobListForMRN") || "[]");
    joblist_filtered = joblist_all.slice();

    $("#jobCountForMRN").text(joblist_filtered.length);

    // pager button hooks
    $("#btnJobPrev").off("click").on("click", function () { joblist_changePage(-1); });
    $("#btnJobNext").off("click").on("click", function () { joblist_changePage(1); });

    // initial render
    joblist_renderPage(1);
});

function joblist_totalPages() {
    const n = joblist_filtered.length;
    return Math.max(1, Math.ceil(n / joblist_pageSize));
}

function joblist_changePage(delta) {
    joblist_renderPage(joblist_currentPage + delta);
}

function joblist_renderPage(page) {
    const totalPages = joblist_totalPages();

    // clamp
    joblist_currentPage = Math.min(Math.max(1, page), totalPages);

    const start = (joblist_currentPage - 1) * joblist_pageSize;
    const end = start + joblist_pageSize;
    const pageItems = joblist_filtered.slice(start, end);

    $("#jobsListForMRN").empty();

    if (joblist_filtered.length === 0) {
        $("#jobsListForMRN").append('<div class="text-center p-3">No records found</div>');
    } else {
        pageItems.forEach(item => $("#jobsListForMRN").append(convertJobToList(item)));
    }

    // update badge count (filtered count)
    $("#jobCountForMRN").text(joblist_filtered.length);

    // update pager UI
    $("#jobPagerInfo").text(`Page ${joblist_currentPage}/${totalPages}`);

    $("#btnJobPrev").prop("disabled", joblist_currentPage <= 1 || joblist_filtered.length === 0);
    $("#btnJobNext").prop("disabled", joblist_currentPage >= totalPages || joblist_filtered.length === 0);
}

function searchListForMRN() {
    const value = ($("#searchListForMRN").val() || "").toString().toLowerCase();

    const s = (x) => (x === null || x === undefined) ? "" : x.toString().toLowerCase();

    joblist_filtered = joblist_all.filter(k =>
        s(k.job_code).includes(value) ||
        s(k.bu_description).includes(value) ||
        s(k.type_description).includes(value) ||
        s(k.status_desc).includes(value) ||
        s(k.short_description).includes(value) ||
        s(k.Zone).includes(value) ||
        s(k.contract_code).includes(value) ||
        s(k.customer_code).includes(value) ||
        s(k.customer_description).includes(value)
    );

    // reset to first page on new search
    joblist_renderPage(1);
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
        '<a href="#" id="getVendorList" onclick="getVendorList('+ app.job_id +',\'' + app.job_uid +'\',\'' + app.job_code +'\',\''+ app.short_description +'\',\''+ app.Zone +'\',\''+ app.type_description +'\',\''+ app.status_desc +'\');;" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'     
        +
        '</div></div></div></div>';

    return ls;

}
function getVendorList(jobid, job_uid, jobcode, jobdesc, zone, typedesc, jobstatus) {
    console.log("Getting vendor list for job:", jobid, job_uid);
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    // Store job info in session storage for later use
    var jobInfo = [{
        job_id: jobid,
        job_uid: job_uid,
        job_code: jobcode,
        short_description: jobdesc,
        Zone: zone,
        type_description: typedesc,
        status_desc: jobstatus
    }];
    sessionStorage.setItem("JobInfo", JSON.stringify(jobInfo));

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorListForJob";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"JobUID": job_uid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("VendorListForJob", JSON.stringify(data));
        // Include job_uid in the URL parameters
        window.location.href = "VendorlistForJob.html?jobid="+jobid+"&jobuid="+job_uid+"&jobcode="+encodeURIComponent(jobcode)+"&jobdesc="+encodeURIComponent(jobdesc)+"&zone="+encodeURIComponent(zone)+"&typedesc="+encodeURIComponent(typedesc)+"&jobstatus="+encodeURIComponent(jobstatus);
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to get vendor list.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // turn off the spinner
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

/*function popLink(lnk, fName) {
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

}*/



/*function searchListForMRN() {
    var value = $("#searchListForMRN").val().toLowerCase();
    var aList = JSON.parse(sessionStorage.getItem("jobListForMRN"));

    currentData = aList.filter(k => 
        k.job_code.toLowerCase().indexOf(value) > -1 || 
        k.bu_description.toLowerCase().indexOf(value) > -1 ||
        k.type_description.toLowerCase().indexOf(value) > -1 ||
        k.status_desc.toLowerCase().indexOf(value) > -1 ||
        k.short_description.toLowerCase().indexOf(value) > -1 ||
        k.Zone.toLowerCase().indexOf(value) > -1 ||
        k.contract_code.toLowerCase().indexOf(value) > -1 ||
        k.customer_code.toLowerCase().indexOf(value) > -1 ||
        k.customer_description.toLowerCase().indexOf(value) > -1
    );

    // Reset to first page when searching
    displayPage(1);
}*/