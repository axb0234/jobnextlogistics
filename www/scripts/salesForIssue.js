document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("approval page ready!");

    var aList = JSON.parse(sessionStorage.getItem("salesForIssue"));

    console.log(aList);

    aList.map(
        function(k, v) {
            $('#salesForIssue').append(convertSalesToList(k));
        }
    );

    setTimeout(function() {
        console.log(aList.length);
        $("#salesCountForIssue").text(aList.length);
    }, 1000);

    // Scan SO QR -> populate search and filter (jQuery Mobile safe)
    $(document).off("vclick", "#btnScanSalesSearch").on("vclick", "#btnScanSalesSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        salesForIssue_scanToSearch();
        return false;
    });

});

function convertSalesToList(app) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.sales_order_id + '" role="button" aria-expanded="false" aria-controls="' + app.sales_order_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.sales_order_code +
        '</h5><small>' + app.sales_order_date + '</small>' +
        '</div>' +
        '<p class="mb-1">' + app.customer_description + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + formatCurrency(app.order_total,app.currency_code) + '</small>';
    if (app.Status == "PART-FILLED") {
        ls = ls + '<span class="badge bg-secondary">PART-FILLED</span>';
    } else {
        ls = ls + '<span class="badge bg-success">APPROVED</span>';
    }
    ls = ls +
        '</div></a>' + '<div class="collapse" id="app_' + app.sales_order_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +       
        '<a href="#" id="ChooseIssueType" onclick="addIssueHeaderForSalesIssueType('+ app.sales_order_id +',\'' + app.sales_order_uid +'\');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark  bg-blue-light" target="_blank">Select<span class="fa fa-info-circle"></span> </a>'  +
        '</div></div></div></div>';

    return ls;
}

// FIXED: Removed problematic API call that was causing 500 error
function addIssueHeaderForSalesIssueType(salesorderid, salesorderuid) {
    console.log("Creating sales issue for order:", salesorderid, salesorderuid);
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMaterialIssueFromSales";
    var issueTypeID = sessionStorage.getItem("IssueTypeID");
    $.ajax({
        type: "POST",
        url: url,
        data: {"UserID": auth.UserID, "Token": auth.Token, "SalesOrderID": salesorderid,
        "IssueTypeID" : issueTypeID
        }
    }).done(function(data) {
        console.log("Issue created successfully:", data);
        sessionStorage.setItem("StockIssueForSales", JSON.stringify(data));
        
        if (data && data.length > 0) {
            var issueuid = data[0].IUID;
            console.log("Issue UID:", issueuid);
            
            // Get sales info for this specific order
            getSalesInfo(salesorderuid, function() {
                // Navigate directly to fillIssueFromSales.html
                // The sales items will be loaded there using working API endpoints
                console.log("Navigating to fillIssueFromSales.html");
                window.location.href = "fillIssueFromSales.html?issueuid=" + issueuid + "&salesorderid=" + salesorderid;
            });
        } else {
            console.error("No issue data returned from API");
            $("#ErrorMessage").text("Failed to create sales issue. Please try again.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }
    }).fail(function(data) {
        console.log("Error creating sales issue:", data);
        $("#ErrorMessage").text("Error creating sales issue. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

// Helper function to get sales info
function getSalesInfo(salesorderuid, callback) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $.ajax({
        type: "GET",
        url: "https://" + license.serverroot + "/api/MobileProjectsGetSalesInfo",
        data: {
            "UserID": auth.UserID, 
            "Token": auth.Token, 
            "SalesOrderUID": salesorderuid
        }
    }).done(function(salesData) {
        console.log("Sales info loaded:", salesData);
        sessionStorage.setItem("SalesInfo", JSON.stringify(salesData));
        if (callback) callback();
    }).fail(function(data) {
        console.log("Error loading sales info:", data);
        $("#ErrorMessage").text("Error loading sales information.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        // Still proceed even if sales info fails
        if (callback) callback();
    });
}

function getSalesOrderDetails(salesorderid, salesorderuid) {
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

function searchsalesListForIssue() {
    var value = $("#searchsalesListForIssue").val().toLowerCase();

    $("#salesForIssue").empty();
    var aList = JSON.parse(sessionStorage.getItem("salesForIssue"));
    aList.map(
        function(k, v) {
            if (k.sales_order_code.toLowerCase().indexOf(value) > -1 ||
                k.customer_description.toLowerCase().indexOf(value) > -1)
                $('#salesForIssue').append(convertSalesToList(k));
        }
    );
}

// Helper function for currency formatting
function formatCurrency(amount, currency) {
    if (!amount) return "0.00";
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currency || 'USD'
        }).format(amount);
    } catch (error) {
        console.error("Error formatting currency:", error);
        return amount;
    }
}

async function salesForIssue_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const scannedText = await window.jnQr.scanText({
            prompt: "Scan Sales Order QR code"
        });

        let code = (scannedText || "").trim();

        // If your qr helper can parse entity codes, use it
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(code);
            if (parsed && (parsed.entityType === "SO" || parsed.entityType === "SALESORDER") && parsed.entityCode) {
                code = parsed.entityCode;
            }
        }

        // Fallback: extract SO/<job>/<number> from any scanned string
        const m = (code || "").match(/SO\/[A-Z0-9\-]+\/\d+/i);
        if (m && m[0]) code = m[0];

        code = (code || "").trim();
        if (!code) return;

        $("#searchsalesListForIssue").val(code);
        searchsalesListForIssue();

    } catch (e) {
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan QR.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}
