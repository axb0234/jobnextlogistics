var DEFAULT_SERVER = "jobnext.aspirtek.com/omni";  

document.addEventListener("DOMContentLoaded", function() {
    if (window.location.pathname.indexOf('registration.html') === -1) {
        checkUserRegistration();
    }
});

function checkUserRegistration() {
    const registrationSeen = localStorage.getItem("registrationSeen");
    
   
    const userData = sessionStorage.getItem("userData");
    
    if (!userData && !registrationSeen) {
        console.log("No user data found and registration not seen, redirecting to registration");
        window.location.href = "registration.html";
        return;
    }
    
    if (userData) {
        const parsedUserData = JSON.parse(userData);
        
        if (parsedUserData.fullName === "Pending Registration") {
            console.log("User has pending registration");
        }
        
        const verifiedPhoneElement = document.getElementById('verified-phone');
        if (verifiedPhoneElement && parsedUserData.phoneNumber) {
            verifiedPhoneElement.textContent = "Verified: " + parsedUserData.phoneNumber;
        }
        
        const userNameElement = document.getElementById('user-name');
        if (userNameElement && parsedUserData.fullName) {
            userNameElement.textContent = parsedUserData.fullName;
        }
        
        const userEmailElement = document.getElementById('user-email');
        if (userEmailElement && parsedUserData.email) {
            userEmailElement.textContent = parsedUserData.email;
        }
        
        const userCompanyElement = document.getElementById('user-company');
        if (userCompanyElement && parsedUserData.companyName) {
            userCompanyElement.textContent = parsedUserData.companyName;
        }
        
        console.log("User registration verified:", parsedUserData);
    }
}

window.index_cmdLogin = function() {
    const registrationSeen = localStorage.getItem("registrationSeen");
    
    if (!registrationSeen) {
        window.location.href = "registration.html";
        return false;
    }
    
    const userData = sessionStorage.getItem("userData");
    const parsedUserData = userData ? JSON.parse(userData) : {
        fullName: "User",
        companyName: "Company",
        email: "user@company.com",
        phoneNumber: "Unknown"
    };
    
    // turn on the spinner
    $('body').addClass('busy');
    $("#index_cmdLogin").prop('disabled', true);

    var username = $("#username").val();
    var password = $("#password").val();
    
    var serverUrl = DEFAULT_SERVER;
    
    var parsedUsername = parseUsername(username);
    if (parsedUsername.server) {
        serverUrl = parsedUsername.server;
        username = parsedUsername.username;
    } else {
        var credential = getCredentialByUsername(username);
        if (credential && credential.server) {
            serverUrl = credential.server;
        }
    }
    
    var JOBNEXTROOT = serverUrl;
    
    $.ajax({
        type: "POST",  
        url: "https://" + JOBNEXTROOT + "/api/MobileLogin",
        data: { 
            "Username": username, 
            "Password": password,
            "PhoneNumber": parsedUserData.phoneNumber,
            "FullName": parsedUserData.fullName,
            "CompanyName": parsedUserData.companyName,
            "Email": parsedUserData.email
        }
    }).done(function(data) {
        // process response
        sessionStorage.setItem("auth", JSON.stringify(data));
        
        var license = {
            serverroot: JOBNEXTROOT
        };
        sessionStorage.setItem("license", JSON.stringify(license));
        
        saveCredential(username, JOBNEXTROOT);
        
        console.log(sessionStorage.getItem("auth"));
        window.location.href = "landing.html";
    }).fail(function(data) {
        console.log(data);
        
        
        if (parsedUserData.fullName === "Pending Registration" || 
            parsedUserData.fullName === "Registered User") {
            $("#ErrorMessage").html("Login failed. Your registration may still be in process.<br>Please check back later or contact support.");
        } else {
            $("#ErrorMessage").text("Login failed. Please check your credentials.");
        }

        var toastID = new bootstrap.Toast($("#ErrorDialog"));
        toastID.show();
    }).always(function() {
        $('body').removeClass('busy');
        $("#index_cmdLogin").prop('disabled', false);
    });

    console.log("Server: " + JOBNEXTROOT);
    console.log("Username: " + username);
    console.log("User data:", parsedUserData);
    console.log("Login cmd fired");
    return true;
};

function parseUsername(usernameString) {
    var result = {
        username: usernameString,
        server: null
    };
    
    if (usernameString && usernameString.includes('@')) {
        var parts = usernameString.split('@');
        if (parts.length === 2 && parts[1]) {
            result.username = parts[0];
            result.server = parts[1];
        }
    }
    
    return result;
}

function saveCredential(username, server) {
    try {
        var credentials = JSON.parse(localStorage.getItem('saved_credentials')) || [];
        
        var existingIndex = credentials.findIndex(function(cred) {
            return cred.username === username;
        });
        
        if (existingIndex >= 0) {
            credentials[existingIndex].server = server;
        } else {
            credentials.push({
                username: username,
                server: server
            });
        }
        
        localStorage.setItem('saved_credentials', JSON.stringify(credentials));
    } catch (e) {
        console.error('Error saving credential:', e);
    }
}

function getAllCredentials() {
    try {
        return JSON.parse(localStorage.getItem('saved_credentials')) || [];
    } catch (e) {
        console.error('Error retrieving credentials:', e);
        return [];
    }
}

function getCredentialByUsername(username) {
    try {
        var credentials = getAllCredentials();
        return credentials.find(function(cred) {
            return cred.username === username;
        });
    } catch (e) {
        console.error('Error finding credential:', e);
        return null;
    }
}