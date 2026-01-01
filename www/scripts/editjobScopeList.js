document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit job scope list page ready!");
    
    var projectJobInfo = JSON.parse(sessionStorage.getItem("IssueToProjectHdr"));
    var stockIssueHeader = JSON.parse(sessionStorage.getItem("StockIssueToProjectForEdit"));
    var materialInfo = JSON.parse(sessionStorage.getItem("MaterialInfo"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');
    var lotid = urlParams.get('lotid');   
    var qtypicked = urlParams.get('qtypicked');        

    var aList = JSON.parse(sessionStorage.getItem("JobScopeListForEdit"));
    console.log(projectJobInfo);
    console.log(stockIssueHeader);
    console.log(aList);

    projectJobInfo.map(function(k, v) {
        $('#JobForProjectIssueForEdit').append(convertJobInfoToList(k));
    });
    
    materialInfo.map(function(k, v) {
        $('#MaterialInfo').append(convertMaterialInfoToList(k));
    });
    
    stockIssueHeader.map(function(k, v) {
        $('#IssueForProjectForEdit').append(convertStockIssueHeader(k));
    });     
    
    aList.map(function(k, v) {
        $('#JobScopeListForEdit').append(convertJobScopeToList(k, strissueuid, strjobuid, lotid, qtypicked));
    });

    // setTimeout(function() {
    //     console.log(aList.length);
    //     $("#jobScopeCount").text(aList.length);
    // }, 1000);
});

function convertMaterialInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.material_id + '" role="button" aria-expanded="false" aria-controls="' + app.material_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +
        '</h5><small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.material_description + '</p>' ;
        return ls;
}

function convertStockIssueHeader(app) {
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');
    
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +
        '</h5><small>' + app.uom_code + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.material_description + '</p>' ;
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Order Qty</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.quantity + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Job Scope Code</p></div><div class="col-6"><p class="font-13 color-theme">' + app.job_scope_code + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Scope Desc</p></div><div class="col-6"><p class="font-13 color-theme">' + app.job_scope_description + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;
    // ls = ls +
    //     '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
    //     '<a href="#" id="ChooseIssueType" onclick="selectSalesItemForIssueEdit('+ app.issue_detail_id +',\'' + issueuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'  +
    //     '</div></div></div></div>';
    return ls;
}

function convertJobInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.approved_on=="")
            ls = ls+ '<small><span class="badge bg-green-light">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.issue_date +'</small></div>';  
        ls = ls + '</div></a>'; 
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Job Code</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.job_code + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Description</p></div><div class="col-6"><p class="font-13 color-theme">' + app.short_description + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;          
    return  ls; 
}

function convertJobScopeToList(japp, strissueuid, strjobuid, lotid, qtypicked) {
    //alert(japp.short_description);
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_scope_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_scope_id + '">' +
        '<h5 class="mb-1">' + japp.job_scope_code +
        '</h5><div class="d-flex w-100 justify-content-between"><small>' + japp.job_scope_desc + '</small></div>' +
        '<a href="#" id="selectjobscope" onclick="saveIssueToProject(\'' + strissueuid +'\',\'' + strjobuid +'\','+ lotid +','+ qtypicked +',\'' + japp.job_scope_code + '-'+'' + japp.job_scope_desc +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'; 
       
    return ls;
}

