document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Bar Bending jobs page ready!");

    var aList = JSON.parse(sessionStorage.getItem("jobsIssueToBarBending"));

    console.log(aList);

    aList.map(
        function(k, v) {
            $('#jobsIssueToBarBending').append(convertJobToList(k));
        }
    );

    setTimeout(function() {
        console.log(aList.length);
        $("#jobCountForBarBending").text(aList.length);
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
        } 
        else
        {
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
        '<a href="#" id="ChooseIssueType" onclick="createIssueToBarBending(\'' + app.job_uid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'     
        +
        '</div></div></div></div>';

    return ls;
}

function getJobInfo(jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid}
        }).done(function(data) {
            console.log("Job info loaded for bar bending:", data);
            sessionStorage.setItem("JobInfoIssueToBarBending", JSON.stringify(data));
            resolve(data);
        }).fail(function(data) {
            console.log("Error loading job info:", data);
            $("#ErrorMessage").text("Error loading job information.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        }).always(function() {
            $('body').removeClass('busy');
        });
    });
}

function createIssueToBarBending(jobuid) {
    console.log("Creating bar bending issue for job:", jobuid);
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateIssueToBarBending";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid}
    }).done(function(data) {
        console.log("Bar bending issue created:", data);
        sessionStorage.setItem("IssueToBarBending", JSON.stringify(data));
        
        if (data && data.length > 0) {
            var barbendingissueuid = data[0].IUID;
            console.log("Issue UID:", barbendingissueuid);
            
            // First get job info, then get stock list, then navigate
            getJobInfo(jobuid).then(function() {
                console.log("Job info loaded, now getting stock list...");
                return getStockListForIssueToBarBending(jobuid, barbendingissueuid);
            }).then(function() {
                console.log("Stock list loaded, navigating to stock page...");
                window.location.href = "stocklistForIssueToBarBending.html?jobuid="+jobuid+"&issueuid="+barbendingissueuid;
            }).catch(function(error) {
                console.error("Error in bar bending creation flow:", error);
                // Navigate anyway to show what we have
                var barbendingissueuid = getIssueUIDFromSession();
                if (barbendingissueuid) {
                    window.location.href = "stocklistForIssueToBarBending.html?jobuid="+jobuid+"&issueuid="+barbendingissueuid;
                }
            }).finally(function() {
                $('body').removeClass('busy');
            });
        } else {
            console.error("No issue data returned");
            $("#ErrorMessage").text("Failed to create bar bending issue.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
        }
    }).fail(function(data) {
        console.log("Error creating bar bending issue:", data);
        $("#ErrorMessage").text("Error creating bar bending issue.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
    
    return true;
}

function getIssueUIDFromSession() {
    try {
        var issueInfo = JSON.parse(sessionStorage.getItem("IssueToBarBending"));
        return issueInfo && issueInfo[0] ? issueInfo[0].IUID : null;
    } catch (e) {
        console.error("Error getting issue UID from session:", e);
        return null;
    }
}

function getStockListForIssueToBarBending(jobuid, barbendingissueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    
    console.log("Getting stock list with params:", {
        jobuid: jobuid,
        barbendingissueuid: barbendingissueuid
    });
    
    return new Promise(function(resolve, reject) {
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID, 
                "Token": auth.Token, 
                "JobUID": jobuid,
                "IssueUID": barbendingissueuid
            }
        }).done(function(data) {
            console.log("Stock items loaded for bar bending:", data.length, "items");
            sessionStorage.setItem("StockListForIssueToBarBending", JSON.stringify(data));
            resolve(data);
        }).fail(function(data) {
            console.log("Error loading stock items:", data);
            $("#ErrorMessage").text("Error loading stock items.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            reject(data);
        });
    });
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

function searchjobForIssueToBarBending() {
    var value = $("#searchjobForIssueToBarBending").val().toLowerCase();

    $("#jobsIssueToBarBending").empty();
    var aList = JSON.parse(sessionStorage.getItem("jobsIssueToBarBending"));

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
                $('#jobsIssueToBarBending').append(convertJobToList(k));
        }
    );
}