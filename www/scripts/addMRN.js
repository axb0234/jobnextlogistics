document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("addMRN page ready!");
    
    // Get URL parameters
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var mrnuid = urlParams.get('mrnuid');
    var po_uid = urlParams.get('po_uid');
    
    console.log("URL parameters - mrnuid:", mrnuid, "po_uid:", po_uid);

    $("#btnBackToMRNList").on("click", function () {
        sessionStorage.setItem("mrnListDirty", "1");
        window.location.href = "mrnlist.html?refresh=1";
    });

    $("#btnRequestMRNApproval").on("click", function () {
        requestMRNApprovalFromAddMRN();
    });

    
    try {
        var jInfo = JSON.parse(sessionStorage.getItem("JobInfo") || '[]');
        var vInfo = JSON.parse(sessionStorage.getItem("VendorInfo") || '[]');
        var poInfo = JSON.parse(sessionStorage.getItem("PurchaseOrderInfo") || '[]');   
        var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeader") || '[]'); 
        
        console.log("JobInfo:", jInfo);
        console.log("VendorInfo:", vInfo);
        console.log("POInfo:", poInfo);
        console.log("MRNInfo:", mrnInfo);
        
        if (!poInfo.length || !mrnInfo.length) {
            console.error("Missing required data in sessionStorage");
            $("#ErrorMessage").text("Missing data. Please try again from vendor selection.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
            setTimeout(function() {
                window.location.href = "mrnlist.html";
            }, 3000);
            return;
        }
        
        var pouid = poInfo[0].po_uid;
        var mrnuid = mrnInfo[0].MRNUID;

       

        
        // Fixed: Use forEach instead of map
        if (Array.isArray(jInfo)) {
            $('#JobInfoForMRN').empty();
            jInfo.forEach(function(k) {
                $('#JobInfoForMRN').append(convertJobInfoToList(k));
            });
        }

        if (Array.isArray(vInfo)) {
            $('#VendorInfoForMRN').empty();
            vInfo.forEach(function(k) {
                $('#VendorInfoForMRN').append(convertVendorInfoToList(k));
            });
        }
        
        if (Array.isArray(poInfo)) {
            $('#POInfoForMRN').empty();
            poInfo.forEach(function(key) {
                $('#POInfoForMRN').append(convertPOInfoToList(key));
            });
        }
        
        if (Array.isArray(mrnInfo)) {
            $('#MRNInfo').empty();
            mrnInfo.forEach(function(key) {
                $('#MRNInfo').append(convertMRNInfoToList(key));
            });
        }
        getMRNDetails(mrnuid);
        
        setTimeout(function() {
            try {
                var mrnDetails = JSON.parse(sessionStorage.getItem("MRNDetailsList") || '[]'); 
                console.log("MRN Details:", mrnDetails);
                
                mrnDetails.map(function(key, v) {
                    $('#MRNDetailsList').append(convertMRNDetailsToList(key));
                });
                
                getPOItemsForMRN(pouid, mrnuid);  
                
                setTimeout(function() {
                    try {
                        var poItemsForMRN = JSON.parse(sessionStorage.getItem("POItemsForMRN") || '[]'); 
                        var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsList") || '[]');
                        var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonList") || '[]');

                        console.log("PO Items for MRN:", poItemsForMRN);
                        console.log("Put Away Locations:", putawaylocationlist);
                        console.log("Rejected Reasons:", rejectedreasonlist);
                        
                        $('#POItems').empty();
                        poItemsForMRN.map(function(key, v) {
                            $('#POItems').append(convertPOItemsForMRNToList(key, putawaylocationlist, rejectedreasonlist));
                        });
                        
                        // Update count if the variable exists
                        if (typeof poListForVendor !== 'undefined' && poListForVendor) {
                            $("#poCountlist").text(poListForVendor.length);
                        }
                    } catch (err) {
                        console.error("Error processing PO items:", err);
                    }
                }, 1000);
            } catch (err) {
                console.error("Error processing MRN details:", err);
            }
        }, 1000);
        
        $(document).on('input', 'input[id^="qty_delivered_"]', function() {
            var poitemid = this.id.replace('qty_delivered_', '');
            var qtydelivered = parseFloat($(this).val()) || 0;
            
            var poItemsForMRN = JSON.parse(sessionStorage.getItem("POItemsForMRN") || '[]');
            var currentItem = poItemsForMRN.find(item => item.po_item_id == poitemid);
            
            $("#qty-warning-"+poitemid).remove();
            
            if (currentItem && qtydelivered > parseFloat(currentItem.QtyOrdered)) {
                var balance = parseFloat(currentItem.QtyOrdered) - qtydelivered;
                
                var warningHtml = `
                    <div id="qty-warning-${poitemid}" class="alert alert-warning mt-2 mb-2">
                        <p class="mb-0">Do you want to receive more than the Ordered Qty? The Balance remaining is: ${balance}</p>
                    </div>
                `;
                $(warningHtml).insertAfter($(this).closest('.divider'));
            }
            
            updateRejectedQty(poitemid);
        });
        
        $(document).on('input', 'input[id^="qty_accepted_"]', function() {
            var poitemid = this.id.replace('qty_accepted_', '');
            updateRejectedQty(poitemid);
        });
    } catch (err) {
        console.error("Error in document ready:", err);
        $("#ErrorMessage").text("An error occurred: " + err.message);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
});

