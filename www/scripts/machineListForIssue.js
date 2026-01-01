document.addEventListener("deviceready", onDeviceReady, false);

function onDeviceReady() {
    console.log(cordova.plugins.fileOpener2);
}

$(document).ready(function() {
    console.log("machine list page ready!");
    loadMachineList();
});

function loadMachineList() {
    var machineList = JSON.parse(sessionStorage.getItem("MachineListForIssue"));
    console.log("Machine data example:", machineList[0]); // This will show the structure of your machine data
    
    if (machineList && Array.isArray(machineList)) {
        $('#machineListForIssue').empty();
        machineList.forEach(function(machine) {
            $('#machineListForIssue').append(convertMachineToList(machine));
        });
    }
}

function convertMachineToList(machine) {
    var queryString = window.location.search;
    var urlParams = new URLSearchParams(queryString);
    var issueuid = urlParams.get('issueuid');
    var jobuid = urlParams.get('jobuid');

    return `
        <a class="list-group-item list-group-item-action flex-column align-items-start" data-bs-toggle="collapse" href="#machine_${machine.machine_code || machine}" role="button" aria-expanded="false" aria-controls="machine_${machine.machine_code || machine}">
            <div class="d-flex w-100 justify-content-between">
                <h5 class="mb-1">${machine.machine_desc || machine.machine_description || machine.machine_name || machine}</h5>
                <small>${machine.machine_code || ''}</small>
            </div>
            <p class="mb-1">N/North</p>
            <div class="d-flex w-100 justify-content-between">
                <small>Execution</small>
                <span class="badge bg-success">Active</span>
            </div>
            <div class="divider divider-margins w-100 mt-2 mb-2"></div>
            <a href="#" onclick="selectMachine('${machine.machine_code || machine}', '${issueuid}', '${jobuid}');" 
               class="btn btn-xxs mb-3 rounded-s text-uppercase font-900 shadow-s border-blue-dark bg-blue-light">
                SELECT
            </a>
        </a>`;
}
window.selectMachine = function(machineId, issueuid, jobuid) {
    console.log("Selecting machine:", {
        machineId: machineId,
        issueuid: issueuid,
        jobuid: jobuid
    });
    
    // Get the full machine object from the list
    var machineList = JSON.parse(sessionStorage.getItem("MachineListForIssue"));
    var selectedMachineObj = null;
    
    if (machineList && Array.isArray(machineList)) {
        selectedMachineObj = machineList.find(machine => 
            machine.machine_code === machineId || 
            machine.machine_id === machineId ||
            machine.machine_uid === machineId
        );
    }
    
    console.log("Found machine object:", selectedMachineObj);
    
    // Store comprehensive machine info
    var machineInfo = {
        machine_id: machineId,
        machine_code: selectedMachineObj ? selectedMachineObj.machine_code : machineId,
        machine_name: selectedMachineObj ? selectedMachineObj.machine_name : '',
        machine_uid: selectedMachineObj ? selectedMachineObj.machine_uid : '',
        issue_uid: issueuid,
        job_uid: jobuid,
        selected_at: new Date().toISOString()
    };
    
    sessionStorage.setItem("SelectedMachine", JSON.stringify(machineInfo));
    console.log("Machine info stored:", machineInfo);
    
   
    console.log("Proceeding to stock list page...");
    window.location.href = "stocklistForIssueToMachine.html?jobuid=" + jobuid + "&issueuid=" + issueuid;
};

function searchMachines() {
    var value = $("#searchMachineList").val().toLowerCase();
    $("#machineListForIssue").empty();
    var machineList = JSON.parse(sessionStorage.getItem("MachineListForIssue"));
    
    if (machineList && Array.isArray(machineList)) {
        machineList.forEach(function(machine) {
            if ((machine.machine_code || '').toLowerCase().indexOf(value) > -1 || 
                (machine.machine_desc || machine.machine_description || machine.machine_name || '').toLowerCase().indexOf(value) > -1 ||
                (machine.location || '').toLowerCase().indexOf(value) > -1) {
                $('#machineListForIssue').append(convertMachineToList(machine));
            }
        });
    }
}