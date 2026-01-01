document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}
$(document).ready(function() {

    console.log("approval page ready!");
    var projectJobInfoToCustomer = JSON.parse(sessionStorage.getItem("JobInfoIssueToCustomer"));
    var stockIssueHdrToCustomer = JSON.parse(sessionStorage.getItem("IssueToCustomer"));
    var stockListToCustomer = JSON.parse(sessionStorage.getItem("StockListForIssueToCustomer"));    
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');   
    var strjobuid = urlParams.get('jobuid');        

    console.log("Project Job Info:", projectJobInfoToCustomer);
    console.log("Stock Issue Header:", stockIssueHdrToCustomer);
    console.log("Stock List:", stockListToCustomer);

    if (projectJobInfoToCustomer && Array.isArray(projectJobInfoToCustomer)) {
        projectJobInfoToCustomer.map(
            function(k, v) {
                $('#JobInfoIssueToCustomer').append(convertJobInfoToList(k));
            }
        );
    }
    
    if (stockIssueHdrToCustomer && Array.isArray(stockIssueHdrToCustomer)) {
        stockIssueHdrToCustomer.map(
            function(k, v) {
                $('#IssueInfoForCustomer').append(convertStockIssueHeader(k,strissueuid,strjobuid));
            }
        );   
    }
    
    getStockDetail();  
    
    // Wait for stock details to load before displaying them
    setTimeout(function() {
        var stockIssueDetailsToCustomer = JSON.parse(sessionStorage.getItem("IssueDetailsToCustomer"));
        if (stockIssueDetailsToCustomer && Array.isArray(stockIssueDetailsToCustomer)) {
            stockIssueDetailsToCustomer.map(
                function(k, v) {
                    $('#IssueDetailsForCustomer').append(convertStockIssueDetails(k));
                }
            );     
        }
    }, 1000);
    
    if (stockListToCustomer && Array.isArray(stockListToCustomer)) {
        stockListToCustomer.map(
            function(k, v) {
                $('#StockListForIssueToCustomer').append(convertStockIntoList(k,strissueuid,strjobuid));
            }
        );         
    }
    
    setTimeout(function() {
        if (stockListToCustomer && Array.isArray(stockListToCustomer)) {
            console.log(stockListToCustomer.length);
            $("#stockCountForSubcontract").text(stockListToCustomer.length);
        }
    }, 1000);

});

function wrapperForStockItems(strissueuid,strjobuid)
{
    getStockDetail();    
    return true;
}

function convertStockIssueDetails(app)
{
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
        '</div></div></div></div>'
        return ls;    
}

function getStockDetail()
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license")); 
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var strissueuid = urlParams.get('issueuid');    
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"IssueUID":strissueuid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) 
        {
            // process response
            console.log("Stock details loaded:", data);
            sessionStorage.setItem("IssueDetailsToCustomer", JSON.stringify(data));
        }).fail(function(data) 
        {
            console.log("Error loading stock details:", data);
            $("#ErrorMessage1").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            $('body').removeClass('busy');
        });        

    return true;
}

function convertStockIntoList(app,issueuid,jobuid)
{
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
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty To Pick</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="number" size="10" placeholder="0" min="0" max="' + app.currentStock + '" id="qty_to_pick_'+ app.lotId+'"></p></div>'+      
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' ;
        ls = ls + '<a href="#" id="mr_adding" onclick="saveStockIssueToCustomer('+ app.lotId +','+ app.currentStock +',\'' + issueuid +'\',\'' + jobuid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Save</a>' ;         
        return ls;  
}

function getStockListForIssueToCustomer(jobuid,customerissueuid)
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetStockItemsForProject";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "JobUID":jobuid,"IssueUID":customerissueuid}
    }).done(function(data) {
        // process response
        console.log("Updated stock list loaded:", data);
        sessionStorage.setItem("StockListForIssueToCustomer", JSON.stringify(data));
    }).fail(function(data) {
        console.log("Error loading stock list:", data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        // turn off the spinner
        $('body').removeClass('busy');
    });
}

function saveStockIssueToCustomer(lotId,currentStock,issueuid,jobuid)
{
    var qtypicked = $("#qty_to_pick_"+lotId).val(); 
    qtypicked = parseFloat(qtypicked);
    
    console.log("Saving stock issue:", lotId, currentStock, issueuid, jobuid, qtypicked);
    
    if (!qtypicked || isNaN(qtypicked) || qtypicked <= 0 || qtypicked > currentStock)
    {
        $("#ErrorMessage").text("Qty accepted should not be zero or empty. Qty to be picked up should be less than or equal to stock qty.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    } 
    
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));       
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddStockIssueToCustomer";
    $.ajax({
        type: "POST",
        url: url,
        data: {"IssueUID": issueuid,"JobUID": jobuid, "LotID":lotId,"Quantity":qtypicked,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        console.log("Stock issue saved successfully:", data);
        
        // Refresh the stock list and details
        getStockListForIssueToCustomer(jobuid,issueuid);
        getStockDetail();
        
        // Reload the page to show updated quantities
        setTimeout(function() {
            window.location.href = "stocklistForIssueToCustomer.html?jobuid="+jobuid+"&issueuid="+issueuid;
        }, 1000);
        
    }).fail(function(data) {
        console.log("Error saving stock issue:", data);
        $("#ErrorMessage").text("Error saving stock issue. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();

    }).always(function() {
        // turn off the spinner
        $('body').removeClass('busy');
    });

    return true;
}

function convertStockIssueHeader(app)
{
    //getStockedMaterial(issueuid,jobuid);
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.IUID + '" role="button" aria-expanded="false" aria-controls="' + app.IssueID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.IssueCode +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.ApprovedOn=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
        ls = ls+'</div>'+       
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.IssueDate +'</small></div>';  
        ls = ls + '</div></a>';
    return  ls;    
}

function convertJobInfoToList(japp)
{
    //alert(japp.short_description);
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + japp.job_code +
        '</h5><small>' + japp.short_description + '</small>' +
        '</div>' +
        '<p class="mb-1">' + japp.Zone + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + japp.type_description + '</small>';
    if (japp.status_desc == "Active") {
        ls = ls + '<span class="badge bg-success">Active</span>';
    } else
    {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    return ls;
}

//search functionality for stock list
function searchMaterialForIssueToCustomer() {
    var value = $("#searchMaterialForIssueToCustomer").val().toLowerCase();
    $("#StockListForIssueToCustomer").empty();
    
    var stockListStr = sessionStorage.getItem("StockListForIssueToCustomer");
    if (stockListStr) {
        var aList = JSON.parse(stockListStr);
        var queryString = window.location.search;
        var urlParams = new URLSearchParams(queryString);
        var strissueuid = urlParams.get('issueuid');   
        var strjobuid = urlParams.get('jobuid');
        
        aList.map(function(k, v) {
            if (k.materialCode.toLowerCase().indexOf(value) > -1 || 
                k.materialDesc.toLowerCase().indexOf(value) > -1 ||
                k.lotCode.toLowerCase().indexOf(value) > -1 ||
                k.uomCode.toLowerCase().indexOf(value) > -1) {
                $('#StockListForIssueToCustomer').append(convertStockIntoList(k, strissueuid, strjobuid));
            }
        });
    }
}