function saveIssueToProject(strissueuid, strjobuid, lotid, qtypicked, jobscopecode) {
    alert(jobscopecode);
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToProject";
    // now we will authenticate the user
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": strissueuid,
            "JobUID": strjobuid, 
            "LotID": lotid,
            "Quantity": qtypicked,
            "JobScopeCode": jobscopecode,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        // process response
        //alert("success in stock list")
        getToProjectItemsForIssue(strissueuid, strjobuid);
        getStockDetail(strissueuid);
        window.location.href = "editIssueToProject.html?jobuid="+strjobuid+"&issueuid="+strissueuid;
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

// function getJobInfo(jobuid,issueUID)
// {
//     var auth = JSON.parse(sessionStorage.getItem("auth"));
//     var license = JSON.parse(sessionStorage.getItem("license"));
//     var url = "https://" + license.serverroot + "/DesktopModules/DnnSharp/DnnApiEndpoint/Api.ashx?method=MobileProjectsGetJobInfo";
//     // now we will authenticate the user
//     $.ajax({
//         type: "GET",
//         url: url,
//         data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid}
//         }).done(function(data) {
//             // process response
//             sessionStorage.setItem("JobInfoOfProject", JSON.stringify(data));
//             window.location.href = "addIssueToProject.html?jobuid="+jobuid+"&issueuid="+issueUID;
//         }).fail(function(data) {
//             console.log(data);
//             $("#ErrorMessage").text("Unknown Error.");
//             var toastID = new bootstrap.Toast($("#ErrorDialog"));
//             toastID.show();

//         }).always(function() {
//             // turn off the spinner
//             $('body').removeClass('busy');
//         });
//         return true;

// }
// function getStockedMaterial(issueUID,JobUID)
// {

//     var auth = JSON.parse(sessionStorage.getItem("auth"));
//     var license = JSON.parse(sessionStorage.getItem("license"));    
//     var url = "https://" + license.serverroot + "/DesktopModules/DnnSharp/DnnApiEndpoint/Api.ashx?method=MobileProjectsGetStockedMaterial";
//     // now we will authenticate the user
//     $.ajax({
//         type: "GET",
//         url: url,
//         data: {"IssueUID": issueUID,"FromJobUID": JobUID, "UserID": auth.UserID, "Token": auth.Token }
//     }).done(function(data) {
//         // process response
//         sessionStorage.setItem("StockListForProject", JSON.stringify(data));
//         //window.location.href = "addStockTransfer.html";          
//     }).fail(function(data) {
//         console.log(data);
//         $("#ErrorMessage").text("Unknown Error.");
//         var toastID = new bootstrap.Toast($("#ErrorDialog"));
//         toastID.show();

//     }).always(function() {
//         // turn off the spinner
//         $('body').removeClass('busy');
//     });
//     return true;

// }

// function createIssueToProject(job_uid) 
// {
//     var auth = JSON.parse(sessionStorage.getItem("auth"));
//     var license = JSON.parse(sessionStorage.getItem("license"));
//     var url = "https://" + license.serverroot + "/DesktopModules/DnnSharp/DnnApiEndpoint/Api.ashx?method=MobileProjectsCreateMaterialIssueForProject";
//     // now we will authenticate the user
//     $.ajax({
//         type: "POST",
//         url: url,
//         data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":job_uid}
//         }).done(function(data) {
//             // process response
//             sessionStorage.setItem("StockIssueForProject", JSON.stringify(data));
//             getStockItemlist(job_uid);
//         }).fail(function(data) {
//             console.log(data);
//             $("#ErrorMessage").text("Unknown Error.");
//             var toastID = new bootstrap.Toast($("#ErrorDialog"));
//             toastID.show();

//         }).always(function() {
//             // turn off the spinner
//             $('body').removeClass('busy');
//         });
//         return true;

// }
// function getStockItemlist(job_uid)
// {

//     var auth = JSON.parse(sessionStorage.getItem("auth"));
//     var license = JSON.parse(sessionStorage.getItem("license"));
//     var url = "https://" + license.serverroot + "/DesktopModules/DnnSharp/DnnApiEndpoint/Api.ashx?method=MobileProjectsGetStockItemsForProject";
//     var issueInfo = JSON.parse(sessionStorage.getItem("StockIssueForProject"));
//     var issueUID = issueInfo[0].IUID;
//     alert("issue created"+issueUID);
//     // now we will authenticate the user
//     $.ajax({
//         type: "GET",
//         url: url,
//         data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":job_uid,"IssueUID":issueUID}
//         }).done(function(data) {
//             // process response
//         sessionStorage.setItem("StockItemsForProject", JSON.stringify(data));
//         getJobInfo(job_uid,issueUID);
//         }).fail(function(data) {
//             console.log(data);
//             $("#ErrorMessage").text("Unknown Error.");
//             var toastID = new bootstrap.Toast($("#ErrorDialog"));
//             toastID.show();

//         }).always(function() {
//             // turn off the spinner
//             $('body').removeClass('busy');
//         });
//     return true;
// }
// function getApprovalObject(reqId) {
//     var aList = JSON.parse(sessionStorage.getItem("approvalsList"));
//     for (var a in aList) {

//         if (aList[a].approval_request_id == reqId) return aList[a];
//     }

//     return null;
// }

// function popLink(lnk, fName) {
//     $('body').addClass('busy');
//     console.log(lnk);
//     var fileTransfer = new FileTransfer();
//     var store = cordova.file.dataDirectory;
//     var fileURL = store + fName;
//     console.log(fileURL);
//     var uri = encodeURI(lnk);
//     console.log(uri);
//     fileTransfer.download(
//         uri,
//         fileURL,
//         function(entry) {
//             console.log("download complete: " + entry.toURL());
//             $('body').removeClass('busy');
//             cordova.plugins.fileOpener2.open(
//                 entry.toURL(), // You can also use a Cordova-style file uri: cdvfile://localhost/persistent/Downloads/starwars.pdf
//                 'application/pdf', {
//                     error: function(e) {
//                         console.log('Error status: ' + e.status + ' - Error message: ' + e.message);
//                     },
//                     success: function() {
//                         console.log('file opened successfully');
//                     }
//                 });
//         },
//         function(error) {
//             $('body').removeClass('busy');
//             console.log("download error source " + error.source);
//             console.log("download error target " + error.target);
//             console.log("download error code" + error.code);
//         }
//     );

// }

function searchjobScopeListForEdit() {
    var value = $("#searchjobScopeListForEdit").val().toLowerCase();
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');
    var lotid = urlParams.get('lotid');   
    var qtypicked = urlParams.get('qtypicked');

    $("#JobScopeListForEdit").empty();
    var aList = JSON.parse(sessionStorage.getItem("JobScopeListForEdit"));

    aList.map(function(k, v) {
        if (k.job_scope_code.toLowerCase().indexOf(value) > -1 || k.job_scope_desc.toLowerCase().indexOf(value) > -1) {
            $('#JobScopeListForEdit').append(convertJobScopeToList(k, strissueuid, strjobuid, lotid, qtypicked));
        }
    });
}