document.addEventListener("DOMContentLoaded", function() {
    loadWarehouses();
});

function loadWarehouses() {
    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $.ajax({
        type: "GET",
        url: `https://${license.serverroot}/api/GetWarehouses`,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token 
        }
    }).done(function(data) {
        const select = document.getElementById('warehouseSelect');
        data.forEach(warehouse => {
            const option = document.createElement('option');
            option.value = warehouse.id;
            option.textContent = warehouse.name;
            select.appendChild(option);
        });
    }).fail(function(error) {
        showError("Failed to load warehouses");
    });
}

function searchWarehouse() {
    const warehouseId = document.getElementById('warehouseSelect').value;
    if (!warehouseId) {
        showError("Please select a warehouse");
        return;
    }

    var auth = JSON.parse(sessionStorage.getItem("auth"));
    var license = JSON.parse(sessionStorage.getItem("license"));
    
    $.ajax({
        type: "GET",
        url: `https://${license.serverroot}/api/GetWarehouseLocations`,
        data: { 
            "UserID": auth.UserID, 
            "Token": auth.Token,
            "WarehouseID": warehouseId
        }
    }).done(function(data) {
        renderLocationTree(data);
    }).fail(function(error) {
        showError("Failed to load warehouse locations");
    });
}

function renderLocationTree(locations) {
    const treeContainer = document.getElementById('locationTree');
    treeContainer.innerHTML = ''; // Clear existing tree

    function createNodeElement(node) {
        const div = document.createElement('div');
        div.className = 'location-node';
        
        const content = document.createElement('div');
        content.className = 'd-flex align-items-center mb-2';
        
        
        if (node.children && node.children.length) {
            const toggleBtn = document.createElement('button');
            toggleBtn.className = 'btn btn-sm btn-icon me-2';
            toggleBtn.innerHTML = '<i class="fas fa-minus"></i>';
            toggleBtn.onclick = () => toggleNode(div);
            content.appendChild(toggleBtn);
        }

        
        const label = document.createElement('span');
        label.textContent = node.name;
        content.appendChild(label);

        // Delete button
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn btn-sm btn-danger ms-auto';
        deleteBtn.innerHTML = '<i class="fas fa-times"></i>';
        deleteBtn.onclick = () => deleteNode(node.id);
        content.appendChild(deleteBtn);

        div.appendChild(content);

        // Children container
        if (node.children && node.children.length) {
            const childrenDiv = document.createElement('div');
            childrenDiv.className = 'location-children ms-4';
            node.children.forEach(child => {
                childrenDiv.appendChild(createNodeElement(child));
            });
            div.appendChild(childrenDiv);
        }

        return div;
    }

    locations.forEach(location => {
        treeContainer.appendChild(createNodeElement(location));
    });
}

function toggleNode(element) {
    const childrenContainer = element.querySelector('.location-children');
    if (childrenContainer) {
        childrenContainer.style.display = childrenContainer.style.display === 'none' ? 'block' : 'none';
        const icon = element.querySelector('.fa');
        icon.classList.toggle('fa-plus');
        icon.classList.toggle('fa-minus');
    }
}

function addRoom() {
    const warehouseId = document.getElementById('warehouseSelect').value;
    if (!warehouseId) {
        showError("Please select a warehouse first");
        return;
    }

   
}

function addShelf() {
    
}

function addLevel() {
   
}

function addRack() {
    
}

function deleteNode(nodeId) {
    if (confirm('Are you sure you want to delete this location?')) {
        var auth = JSON.parse(sessionStorage.getItem("auth"));
        var license = JSON.parse(sessionStorage.getItem("license"));
        
        $.ajax({
            type: "POST",
            url: `https://${license.serverroot}/api/DeleteWarehouseLocation`,
            data: { 
                "UserID": auth.UserID, 
                "Token": auth.Token,
                "LocationID": nodeId
            }
        }).done(function() {
            searchWarehouse(); 
        }).fail(function(error) {
            showError("Failed to delete location");
        });
    }
}

function showError(message) {
    $("#ErrorMessage").text(message);
    var toastID = new bootstrap.Toast($("#ErrorDialog"));
    toastID.show();
}