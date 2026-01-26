// Edit Issue Return page script
// Based on editIssueToProject.js template

var currentIssueReturnId = null;
var currentIssueReturnHeader = null;
var currentIssueId = null;

document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log("Device ready for editissuereturn");
}

$(document).ready(function() {
    console.log("Edit Issue Return page ready!");
    
    // Try to get ID from URL first, then fallback to sessionStorage
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueReturnId = urlParams.get('issuereturnid');
    
    // Fallback to sessionStorage if URL param is missing (server may strip querystring)
    if (!issueReturnId) {
        issueReturnId = sessionStorage.getItem("editIssueReturnId");
        console.log("Got Issue Return ID from sessionStorage:", issueReturnId);
    }
    
    console.log("Issue Return ID:", issueReturnId);
    
    if (!issueReturnId) {
        showError("Missing Issue Return ID. Please go back and try again.");
        return;
    }
    
    // Clear from sessionStorage after reading
    sessionStorage.removeItem("editIssueReturnId");
    
    currentIssueReturnId = issueReturnId;
    
    // Load data
    loadIssueReturnData(issueReturnId);
    
    // Button handlers
    $(document).off("click", "#btnBackToReturnList").on("click", "#btnBackToReturnList", function(e) {
        e.preventDefault();
        e.stopPropagation();
        window.location.href = "stockreturn.html";
        return false;
    });
    
    $(document).off("click", "#btnRequestReturnApproval").on("click", "#btnRequestReturnApproval", function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        if (!currentIssueReturnHeader) {
            showError("Issue return details not loaded. Please refresh the page.");
            return false;
        }
        
        var issueReturnCode = currentIssueReturnHeader.issue_return_code;
        var issueReturnId = currentIssueReturnHeader.issue_return_id;
        
        if (!issueReturnCode || !issueReturnId) {
            showError("Issue return details missing.");
            return false;
        }
        
        requestReturnApproval(issueReturnCode, issueReturnId);
        return false;
    });
});

function loadIssueReturnData(issueReturnId) {
    $('body').addClass('busy');
    
    // First load header, then use issue_id from header to load issue note items
    loadIssueReturnHeader(issueReturnId)
        .then(function(headerData) {
            // Load return details in parallel with issue note items
            var promises = [loadIssueReturnDetails(issueReturnId)];
            
            // If we have issue_id from header, load issue note items
            if (currentIssueReturnHeader && currentIssueReturnHeader.issue_id) {
                currentIssueId = currentIssueReturnHeader.issue_id;
                promises.push(loadIssueNoteItems(currentIssueId));
            }
            
            return Promise.all(promises);
        })
        .then(function(results) {
            console.log("All data loaded successfully");
        })
        .catch(function(error) {
            console.error("Error loading data:", error);
            showError("Error loading issue return data. Please try again.");
        })
        .finally(function() {
            $('body').removeClass('busy');
        });
}

function loadIssueReturnHeader(issueReturnId) {
    return new Promise(function(resolve, reject) {
        var auth = JSON.parse(sessionStorage.getItem("auth"));
        var license = JSON.parse(sessionStorage.getItem("license"));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueReturnHeader";
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "IssueReturnID": issueReturnId
            },
            timeout: 30000
        }).done(function(data) {
            console.log("Issue Return Header loaded:", data);
            
            if (data && data.length > 0) {
                currentIssueReturnHeader = data[0];
                displayIssueReturnHeader(data[0]);
            } else {
                showError("Issue return not found.");
            }
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.error("Error loading header:", xhr, status, error);
            reject(error);
        });
    });
}

function loadIssueReturnDetails(issueReturnId) {
    return new Promise(function(resolve, reject) {
        var auth = JSON.parse(sessionStorage.getItem("auth"));
        var license = JSON.parse(sessionStorage.getItem("license"));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueReturnDetails";
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "IssueReturnID": issueReturnId
            },
            timeout: 30000
        }).done(function(data) {
            console.log("Issue Return Details loaded:", data);
            displayIssueReturnDetails(data);
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.error("Error loading details:", xhr, status, error);
            reject(error);
        });
    });
}

