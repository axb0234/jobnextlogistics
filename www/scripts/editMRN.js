document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("MRN page ready!");
    
    $('#MRNHeaderInfo').empty();
    $('#MRNDetailsListInEdit').empty();
    $('#POItemsInEdit').empty();
    
    // Get MRN info
    var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeaderInfo")); 
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var mrnuid = urlParams.get('mrnuid');    
    
    if (!mrnInfo || !mrnInfo.length) {
        console.error("MRN info not found");
        return;
    }
    
    console.log("Original MRN Info (possibly with duplicates):", mrnInfo.length, "items");
    
    var seenIds = new Set();
    var uniqueMrnInfo = [];
    
    mrnInfo.forEach(function(item) {
        if (!seenIds.has(item.mrn_id)) {
            seenIds.add(item.mrn_id);
            uniqueMrnInfo.push(item);
        }
    });
    
    console.log("Deduplicated MRN Info:", uniqueMrnInfo.length, "items");
    
    mrnInfo = uniqueMrnInfo;
    
    sessionStorage.setItem("MRNHeaderInfo", JSON.stringify(mrnInfo));
    
    var pouid = mrnInfo[0].po_uid;
    
    $('#MRNHeaderInfo').append(convertMRNInfoToList(mrnInfo[0]));
    
    getMRNDetails(mrnuid);
    getPOItemsForMRN(pouid, mrnuid);
});

function convertMRNInfoToList(mrnapp) {
    console.log("Converting MRN info to list:", mrnapp);
    
    // Get the actual values, not placeholders
    var vendorRefNo = mrnapp.vendor_reference_number || "";
    var deliveryVehicleNo = mrnapp.delivery_vehicle_reference || "";
    
    console.log("Using vendor ref:", vendorRefNo);
    console.log("Using delivery vehicle:", deliveryVehicleNo);
   
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + mrnapp.mrn_id + '" role="button" aria-expanded="false" aria-controls="' + mrnapp.mrn_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + mrnapp.mrn_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        ls = ls+ '<small><span class="badge bg-secondary">'+mrnapp.status+'</span></small></div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + mrnapp.mrn_date +'</small></div>';   
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + mrnapp.mrn_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Vendor Reference No:</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" value="' + vendorRefNo + '" id="vendor_ref_'+ mrnapp.mrn_id+'"></p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Delivery Vehicle No:</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" value="' + deliveryVehicleNo + '" id="delivery_veh_'+ mrnapp.mrn_id+'"></p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';                                  
        ls = ls + '<a href="#" onclick="updateMRNHeader('+ mrnapp.mrn_id +')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Update</a>';    

    return ls;    
}

function getMRNDetails(mrnuid) {
    console.log("Getting MRN details");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetMRNDetails";
    
    $.ajax({
        type: "GET",
        url: url,
        data: {"MRNUID": mrnuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Original MRN details loaded:", data.length, "items");
        
        var seenIds = new Set();
        var uniqueData = [];
        
        data.forEach(function(item) {
            var key = item.mrn_detail_id || item.po_item_id;
            if (!seenIds.has(key)) {
                seenIds.add(key);
                uniqueData.push(item);
            }
        });
        
        console.log("Deduplicated MRN details:", uniqueData.length, "items");
        
        sessionStorage.setItem("MRNDetailsListInEdit", JSON.stringify(uniqueData));
        
        $('#MRNDetailsListInEdit').empty();
        uniqueData.forEach(function(item) {
            $('#MRNDetailsListInEdit').append(convertMRNDetailsToList(item));
        });
    }).fail(function(data) {
        console.error("Failed to load MRN details:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });
    return true;
}

function getPOItemsForMRN(pouid, mrnuid) {
    console.log("Getting PO items");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetItemsInPOForMRN";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "POUID": pouid, "MRNUID": mrnuid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Original PO items loaded:", data.length, "items");
        
        var seenIds = new Set();
        var uniqueData = [];
        
        data.forEach(function(item) {
            if (!seenIds.has(item.po_item_id)) {
                seenIds.add(item.po_item_id);
                uniqueData.push(item);
            }
        });
        
        console.log("Deduplicated PO items:", uniqueData.length, "items");
        
        sessionStorage.setItem("POItemsForMRNInEdit", JSON.stringify(uniqueData));
        
        getPutAwayLocations(pouid, auth, license, function() {
            getRejectedReasons(auth, license, function() {
                renderPOItems();
            });
        });
    }).fail(function(data) {
        console.error("Failed to load PO items:", data);
        $('body').removeClass('busy');
    });
    return true;
}

function getPutAwayLocations(pouid, auth, license, callback) {
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetPutAwayLocation";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "POUID": pouid, "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Locations loaded:", data.length, "locations");
        sessionStorage.setItem("PutAwayLocationsListForEdit", JSON.stringify(data));
        if (callback) callback();
    }).fail(function(data) {
        console.error("Failed to load locations:", data);
        $('body').removeClass('busy');
    });
}