function showError(msg) {
    $("#ErrorMessage").text(msg || "Unknown Error.");
    var toast = new bootstrap.Toast($("#ErrorDialog"));
    toast.show();
}

function showSuccess(msg) {
    $("#SuccessMessage").text(msg || "Done.");
    var toast = new bootstrap.Toast($("#SuccessDialog"));
    toast.show();
}

function renderPOItemsForMRN(poItems) {
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsList") || "[]");
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonList") || "[]");

    $("#POItems").empty();

    var rendered = 0;
    (poItems || []).forEach(function (k) {
        var html = convertPOItemsForMRNToList(k, putawaylocationlist, rejectedreasonlist);
        if (html) {
            $("#POItems").append(html);
            rendered++;
        }
    });

    if (rendered === 0) {
        $("#POItems").html(
            '<div class="card card-style"><div class="content mb-0">' +
            '<p class="mb-0 font-13 opacity-70"><i class="fa fa-circle-check me-2 color-green-dark"></i>' +
            'All items are already received into this MRN.</p>' +
            '</div></div>'
        );
    }
}



// Delegated handler (works even if jQuery Mobile re-renders/enhances DOM)
$(document).off("click.receiveBalance", "#btnReceiveBalance")
  .on("click.receiveBalance", "#btnReceiveBalance", function (e) {
    e.preventDefault();

    // Resolve context at click time (more reliable than closure vars)
    var poInfo = JSON.parse(sessionStorage.getItem("PurchaseOrderInfo") || "[]");
    var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeader") || "[]");

    var pouid = poInfo && poInfo[0] ? poInfo[0].po_uid : null;
    var mrnuid = mrnInfo && mrnInfo[0] ? mrnInfo[0].MRNUID : null;

    console.log("Receive Balance clicked:", { pouid: pouid, mrnuid: mrnuid });

    receivePOBalance(pouid, mrnuid);
});


