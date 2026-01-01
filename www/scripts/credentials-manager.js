
const CREDENTIAL_STORAGE_KEY = "jobnext_saved_credentials";

window.saveCredential = function(username, server) {
    let savedCredentials = JSON.parse(localStorage.getItem(CREDENTIAL_STORAGE_KEY) || "[]");
    
    const existingIndex = savedCredentials.findIndex(cred => 
        cred.username.toLowerCase() === username.toLowerCase());
    
    const serverDomain = server.includes('/') 
        ? server.substring(0, server.indexOf('/')) 
        : server;
    
    if (existingIndex >= 0) {
        savedCredentials[existingIndex].server = server;
        savedCredentials[existingIndex].serverDomain = serverDomain;
    } else {
        savedCredentials.push({
            username,
            server,
            serverDomain
        });
    }
    
    localStorage.setItem(CREDENTIAL_STORAGE_KEY, JSON.stringify(savedCredentials));
};

window.getCredentialByUsername = function(username) {
    const savedCredentials = JSON.parse(localStorage.getItem(CREDENTIAL_STORAGE_KEY) || "[]");
    return savedCredentials.find(cred => cred.username.toLowerCase() === username.toLowerCase());
};

window.getAllCredentials = function() {
    return JSON.parse(localStorage.getItem(CREDENTIAL_STORAGE_KEY) || "[]");
};

window.parseUsername = function(username) {
    const atSeparator = username.indexOf('@');
    const colonSeparator = username.indexOf(':');
    
    if (atSeparator > 0) {
        return {
            username: username.substring(0, atSeparator),
            server: username.substring(atSeparator + 1)
        };
    } else if (colonSeparator > 0) {
        return {
            username: username.substring(0, colonSeparator),
            server: username.substring(colonSeparator + 1)
        };
    }
   
    return { username, server: null };
};