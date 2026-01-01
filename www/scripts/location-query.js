$(document).ready(function() {
    console.log("Location query page ready!");
    
    // Load auth data
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    console.log("Auth data loaded:", auth);

    // Load warehouses
    loadWarehouses();
});

function loadWarehouses() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileGetWarehouses";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token
        }
    }).done(function(data) {
        var select = $("#warehouseSelect");
        select.empty();
        select.append($('<option>', {
            value: '',
            text: 'Select Warehouse'
        }));
        
        $.each(data, function(i, item) {
            select.append($('<option>', {
                value: item.ID,
                text: item.Name
            }));
        });
    }).fail(function(error) {
        console.log("Error loading warehouses:", error);
        $("#ErrorMessage").text("Failed to load warehouses.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function onWarehouseChange() {
    var warehouseId = $("#warehouseSelect").val();
    if (!warehouseId) return;

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileGetLocations";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token,
            "WarehouseID": warehouseId
        }
    }).done(function(data) {
        var select = $("#locationSelect");
        select.empty();
        select.append($('<option>', {
            value: '',
            text: 'Select Location'
        }));
        
        $.each(data, function(i, item) {
            select.append($('<option>', {
                value: item.ID,
                text: item.Name
            }));
        });
    }).fail(function(error) {
        console.log("Error loading locations:", error);
        $("#ErrorMessage").text("Failed to load locations.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function searchLocation() {
    var warehouseId = $("#warehouseSelect").val();
    var locationId = $("#locationSelect").val();

    if (!warehouseId || !locationId) {
        $("#ErrorMessage").text("Please select both warehouse and location");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
        return;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    var url = "https://" + license.serverroot + "/api/MobileGetLocationDetails";
    
    $.ajax({
        type: "GET",
        url: url,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token,
            "WarehouseID": warehouseId,
            "LocationID": locationId
        }
    }).done(function(data) {
        displayResults(data);
    }).fail(function(error) {
        console.log("Error searching location:", error);
        $("#ErrorMessage").text("Failed to get location details.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    });
}

function displayResults(data) {
    var tbody = $("#resultsTableBody");
    tbody.empty();
    
    if (data && data.length > 0) {
        data.forEach(function(item) {
            var row = `<tr>
                <td>${item.Lot || ''}</td>
                <td>${item.Stock || '0.00'}</td>
                <td>${item.Material || ''}</td>
                <td>${item.DeliveredOn || ''}</td>
                <td>${item.ExpiryDate || ''}</td>
                <td>${item.DeliveryQty || '0.00'}</td>
                <td>${item.IssueQty || '0.00'}</td>
            </tr>`;
            tbody.append(row);
        });
        $("#resultsCard").show();
    } else {
        $("#ErrorMessage").text("No data found for this location.");
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
}