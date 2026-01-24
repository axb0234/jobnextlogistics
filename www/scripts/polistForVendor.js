document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log("Device ready, fileOpener2:", cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("PO list for vendor page ready!");
    
    // Get URL parameters - this is the key fix!
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var jobuid = urlParams.get('jobuid');
    var vendoruid = urlParams.get('vendoruid');
    var pocode = urlParams.get('pocode');
    console.log("URL parameters - jobuid:", jobuid, "vendoruid:", vendoruid);
    
    try {
        // Get data from session storage with error handling
        var jInfo = JSON.parse(sessionStorage.getItem("JobInfo") || '[]');
        var vInfo = JSON.parse(sessionStorage.getItem("VendorInfo") || '[]');
        var poListForVendor = JSON.parse(sessionStorage.getItem("POListForVendor") || '[]');
        
        console.log("JobInfo:", jInfo);
        console.log("VendorInfo:", vInfo);    
        console.log("POListForVendor:", poListForVendor);
        
        // Populate job info - handle empty data
        $('#JobInfoForMRN').empty();
        if (Array.isArray(jInfo) && jInfo.length > 0) {
            jInfo.forEach(function(job) {
                $('#JobInfoForMRN').append(convertJobInfoToList(job));
            });
        } else {
            $('#JobInfoForMRN').append('<div class="alert alert-warning">Job information not available</div>');
            console.warn("No job info found in session storage");
        }
        
        // Populate vendor info - handle empty data
        $('#VendorInfoForJob').empty();
        if (Array.isArray(vInfo) && vInfo.length > 0) {
            vInfo.forEach(function(vendor) {
                $('#VendorInfoForJob').append(convertVendorInfoToList(vendor));
            });
        } else {
            $('#VendorInfoForJob').append('<div class="alert alert-warning">Vendor information not available</div>');
            console.warn("No vendor info found in session storage");
        }
        
        // Populate PO list - handle empty data
        $('#POListForVendor').empty();
        if (Array.isArray(poListForVendor) && poListForVendor.length > 0) {
            // Use the URL parameters if available, otherwise fall back to session storage
            var vendoruidToUse = vendoruid || (vInfo.length > 0 ? vInfo[0].vendor_uid : null);
            var jobuidToUse = jobuid || (jInfo.length > 0 ? jInfo[0].job_uid : null);
            
            poListForVendor.forEach(function(po) {
                $('#POListForVendor').append(convertPOForVendorToList(po, vendoruidToUse, jobuidToUse));
            });
            $("#poCountlist").text(poListForVendor.length);
        } else {
            $('#POListForVendor').append('<div class="alert alert-warning">No purchase orders found</div>');
            $("#poCountlist").text("0");
        }
        // If opened via Scan PO, prefill search & filter list
        if (pocode) {
            $("#searchPOListForVendor").val(pocode);
            var jobuidToUse = jobuid || (jInfo.length > 0 ? jInfo[0].job_uid : null);
            if (jobuidToUse) {
                searchPOListForVendor(jobuidToUse);
            }
        }


    } catch (error) {
        console.error("Error in document ready:", error);
        $("#ErrorMessage").text("Error loading data: " + error.message);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
});


