$(document).ready(function() {
    // Get authentication and license from session
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const license = JSON.parse(sessionStorage.getItem("license"));
    
    // Store selected values
    let selectedValues = {
        region: [],
        businessUnit: [],
        job: '',
        location: '',
        group: [],
        subGroup: '',
        subSubGroup: '',
        materials: ['NULL']
    };
    
    // Store all jobs for filtering
    let allJobs = [];
    
    // Initialize the page
    initializeStockReport();
    setupEventHandlers();
    
    function initializeStockReport() {
        // Load initial data for dropdowns
        loadRegions();
        loadBusinessUnits();
        loadJobs();
        loadLocations();
        loadGroups();
        loadMaterials();
    }
    
    function setupEventHandlers() {
        // Filter job input handler
        $('#filterJob').on('input', function() {
            const filterText = $(this).val().toLowerCase();
            filterJobs(filterText);
        });
        
        // Job selection change handler
        $('#jobSelect').on('change', function() {
            selectedValues.job = $(this).val();
            // Load related data based on job selection
            if (selectedValues.job) {
                loadLocationsForJob(selectedValues.job);
            }
        });
        
        // Location selection change handler
        $('#locationSelect').on('change', function() {
            selectedValues.location = $(this).val();
        });
        
        // SubGroup selection change handler
        $('#subGroupSelect').on('change', function() {
            selectedValues.subGroup = $(this).val();
            if (selectedValues.subGroup) {
                loadSubSubGroups(selectedValues.subGroup);
            }
        });
        
        // SubSubGroup selection change handler
        $('#subSubGroupSelect').on('change', function() {
            selectedValues.subSubGroup = $(this).val();
        });
        
        // Material filter input handler
        $('#materialFilter').on('input', function() {
            const filterText = $(this).val().toLowerCase();
            filterMaterials(filterText);
        });
        
        // Handle NULL checkbox
        $('#materialNullCheckbox').on('change', function() {
            if ($(this).is(':checked')) {
                if (!selectedValues.materials.includes('NULL')) {
                    selectedValues.materials.push('NULL');
                }
            } else {
                selectedValues.materials = selectedValues.materials.filter(m => m !== 'NULL');
            }
        });
        
        // Close dropdowns when clicking outside
        $(document).on('click', function(e) {
            if (!$(e.target).closest('.multi-select-wrapper').length) {
                $('.multi-select-dropdown').removeClass('show');
            }
        });
    }
    
    // API Functions
    function loadRegions() {
        // Web version API endpoint: /api/SCMGetRegions
        const url = `https://${license.serverroot}/api/SCMGetRegions`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            },
            beforeSend: function() {
                $('#regionDropdown').html('<div class="loading-indicator">Loading regions...</div>');
            }
        }).done(function(data) {
            populateMultiSelect('region', data);
        }).fail(function(error) {
            console.error("Failed to load regions:", error);
            // Load sample data on failure
            const sampleRegions = [
                {RegionID: 'REG001', RegionName: 'North Region'},
                {RegionID: 'REG002', RegionName: 'South Region'},
                {RegionID: 'REG003', RegionName: 'East Region'},
                {RegionID: 'REG004', RegionName: 'West Region'}
            ];
            populateMultiSelect('region', sampleRegions);
        });
    }
    
    function loadBusinessUnits() {
        // Web version API endpoint: /api/SCMGetBusinessUnits
        const url = `https://${license.serverroot}/api/SCMGetBusinessUnits`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            },
            beforeSend: function() {
                $('#businessUnitDropdown').html('<div class="loading-indicator">Loading business units...</div>');
            }
        }).done(function(data) {
            populateMultiSelect('businessUnit', data);
        }).fail(function(error) {
            console.error("Failed to load business units:", error);
            // Load sample data on failure
            const sampleUnits = [
                {BusinessUnitID: 'BU001', BusinessUnitName: 'Construction'},
                {BusinessUnitID: 'BU002', BusinessUnitName: 'Infrastructure'},
                {BusinessUnitID: 'BU003', BusinessUnitName: 'Real Estate'},
                {BusinessUnitID: 'BU004', BusinessUnitName: 'Engineering'}
            ];
            populateMultiSelect('businessUnit', sampleUnits);
        });
    }
    
    function loadJobs() {
        // Web version API endpoint: /api/SCMGetJobs
        const url = `https://${license.serverroot}/api/SCMGetJobs`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            },
            beforeSend: function() {
                $('#jobSelect').html('<option value="">Loading jobs...</option>');
            }
        }).done(function(data) {
            allJobs = data;
            displayJobs(data);
        }).fail(function(error) {
            console.error("Failed to load jobs:", error);
            // Load sample data on failure
            const sampleJobs = [
                {JobID: 'OMNISVC-C113', JobName: 'Hotel Blue Ridge'},
                {JobID: 'OMNISVC-C114', JobName: 'Saoner Bypass K S Construction'},
                {JobID: 'OMNISVC-C115', JobName: 'Delta Construction West Zone'},
                {JobID: 'OMNISVC-C116', JobName: 'Water Supply Scheme at Saikheda'},
                {JobID: 'OMNISVC-C117', JobName: 'Bridge Construction Project'},
                {JobID: 'OMNISVC-C118', JobName: 'Highway Expansion Phase 2'}
            ];
            allJobs = sampleJobs;
            displayJobs(sampleJobs);
        });
    }
    
    function displayJobs(jobs) {
        let options = '<option value="">Select Job</option>';
        
        jobs.forEach(function(job) {
            options += `<option value="${job.JobID}" data-job-name="${job.JobName}">${job.JobID} - ${job.JobName}</option>`;
        });
        
        $('#jobSelect').html(options);
    }
    
    function loadLocations() {
        // Web version API endpoint: /api/SCMGetLocations
        const url = `https://${license.serverroot}/api/SCMGetLocations`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            },
            beforeSend: function() {
                $('#locationSelect').html('<option value="">Loading locations...</option>');
            }
        }).done(function(data) {
            let options = '<option value="">Select Location</option>';
            
            data.forEach(function(location) {
                options += `<option value="${location.LocationID}">${location.LocationName}</option>`;
            });
            
            $('#locationSelect').html(options);
        }).fail(function(error) {
            console.error("Failed to load locations:", error);
            // Load sample data on failure
            const sampleLocations = [
                {LocationID: 'LOC001', LocationName: 'Main Warehouse'},
                {LocationID: 'LOC002', LocationName: 'Site Storage Area A'},
                {LocationID: 'LOC003', LocationName: 'Site Storage Area B'},
                {LocationID: 'LOC004', LocationName: 'Central Store'},
                {LocationID: 'LOC005', LocationName: 'Temporary Storage'}
            ];
            
            let options = '<option value="">Select Location</option>';
            sampleLocations.forEach(function(location) {
                options += `<option value="${location.LocationID}">${location.LocationName}</option>`;
            });
            $('#locationSelect').html(options);
        });
    }
    
    function loadLocationsForJob(jobId) {
        // Web version API endpoint: /api/SCMGetJobLocations
        const url = `https://${license.serverroot}/api/SCMGetJobLocations`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "JobID": jobId
            },
            beforeSend: function() {
                $('#locationSelect').html('<option value="">Loading locations for job...</option>');
            }
        }).done(function(data) {
            let options = '<option value="">Select Location</option>';
            
            data.forEach(function(location) {
                options += `<option value="${location.LocationID}">${location.LocationName}</option>`;
            });
            
            $('#locationSelect').html(options);
        }).fail(function(error) {
            console.error("Failed to load job locations:", error);
            loadLocations(); // Fallback to all locations
        });
    }
    
    function loadGroups() {
        // Web version API endpoint: /api/SCMGetGroups
        const url = `https://${license.serverroot}/api/SCMGetGroups`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            },
            beforeSend: function() {
                $('#groupDropdown').html('<div class="loading-indicator">Loading groups...</div>');
            }
        }).done(function(data) {
            populateMultiSelect('group', data);
        }).fail(function(error) {
            console.error("Failed to load groups:", error);
            // Load sample data on failure
            const sampleGroups = [
                {GroupID: 'GRP001', GroupName: 'Building Materials'},
                {GroupID: 'GRP002', GroupName: 'Electrical Items'},
                {GroupID: 'GRP003', GroupName: 'Plumbing Materials'},
                {GroupID: 'GRP004', GroupName: 'Hardware & Tools'},
                {GroupID: 'GRP005', GroupName: 'Safety Equipment'}
            ];
            populateMultiSelect('group', sampleGroups);
        });
    }
    
    function loadMaterials() {
        // Web version API endpoint: /api/SCMGetMaterials
        const url = `https://${license.serverroot}/api/SCMGetMaterials`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token
            }
        }).done(function(data) {
            window.allMaterials = data;
            displayMaterials(data);
        }).fail(function(error) {
            console.error("Failed to load materials:", error);
            // Sample materials for demo
            window.allMaterials = [
                {MaterialID: 'MAT001', MaterialCode: '00000000000001886', MaterialName: 'Plastic emulsion paint'},
                {MaterialID: 'MAT002', MaterialCode: 'BUILCEME00NA0002', MaterialName: 'Cement 53 grade'},
                {MaterialID: 'MAT003', MaterialCode: '00000000000000193', MaterialName: 'Diesel'},
                {MaterialID: 'MAT004', MaterialCode: 'DIP100K900MM0001', MaterialName: 'DI PIPE 300MM'}
            ];
            displayMaterials(window.allMaterials);
        });
    }
    
    function displayMaterials(materials) {
        const container = $('#materialsList');
        container.empty();
        
        if (materials.length === 0) {
            container.html('<p class="text-muted">No materials available</p>');
            return;
        }
        
        materials.forEach(function(material) {
            const html = `
                <div class="material-checkbox-wrapper">
                    <label class="material-checkbox-label">
                        <input type="checkbox" class="material-checkbox" value="${material.MaterialID}" data-code="${material.MaterialCode}">
                        <span>${material.MaterialCode} - ${material.MaterialName}</span>
                    </label>
                </div>
            `;
            container.append(html);
        });
        
        // Add change handlers
        $('.material-checkbox').on('change', function() {
            const materialId = $(this).val();
            if ($(this).is(':checked')) {
                if (!selectedValues.materials.includes(materialId)) {
                    selectedValues.materials.push(materialId);
                }
            } else {
                selectedValues.materials = selectedValues.materials.filter(m => m !== materialId);
            }
        });
    }
    
    function filterJobs(filterText) {
        if (!filterText) {
            displayJobs(allJobs);
            return;
        }
        
        const filtered = allJobs.filter(job => {
            const searchString = `${job.JobID} ${job.JobName}`.toLowerCase();
            return searchString.includes(filterText);
        });
        
        displayJobs(filtered);
    }
    
    function filterMaterials(filterText) {
        if (!window.allMaterials) return;
        
        if (!filterText) {
            displayMaterials(window.allMaterials);
            return;
        }
        
        const filtered = window.allMaterials.filter(material => {
            const searchString = `${material.MaterialCode} ${material.MaterialName}`.toLowerCase();
            return searchString.includes(filterText);
        });
        
        displayMaterials(filtered);
    }
    
    function populateMultiSelect(fieldName, data) {
        const dropdown = $(`#${fieldName}Dropdown`);
        let html = '';
        
        if (!data || data.length === 0) {
            dropdown.html('<div class="text-center p-3">No data available</div>');
            return;
        }
        
        data.forEach(function(item) {
            // Determine the ID and Name fields based on the field name
            let itemId, itemName;
            
            if (fieldName === 'region') {
                itemId = item.RegionID || item.ID;
                itemName = item.RegionName || item.Name;
            } else if (fieldName === 'businessUnit') {
                itemId = item.BusinessUnitID || item.ID;
                itemName = item.BusinessUnitName || item.Name;
            } else if (fieldName === 'group') {
                itemId = item.GroupID || item.ID;
                itemName = item.GroupName || item.Name;
            } else {
                itemId = item.ID;
                itemName = item.Name;
            }
            
            html += `
                <div class="multi-select-option">
                    <input type="checkbox" id="${fieldName}_${itemId}" value="${itemId}" data-name="${itemName}">
                    <label for="${fieldName}_${itemId}">${itemName}</label>
                </div>
            `;
        });
        
        dropdown.html(html);
        
        // Add change handlers
        dropdown.find('input[type="checkbox"]').on('change', function() {
            updateMultiSelectDisplay(fieldName);
        });
    }
    
    function updateMultiSelectDisplay(fieldName) {
        const selected = [];
        selectedValues[fieldName] = [];
        
        $(`#${fieldName}Dropdown input[type="checkbox"]:checked`).each(function() {
            selected.push($(this).data('name'));
            selectedValues[fieldName].push($(this).val());
        });
        
        // Update display
        const display = selected.length > 0 ? selected.join(', ') : 'Select a Value';
        $(`#${fieldName}Display`).text(display);
        
        // Trigger dependent updates
        if (fieldName === 'group' && selected.length > 0) {
            loadSubGroups(selectedValues[fieldName]);
        }
    }
    
    function loadSubGroups(groupIds) {
        // Web version API endpoint: /api/SCMGetSubGroups
        const url = `https://${license.serverroot}/api/SCMGetSubGroups`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "GroupIDs": groupIds.join(',')
            },
            beforeSend: function() {
                $('#subGroupSelect').html('<option value="">Loading...</option>');
            }
        }).done(function(data) {
            let options = '<option value="">Select SubGroup</option>';
            
            data.forEach(function(sg) {
                options += `<option value="${sg.SubGroupID}">${sg.SubGroupName}</option>`;
            });
            
            $('#subGroupSelect').html(options);
        }).fail(function(error) {
            console.error("Failed to load sub-groups:", error);
            // Load sample data on failure
            const sampleSubGroups = [
                {SubGroupID: 'SG001', SubGroupName: 'Cement & Concrete'},
                {SubGroupID: 'SG002', SubGroupName: 'Steel & Iron'},
                {SubGroupID: 'SG003', SubGroupName: 'Bricks & Blocks'},
                {SubGroupID: 'SG004', SubGroupName: 'Pipes & Fittings'},
                {SubGroupID: 'SG005', SubGroupName: 'Wires & Cables'}
            ];
            
            let options = '<option value="">Select SubGroup</option>';
            sampleSubGroups.forEach(function(sg) {
                options += `<option value="${sg.SubGroupID}">${sg.SubGroupName}</option>`;
            });
            $('#subGroupSelect').html(options);
        });
    }
    
    function loadSubSubGroups(subGroupId) {
        // Web version API endpoint: /api/SCMGetSubSubGroups
        const url = `https://${license.serverroot}/api/SCMGetSubSubGroups`;
        
        $.ajax({
            type: "GET",
            url: url,
            data: {
                "UserID": auth.UserID,
                "Token": auth.Token,
                "SubGroupID": subGroupId
            },
            beforeSend: function() {
                $('#subSubGroupSelect').html('<option value="">Loading...</option>');
            }
        }).done(function(data) {
            let options = '<option value="">Select SubSubGroup</option>';
            
            data.forEach(function(ssg) {
                options += `<option value="${ssg.SubSubGroupID}">${ssg.SubSubGroupName}</option>`;
            });
            
            $('#subSubGroupSelect').html(options);
        }).fail(function(error) {
            console.error("Failed to load sub-sub-groups:", error);
            $('#subSubGroupSelect').html('<option value="">Select SubSubGroup</option>');
        });
    }
    
    // Global function to toggle multi-select dropdowns
    window.toggleMultiSelect = function(fieldName) {
        const dropdown = $(`#${fieldName}Dropdown`);
        
        // Close other dropdowns
        $('.multi-select-dropdown').not(dropdown).removeClass('show');
        
        // Toggle current dropdown
        dropdown.toggleClass('show');
    };
    
    // Global function to view report
    window.viewReport = function() {
        // Validate required fields
        if (!selectedValues.job) {
            showError("Please select a Job");
            return;
        }
        
        console.log("View Report clicked - Selected Values:", selectedValues);
        
        // Build report URL like workorders
        let reportUrl = 'https://jobnext.aspirtek.com/omni/Procurement/SCMView.aspx?ItemPath=/JOBNEXT-DEV/SCMView/StockStatement&EnumType=Report&ParameterBar=False&IsTabular=False';
        
        // Add parameters
        if (selectedValues.region.length > 0) {
            reportUrl += '&Region=' + encodeURIComponent(selectedValues.region.join(','));
        }
        if (selectedValues.businessUnit.length > 0) {
            reportUrl += '&BusinessUnit=' + encodeURIComponent(selectedValues.businessUnit.join(','));
        }
        if (selectedValues.job) {
            reportUrl += '&Job=' + encodeURIComponent(selectedValues.job);
        }
        if (selectedValues.location) {
            reportUrl += '&Location=' + encodeURIComponent(selectedValues.location);
        }
        if (selectedValues.group.length > 0) {
            reportUrl += '&Group=' + encodeURIComponent(selectedValues.group.join(','));
        }
        if (selectedValues.subGroup) {
            reportUrl += '&SubGroup=' + encodeURIComponent(selectedValues.subGroup);
        }
        if (selectedValues.subSubGroup) {
            reportUrl += '&SubSubGroup=' + encodeURIComponent(selectedValues.subSubGroup);
        }
        if (selectedValues.materials.length > 0) {
            reportUrl += '&FilterByMaterial=' + encodeURIComponent(selectedValues.materials.join(','));
        }
        
        console.log("Opening report URL:", reportUrl);
        
        // Use popLink1 function like workorders
        popLink1(reportUrl);
        
        showSuccess("Opening report...");
    };
    
    // Add popLink1 function
    window.popLink1 = function(link) {
        console.log("Opening link:", link);
        window.open(link, '_blank');
    };
    
    function showError(message) {
        $("#ErrorMessage").text(message);
        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }
    
    function showSuccess(message) {
        $("#SuccessMessage").text(message);
        var toastID = new bootstrap.Toast($("#SuccessDialog"));
        toastID.show();
    }
});