function getRejectedReasons(auth, license, callback) {
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetRejectedReason";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { "UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Reasons loaded:", data.length, "reasons");
        sessionStorage.setItem("RejectedReasonListForEdit", JSON.stringify(data));
        if (callback) callback();
    }).fail(function(data) {
        console.error("Failed to load reasons:", data);
    }).always(function() {
        $('body').removeClass('busy');
    });
}

function renderPOItems() {
    var poItemsForMRN = JSON.parse(sessionStorage.getItem("POItemsForMRNInEdit")); 
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsListForEdit"));
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonListForEdit"));
    
    if (!poItemsForMRN || !putawaylocationlist || !rejectedreasonlist) {
        console.error("Missing data for rendering PO items");
        return;
    }
    
    $('#POItemsInEdit').empty();
    
    poItemsForMRN.forEach(function(item) {
        $('#POItemsInEdit').append(convertPOItemsForMRNToList(item, putawaylocationlist, rejectedreasonlist));
    });
    
    $("#poCountlist").text(poItemsForMRN.length);
}

function updateMRNHeader(mrnid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeaderInfo"));    
    var pouid = mrnInfo[0].po_uid;
    var mrnuid = mrnInfo[0].mrn_uid;

    var vendorrefno = $("#vendor_ref_"+mrnid).val();   
    var deliveryvehicleno = $("#delivery_veh_"+mrnid).val();  
    
    console.log("Updating with values:", { 
        vendorRefNo: vendorrefno, 
        deliveryVehicleNo: deliveryvehicleno 
    });
    
    sessionStorage.setItem("VendorRefNo", vendorrefno);
    sessionStorage.setItem("DeliveryVehicleNo", deliveryvehicleno);
    
    for (var i = 0; i < mrnInfo.length; i++) {
        if (mrnInfo[i].mrn_id == mrnid) {
            mrnInfo[i].vendor_reference_number = vendorrefno;
            mrnInfo[i].delivery_vehicle_reference = deliveryvehicleno;
            break;
        }
    }
    sessionStorage.setItem("MRNHeaderInfo", JSON.stringify(mrnInfo));

    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsUpdateMRNHeader";
    
    $('body').addClass('busy');
    
    $.ajax({
        type: "POST",
        url: url,
        data: {"MRNID": mrnid,"VendorRefNo": vendorrefno,"DeliveryVehicleNo": deliveryvehicleno,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log("Update successful:", data);
        
        $("#SuccessMessage").text("MRN updated successfully!");
        var successToast = new bootstrap.Toast($("#SuccessDialog"));
        successToast.show();
        
        setTimeout(function() {
            window.location.href = "mrnlist.html";
        }, 1500);
    }).fail(function(data) {
        console.error("Update failed:", data);
        $("#ErrorMessage").text("Failed to update: " + (data.responseText || "Unknown error"));
        var errorToast = new bootstrap.Toast($("#ErrorDialog"));
        errorToast.show();
    }).always(function() {
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertMRNDetailsToList(mrnapp) {
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + mrnapp.po_item_id + '" role="button" aria-expanded="false" aria-controls="' + mrnapp.po_item_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + mrnapp.material_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        ls = ls+ '<small>'+mrnapp.OrderingUOM+'</small>';
        ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + mrnapp.material_description +'</small></div>';   
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + mrnapp.po_item_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Delivered</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.delivered_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Accepted</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.accepted_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Rejected</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.rejected_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';
        ls = ls + checkForEdit(mrnapp);
                 
    return ls;    
}

function checkForEdit(mrnapp) {
    var anchortag;
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsListForEdit"));
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonListForEdit"));  
    
    if (!putawaylocationlist || !rejectedreasonlist) {
        console.error("Missing location or reason data");
        return "";
    }
    
    if (mrnapp.rejected_qty > 0) {
        console.log("Rendering rejected item edit controls");
        anchortag = '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Notes</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" value="' + (mrnapp.rejection_notes || "") + '" id="rejected_notes_'+ mrnapp.po_item_id+'"></p></div>'+ 
                   rejectedreason(rejectedreasonlist, mrnapp) + 
                   dropdownmenu_putawaylocation(putawaylocationlist, mrnapp) +
                   '<a href="#" onclick="updateMRNDetail('+ mrnapp.mrn_detail_id +','+mrnapp.po_item_id+')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light bg-blue-dark" target="_blank">Update</a>';
    } else {
        console.log("Rendering standard item view");
        anchortag='<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Notes</p></div><div class="col-6"><p class="font-13 color-theme">' + (mrnapp.rejection_notes || "") + '</p></div>' +
                  dropdownmenu_putawaylocation(putawaylocationlist, mrnapp);
    }    
    return anchortag;
}

function rejectedreason(rejectedreasonlist, mrnapp) {
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
             '<div class="col-8"><p class="font-15 font-700 color-theme">Rejected Reason</p></div>' +
             '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="rejectedreason">' +
             '<option selected>' + (mrnapp.rejection_reason || "") + '</option>';
    
    for (var i = 0; i < rejectedreasonlist.length; i++) {
        ls = ls + '<option value="' + rejectedreasonlist[i].rejection_id + '" class="form-select form-select-sm font-13 font-500">' + 
                  rejectedreasonlist[i].rejection_reason + '</option>';
    }
    
    ls = ls + '</select>';
    return ls;
}

function dropdownmenu_putawaylocation(app, mrnapp) {
    var ls = '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
             '<div class="col-8"><p class="font-15 font-700 color-theme">Put Away Location</p></div>' +
             '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="putawayselection">' +
             '<option selected>' + (mrnapp.location_desc || "") + '</option>';
    
    for (var i = 0; i < app.length; i++) {
        ls = ls + '<option value="' + app[i].location_id + '" class="form-select form-select-sm font-13 font-500">' + 
                  app[i].location_desc + '</option>';
    }
    
    ls = ls + '</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}

function updateMRNDetail(mrndetailid, poitemid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var rejectednotes = $("#rejected_notes_" + poitemid).val() || "";   
    sessionStorage.setItem("RejectedNotes", rejectednotes);
    
    var putawayloc = $("#putawayselection").val();
    var rejectedreason = $("#rejectedreason").val();
    
    var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeaderInfo")); 
    var mrnuid = mrnInfo[0].mrn_uid;
    var pouid = mrnInfo[0].po_uid;
    
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsListForEdit"));
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonListForEdit"));
    
    if (!putawayloc || putawayloc === "" || isNaN(parseInt(putawayloc))) {
        putawayloc = putawaylocationlist && putawaylocationlist.length > 0 ? putawaylocationlist[0].location_id : "";
    }
    
    if (!rejectedreason || rejectedreason === "" || isNaN(parseInt(rejectedreason))) {
        rejectedreason = rejectedreasonlist && rejectedreasonlist.length > 0 ? rejectedreasonlist[0].rejection_id : "";
    }
    
    console.log("Updating MRN detail with:", {
        mrndetailid: mrndetailid,
        putawayloc: putawayloc,
        rejectedreason: rejectedreason,
        rejectednotes: rejectednotes
    });

    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsUpdateMRNDetail";
    
    // Show busy indicator
    $('body').addClass('busy');
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "MRNDETID": mrndetailid,
            "PutAwayLocation": putawayloc,
            "RejectedReason": rejectedreason,
            "RejectedNotes": rejectednotes,
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Update successful:", data);
        
        // Show success message
        $("#SuccessMessage").text("MRN detail updated successfully!");
        var successToast = new bootstrap.Toast($("#SuccessDialog"));
        successToast.show();
        
        // Refresh data
        getMRNDetails(mrnuid);
        getPOItemsForMRN(pouid, mrnuid);
        
        // Wait a moment before redirecting
        setTimeout(function() {
            window.location.href = "editMRN.html?mrnuid=" + mrnuid;
        }, 1500);
    }).fail(function(data) {
        console.error("Update failed:", data);
        $("#ErrorMessage").text("Failed to update: " + (data.responseText || "Unknown error"));
        var errorToast = new bootstrap.Toast($("#ErrorDialog"));
        errorToast.show();
    }).always(function() {
        // Remove busy indicator
        $('body').removeClass('busy');
    });
    
    return true;
}

function convertPOItemsForMRNToList(app, putawaylocationlist, rejectedreasonlist) {
    if (app.inMRN == 0) {
        var ls =
            '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.po_item_id + '" role="button" aria-expanded="false" aria-controls="' + app.po_item_id + '">' +
            '<div class="d-flex w-100 justify-content-between">' +
            '<h5 class="mb-1">' + app.material_code +'</h5>' +
            '<class="d-flex w-100 justify-content-end">' ;
            ls = ls+ '<small>'+app.OrderingUOM+'</small>';
            ls = ls+'</div>'+
            '<div class="d-flex w-100 justify-content-between">' +
            '<div><small>' + app.material_description +'</small></div>';   
            ls = ls + '</div></a>' + '<div class="collapse" id="app_' + app.po_item_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Ordered</p></div><div class="col-6"><p class="font-13 color-theme">' + app.QtyOrdered + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Delivered For This PO </p></div><div class="col-6"><p class="font-13 color-theme">' + app.QtyTotalDelivered + '</p></div>' +
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Delivered</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="6" placeholder="0" id="qty_delivered_'+ app.po_item_id+'" onchange="updateRejectedQty('+ app.po_item_id+')"></p></div>'+  
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Accepted</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="6" placeholder="0" id="qty_accepted_'+ app.po_item_id+'" onchange="updateRejectedQty('+ app.po_item_id+')"></p></div>'+ 
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+        
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Rejected</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="6" placeholder="0" id="qty_rejected_'+ app.po_item_id+'"></p></div>'+ 
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+        
            '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Notes</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" id="rejected_notes_'+ app.po_item_id+'"></p></div>'+ 
            dropdownmenu_putawaylocation(putawaylocationlist, app)+ 
            rejectedreason(rejectedreasonlist, app)+ 
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';                                  
            ls = ls + '<a href="#" onclick="saveMRNDetail('+ app.po_item_id +')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Save</a>';             
    }
    return ls;    
}

function updateRejectedQty(poitemid) {
    var qtyDelivered = parseFloat($("#qty_delivered_"+poitemid).val()) || 0;
    var qtyAccepted = parseFloat($("#qty_accepted_"+poitemid).val()) || 0;
    
    var qtyRejected = Math.max(0, qtyDelivered - qtyAccepted);
    
    $("#qty_rejected_"+poitemid).val(qtyRejected);
}

function saveMRNDetail(poitemid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var qtydelivered = parseFloat($("#qty_delivered_"+poitemid).val()) || 0;   
    var qtyaccepted = parseFloat($("#qty_accepted_"+poitemid).val()) || 0; 
    var qtyrejected = parseFloat($("#qty_rejected_"+poitemid).val()) || 0;
    var rejectednotes = $("#rejected_notes_"+poitemid).val() || "";   
    
    var mrn = JSON.parse(sessionStorage.getItem("MRNHeaderInfo")); 
    var mrnuid = mrn[0].mrn_uid;
    var pouid = mrn[0].po_uid;    
    
    var putawayloc = $("#putawayselection").val();
    var rejectedreason = $("#rejectedreason").val();

    // Validate inputs
    if (qtydelivered <= 0) {
        $("#ErrorMessage").text("Quantity delivered must be greater than zero.");
        var errorToast = new bootstrap.Toast($("#ErrorDialog"));
        errorToast.show();
        return false;
    }
    
    if (qtyaccepted < 0 || qtyaccepted > qtydelivered) {
        $("#ErrorMessage").text("Qty accepted should not be negative. Accepted qty should be less than or equal to delivered qty.");
        var errorToast = new bootstrap.Toast($("#ErrorDialog"));
        errorToast.show();
        return false;
    }

    qtyrejected = qtydelivered - qtyaccepted;
    $("#qty_rejected_"+poitemid).val(qtyrejected);
    
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsListForEdit"));
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonListForEdit"));
    
    if (!putawayloc || putawayloc === "" || isNaN(parseInt(putawayloc))) {
        putawayloc = putawaylocationlist && putawaylocationlist.length > 0 ? putawaylocationlist[0].location_id : "";
    }
    
    if (qtyrejected > 0 && (!rejectedreason || rejectedreason === "" || isNaN(parseInt(rejectedreason)))) {
        rejectedreason = rejectedreasonlist && rejectedreasonlist.length > 0 ? rejectedreasonlist[0].rejection_id : "";
    }
    
    console.log("Saving MRN detail with:", {
        mrnuid: mrnuid,
        poitemid: poitemid,
        qtydelivered: qtydelivered,
        qtyaccepted: qtyaccepted,
        qtyrejected: qtyrejected,
        putawayloc: putawayloc,
        rejectedreason: rejectedreason,
        rejectednotes: rejectednotes
    });
    
    $('body').addClass('busy');
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddMRNItem";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {
            "MRNUID": mrnuid,
            "POItemID": poitemid,
            "QtyDelivered": qtydelivered,
            "QtyAccepted": qtyaccepted,
            "PutAwayLocation": putawayloc,
            "RejectedReason": rejectedreason,
            "RejectionNotes": rejectednotes,
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        console.log("Save successful:", data);
        
        $("#SuccessMessage").text("MRN item saved successfully!");
        var successToast = new bootstrap.Toast($("#SuccessDialog"));
        successToast.show();
        
        getMRNDetails(mrnuid);
        getPOItemsForMRN(pouid, mrnuid);
        
        setTimeout(function() {
            window.location.href = "editMRN.html?mrnuid=" + mrnuid;
        }, 1500);
    }).fail(function(data) {
        console.error("Save failed:", data);
        $("#ErrorMessage").text("Failed to save: " + (data.responseText || "Unknown error"));
        var errorToast = new bootstrap.Toast($("#ErrorDialog"));
        errorToast.show();
    }).always(function() {
        // Remove busy indicator
        $('body').removeClass('busy');
    });
    
    return true;
}