function convertPOForVendorToList(app, vendoruid, jobuid) {
    try {
        if (!app) return '';
        
        var statusBadge = '';
        if (app.Status == "Approved")
            statusBadge = '<span class="badge bg-success">' + app.Status + '</span>';
        else if (app.Status == "Cancelled")
            statusBadge = '<span class="badge bg-danger">' + app.Status + '</span>';
        else if (app.Status == "Created")
            statusBadge = '<span class="badge bg-secondary">' + app.Status + '</span>';
        else if (app.Status == "Filled")
            statusBadge = '<span class="badge bg-primary">' + app.Status + '</span>';
        else if (app.Status == "Partly Filled")
            statusBadge = '<span class="badge bg-info">' + app.Status + '</span>';
        
        var ls =
            '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.po_id + '" role="button" aria-expanded="false" aria-controls="' + app.po_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + (app.po_code || 'No PO Code') + '</h5>' +
            '<class="d-flex w-100 justify-content-end">' + statusBadge + '</div>' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<div><small>' + (app.po_date || '') + '</small></div>';
            
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.po_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">PO Desc</p></div><div class="col-6"><p class="font-13 color-theme" >' + (app.po_desc || '') + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">PO Currency</p></div><div class="col-6"><p class="font-13 color-theme">' + (app.po_currency || '') + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">PO Amt</p></div><div class="col-6"><p class="font-13 color-theme">' + formatCurrency(app.order_gross_amount, app.po_currency) + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
            
        ls = ls + '<a href="#" onclick="createMRNForPO(\'' + app.po_uid + '\',\'' + vendoruid + '\',\'' + jobuid + '\')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light bg-blue-dark" target="_blank">Create MRN </a>';
        
        return ls;
    } catch (error) {
        console.error("Error in convertPOForVendorToList:", error, "for PO:", app);
        return '<div class="alert alert-danger">Error displaying PO item</div>';
    }
}

function formatCurrency(amount, currency) {
    if (!amount) return "0.00";
    try {
        // Use the formatCurrency function from utils.js if available
        if (typeof window.formatCurrency === 'function') {
            return window.formatCurrency(amount, currency);
        }
        
        // Simple fallback
        return currency + " " + parseFloat(amount).toFixed(2);
    } catch (error) {
        console.error("Error formatting currency:", error);
        return currency + " " + amount;
    }
}

function createMRNForPO(pouid, vendoruid, jobuid) {
    console.log("Creating MRN for PO:", pouid, "VendorUID:", vendoruid, "JobUID:", jobuid);
    
    if (!pouid) {
        console.error("Missing POUID");
        $("#ErrorMessage").text("Missing PO information. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMRN";
    $.ajax({
        type: "POST",
        url: url,
        data: { "POUID": pouid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("MRN created, response:", data);
        sessionStorage.setItem("MRNHeader", JSON.stringify(data));
        sessionStorage.setItem("mrnListDirty", "1");

        
        // Get PO info
        url = "https://" + license.serverroot + "/api/MobileProjectsGetPOInfo";
        $.ajax({
            type: "GET",
            url: url,
            data: { "POUID": pouid, "UserID": auth.UserID, "Token": auth.Token }
        }).done(function(poData) {
            console.log("PO info received:", poData);
            sessionStorage.setItem("PurchaseOrderInfo", JSON.stringify(poData));
            
            var mrnuid = data[0].MRNUID;
            
            // IMPORTANT: Pass parameters in the URL
            window.location.href = "addMRN.html?mrnuid=" + mrnuid + "&po_uid=" + pouid;
        }).fail(function(jqXHR, textStatus, errorThrown) {
            console.error("Error getting PO info:", textStatus);
            $("#ErrorMessage").text("Failed to get purchase order information.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            $('body').removeClass('busy');
        });
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error creating MRN:", textStatus);
        $("#ErrorMessage").text("Failed to create MRN.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
    });
    
    return false;
}

function getJobInfo(jobuid, vendoruid, pouid, mrnData) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid, "UserID": auth.UserID, "Token": auth.Token },
        timeout: 30000
    }).done(function(data) {
        console.log("Job info received:", data);
        sessionStorage.setItem("JobInfo", JSON.stringify(data));
        
        // Next get vendor info
        getVendorInfo(jobuid, vendoruid, pouid, mrnData);
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting job info:", {
            status: jqXHR.status,
            statusText: jqXHR.statusText,
            responseText: jqXHR.responseText,
            textStatus: textStatus,
            errorThrown: errorThrown
        });
        
        // Continue anyway
        getVendorInfo(jobuid, vendoruid, pouid, mrnData);
    });
}

