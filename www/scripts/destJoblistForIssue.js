document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Destination job list for issue page ready!");

    var aList = JSON.parse(sessionStorage.getItem("destJobListForIssue"));

    console.log(aList);

    aList.map(function(k, v) {
        $('#destJobListForIssue').append(convertJobToList(k));
    });

    setTimeout(function() {
        console.log(aList.length);
        $("#jobCountForMRN").text(aList.length);
    }, 1000);
});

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
        '<a href="#" id="ChooseIssueType" onclick="addStockTransfer('+ app.job_id +',\'' + app.job_uid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>' +
        '</div></div></div></div>';

    return ls;
}

function addIssueHeaderForSelectedIssueType(tojobID, fromjobUID, callback) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    console.log("Creating stock transfer issue header...");
    console.log("Parameters:", {
        FromJobUID: fromjobUID,
        ToJobID: tojobID,
        UserID: auth.UserID
    });
    
    // Go back to the original endpoint that exists but fix the parameters
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueHeader";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "FromJobUID": fromjobUID,
            "ToJobUID": tojobID,  // Try ToJobUID instead of ToJobID
            "IssueType": 1002
        }
    }).done(function(data) {
        console.log("API Response (ToJobUID):", data);
        
        if (data && data.length > 0) {
            sessionStorage.setItem("StockIssueHeader", JSON.stringify(data));
            if (callback && typeof callback === 'function') {
                callback();
            }
        } else {
            console.log("Empty response with ToJobUID, trying with ToJobID...");
            tryWithJobIDs(tojobID, fromjobUID, callback);
        }
    }).fail(function(data) {
        console.log("Failed with ToJobUID, trying with ToJobID...");
        tryWithJobIDs(tojobID, fromjobUID, callback);
    });

    return true;
}

function tryWithJobIDs(tojobID, fromjobUID, callback) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    // Get the job IDs (numbers) from session storage
    var fromJobInfo = JSON.parse(sessionStorage.getItem("FromJobInfo"));
    var toJobInfo = JSON.parse(sessionStorage.getItem("ToJobInfo"));
    
    var fromJobID = fromJobInfo && fromJobInfo[0] ? fromJobInfo[0].job_id : null;
    // tojobID should already be the correct job ID number
    
    console.log("Trying with Job IDs:", {
        FromJobID: fromJobID,
        ToJobID: tojobID,
        UserID: auth.UserID
    });
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueHeader";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "FromJobID": fromJobID,    // Use job ID (number)
            "ToJobID": tojobID,       // Use job ID (number)  
            "IssueType": 1002
        }
    }).done(function(data) {
        console.log("API Response (with Job IDs):", data);
        
        if (data && data.length > 0) {
            sessionStorage.setItem("StockIssueHeader", JSON.stringify(data));
            if (callback && typeof callback === 'function') {
                callback();
            }
        } else {
            console.log("Still empty response. API parameters might be incorrect.");
            $("#ErrorMessage").text("Unable to create stock transfer. The API parameters may be incorrect.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
        }
    }).fail(function(data) {
        console.log("Both parameter variations failed:", data);
        $("#ErrorMessage").text("Error creating stock transfer issue.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
}

function tryAlternativeEndpoint(tojobID, fromjobUID, callback) {
    // Remove this function as we know the endpoints don't exist
    console.log("Alternative endpoints don't exist, skipping...");
}

function addStockTransfer(destjobid, destjob_uid) {
    console.log("Stock transfer job selection fired");
    $('body').addClass('busy');
    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var fromjobuid = urlParams.get('from_job_uid');
    var fromjobid = urlParams.get('from_job_id');

    console.log("From job UID:", fromjobuid);
    console.log("To job UID:", destjob_uid);

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    
    // Get source job info
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "JobUID": fromjobuid, 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        // Process response
        console.log("Source job info loaded:", data);
        sessionStorage.setItem("FromJobInfo", JSON.stringify(data));
        
        // Get destination job info
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "JobUID": destjob_uid, 
                "UserID": auth.UserID, 
                "Token": auth.Token
            }
        }).done(function(data) {
            // Process response
            console.log("Destination job info loaded:", data);
            sessionStorage.setItem("ToJobInfo", JSON.stringify(data));
            
            // Create the stock transfer issue header and wait for it to complete
            addIssueHeaderForSelectedIssueType(destjobid, fromjobuid, function() {
                // This callback runs AFTER the stock transfer issue is created
                console.log("Stock transfer issue created successfully, navigating to next page...");
                $('body').removeClass('busy');
                window.location.href = "addStockTransfer.html";
            });
            
        }).fail(function(data) {
            console.log("Error loading destination job info:", data);
            $("#ErrorMessage").text("Error loading destination job information.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
        });
    }).fail(function(data) {
        console.log("Error loading source job info:", data);
        $("#ErrorMessage").text("Error loading source job information.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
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
                entry.toURL(),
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

function searchListForDestIssue() {
    var value = $("#searchListForDestIssue").val().toLowerCase();

    $("#destJobListForIssue").empty();
    var aList = JSON.parse(sessionStorage.getItem("destJobListForIssue"));
    
    aList.map(function(k, v) {
        if (k.job_code.toLowerCase().indexOf(value) > -1 || 
            k.bu_description.toLowerCase().indexOf(value) > -1 ||
            k.type_description.toLowerCase().indexOf(value) > -1 ||
            k.status_desc.toLowerCase().indexOf(value) > -1 ||
            k.short_description.toLowerCase().indexOf(value) > -1 ||
            k.Zone.toLowerCase().indexOf(value) > -1 ||
            k.contract_code.toLowerCase().indexOf(value) > -1 ||
            k.customer_code.toLowerCase().indexOf(value) > -1 ||
            k.customer_description.toLowerCase().indexOf(value) > -1) {
            $('#destJobListForIssue').append(convertJobToList(k));
        }
    });
}