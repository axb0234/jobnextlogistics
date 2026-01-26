let currentData = [];
let currentPage = 1;
const PAGE_SIZE = 5;

// Item pending deletion
let pendingDeleteItem = null;

// Force reload stock return list when returning to this page (back/forward cache)
window.addEventListener("pageshow", function () {
    const force = sessionStorage.getItem("stockReturnListDirty") === "1";
    const urlHasRefresh = new URLSearchParams(window.location.search).get("refresh") === "1";

    if (force || urlHasRefresh) {
        sessionStorage.removeItem("stockReturnListDirty");
        loadData();
    }
});

// When app resumes from background
document.addEventListener("resume", function () {
    loadData();
}, false);

document.addEventListener('deviceready', function () {
    window.deviceIsReady = true;
    console.log("Device is ready");
}, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

function getApiUrl() {
    var license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/MobileProjectsGetIssueReturnList";
}

$(document).ready(function () {
    console.log("Stock Return list page ready!");
    loadData();

    // Scan button hook
    $(document).off("click", "#btnScanStockReturnSearch").on("click", "#btnScanStockReturnSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        stockReturn_scanToSearch();
    });

    // Delete confirmation button
    $(document).off("click", "#confirmDeleteBtn").on("click", "#confirmDeleteBtn", function (e) {
        e.preventDefault();
        if (pendingDeleteItem) {
            deleteIssueReturn(pendingDeleteItem.id, pendingDeleteItem.code);
        }
        var modal = bootstrap.Modal.getInstance(document.getElementById('deleteConfirmModal'));
        if (modal) modal.hide();
    });
});

async function stockReturn_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            $("#ErrorMessage").text("QR scanner not available.");
            new bootstrap.Toast($("#ErrorDialog")).show();
            return;
        }

        // Open camera and scan
        const scannedText = await window.jnQr.scanText({
            prompt: "Scan Stock Return QR code"
        });

        // If QR is like "STKRET:..." then extract only the code
        let code = scannedText;
        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(scannedText);
            if (parsed && parsed.entityType === "STKRET" && parsed.entityCode) {
                code = parsed.entityCode;
            }
        }
        code = (code || "").trim();

        if (!code) return;

        // Put into search box and trigger the existing filter
        $("#searchStockReturnList").val(code);
        searchStockReturnList();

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
    }).done(function (data) {
        // Process and deduplicate if needed (similar to MRN list)
        const uniqueReturns = {};

        data.forEach(item => {
            const parts = item.issue_return_code.split('/');
            parts.pop();
            const codePattern = parts.join('/');

            if (!uniqueReturns[codePattern]) {
                uniqueReturns[codePattern] = item;
            } else {
                if (parseInt(item.issue_return_id) > parseInt(uniqueReturns[codePattern].issue_return_id)) {
                    uniqueReturns[codePattern] = item;
                }
            }
        });

        currentData = Object.values(uniqueReturns);

        // Sort by ID descending (newest first)
        currentData.sort((a, b) => parseInt(b.issue_return_id) - parseInt(a.issue_return_id));

        displayPage(1);
        $("#stockReturnCount").text(currentData.length);
    }).fail(function (data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to load data.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function () {
        $('body').removeClass('busy');
    });
}

