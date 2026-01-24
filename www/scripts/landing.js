function landing() {
    if (location.href != "landing.html")
        window.location.href = "landing.html";
}


function landing_cmdMaterialIssue() {
    console.log("Issue fired");
    window.location.href ="issuelist.html";
    return true;
}

function landing_cmdReceiveMaterial() {
    console.log("MRN fired");
    window.location.href = "mrnlist.html";
    return true;
}

function landing_cmdLots() {
    window.location.href = "lotlist.html";
    return true;
}


function landing_cmdStockReport() {
    window.location.href = "stockreport.html";
    return true;
}

function landing_cmdLocationQuery() {
    // NEW: Location Query -> Location List screen
    window.location.href = "locationlist.html";
    return true;
}

function landing_cmdStockReturn() {
    // NEW: Stock Return list screen (to be created)
    window.location.href = "stockreturn.html";
    return true;
}


function landing_cmdWareHousemap() {
    window.location.href = "warehousemap.html";
    return true;
}
// fired on clicking the approvals button
/*function landing_cmdApprovals() {

    // turn on the spinner
    console.log("Approvals fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);

    var url = "https://" + license.serverroot + "/api/MobileApprovalsGetApprovals";
    // now we will authenticate the user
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
    });
    return true;

}*/

function landing_cmdRequests() {
    // turn on the spinner
    console.log("Requests fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);

    var url = "https://" + license.serverroot + "/api/MobileApprovalsGetRequests";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("requestList", JSON.stringify(data));
        window.location.href = "request.html";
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

function landing_cmdLogout() {
    window.location.href = "index.html";
}

/*function landing_cmdSecurity() {
    window.location.href = "security.html";
}*/

function landing_cmdStats() {
    window.location.href = "stats.html";
}

function landing_cmdTasks() {
    // turn on the spinner
    console.log("Tasks fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);

    var url = "https://" + license.serverroot + "/api/MobileApprovalsGetTasks";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("taskList", JSON.stringify(data));
        window.location.href = "tasklist.html";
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


function landing_cmdShareApp() {
    console.log("Share app button clicked");
    
    
    const playStoreUrl = "https://play.google.com/store/apps/details?id=com.aspirtek.jobnext.warehouse";
    
    // Show the share modal
    var shareMenu = new bootstrap.Modal(document.getElementById('menu-share'));
    shareMenu.show();
    
    // Set up share link handlers
    $('.shareLink').off('click').on('click', function(e) {
        e.preventDefault();
        const shareType = $(this).data('type');
        const shareText = "Check out the JobNext Warehouse App!";
        
        let shareUrl = '';
        
        switch(shareType) {
            case 'whatsapp':
                shareUrl = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(shareText + ' ' + playStoreUrl);
                break;
            case 'facebook':
                shareUrl = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(playStoreUrl);
                break;
            case 'twitter':
                shareUrl = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(shareText) + '&url=' + encodeURIComponent(playStoreUrl);
                break;
            case 'email':
                shareUrl = 'mailto:?subject=' + encodeURIComponent('JobNext Warehouse App') + '&body=' + encodeURIComponent(shareText + ' ' + playStoreUrl);
                break;
        }
        
        if (shareUrl) {
            // Close the modal
            shareMenu.hide();
            
            // Open the share URL in a new window/tab
            window.open(shareUrl, '_blank');
            
            // Show success message
            $("#SuccessMessage").text("Opening share options...");
            var successToast = new bootstrap.Toast($("#SuccessDialog"));
            successToast.show();
        }
    });
    
    return false;
}