function convertMRNDetailsToList(mrnapp)
{
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + mrnapp.mrn_detail_id + '" role="button" aria-expanded="false" aria-controls="' + mrnapp.mrn_detail_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + mrnapp.material_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        ls = ls+ '<small>'+mrnapp.OrderingUOM+'</small>';
        ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + mrnapp.material_description +'</small></div>';   
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + mrnapp.mrn_detail_id + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Delivered</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.delivered_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Accepted</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.accepted_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Rejected</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.rejected_qty + '</p></div>' +
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Notes</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.rejection_notes + '</p></div>' +       
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Reason</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.rejection_reason + '</p></div>' +        
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-6"><p class="font-15 font-700 color-theme">PutAway Location</p></div><div class="col-6"><p class="font-13 color-theme">' + mrnapp.location_desc + '</p></div>' +        
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';             
    return ls;    
}
function getMRNDetails(mrnuid, onDone)
{
    console.log("Add MRN fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetMRNDetails";

    $.ajax({
        type: "GET",
        url: url,
        data: {"MRNUID": mrnuid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        sessionStorage.setItem("MRNDetailsList", JSON.stringify(data));

        if (typeof onDone === "function") {
            onDone(data);
        }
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


function getPOItemsForMRN(pouid, mrnuid) {
    console.log("getPOItemsForMRN called with pouid:", pouid, "mrnuid:", mrnuid);
    
    if (!pouid || !mrnuid) {
        console.error("Missing pouid or mrnuid");
        return false;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsGetItemsInPOForMRN";
    // now we will authenticate the user --
    $.ajax({
        type: "GET",
        url: url,
        data: { "POUID": pouid,"MRNUID": mrnuid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        //alert("got po items");
        console.log(data);
        sessionStorage.setItem("POItemsForMRN", JSON.stringify(data));
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetPutAwayLocation";
        // now we will authenticate the user --MobileProjectsGetPutAwayLocation
        $.ajax({
            type: "GET",
            url: url,
            data: { "POUID": pouid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            // process response
            //alert("got po items");
            console.log(data);
            sessionStorage.setItem("PutAwayLocationsList", JSON.stringify(data));
            var url = "https://" + license.serverroot + "/api/MobileProjectsGetRejectedReason";
            // now we will authenticate the user --
            $.ajax({
                type: "GET",
                url: url,
                data: { "UserID": auth.UserID, "Token": auth.Token }
            }).done(function(data) {
                // process response
                //alert("got po items");
                console.log(data);
                sessionStorage.setItem("RejectedReasonList", JSON.stringify(data));
            }).fail(function(data) {
                console.log(data);
                $("#ErrorMessage").text("Unknown Error.");
                var toastID = new bootstrap.Toast($("#ErrorDialog"));
                toastID.show();
            }).always(function() {
                // turn off the spinner
                $('body').removeClass('busy');
            });

        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();
        }).always(function() {
            // turn off the spinner
            $('body').removeClass('busy');
        });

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

function renderMRNDetailsList(mrnDetails) {
    $("#MRNDetailsList").empty();
    (mrnDetails || []).forEach(function (k) {
        $("#MRNDetailsList").append(convertMRNDetailsToList(k));
    });
}


function receivePOBalance(pouid, mrnuid) {
    if (!pouid || !mrnuid) {
        showError("Missing PO/MRN context. Please reopen the MRN.");
        return false;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsReceivePOBalance";

    $('body').addClass('busy');

    // prevent double-tap
    $("#btnReceiveBalance").prop("disabled", true).addClass("disabled");

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "POUID": pouid,
            "MRNUID": mrnuid,
            "UserID": auth.UserID,
            "Token": auth.Token
        }
    }).done(function (data) {
        // store + render PO items (now includes inMRN=1 status rows, see next section)
        sessionStorage.setItem("POItemsForMRN", JSON.stringify(data));
        renderPOItemsForMRN(data);

        // refresh MRN details list so the “MRN items” section is also accurate
        getMRNDetails(mrnuid, function (mrnDetails) {
            renderMRNDetailsList(mrnDetails);
        });

        showSuccess("PO balance received into this MRN.");
    }).fail(function (xhr) {
        console.log(xhr);
        showError("Unable to receive PO balance. Please verify PO/MRN and try again.");

        // re-enable on failure
        $("#btnReceiveBalance").prop("disabled", false).removeClass("disabled");
    }).always(function () {
        $('body').removeClass('busy');
    });

    return true;
}





function convertMRNInfoToList(mrnapp)
{
    var vendorrefno = sessionStorage.getItem("VendorRefNo");   
    var deliveryvehicleno = sessionStorage.getItem("DeliveryVehicleNo");      
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + mrnapp.MRNID + '" role="button" aria-expanded="false" aria-controls="' + mrnapp.MRNID + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + mrnapp.MRNCode +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(mrnapp.ApprovedOn=="")
            ls = ls+ '<small><span class="badge bg-secondary">Created</span></small>';
        else 
            ls = ls+ '<small><span class = "badge bg-success"">Approved</span></small>';   
            ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + mrnapp.MRNDate +'</small></div>';   
        ls = ls + '</div></a>' + '<div class="collapse" id="app_' + mrnapp.MRNID + '"><div class="card card-style"><div class="content"><div class="row mb-0">' + 
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Vendor Reference No:</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" placeholder = "'+vendorrefno+'" id="vendor_ref_'+ mrnapp.MRNID+'"></p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' + 
        '<div class="col-6"><p class="font-15 font-700 color-theme">Delivery Vehicle No:</p></div><div class="col-6"><p class="font-15 font-700 color-theme"><input type="name" size="15" placeholder = "'+deliveryvehicleno+'" id="delivery_veh_'+ mrnapp.MRNID+'"></p></div>'+
        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>';                                  
        ls = ls + '<a href="#" onclick="updateMRNHeader('+ mrnapp.MRNID +')" class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-light  bg-blue-dark" target="_blank">Update</a>';    

    return  ls;    
}
function updateMRNHeader(mrnid)
{
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var poInfo = JSON.parse(sessionStorage.getItem("PurchaseOrderInfo"));   
    var mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeader"));    
    var pouid = poInfo[0].po_uid;
    var mrnuid = mrnInfo[0].MRNUID;

    var vendorrefno = $("#vendor_ref_"+mrnid).val();   
    var deliveryvehicleno = $("#delivery_veh_"+mrnid).val();  
    sessionStorage.setItem("VendorRefNo",vendorrefno);
    sessionStorage.setItem("DeliveryVehicleNo",deliveryvehicleno);

    var license = JSON.parse(sessionStorage.getItem("license"));
    var url = "https://" + license.serverroot + "/api/MobileProjectsUpdateMRNHeader";
    // now we will authenticate the user
    $.ajax({
        type: "POST",
        url: url,
        data: {"MRNID": mrnid,"VendorRefNo": vendorrefno,"DeliveryVehicleNo": deliveryvehicleno,"UserID": auth.UserID, "Token": auth.Token }

    }).done(function(data) {
           //alert("success");
        console.log(data);
        getMRNDetails(mrnuid);
        getPOItemsForMRN(pouid, mrnuid);
        window.location.href = "addMRN.html?mrnuid="+mrnuid; 
    }).fail(function(data) {
        console.log(data);
        //alert("fail");
        $("#ErrorMessage").text("Unknown Error.");
        var toastID1 = new bootstrap.Toast($("#ErrorDialog"));
        toastID1.show();
    }).always(function() {
        // turn off the spinner
        $('body').removeClass('busy');
    });
    return true;
}

function convertPOItemsForMRNToList(app, putawaylocationlist, rejectedreasonlist) {
    if (!app) return "";

    var inMRN = parseInt(app.inMRN || "0", 10) === 1;

    var ordered = parseFloat(app.QtyOrdered || "0") || 0;
    var recvdApproved = parseFloat(app.QtyRecvdAndApproved || "0") || 0;
    var acceptedApproved = parseFloat(app.QtyAcceptedAndApproved || "0") || 0;

    var deliveredNA = parseFloat(app.QtyDeliveredNotApproved || "0") || 0;
    var acceptedNA = parseFloat(app.QtyAcceptedNotApproved || "0") || 0;
    var rejectedNA = Math.max(0, deliveredNA - acceptedNA);

    var balance = parseFloat(app.BalanceAvailable || "0") || 0;

    var uom = app.StockingUOM || app.OrderingUOM || "";
    var statusBadge = inMRN
        ? '<span class="badge bg-success">In MRN</span>'
        : '<span class="badge bg-secondary">Pending</span>';

    var collapseId = "app_" + app.po_item_id;

    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" ' +
        'data-bs-toggle="collapse" href="#' + collapseId + '" role="button" aria-expanded="false" aria-controls="' + collapseId + '">' +
            '<div class="d-flex w-100 justify-content-between align-items-start">' +
                '<div>' +
                    '<h5 class="mb-1">' + (app.material_code || "") + '</h5>' +
                    '<div><small>' + (app.material_description || "") + '</small></div>' +
                '</div>' +
                '<div class="text-end">' +
                    statusBadge +
                    '<div class="mt-1"><small>' + uom + '</small></div>' +
                '</div>' +
            '</div>' +
        '</a>' +

        '<div class="collapse" id="' + collapseId + '">' +
            '<div class="card card-style">' +
                '<div class="content">' +
                    '<div class="row mb-0">' +
                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Ordered</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + ordered + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Received (Approved)</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + recvdApproved + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Accepted (Approved)</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + acceptedApproved + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">In this MRN (Delivered)</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + deliveredNA + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">In this MRN (Accepted)</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + acceptedNA + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">In this MRN (Rejected)</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + rejectedNA + '</p></div>' +

                        '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
                        '<div class="col-6"><p class="font-15 font-700 color-theme">Balance Available</p></div>' +
                        '<div class="col-6"><p class="font-13 color-theme">' + balance + '</p></div>';

    // If pending, show your existing editable controls (same IDs/calls you already use)
    if (!inMRN) {
        ls +=
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Delivered</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme"><input type="number" class="form-control" id="qty_del_' + app.po_item_id + '" value="0"></p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Accepted</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme"><input type="number" class="form-control" id="qty_acc_' + app.po_item_id + '" value="0"></p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">Qty Rejected</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme"><input type="number" class="form-control" id="qty_rej_' + app.po_item_id + '" value="0" readonly></p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">PutAway Location</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme">' +
                '<select class="form-select" id="putaway_' + app.po_item_id + '">' +
                    (putawaylocationlist || []).map(function (p) {
                        return '<option value="' + p.location_id + '">' + p.location_desc + '</option>';
                    }).join('') +
                '</select>' +
            '</p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Reason</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme">' +
                '<select class="form-select" id="rej_reason_' + app.po_item_id + '">' +
                    (rejectedreasonlist || []).map(function (r) {
                        return '<option value="' + r.reason_id + '">' + r.reason_desc + '</option>';
                    }).join('') +
                '</select>' +
            '</p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-6"><p class="font-15 font-700 color-theme">Rejected Notes</p></div>' +
            '<div class="col-6"><p class="font-13 color-theme"><input type="text" class="form-control" id="rej_notes_' + app.po_item_id + '" value=""></p></div>' +

            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<a href="#" onclick="return saveMRNItem(\'' + app.po_item_id + '\');" ' +
            'class="btn btn-xxs mb-1 rounded-s text-uppercase font-900 shadow-s border-blue-light bg-blue-dark" target="_blank">Save</a>';
    } else {
        // If already in MRN, show a subtle hint
        ls +=
            '<div class="divider divider-margins w-100 mt-2 mb-2"></div>' +
            '<div class="col-12"><p class="font-12 opacity-70 mb-0">' +
            '<i class="fa fa-circle-check me-2 color-green-dark"></i>Item already added to this MRN.</p></div>';
    }

    ls +=
                    '</div>' + // row
                '</div>' +     // content
            '</div>' +         // card
        '</div>';              // collapse

    return ls;
}



function updateRejectedQty(poitemid) {
    var qtyDelivered = parseFloat($("#qty_delivered_"+poitemid).val()) || 0;
    var qtyAccepted = parseFloat($("#qty_accepted_"+poitemid).val()) || 0;
    
    // Calculate difference
    var qtyRejected = qtyDelivered - qtyAccepted;
    
    // Only update if it's a positive number
    if (qtyRejected >= 0) {
        $("#qty_rejected_"+poitemid).val(qtyRejected);
    }
}
function rejectedreason(rejectedreasonlist)
{
    var ls= '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Rejected Reason</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="rejectedreason"><option selected></option>'
        for (var i=0; i<rejectedreasonlist.length;i++)
            ls = ls+'<option value='+ rejectedreasonlist[i].rejection_id +' class="form-select form-select-sm font-13 font-500">'+rejectedreasonlist[i].rejection_reason+'</option>';  
    ls = ls + '</select>'  ;
    return ls;
}
function dropdownmenu_putawaylocation(app)
{
    var ls= '<div class="divider divider-margins w-100 mt-2 mb-2"></div>'+
        '<div class="col-8"><p class="font-15 font-700 color-theme">Put Away Location</p></div>'+
        '<select class="form-select form-select-sm font-15 font-700" aria-label="font-15 font-700" id="putawayselection"><option selected></option>'
        for (var i=0; i<app.length;i++)
            ls = ls+'<option value='+ app[i].location_id +' class="form-select form-select-sm font-13 font-500">'+app[i].location_desc+'</option>'; 
    ls = ls+'</select><div class="divider divider-margins w-100 mt-2 mb-2"></div>';
    return ls;
}
function saveMRNDetail(poitemid) {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    var qtydelivered = parseFloat($("#qty_delivered_"+poitemid).val()) || 0;   
    var qtyaccepted = parseFloat($("#qty_accepted_"+poitemid).val()) || 0;  
    var qtyrejected = parseFloat($("#qty_rejected_"+poitemid).val()) || 0;    
    var rejectednotes = $("#rejected_notes_"+poitemid).val();   
    var mrn = JSON.parse(sessionStorage.getItem("MRNHeader")); 
    var poInfo = JSON.parse(sessionStorage.getItem("PurchaseOrderInfo"));    
    var mrnuid = mrn[0].MRNUID;
    var pouid = poInfo[0].po_uid;    
    var putawayloc = $("#putawayselection").val();
    var rejectedreason = $("#rejectedreason").val();
    
    // Regular validation first
    if (qtydelivered <= 0) {
        $("#ErrorMessage").text("Quantity delivered must be greater than zero.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return false;
    }
    
    if (qtyaccepted < 0 || qtyaccepted > qtydelivered) {
        $("#ErrorMessage").text("Quantity accepted must be between 0 and delivery quantity.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }
    
    if (qtyrejected < 0 || qtyrejected > qtydelivered) {
        $("#ErrorMessage").text("Quantity rejected must be between 0 and delivery quantity.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }
    
    if ((qtyaccepted + qtyrejected) != qtydelivered) {
        $("#ErrorMessage").text("Accepted quantity + rejected quantity must equal delivered quantity.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        $('body').removeClass('busy');
        return false;
    }
    
    var poItemsForMRN = JSON.parse(sessionStorage.getItem("POItemsForMRN"));
    var currentItem = poItemsForMRN.find(item => item.po_item_id == poitemid);
    
    if (currentItem && qtydelivered > parseFloat(currentItem.QtyOrdered)) {
        var balance = parseFloat(currentItem.QtyOrdered) - qtydelivered;
        
        $("#QuantityWarningMessage").text(`You're about to receive ${qtydelivered} units, which is more than the ordered quantity (${currentItem.QtyOrdered}). The Balance remaining is: ${balance}. Do you want to continue?`);
        
        $("#confirmQuantityButton").off('click').on('click', function() {
            var warningModal = bootstrap.Modal.getInstance(document.getElementById('QuantityWarningModal'));
            warningModal.hide();
            
            proceedWithSave(poitemid, mrnuid, pouid, qtydelivered, qtyaccepted, qtyrejected, rejectednotes, putawayloc, rejectedreason, auth, license);
        });
        
        var warningModal = new bootstrap.Modal(document.getElementById('QuantityWarningModal'));
        warningModal.show();
        
        return false; 
    }
    
    proceedWithSave(poitemid, mrnuid, pouid, qtydelivered, qtyaccepted, qtyrejected, rejectednotes, putawayloc, rejectedreason, auth, license);
    return true;
}

function proceedWithSave(poitemid, mrnuid, pouid, qtydelivered, qtyaccepted, qtyrejected, rejectednotes, putawayloc, rejectedreason, auth, license) {
    $('body').addClass('busy');
    
    var url = "https://" + license.serverroot + "/api/MobileProjectsAddMRNItem";
    
    $.ajax({
        type: "POST",
        url: url,
        data: {"MRNUID": mrnuid,"POItemID": poitemid,"QtyDelivered": qtydelivered,"QtyAccepted": qtyaccepted,"QtyRejected": qtyrejected,"RejectionNotes":rejectednotes,"PutAwayLocation":putawayloc,"RejectedReason":rejectedreason,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        console.log(data);
        getMRNDetails(mrnuid);
        getPOItemsForMRN(pouid, mrnuid);
        window.location.href = "addMRN.html?mrnuid="+mrnuid; 
    }).fail(function(data) {
        console.log(data);
        $("#ErrorMessage").text("Unknown Error.");
        var toastID1 = new bootstrap.Toast($("#ErrorDialog"));
        toastID1.show();
    }).always(function() {
        // turn off the spinner
        $('body').removeClass('busy');
    });
}

function convertPOInfoToList(app) 
{
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.po_id + '" role="button" aria-expanded="false" aria-controls="' + app.po_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.po_code +'</h5>' +
        '<class="d-flex w-100 justify-content-end">' ;
        if(app.Status=="Approved")
            ls = ls+ '<small><span class="badge bg-success">'+app.Status+'</span></small>';
        else if(app.Status=="Cancelled")
            ls = ls+ '<small><span class="badge bg-danger">'+app.Status+'</span></small>';
        else if(app.Status=="Created")
            ls = ls+ '<small><span class = "badge bg-secondary"">'+app.Status+'</span></small>';      
        else if(app.Status=="Filled")
            ls = ls+ '<small><span class = "badge bg-primary"">'+app.Status+'</span></small>'; 
        else if(app.Status=="Partly Filled")
            ls = ls+ '<small><span class = "badge bg-info"">'+app.Status+'</span></small>';   
            ls = ls+'</div>'+
        '<div class="d-flex w-100 justify-content-between">' +
        '<div><small>' + app.po_date +'</small></div>'+        
        '<div><small><span class="d-flex w-100 justify-content-end">'+ formatCurrency(app.order_gross_amount,app.po_currency) + '</span></small></div>';
    return  ls;
}
function convertJobInfoToList(japp)
{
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
    } else {
        ls = ls + '<span class="badge bg-danger">Inactive</span>';
    }
    return ls;

}

function convertVendorInfoToList(app)
{
    var ls =
        '<a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#app_' + app.vendor_id + '" role="button" aria-expanded="false" aria-controls="' + app.vendor_id + '">' +
        '<div class="d-flex w-100 justify-content-between">' +
        '<h5 class="mb-1">' + app.vendor_code +' - '+ app.vendor_description + '</h5>' +
        '</div>' +
        '<p class="mb-1">' + app.company_code + '</p>' +
        '<div class="d-flex w-100 justify-content-between"><small>' + app.company_desc + '</small>';
        ls = ls + '<span><small>'+app.company_region+'</small></span>';
    return ls;

}
function getPOListForVendor(jobuid,vendoruid) 
{

    console.log("Jobs fired");
    $('body').addClass('busy');

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    //$("#username").attr("data-username", auth.DisplayName);

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetPOListForVendor";
    // now we will authenticate the user
    $.ajax({
        type: "GET",
        url: url,
        data: { "JobUID": jobuid,"VendorUID": vendoruid,"UserID": auth.UserID, "Token": auth.Token }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("POListForVendor", JSON.stringify(data));
        var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobInfo";
        // now we will authenticate the user
        $.ajax({
            type: "GET",
            url: url,
            data: { "JobUID": jobuid,"UserID": auth.UserID, "Token": auth.Token }
        }).done(function(data) {
            sessionStorage.setItem("JobInfo", JSON.stringify(data));
            var url = "https://" + license.serverroot + "/api/MobileProjectsGetVendorInfo";
            // now we will authenticate the user
            $.ajax({
                type: "GET",
                url: url,
                data: { "VendorUID": vendoruid,"UserID": auth.UserID, "Token": auth.Token }
            }).done(function(data) {
                // process response
                sessionStorage.setItem("VendorInfo", JSON.stringify(data));
                window.location.href = "polistForVendor.html";
            }).fail(function(data) {
                console.log(data);
                $("#ErrorMessage").text("Unknown Error.");
                var toastID = new bootstrap.Toast($("#ErrorDialog"));
                toastID.show();

            }).always(function() {
                // turn off the spinner
                $('body').removeClass('busy');
            });

        }).fail(function(data) {
            console.log(data);
            $("#ErrorMessage").text("Unknown Error.");
            var toastID = new bootstrap.Toast($("#ErrorDialog"));
            toastID.show();

        }).always(function() {
            // turn off the spinner
            $('body').removeClass('busy');
        });
        window.location.href = "polistForVendor.html";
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
                entry.toURL(), // You can also use a Cordova-style file uri: cdvfile://localhost/persistent/Downloads/starwars.pdf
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

function searchPOItem()
{
    var value = $("#searchPOItem").val().toLowerCase();
    var putawaylocationlist = JSON.parse(sessionStorage.getItem("PutAwayLocationsList"));
    var rejectedreasonlist = JSON.parse(sessionStorage.getItem("RejectedReasonList"));

    $("#POItems").empty();
    var aList = JSON.parse(sessionStorage.getItem("POItemsForMRN") || "[]");

    aList.map(
        function(k, v) {
            if (k.material_code.toLowerCase().indexOf(value) > -1 ||
                k.material_description.toLowerCase().indexOf(value) > -1)
                    $('#POItems').append(convertPOItemsForMRNToList(k,putawaylocationlist,rejectedreasonlist));
        }
    );

}

// --- Next-step buttons (delegate binding so it works with jQuery Mobile) ---
$(document).off("click", "#btnBackToMRNList").on("click", "#btnBackToMRNList", function (e) {
    e.preventDefault();
    e.stopPropagation();

    // Force MRN list to refresh when it opens
    sessionStorage.setItem("mrnlist_refresh", "1");
    window.location.href = "mrnlist.html?refresh=1";
});

$(document).off("click", "#btnRequestMRNApproval").on("click", "#btnRequestMRNApproval", function (e) {
    e.preventDefault();
    e.stopPropagation();

    requestMRNApprovalFromAddMRN();
});


function requestMRNApprovalFromAddMRN() {
  const auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
  const license = JSON.parse(sessionStorage.getItem("license") || "{}");
  const mrnInfo = JSON.parse(sessionStorage.getItem("MRNHeader") || "[]");

  if (!mrnInfo.length) {
    $("#ErrorMessage").text("MRN header not found. Please go back and open the MRN again.");
    new bootstrap.Toast($("#ErrorDialog")).show();
    return;
  }

  const mrnId = mrnInfo[0].MRNID;
  const mrnCode = mrnInfo[0].MRNCode;

  if (!mrnId || !mrnCode) {
    $("#ErrorMessage").text("MRN details missing (MRNID/MRNCode).");
    new bootstrap.Toast($("#ErrorDialog")).show();
    return;
  }

  $("body").addClass("busy");

  $.ajax({
    type: "POST",
    url: "https://" + license.serverroot + "/api/MobileProjectsCreateMRNApprovalRequest",
    data: {
      Code: mrnCode,
      MRNID: mrnId,
      UserID: auth.UserID,
      Token: auth.Token
    }
  }).done(function () {
    sessionStorage.setItem("mrnListDirty", "1");
    window.location.href = "mrnlist.html?refresh=1";
  }).fail(function (jqXHR) {
    console.log(jqXHR);
    $("#ErrorMessage").text("Failed to request approval. Please try again.");
    new bootstrap.Toast($("#ErrorDialog")).show();
  }).always(function () {
    $("body").removeClass("busy");
  });
}