function displayIssueReturnHeader(header) {
    var jobInfo = '';
    if (header.job_code && header.JobName) {
        jobInfo = header.job_code + ' - ' + header.JobName;
    } else if (header.job_code) {
        jobInfo = header.job_code;
    } else if (header.JobName) {
        jobInfo = header.JobName;
    }
    
    var ls = '<div class="list-group-item flex-column align-items-start">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + (header.issue_return_code || 'N/A') + '</h5>' +
        '</div>' +
        '<div class="d-flex w-100">' +
        '<small class="text-muted">' + (header.issue_return_date || '') + '</small>' +
        '</div>' +
        '<div class="d-flex w-100 mt-1">' +
        '<p class="mb-1">Issue: ' + (header.issue_code || '') + '</p>' +
        '</div>' +
        (jobInfo ? '<div class="d-flex w-100"><small class="text-muted">' + jobInfo + '</small></div>' : '') +
        (header.notes ? '<div class="d-flex w-100 mt-1"><small class="text-muted"><em>' + header.notes + '</em></small></div>' : '') +
        '</div>';
    
    $('#IssueReturnHeader').empty().append(ls);
}

function displayIssueReturnDetails(items) {
    $('#IssueReturnItems').empty();
    
    if (!items || items.length === 0) {
        $('#IssueReturnItems').append('<div class="text-center p-3 text-muted">No items in this return note</div>');
        $('#issueReturnItemCount').text('0');
        return;
    }
    
    items.forEach(function(item) {
        $('#IssueReturnItems').append(convertItemToCard(item));
    });
    
    $('#issueReturnItemCount').text(items.length);
}

function convertItemToCard(item) {
    var itemId = item.issue_return_id + '_' + (item.material_code || '').replace(/[^a-zA-Z0-9]/g, '');
    // Get the detail ID for delete - try common property names
    var detailId = item.issue_return_detail_id || item.IssueReturnDetailID || item.issue_return_id;
    
    var ls = '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
        'data-bs-toggle="collapse" href="#item_' + itemId + '" role="button" aria-expanded="false">' +
        
        // Row 1: Material code and UOM
        '<div class="d-flex w-100 justify-content-between">' +
        '<h6 class="mb-1">' + (item.material_code || 'N/A') + '</h6>' +
        '<small class="text-muted">' + (item.uom_code || '') + '</small>' +
        '</div>' +
        
        // Row 2: Material description
        '<div class="d-flex w-100">' +
        '<small>' + (item.material_description || '') + '</small>' +
        '</div>' +
        
        // Row 3: Quantities
        '<div class="d-flex w-100 justify-content-between mt-1">' +
        '<small class="text-muted">Return Qty: <strong>' + (item.ReturnQTY || '0') + '</strong></small>' +
        '<small class="text-muted">Issue Qty: ' + (item.IssueQTY || '0') + '</small>' +
        '</div>' +
        
        '</a>' +
        
        // Collapse section with details
        '<div class="collapse" id="item_' + itemId + '">' +
        '<div class="card card-body">' +
        '<div class="row mb-0">' +
        
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Lot Code</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + (item.OldLotCode || 'N/A') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Return Quantity</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + (item.ReturnQTY || '0') + ' ' + (item.uom_code || '') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Original Issue Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + (item.IssueQTY || '0') + ' ' + (item.uom_code || '') + '</p></div>' +
        
        (item.OldExpiryDate ? 
            '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
            '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Expiry Date</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme mb-1">' + item.OldExpiryDate + '</p></div>' 
            : '') +
        
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        
        // Delete button
        '<div class="col-12">' +
        '<a href="#" onclick="event.preventDefault(); event.stopPropagation(); deleteItemFromIssueReturn(' + detailId + '); return false;" ' +
        'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-red-dark bg-red-dark w-100">' +
        '<i class="fa fa-trash me-1"></i> Delete</a>' +
        '</div>' +
        
        '</div></div></div>';
    
    return ls;
}

