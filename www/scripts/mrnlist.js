let currentData = [];
let currentPage = 1;
const PAGE_SIZE = 5;

// Force reload MRN list when returning to this page (back/forward cache)
window.addEventListener("pageshow", function () {
  const force = sessionStorage.getItem("mrnListDirty") === "1";
  const urlHasRefresh = new URLSearchParams(window.location.search).get("refresh") === "1";

  if (force || urlHasRefresh) {
    sessionStorage.removeItem("mrnListDirty");
    loadData(); // re-fetch MRNs
  }
});

// When app resumes from background
document.addEventListener("resume", function () {
  loadData();
}, false);


document.addEventListener('deviceready', function() {
    window.deviceIsReady = true;
    console.log("Device is ready");
}, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

function getApiUrl() {
    var license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/MobileProjectsGetMRNList";
}

function api_getPOInfoByCode(poCode) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/mobileprojectsgetpoinfobycode";
    var payload = { "UserID": auth.UserID, "Token": auth.Token, "POCODE": poCode };

    // Try GET first, then POST fallback (in case server is configured differently)
    var d = $.Deferred();

    $.ajax({ type: "GET", url: url, data: payload, timeout: 30000 })
        .done(function (data) { d.resolve(data); })
        .fail(function (jqXHR) {
            $.ajax({ type: "POST", url: url, data: payload, timeout: 30000 })
                .done(function (data) { d.resolve(data); })
                .fail(function (jqXHR2) { d.reject(jqXHR2); });
        });

    return d.promise();
}

function mapJobFromPOInfo(x) {
    return [{
        job_id: x.job_id || null,
        job_uid: x.job_uid || null,
        job_code: x.job_code || "",
        short_description: x.JobName || "",
        status_desc: "Active",
        Zone: "",
        type_description: ""
    }];
}

function mapVendorFromPOInfo(x) {
    return [{
        vendor_id: x.vendor_id || null,
        vendor_uid: x.vendor_uid || null,
        vendor_code: x.vendor_code || "",
        vendor_description: x.vendor_description || "",
        company_code: "",
        company_desc: "",
        company_region: ""
    }];
}

async function mrnlist_scanPOAndOpen() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR/Barcode scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // 1) Scan
        const scannedText = await window.jnQr.scanText({ prompt: "Scan PO QR/Barcode" });

        // 2) Extract PO code (supports "PO:PO/..." format or raw)
        let poCode = scannedText;
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(scannedText);
            if (parsed && parsed.entityType === "PO" && parsed.entityCode) {
                poCode = parsed.entityCode;
            }
        }
        poCode = String(poCode || "").replace(/\s+/g, " ").trim();

        if (!poCode) return;

        $('body').addClass('busy');

        // 3) Resolve PO → Job/Vendor/PO info
        const data = await api_getPOInfoByCode(poCode);

        if (!Array.isArray(data) || data.length === 0) {
            $('body').removeClass('busy');
            $("#ErrorMessage").text("Scanned code is not a valid PO.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        const x = data[0];
        if (!x.job_uid || !x.vendor_uid || !x.po_uid) {
            $('body').removeClass('busy');
            $("#ErrorMessage").text("Scanned code is not a valid PO.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // 4) Pre-fill what polistForVendor.html expects
        sessionStorage.setItem("POListForVendor", JSON.stringify(data));
        sessionStorage.setItem("JobInfo", JSON.stringify(mapJobFromPOInfo(x)));
        sessionStorage.setItem("VendorInfo", JSON.stringify(mapVendorFromPOInfo(x)));

        // 5) Redirect with params + auto-search PO code
        window.location.href =
            "polistForVendor.html?jobuid=" + encodeURIComponent(x.job_uid) +
            "&vendoruid=" + encodeURIComponent(x.vendor_uid) +
            "&pocode=" + encodeURIComponent(x.po_code || poCode);

    } catch (e) {
        $('body').removeClass('busy');

        // Ignore cancel
        if (e && e.code === "CANCELLED") return;

        $("#ErrorMessage").text("Unable to open PO from scanned code.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        console.error("Scan PO error:", e);
    }
}


$(document).ready(function() {
    console.log("MRN list page ready!");
    loadData();

    // Scan button hook
   $(document).off("click", "#btnScanMRNSearch").on("click", "#btnScanMRNSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        mrnlist_scanToSearch();
    });

     $(document).off("click", "#btnScanPO").on("click", "#btnScanPO", function (e) {
        e.preventDefault();
        e.stopPropagation();
        mrnlist_scanPOAndOpen();
    });

});


async function mrnlist_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Open camera and scan
        const scannedText = await window.jnQr.scanText({
            prompt: "Scan MRN QR code"
        });

        // If QR is like "MRN:MRN/PO/..." then extract only the code
        let code = scannedText;
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(scannedText);
            if (parsed && parsed.entityType === "MRN" && parsed.entityCode) {
                code = parsed.entityCode;
            }
        }
        code = (code || "").trim();

        if (!code) return;

        // Put into search box and trigger the existing filter
        $("#searchMRNReqList").val(code);
        searchMRNReqList();

    } catch (e) {
        // Cancel is expected sometimes; only show message for real failures
        const msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan QR.";
        if (msg) {
            $("#ErrorMessage").text(msg);
            new bootstrap.Toast($("#ErrorDialog")).show();
        }
    }
}