function displayPage(pageNum) {
    const startIndex = (pageNum - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    const pageItems = currentData.slice(startIndex, endIndex);

    $('#stockReturnList').empty();
    if (pageItems.length === 0) {
        $('#stockReturnList').append('<div class="text-center p-3">No records found</div>');
    } else {
        pageItems.forEach(item => {
            $('#stockReturnList').append(convertStockReturnToList(item));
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

function searchStockReturnList() {
    try {
        var inputVal = $("#searchStockReturnList").val();
        var searchValue = (inputVal ? inputVal.toLowerCase().trim() : '');

        if (!currentData || !currentData.length) {
            loadData();
            return;
        }

        if (!searchValue) {
            displayPage(1);
        } else {
            var filteredData = currentData.filter(function(item) {
                if (!item) return false;
                var code = (item.issue_return_code || '').toLowerCase();
                var jobCode = (item.job_code || '').toLowerCase();
                var jobName = (item.JobName || '').toLowerCase();
                var issueCode = (item.issue_code || '').toLowerCase();
                var notes = (item.notes || '').toLowerCase();
                
                return code.indexOf(searchValue) !== -1 ||
                       jobCode.indexOf(searchValue) !== -1 ||
                       jobName.indexOf(searchValue) !== -1 ||
                       issueCode.indexOf(searchValue) !== -1 ||
                       notes.indexOf(searchValue) !== -1;
            });

            $('#stockReturnList').empty();
            if (filteredData.length === 0) {
                $('#stockReturnList').append('<div class="text-center p-3">No matching records found</div>');
                $('#pagingInfo').text('Showing 0 of ' + currentData.length);
            } else {
                var pageItems = filteredData.slice(0, PAGE_SIZE);
                pageItems.forEach(function(item) {
                    $('#stockReturnList').append(convertStockReturnToList(item));
                });

                var totalFilteredItems = filteredData.length;
                var endIndex = Math.min(PAGE_SIZE, totalFilteredItems);
                $('#pagingInfo').text('Showing 1-' + endIndex + ' of ' + totalFilteredItems + ' (filtered from ' + currentData.length + ')');
            }

            $('#prevPage').prop('disabled', true);
            $('#nextPage').prop('disabled', true);
        }

    } catch (error) {
        console.error("Error in searchStockReturnList:", error);
        $("#ErrorMessage").text("Error during search");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
}

function addStockReturn() {
    console.log("Add Stock Return fired - redirecting to Issue List");
    // Navigate to issue list where user can select an issue note to create a return
    window.location.href = "issuelist.html";
    return false;
}

function convertStockReturnToList(item) {
    var jobInfo = '';
    if (item.job_code && item.JobName) {
        jobInfo = item.job_code + ' - ' + item.JobName;
    } else if (item.job_code) {
        jobInfo = item.job_code;
    } else if (item.JobName) {
        jobInfo = item.JobName;
    }

    var ls = `
        <a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#item_${item.issue_return_id}" role="button" aria-expanded="false" aria-controls="${item.issue_return_id}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${item.issue_return_code}</h5>
                ${getStatusBadge(item.Status)}
            </div>
            <div class="d-flex w-100">
                <small class="text-muted">${item.issue_return_date}</small>
            </div>
            <div class="d-flex w-100">
                <p class="mb-1">${item.issue_code || ''}</p>
            </div>
            ${jobInfo ? `<div class="d-flex w-100"><small class="text-muted">${jobInfo}</small></div>` : ''}
            ${item.notes ? `<div class="d-flex w-100"><small class="text-muted">${item.notes}</small></div>` : ''}
        </a>
        <div class="collapse" id="item_${item.issue_return_id}">
            <div class="card card-body">
                ${getDownloadButton(item)}
                ${getEditButton(item)}
                ${getApprovalButton(item)}
                ${getDeleteButton(item)}
            </div>
        </div>
    `;

    return ls;
}

function getStatusBadge(status) {
    if (status === "Approved") {
        return '<small><span class="badge bg-success">' + status + '</span></small>';
    } else if (status === "Created") {
        return '<small><span class="badge bg-secondary">' + status + '</span></small>';
    }
    return '';
}

function getDownloadButton(item) {
    // Download PDF button - uses doc_view_linkReturnNote from API
    if (item.doc_view_linkReturnNote) {
        return `<a href="#" onclick="viewIssueReturn('${item.doc_view_linkReturnNote}')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light bg-blue-light" target="_blank">
            Download PDF <span class="fa fa-file-pdf"></span>
        </a>`;
    }
    return '';
}

function getEditButton(item) {
    // Edit button - only show if status is Created
    if (item.Status === "Created") {
        return `<a href="#" id="edit_btn_${item.issue_return_id}" onclick="event.preventDefault(); event.stopPropagation(); return editIssueReturn('${item.issue_return_id}');" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-green-dark bg-blue-dark">
            Edit <span class="fa fa-pen"></span>
        </a>`;
    }
    return '';
}

function getApprovalButton(item) {
    // Request approval button - only show if status is Created
    if (item.Status === "Created") {
        return `<a href="#" id="approval_btn_${item.issue_return_id}" onclick="requestApproval('${item.issue_return_code}', ${item.issue_return_id})" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-green-light bg-green-light">
            Request Approval <span class="fa fa-thumbs-up"></span>
        </a>`;
    }
    return '';
}

function getDeleteButton(item) {
    // Delete button - only show if status is Created
    if (item.Status === "Created") {
        return `<a href="#" id="delete_btn_${item.issue_return_id}" onclick="confirmDelete('${item.issue_return_id}', '${item.issue_return_code}')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-dark">
            Delete <span class="fa fa-trash"></span>
        </a>`;
    }
    return '';
}

function viewIssueReturn(url) {
    console.log("Request url passed to viewIssueReturn:", url);

    if (!url) {
        console.error("Empty URL passed to viewIssueReturn");
        $("#ErrorMessage").text("Document URL is missing");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }

    if (window.deviceIsReady) {
        console.log("Using InAppBrowser to open document");

        var ref = cordova.InAppBrowser.open(url, '_system', 'location=yes');

        ref.addEventListener('loaderror', function (event) {
            console.error('Error loading document:', event.message);
            $("#ErrorMessage").text("Could not open document: " + event.message);
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        });
    } else {
        console.log("Using browser's window.open fallback");
        window.open(url, '_blank');
    }

    return false;
}

function editIssueReturn(issueReturnId) {
    console.log("Edit Issue Return fired for ID:", issueReturnId);
    
    if (!issueReturnId) {
        console.error("No issue return ID provided");
        $("#ErrorMessage").text("Issue return ID is missing.");
        new bootstrap.Toast($("#ErrorDialog")).show();
        return false;
    }
    
    // Store the ID in sessionStorage (workaround for URL rewriting stripping querystring)
    sessionStorage.setItem("editIssueReturnId", issueReturnId);
    console.log("Stored issueReturnId in sessionStorage:", issueReturnId);
    
    // Navigate to edit page
    window.location.href = "editissuereturn.html";
    return false;
}

function requestApproval(issueReturnCode, issueReturnId) {
    console.log("Approval request for Issue Return fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateIssueReturnApprovalRequest";
    $.ajax({
        type: "POST",
        url: url,
        data: { "Code": issueReturnCode, "IssueReturnID": issueReturnId, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function (data) {
        console.log(data);
        $("#SuccessMessage").text("Approval request submitted successfully.");
        new bootstrap.Toast($("#SuccessDialog")).show();
        loadData(); // Refresh the list
    }).fail(function (data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to submit approval request.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function () {
        $('body').removeClass('busy');
    });
    return true;
}

function confirmDelete(returnId, returnCode) {
    pendingDeleteItem = { id: returnId, code: returnCode };
    $("#deleteItemCode").text(returnCode);
    var modal = new bootstrap.Modal(document.getElementById('deleteConfirmModal'));
    modal.show();
    return false;
}

function deleteIssueReturn(issueReturnId, issueReturnCode) {
    console.log("Delete Issue Return fired for:", issueReturnCode);
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));

    var url = "https://" + license.serverroot + "/api/MobileProjectsDeleteIssueReturn";
    $.ajax({
        type: "POST",
        url: url,
        data: { "IssueReturnID": issueReturnId, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function (data) {
        console.log(data);
        $("#SuccessMessage").text("Issue return deleted successfully.");
        new bootstrap.Toast($("#SuccessDialog")).show();
        pendingDeleteItem = null;
        loadData(); // Refresh the list
    }).fail(function (data) {
        console.log(data);
        $("#ErrorMessage").text("Failed to delete issue return.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function () {
        $('body').removeClass('busy');
    });
    return true;
}
