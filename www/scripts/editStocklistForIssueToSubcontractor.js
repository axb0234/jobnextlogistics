document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("Edit stock list for issue to subcontractor page ready!");

    var issueforeditinfo = JSON.parse(sessionStorage.getItem("IssueToSubcontractorForEdit"));
    var stockdetailforedit = JSON.parse(sessionStorage.getItem("StockIssueToSubForEdit"));
    var stocklistforedit = JSON.parse(sessionStorage.getItem("StockListForSubcontractEdit"));
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   

    console.log(issueforeditinfo);
    console.log(stockdetailforedit);
    console.log(stocklistforedit);

    issueforeditinfo.map(function(k, v) {
        $('#JobInfoForIssueEdit').append(convertJobInfoForIssue(k));
    });
    
    issueforeditinfo.map(function(k, v) {
        $('#VendorInfoForIssueEdit').append(convertSubcontractorInfoToList(k));
    });   
    
    issueforeditinfo.map(function(k, v) {
        $('#IssueForSubcontractForEdit').append(convertStockIssueHeader(k));
    });       
    
    issueforeditinfo.map(function(k, v) {
        $('#WorkOrderInfoForEdit').append(convertWorkOrderInfo(k));
    });     
    
    stockdetailforedit.map(function(k, v) {
        $('#IssueDetailsForEdit').append(convertStockIssueDetails(k));
    });     
    
    stocklistforedit.map(function(k, v) {
        $('#StockListForEdit').append(convertStockIntoList(k, strissueuid, issueforeditinfo[0].job_uid));
    });         
    
    setTimeout(function() {
        console.log(stocklistforedit.length);
        $("#stockCountForEdit").text(stocklistforedit.length);
    }, 1000);
});

function convertWorkOrderInfo(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.wo_id + '" role="button" aria-expanded="false" aria-controls="' + app.wo_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.wo_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.approved_on=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.wo_date +'</small></div>';  
        ls = ls + '</div></a>';
    return  ls;    
}

function convertSubcontractorInfoToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.vendor_code +' - '+ app.vendor_description + '</h5>' +
        '</div>' ;         
    return ls;
}

function convertStockIssueDetails(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_detail_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.material_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        ls = ls+ '<small>'+app.uom_code+'</small>';
        ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<small>' + app.material_description +'</small>'+   
        '<small>' + app.quantity +'</small>';          
        ls = ls + '</div></a>' ;
        ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.issue_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<div class="col-6"><p class="font-15 font-700 color-theme">Issue Date</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.issue_date + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Work Item Code</p></div><div class="col-6"><p class="font-13 color-theme">' + app.work_item_code + '</p></div>' +     
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Work Item Desc</p></div><div class="col-6"><p class="font-13 color-theme">' + app.work_item_desc + '</p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +            
        '</div></div></div></div>'
        return ls;    
}

function convertStockIntoList(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.lotId + '" role="button" aria-expanded="false" aria-controls="' + app.lotId + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.lotCode + '</h5>' +
        '<small>'+ app.uomCode + '</small></div>'+              
        '<p class="mb-1">' + app.materialCode + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.materialDesc + '</small></div>';
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.lotId + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Available Qty</p></div><div class="col-6"><p class="font-13 color-theme" >' + app.currentStock + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="10" placeholder=0 id="qty_to_pick_'+ app.lotId+'"></p></div>'+      
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        dropWorkItemList(issueuid, app.materialId); 
        ls = ls+'<div class="divider divider-margins w-100 mt-2 mb-2"></div>';               
        ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueForSubcontractorForEdit('+ app.lotId +','+ app.currentStock +',\'' + issueuid +'\',\'' + jobuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
        return ls;  
}

function dropWorkItemList(issueuid, materialid) {
    getWorkItemList(issueuid, materialid);
    var workItemList = JSON.parse(sessionStorage.getItem("WorkItemList"));    
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Work Item</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="workitem"><option selected></option>'
        for (var i=0; i<workItemList.length; i++)
            ls = ls+'<option value='+ workItemList[i].wo_item_id +' class="form-select form-select-sm font-13 font-500">'+workItemList[i].wDesc+'</option>'; 
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
     return ls;    
}

function getWorkItemList(issueuid, materialid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));       
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetWorkItemList";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": issueuid,
            "MaterialID": materialid, 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        // Process response
        sessionStorage.setItem("WorkItemList", JSON.stringify(data));
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // Turn off the spinner
        $('body').removeClass('busy');
    });
    
    return true;
}

function getStockDetail() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "IssueUID": strissueuid,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        // Process response
        console.log(data);
        sessionStorage.setItem("StockIssueToSubForEdit", JSON.stringify(data));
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

function saveStockIssueForSubcontractorForEdit(lotId, currentStock, issueuid, jobuid) {
    var workorder = JSON.parse(sessionStorage.getItem("WorkOrderInfoForSub"));    
    var workitem = $("#workitem").val();
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    
    if (workitem=="") {
        $("#ErrorDialog").text("Please select the work item");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }   
    
    if (qtypicked==0 || qtypicked > currentStock) {
        $("#ErrorDialog").text("Qty accepted should not be zero. Qty to be picked up should be less than stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    } 
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));     
      
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToSubcontractor";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "IssueUID": issueuid,
            "JobUID": jobuid, 
            "LotID": lotId,
            "Quantity": qtypicked,
            "WorkItemID": workitem,
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        // Process response
        getStockDetail();
        getStockIssueList(issueuid, jobuid);
        window.location.href = "editStocklistForIssueToSubcontractor.html?jobuid="+jobuid+"&issueuid="+issueuid;
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // Turn off the spinner
        $('body').removeClass('busy');
    });

    return true;
}

function getStockIssueList(issueuid, jobuid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";    
    
    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "IssueUID": issueuid, 
            "JobUID": jobuid
        }
    }).done(function(data) {
        // Process response
        sessionStorage.setItem("StockListForSubcontractEdit", JSON.stringify(data));
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // Turn off the spinner
        $('body').removeClass('busy');
    });
 
    return true;
}

function convertStockIssueHeader(app, issueuid, jobuid) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.issue_id + '" role="button" aria-expanded="false" aria-controls="' + app.issue_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.issue_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.approved_on=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.issue_date +'</small></div>';  
        ls = ls + '</div></a>';
    return  ls;    
}

function convertJobInfoForIssue(japp) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + japp.job_code +
        '</h5><small>' + japp.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + japp.zone_name + '</p>' +
        '<div class="d-flex w-100 justify-content-end"><span class="badge bg-success">' + japp.job_status + '</span></span>';        
    return ls;
}