function getVendorInfo(jobuid, vendoruid, pouid, mrnData) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "VendorUID": vendoruid, "UserID": auth.UserID, "Token": auth.Token },
        timeout: 30000
    }).done(function(data) {
        console.log("Vendor info received:", data);
        sessionStorage.setItem("VendorInfo", JSON.stringify(data));
        
        // Next get PO info
        getPOInfo(jobuid, vendoruid, pouid, mrnData);
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting vendor info:", {
            status: jqXHR.status,
            statusText: jqXHR.statusText,
            responseText: jqXHR.responseText,
            textStatus: textStatus,
            errorThrown: errorThrown
        });
        
        // Continue anyway
        getPOInfo(jobuid, vendoruid, pouid, mrnData);
    });
}

function getPOInfo(jobuid, vendoruid, pouid, mrnData) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetPOInfo";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "POUID": pouid, "UserID": auth.UserID, "Token": auth.Token },
        timeout: 30000
    }).done(function(data) {
        console.log("PO info received:", data);
        sessionStorage.setItem("PurchaseOrderInfo", JSON.stringify(data));
        
        // Now navigate to the addMRN page with the necessary parameters
        var mrnuid = mrnData[0].MRNUID;
        window.location.href = "addMRN.html?mrnuid=" + mrnuid + "&po_uid=" + pouid;
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting PO info:", {
            status: jqXHR.status,
            statusText: jqXHR.statusText,
            responseText: jqXHR.responseText,
            textStatus: textStatus,
            errorThrown: errorThrown
        });
        
        showError("Failed to get purchase order information.");
        $('body').removeClass('busy');
    });
}

function getPOListForVendor(jobuid, vendoruid) {
    console.log("Getting PO list for vendor - JobUID:", jobuid, "VendorUID:", vendoruid);
    
    if (!jobuid || !vendoruid) {
        console.error("Missing JobUID or VendorUID");
        $("#ErrorMessage").text("Missing job or vendor information. Please try again.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    // Clear previous data
    sessionStorage.removeItem("POListForVendor");
    sessionStorage.removeItem("JobInfo");
    sessionStorage.removeItem("VendorInfo");

    // Create a counter to track completed requests
    var completedRequests = 0;
    var totalRequests = 3;
    
    var navigateWhenComplete = function() {
        completedRequests++;
        if (completedRequests >= totalRequests) {
            console.log("All API calls complete");
            $('body').removeClass('busy');
            window.location.href = "polistForVendor.html";
        }
    };

    // Get PO list
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetPOListForVendor";
    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid, "VendorUID": vendoruid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("PO List data received:", data);
        sessionStorage.setItem("POListForVendor", JSON.stringify(data || []));
        navigateWhenComplete();
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting PO list:", textStatus, errorThrown);
        navigateWhenComplete();
    });

    // Get job info
    url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Job info received:", data);
        sessionStorage.setItem("JobInfo", JSON.stringify(data || []));
        navigateWhenComplete();
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting job info:", textStatus, errorThrown);
        navigateWhenComplete();
    });

    // Get vendor info
    url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
    $.ajax({
        type: "GET",
        url: url,
        data: { "VendorUID": vendoruid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Vendor info received:", data);
        sessionStorage.setItem("VendorInfo", JSON.stringify(data || []));
        navigateWhenComplete();
    }).fail(function(jqXHR, textStatus, errorThrown) {
        console.error("Error getting vendor info:", textStatus, errorThrown);
        navigateWhenComplete();
    });
    
    return true;
}
function convertJobInfoToList(japp) {
    try {
        if (!japp) return '';
        
        var status = japp.status_desc === "Active" 
            ? '<span class="badge bg-success">Active</span>' 
            : '<span class="badge bg-danger">Inactive</span>';
            
        var ls =
            '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + japp.job_id + '" role="button" aria-expanded="false" aria-controls="' + japp.job_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + (japp.job_code || 'No Job Code') + '</h5>' +
            '<small>' + (japp.short_description || '') + '</small>' +
            '</div>' +
            '<p class="mb-1">' + (japp.Zone || '') + '</p>' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<small>' + (japp.type_description || '') + '</small>' +
            status +
            '</div></a>';
            
        return ls;
    } catch (error) {
        console.error("Error in convertJobInfoToList:", error);
        return '<div class="alert alert-danger">Error displaying job information</div>';
    }
}

