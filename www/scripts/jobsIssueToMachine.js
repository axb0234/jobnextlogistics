document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");

    var aList = JSON.parse(sessionStorage.getItem("jobsIssueToMachine"));

    console.log(aList);

    aList.map(
        function(k, v) {
            $('#jobsIssueToMachine').append(convertJobToList(k));
        }
    );

    setTimeout(function() {
        console.log(aList.length);
        $("#jobCountForMachine").text(aList.length);
    }, 1000);


});
function convertJobToList(app) 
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
        '<a href="#" id="ChooseIssueType" onclick="createIssueToMachine(\'' + app.job_uid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'     
        +
        '</div></div></div></div>';

    return ls;

}
function getJobInfo(jobuid)
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid}
        }).done(function(data) {
            // process response
            sessionStorage.setItem("JobInfoIssueToMachine", JSON.stringify(data));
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
function createIssueToMachine(jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateIssueToMachine";

    $.ajax({
        type: "POST",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid}
    }).done(function(data) {
        try {
            let issueData = typeof data === 'string' ? JSON.parse(data) : data;
            sessionStorage.setItem("IssueToMachine", JSON.stringify(issueData));
            
            var machineissueuid = issueData[0]?.IUID;
            if (!machineissueuid) {
                throw new Error("No issue UID found in response");
            }
            
            // Get list of machines
            getMachinesForJob(jobuid, machineissueuid);
            
        } catch (error) {
            console.error("Error processing response:", error);
            $("#ErrorMessage").text("Error creating issue: " + error.message);
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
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

function getMachinesForJob(jobuid, issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileGetMachineList"; // Changed to include "Projects"

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token,
            "JOBUID": jobuid
        }
    }).done(function(data) {
        console.log("Machine list data:", data);
        sessionStorage.setItem("MachineListForIssue", JSON.stringify(data));
        window.location.href = "machineListForIssue.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
    }).fail(function(jqXHR) {
        console.error("Error response:", jqXHR.responseText);
        $("#ErrorMessage").text("Failed to get machine list");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}
function getStockListForIssueToMachine(jobuid, machineissueuid) {
    if (!machineissueuid) {
        console.error("No machine issue UID provided");
        return;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";

    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid, "IssueUID":machineissueuid}
    }).done(function(data) {
        try {
            let stockData = typeof data === 'string' ? JSON.parse(data) : data;
            sessionStorage.setItem("StockListForIssueToMachine", JSON.stringify(stockData));
            
            // Get issue info
            var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueInfo";    
            return $.ajax({
                type: "GET",
                url: url,
                data: {"UserID": auth.UserID, "Token": auth.Token, "IssueUID":machineissueuid}
            }).done(function(issueData) {
                let parsedIssueData = typeof issueData === 'string' ? JSON.parse(issueData) : issueData;
                sessionStorage.setItem("IssueInfoForMachine", JSON.stringify(parsedIssueData));
                getJobInfo(jobuid);
            });
        } catch (error) {
            console.error("Error processing stock data:", error);
            $("#ErrorMessage").text("Error loading stock items");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }
    }).fail(function(data) {
        console.error("Failed to get stock items:", data);
        $("#ErrorMessage").text("Error loading stock items");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });

    return machineissueuid;
}

function getMachineListForJob(jobuid, issueuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileGetMachineList";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID": jobuid}
    }).done(function(data) {
        sessionStorage.setItem("MachineListForIssue", JSON.stringify(data));
        getJobInfo(jobuid);
        window.location.href = "machineListForIssue.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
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

function searchjobForIssueToMachine() {
    var value = $("#searchjobForIssueToMachine").val().toLowerCase();

    $("#jobsIssueToMachine").empty();
    var aList = JSON.parse(sessionStorage.getItem("jobsIssueToMachine"));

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
                $('#jobsIssueToMachine').append(convertJobToList(k));
        }
    );

}