function requestReturnApproval(issueReturnCode, issueReturnId) {
    console.log("Requesting approval for:", issueReturnCode, issueReturnId);
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsCreateIssueReturnApprovalRequest";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "Code": issueReturnCode,
            "IssueReturnID": issueReturnId
        }
    }).done(function(data) {
        console.log("Approval request submitted:", data);
        showSuccess("Approval request submitted successfully.");
        // Go back to stock return list after a short delay
        setTimeout(function() {
            window.location.href = "stockreturn.html";
        }, 1500);
    }).fail(function(xhr, status, error) {
        console.error("Error requesting approval:", xhr, status, error);
        showError("Failed to submit approval request.");
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function showError(msg) {
    $("#ErrorMessage").text(msg);
    new bootstrap.Toast($("#ErrorDialog")).show();
}

function showSuccess(msg) {
    $("#SuccessMessage").text(msg);
    new bootstrap.Toast($("#SuccessDialog")).show();
}

// Load items from the original Issue Note that can be added to the return
function loadIssueNoteItems(issueId) {
    return new Promise(function(resolve, reject) {
        var auth = JSON.parse(sessionStorage.getItem("auth"));
        var license = JSON.parse(sessionStorage.getItem("license"));
        
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetIssueDetails";
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "IssueID": issueId
            },
            timeout: 30000
        }).done(function(data) {
            console.log("Issue Note Items loaded:", data);
            displayIssueNoteItems(data);
            resolve(data);
        }).fail(function(xhr, status, error) {
            console.error("Error loading issue note items:", xhr, status, error);
            reject(error);
        });
    });
}

function displayIssueNoteItems(items) {
    $('#IssueNoteItems').empty();
    
    if (!items || items.length === 0) {
        $('#IssueNoteItems').append('<div class="text-center p-3 text-muted">No items available from the original issue note</div>');
        return;
    }
    
    items.forEach(function(item) {
        $('#IssueNoteItems').append(convertIssueNoteItemToCard(item));
    });
}

function convertIssueNoteItemToCard(item) {
    var itemId = 'issue_' + item.issue_detail_id;
    var balanceToReturn = parseFloat(item.BalanceToReturn || 0);
    var returnQty = parseFloat(item.ReturnQty || 0);
    var issueQty = parseFloat(item.quantity || 0);
    var isFullyReturned = balanceToReturn <= 0;
    
    // If fully returned, don't make it expandable
    if (isFullyReturned) {
        var ls = '<div class="list-group-item flex-column align-items-start">' +
            
            // Row 1: Material code, UOM and RETURNED badge
            '<div class="d-flex w-100 justify-content-between">' +
            '<h6 class="mb-1">' + (item.material_code || 'N/A') + '</h6>' +
            '<span class="badge bg-danger">RETURNED</span>' +
            '</div>' +
            
            // Row 2: Material description
            '<div class="d-flex w-100">' +
            '<small>' + (item.material_description || '') + '</small>' +
            '</div>' +
            
            // Row 3: Issued quantity and lot code
            '<div class="d-flex w-100 justify-content-between mt-1">' +
            '<small class="text-muted">Issued: ' + issueQty + ' ' + (item.uom_code || '') + '</small>' +
            '<small class="text-muted">' + (item.lot_code || '') + '</small>' +
            '</div>' +
            
            '</div>';
        
        return ls;
    }
    
    // Item has balance to return - make it expandable
    var ls = '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
        'data-bs-toggle="collapse" href="#' + itemId + '" role="button" aria-expanded="false">' +
        
        // Row 1: Material code and UOM
        '<div class="d-flex w-100 justify-content-between">' +
        '<h6 class="mb-1">' + (item.material_code || 'N/A') + '</h6>' +
        '<small class="text-muted">' + (item.uom_code || '') + '</small>' +
        '</div>' +
        
        // Row 2: Material description
        '<div class="d-flex w-100">' +
        '<small>' + (item.material_description || '') + '</small>' +
        '</div>' +
        
        // Row 3: Balance to return and lot code
        '<div class="d-flex w-100 justify-content-between mt-1">' +
        '<small class="text-muted">Can Return: <strong>' + balanceToReturn + '</strong></small>' +
        '<small class="text-muted">' + (item.lot_code || '') + '</small>' +
        '</div>' +
        
        '</a>' +
        
        // Collapse section with qty input and save button
        '<div class="collapse" id="' + itemId + '">' +
        '<div class="card card-body">' +
        '<div class="row mb-0">' +
        
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Lot Code</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + (item.lot_code || 'N/A') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Issue Date</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + (item.issue_date || '') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        // Issue Qty
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Issue Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + issueQty + ' ' + (item.uom_code || '') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        // Return Qty (already returned)
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Return Qty</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1">' + returnQty + ' ' + (item.uom_code || '') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        // Balance to Return
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Balance to Return</p></div>' +
        '<div class="col-6"><p class="font-13 color-theme mb-1"><strong>' + balanceToReturn + '</strong> ' + (item.uom_code || '') + '</p></div>' +
        
        '<div class="divider divider-margins w-100 mt-1 mb-1"></div>' +
        
        // Qty to return input
        '<div class="col-6"><p class="font-14 font-700 color-theme mb-1">Qty to Return</p></div>' +
        '<div class="col-6">' +
        '<input type="number" class="form-control form-control-sm" id="qty_return_' + item.issue_detail_id + '" ' +
        'placeholder="0" min="0" max="' + balanceToReturn + '" step="0.01">' +
        '</div>' +
        
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
        
        // Save button - pass balanceToReturn for validation
        '<div class="col-12">' +
        '<a href="#" onclick="event.preventDefault(); event.stopPropagation(); addItemToIssueReturn(' + item.issue_detail_id + ', ' + balanceToReturn + '); return false;" ' +
        'class="btn btn-xxs mb-2 rounded-s text-uppercase font-900 shadow-s border-green-dark bg-green-light w-100">' +
        '<i class="fa fa-plus me-1"></i> Add to Return</a>' +
        '</div>' +
        
        '</div></div></div>';
    
    return ls;
}