function convertVendorInfoToList(app) {
    try {
        if (!app) return '';
        
        var ls =
            '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + (app.vendor_code || 'No Vendor Code') + ' - ' + (app.vendor_description || '') + '</h5>' +
            '</div>' +
            '<p class="mb-1">' + (app.company_code || '') + '</p>' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<small>' + (app.company_desc || '') + '</small>' +
            '<span><small>' + (app.company_region || '') + '</small></span>' +
            '</div></a>';
            
        return ls;
    } catch (error) {
        console.error("Error in convertVendorInfoToList:", error);
        return '<div class="alert alert-danger">Error displaying vendor information</div>';
    }
}

function searchPOListForVendor(jobuid) {
    try {
        var value = $("#searchPOListForVendor").val().toLowerCase();
        var vInfo = JSON.parse(sessionStorage.getItem("VendorInfo") || '[]');
        
        if (!vInfo.length) {
            console.error("No vendor info found in session storage for search");
            return;
        }
        
        var vendoruid = vInfo[0].vendor_uid;
        var poList = JSON.parse(sessionStorage.getItem("POListForVendor") || '[]');
        
        console.log("Searching PO list - search term:", value);
        console.log("Vendor UID for search:", vendoruid);
        console.log("Job UID for search:", jobuid);
        
        if (!poList.length) {
            console.warn("No PO list found in session storage for search");
            $('#POListForVendor').html('<div class="alert alert-info">No purchase orders found</div>');
            return;
        }
        
        // Filter the PO list
        var filteredList = poList.filter(function(po) {
            return (po.po_code && po.po_code.toLowerCase().includes(value)) || 
                   (po.po_desc && po.po_desc.toLowerCase().includes(value)) || 
                   (po.po_currency && po.po_currency.toLowerCase().includes(value));
        });
        
        console.log("Filtered list contains", filteredList.length, "items");
        
        // Display the filtered list
        $('#POListForVendor').empty();
        if (filteredList.length === 0) {
            $('#POListForVendor').append('<div class="alert alert-info">No matching purchase orders found</div>');
        } else {
            filteredList.forEach(function(po) {
                $('#POListForVendor').append(convertPOForVendorToList(po, vendoruid, jobuid));
            });
        }
    } catch (error) {
        console.error("Error in searchPOListForVendor:", error);
        showError("Error searching purchase orders: " + error.message);
    }
}

function popLink(lnk, fName) {
    try {
        $('body').addClass('busy');
        console.log("Opening link:", lnk);
        
        var fileTransfer = new FileTransfer();
        var store = cordova.file.dataDirectory;
        var fileURL = store + fName;
        var uri = encodeURI(lnk);
        
        fileTransfer.download(
            uri,
            fileURL,
            function(entry) {
                console.log("Download complete:", entry.toURL());
                $('body').removeClass('busy');
                
                cordova.plugins.fileOpener2.open(
                    entry.toURL(),
                    'application/pdf',
                    {
                        error: function(e) {
                            console.error('Error opening file:', e);
                            showError("Could not open file: " + e.message);
                        },
                        success: function() {
                            console.log('File opened successfully');
                        }
                    }
                );
            },
            function(error) {
                $('body').removeClass('busy');
                console.error("Download error:", error);
                showError("Download failed: " + error.code);
            }
        );
    } catch (error) {
        console.error("Error in popLink:", error);
        $('body').removeClass('busy');
        showError("Error opening file: " + error.message);
    }
}