function loadData() {
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    
    $.ajax({
        type: "GET",
        url: getApiUrl(),
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        /*const excludeMRNIds = ["47184", "47185", "47186", "47188", "47192", "47193"];
        
        data = data.filter(item => !excludeMRNIds.includes(item.mrn_id));*/
        
        const uniqueMRNs = {};
        
        data.forEach(item => {
            const parts = item.mrn_code.split('/');
            
            parts.pop();
            
            const codePattern = parts.join('/');
            
            if (!uniqueMRNs[codePattern]) {
                uniqueMRNs[codePattern] = item;
            } else {
                if (parseInt(item.mrn_id) > parseInt(uniqueMRNs[codePattern].mrn_id)) {
                    uniqueMRNs[codePattern] = item;
                }
            }
        });
        
        currentData = Object.values(uniqueMRNs);
        
        currentData.sort((a, b) => parseInt(b.mrn_id) - parseInt(a.mrn_id));
        
        displayPage(1);
        $("#mrnlistCount").text(currentData.length);
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to load data.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function displayPage(pageNum) {
    const startIndex = (pageNum - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    const pageItems = currentData.slice(startIndex, endIndex);
    
    $('#mrnList').empty();
    if (pageItems.length === 0) {
        $('#mrnList').append('<div class="text-center p-3">No records found</div>');
    } else {
        pageItems.forEach(item => {
            $('#mrnList').append(convertMRNToList(item));
        });
    }
    
    currentPage = pageNum;
    updatePaginationControls();
}

function updatePaginationControls() {
    const totalPages = Math.ceil(currentData.length / PAGE_SIZE);
    const startIndex = ((currentPage - 1) * PAGE_SIZE) + 1;
    const endIndex = Math.min(currentPage * PAGE_SIZE, currentData.length);
    
    $('#pagingInfo').text(`Showing ${startIndex}-${endIndex} of ${currentData.length}`);
    $('#prevPage').prop('disabled', currentPage === 1);
    $('#nextPage').prop('disabled', currentPage >= totalPages);
}

function changePage(direction) {
    const totalPages = Math.ceil(currentData.length / PAGE_SIZE);
    let newPage = currentPage;
    
    if (direction === -1 && currentPage > 1) {
        newPage--;
    } else if (direction === 1 && currentPage < totalPages) {
        newPage++;
    }
    
    if (newPage !== currentPage) {
        displayPage(newPage);
    }
}

function searchMRNReqList() {
    try {
        const searchValue = $("#searchMRNReqList").val()?.toLowerCase()?.trim() || '';
        
        if (!currentData || !currentData.length) {
            loadData();
            return;
        }

        if (!searchValue) {
            displayPage(1);
        } else {
            const filteredData = currentData.filter(item => 
                item && (
                    (item.mrn_code?.toLowerCase()?.includes(searchValue)) || 
                    (item.status?.toLowerCase()?.includes(searchValue)) ||
                    (item.vendor_reference_number?.toLowerCase()?.includes(searchValue))
                )
            );

            $('#mrnList').empty();
            if (filteredData.length === 0) {
                $('#mrnList').append('<div class="text-center p-3">No matching records found</div>');
                $('#pagingInfo').text('Showing 0 of ' + currentData.length);
            } else {
                const pageItems = filteredData.slice(0, PAGE_SIZE);
                pageItems.forEach(item => {
                    $('#mrnList').append(convertMRNToList(item));
                });
                
                const totalFilteredItems = filteredData.length;
                const endIndex = Math.min(PAGE_SIZE, totalFilteredItems);
                $('#pagingInfo').text(`Showing 1-${endIndex} of ${totalFilteredItems} (filtered from ${currentData.length})`);
            }

            $('#prevPage').prop('disabled', true);
            $('#nextPage').prop('disabled', true);
        }
        
    } catch (error) {
        console.error("Error in searchMRNReqList:", error);
        $("#ErrorMessage").text("Error during search");
        const toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
}

function landing_addMRNForJob() {
    console.log("Jobs fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobList";
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        sessionStorage.setItem("jobListForMRN", JSON.stringify(data));
        window.location.href = "joblistForMRN.html";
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

function convertMRNToList(app) {
    var ls = `
        <a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_${app.mrn_id}" role="button" aria-expanded="false" aria-controls="${app.mrn_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${app.mrn_code}</h5>
                <small>${app.mrn_date}</small>
            </div>
            <div class="d-flex w-100 justify-content-between">
                <p class="mb-1">${app.vendor_reference_number}</p>
            </div>
            <div class="d-flex w-100 justify-content-end">
                ${
                    app.status === "Created"
                        ? '<small><span class="badge bg-green-light">' + app.status + '</span></small>'
                        : app.status === "Approved"
                        ? '<small><span class="badge bg-success">' + app.status + '</span></small>'
                        : ''
                }
            </div>
        </a>
        <div class="collapse" id="app_${app.mrn_id}">
            <div class="card card-body">
                <a href="#" onclick="viewMrn('${app.doc_view_linkMRN}')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light bg-blue-light" target="_blank">
                    Download <span class="fa fa-info-circle"></span>
                </a>
                ${disableEdit(app)}
                ${enableApproval(app)}
            </div>
        </div>
    `;

    return ls;
}

function viewMrn(id) {
    console.log("Request url passed to viewMrn:", id);
    
    if (!id) {
        console.error("Empty URL passed to viewMrn");
        $("#ErrorMessage").text("Document URL is missing");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    if (window.deviceIsReady) {
        console.log("Using InAppBrowser to open document");
        
        var ref = cordova.InAppBrowser.open(id, '_system', 'location=yes');
        
        ref.addEventListener('loaderror', function(event) {
            console.error('Error loading document:', event.message);
            $("#ErrorMessage").text("Could not open document: " + event.message);
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        });
    } else {
        console.log("Using browser's window.open fallback");
        window.open(id, '_blank');
    }
    
    return false;
}
function enableApproval(app) {
    var anchortag;
    if (app.status != "Approved") {
        anchortag = '<a href="#" id="edit_btn_' + app.mrn_id + '" onclick=landing_approveMRN(\'' + app.mrn_code + '\','+app.mrn_id+') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-light  bg-green-light">Request Approval <span class="fa fa-thumbs-up"></span></a>';
    } else {
        anchortag = "";
    }    
    return anchortag;
}

function disableEdit(app) {
    var anchortag;
    if (app.status == "Created") {
        anchortag = '<a href="#" id="edit_btn_' + app.mrn_id + '" onclick=landing_editMRNForJob(\'' + app.mrn_uid + '\') class="btn btn-xxs mb-3  rounded-s text-uppercase font-900 shadow-s border-green-dark  bg-blue-dark">Edit <span class="fa fa-pen"></span></a>';
    } else {
        anchortag = "";
    }    
    return anchortag;
}

function landing_editMRNForJob(mrnuid) {
    console.log("Edit MRN fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetMRNInfo";
    $.ajax({
        type: "GET",
        url: url,
        data: {"MRNUID": mrnuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        sessionStorage.setItem("MRNHeaderInfo", JSON.stringify(data));
        window.location.href = "editMRN.html?mrnuid="+mrnuid;        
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

function landing_approveMRN(mrncode, mrnid) {
    console.log("Approval request for MRN fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateMRNApprovalRequest";
    $.ajax({
        type: "POST",
        url: url,
        data: { "Code": mrncode, "MRNID": mrnid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        window.location.href = "mrnlist.html";          
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage2").text("Unknown Error.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}