function addItemToIssueReturn(issueDetailId, balanceToReturn) {
    console.log("Adding item to issue return:", issueDetailId, "Balance:", balanceToReturn);
    
    var qtyInput = $('#qty_return_' + issueDetailId).val();
    var qty = parseFloat(qtyInput);
    
    if (!qtyInput || isNaN(qty) || qty <= 0) {
        showError("Please enter a valid quantity to return.");
        return false;
    }
    
    if (qty > parseFloat(balanceToReturn)) {
        showError("Return quantity cannot exceed balance to return (" + balanceToReturn + ").");
        return false;
    }
    
    if (!currentIssueReturnHeader || !currentIssueReturnHeader.issue_return_uid) {
        showError("Issue return details not loaded. Please refresh the page.");
        return false;
    }
    
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddItemToIssueReturn";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueReturnUID": currentIssueReturnHeader.issue_return_uid,
            "QTY": qty,
            "IssueDetailID": issueDetailId
        }
    }).done(function(response) {
        console.log("Item added to issue return:", response);
        
        // Clear the qty input
        $('#qty_return_' + issueDetailId).val('');
        
        showSuccess("Item added to return note successfully.");
        
        // Reload data to refresh both lists
        loadIssueReturnData(currentIssueReturnId);
        
    }).fail(function(xhr, status, error) {
        console.error("Error adding item to issue return:", xhr, status, error);
        
        var msg = "Failed to add item to return note.";
        try {
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (Array.isArray(rr) && rr.length > 0) rr = rr[0];
                msg = rr.message || rr.Message || msg;
            }
        } catch (e) {}
        
        showError(msg);
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return false;
}

// Delete item from issue return
function deleteItemFromIssueReturn(issueReturnDetailId) {
    console.log("Deleting item from issue return:", issueReturnDetailId);
    
    if (!issueReturnDetailId) {
        showError("Cannot delete: missing item ID.");
        return false;
    }
    
    $('body').addClass('busy');
    
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsDeleteItemFromIssueReturn";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "IssueReturnDetailID": issueReturnDetailId
        }
    }).done(function(response) {
        console.log("Item deleted from issue return:", response);
        showSuccess("Item deleted successfully.");
        
        // Reload data to refresh both lists
        loadIssueReturnData(currentIssueReturnId);
        
    }).fail(function(xhr, status, error) {
        console.error("Error deleting item from issue return:", xhr, status, error);
        
        var msg = "Failed to delete item.";
        try {
            if (xhr && xhr.responseJSON) {
                var rr = xhr.responseJSON;
                if (Array.isArray(rr) && rr.length > 0) rr = rr[0];
                msg = rr.message || rr.Message || msg;
            }
        } catch (e) {}
        
        showError(msg);
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return false;
}
