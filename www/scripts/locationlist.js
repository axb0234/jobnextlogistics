/*
===============================================================================
  File      : locationlist.js
  Screen    : Location Query -> Location List
  Purpose   :
    - Load warehouse locations via MobileProjectsGetJobWarehouseList
    - Provide search + scan-to-search for location codes
    - Tap a location card to open lotsinlocation.html with querystring params

  Notes:
    - Built for JobNext Logistics Cordova app (Monaca) with jQuery Mobile + BS5.
    - Uses qr.js (window.jnQr.scanText) for barcode/QR scanning.

  Author    : JobNext Developer
  Date      : 2026-01-13
===============================================================================
*/

// ------------------------------
// State
// ------------------------------
var __loc_all = [];          // full list from API
var __loc_filtered = [];     // filtered list (search)
var __loc_page = 1;
var __loc_pageSize = 10;     // matches many other list screens
var __loc_isSearching = false;

// ------------------------------
// Helpers
// ------------------------------
function loc_esc(s) {
    return String(s == null ? "" : s)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function loc_safeTrim(s) {
    return String(s == null ? "" : s).trim();
}

function loc_showToast(msg) {
    $("#ErrorMessage").text(msg || "Unknown Error.");
    new bootstrap.Toast($("#ErrorDialog")).show();
}

// Some PlantAnApp endpoints return:
//   - Array
//   - Object
//   - { Result: "[ ... ]" }
function loc_unwrap(resp) {
    if (!resp) return resp;

    // If resp is already an array
    if (Array.isArray(resp)) return resp;

    // If resp.Result is a JSON string
    if (typeof resp.Result === "string" && resp.Result) {
        try {
            var parsed = JSON.parse(resp.Result);
            return parsed;
        } catch (e) {
            // if parsing fails, fall through
        }
    }

    // If resp.Result is already an object/array
    if (resp.Result != null) return resp.Result;

    return resp;
}

function loc_updatePagingUI(totalCount) {
    // Count badge
    $("#locationlistCount").text(String(totalCount || 0));

    // Paging buttons
    var totalPages = Math.max(1, Math.ceil((totalCount || 0) / __loc_pageSize));

    // Info text (same pattern as MRN list)
    $("#pagingInfo").text("Page " + __loc_page + " / " + totalPages);

    // Enable/disable
    if (__loc_isSearching) {
        // Searching is client-side; we keep paging simple: show only first page and disable
        $("#prevPage").addClass("disabled");
        $("#nextPage").addClass("disabled");
        return;
    }

    if (__loc_page <= 1) $("#prevPage").addClass("disabled"); else $("#prevPage").removeClass("disabled");
    if (__loc_page >= totalPages) $("#nextPage").addClass("disabled"); else $("#nextPage").removeClass("disabled");
}

// ------------------------------
// Render
// ------------------------------
function loc_renderList(rows) {
    if (!Array.isArray(rows)) rows = [];

    var $list = $("#locationList");
    $list.empty();

    if (rows.length === 0) {
        $list.append('<div class="text-center opacity-70 py-3">No locations found.</div>');
        return;
    }

    rows.forEach(function (r) {
        var locationId = loc_safeTrim(r.location_id);
        var locationCode = loc_safeTrim(r.location_code);
        var locationDesc = loc_safeTrim(r.location_desc);
        var parentDesc = loc_safeTrim(r.ParentLocationDesc);

        var jobCode = loc_safeTrim(r.job_code);
        var jobName = loc_safeTrim(r.short_description);

        // Optional parent badge
        var parentBadge = parentDesc
            ? '<div class="mt-1"><span class="badge bg-secondary">' + loc_esc(parentDesc) + '</span></div>'
            : '';

        var card =
            '<a href="#" data-role="none" data-enhance="false" ' +
            'class="list-group-item list-group-item-action flex-column align-items-start jn-location-row" ' +
            'data-location-id="' + loc_esc(locationId) + '" ' +
            'data-location-code="' + loc_esc(locationCode) + '" ' +
            'data-location-desc="' + loc_esc(locationDesc) + '" ' +
            'data-parent-desc="' + loc_esc(parentDesc) + '" ' +
            'data-job-code="' + loc_esc(jobCode) + '">' +

                '<div class="d-flex w-100 justify-content-between">' +
                    '<h5 class="mb-1">' + loc_esc(locationCode) + '</h5>' +
                    '<small class="text-end">' + loc_esc(jobCode) + '</small>' +
                '</div>' +
                '<p class="mb-1">' + loc_esc(locationDesc) + '</p>' +
                '<div class="d-flex w-100 justify-content-between">' +
                    '<small class="opacity-70">' + loc_esc(jobName) + '</small>' +
                '</div>' +
                parentBadge +
            '</a>';

        $list.append(card);
    });
}

function loc_displayPage(pageNum) {
    var rows = __loc_filtered;
    if (!Array.isArray(rows)) rows = [];

    var totalCount = rows.length;
    var totalPages = Math.max(1, Math.ceil(totalCount / __loc_pageSize));

    // clamp
    __loc_page = Math.min(Math.max(1, pageNum || 1), totalPages);

    var start = (__loc_page - 1) * __loc_pageSize;
    var end = start + __loc_pageSize;

    var pageRows = rows.slice(start, end);
    loc_renderList(pageRows);
    loc_updatePagingUI(totalCount);
}

// ------------------------------
// Search
// ------------------------------
function searchLocationList() {
    var q = loc_safeTrim($("#searchLocationList").val()).toUpperCase();

    if (!q) {
        __loc_isSearching = false;
        __loc_filtered = __loc_all.slice(0);
        loc_displayPage(1);
        return;
    }

    __loc_isSearching = true;

    __loc_filtered = (__loc_all || []).filter(function (r) {
        var code = loc_safeTrim(r.location_code).toUpperCase();
        var desc = loc_safeTrim(r.location_desc).toUpperCase();
        var parent = loc_safeTrim(r.ParentLocationDesc).toUpperCase();
        return (code.indexOf(q) >= 0) || (desc.indexOf(q) >= 0) || (parent.indexOf(q) >= 0);
    });

    // For search we show only first page and disable paging buttons (simple + consistent)
    loc_displayPage(1);
}

// ------------------------------
// Scan-to-search (qr.js)
// ------------------------------
async function locationlist_scanToSearch() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            loc_showToast("QR scanner not available.");
            return;
        }

        var scannedText = await window.jnQr.scanText({
            prompt: "Scan Location barcode"
        });

        var code = loc_safeTrim(scannedText);
        if (!code) return;

        // Put into search box and trigger filter
        $("#searchLocationList").val(code);
        searchLocationList();

    } catch (e) {
        // Cancel is expected sometimes
        var msg = (e && e.code === "CANCELLED") ? "" : "Failed to scan barcode.";
        if (msg) loc_showToast(msg);
    }
}

// ------------------------------
// Load Data
// ------------------------------
function loc_loadLocations() {
    var auth = JSON.parse(sessionStorage.getItem("auth") || "{}");
    var license = JSON.parse(sessionStorage.getItem("license") || "{}");

    if (!auth || !license || !license.serverroot) {
        loc_showToast("Session not available. Please login again.");
        return;
    }

    $('body').addClass('busy');

    var url = "https://" + license.serverroot + "/api/MobileProjectsGetJobWarehouseList";

    $.ajax({
        type: "GET",
        url: url,
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token
            // Note: API supports paging params, but current screen uses client-side paging
        }
    }).done(function (resp) {
        var data = loc_unwrap(resp);
        if (!Array.isArray(data)) data = [];

        // Store
        __loc_all = data;
        __loc_filtered = data.slice(0);
        __loc_isSearching = false;

        loc_displayPage(1);

    }).fail(function () {
        loc_showToast("Error loading warehouse locations.");
    }).always(function () {
        $('body').removeClass('busy');
    });
}

// ------------------------------
// Navigation
// ------------------------------
function locationlist_openSelected($row) {
    var locationId = $row.data("location-id");
    var locationCode = $row.data("location-code");
    var locationDesc = $row.data("location-desc");
    var parentDesc = $row.data("parent-desc");
    var jobCode = $row.data("job-code");

    var qs =
        "location_id=" + encodeURIComponent(String(locationId || "")) +
        "&location_code=" + encodeURIComponent(String(locationCode || "")) +
        "&location_desc=" + encodeURIComponent(String(locationDesc || "")) +
        "&ParentLocationDesc=" + encodeURIComponent(String(parentDesc || "")) +
        "&job_code=" + encodeURIComponent(String(jobCode || ""));

    // Use hard navigation (no JQM Ajax) for consistency with other screens
    window.location.href = "lotsinlocation.html?" + qs;
}

// ------------------------------
// Paging
// ------------------------------
function locationlist_changePage(delta) {
    if (__loc_isSearching) return; // disabled in search mode
    var next = (__loc_page || 1) + (delta || 0);
    loc_displayPage(next);
}

// ------------------------------
// Init (jQuery Mobile safe)
// ------------------------------
$(document).on("pageshow", function () {
    // If you want to force refresh, set this flag elsewhere
    var dirty = sessionStorage.getItem("locationlistDirty") === "true";
    if (dirty) {
        sessionStorage.setItem("locationlistDirty", "false");
        loc_loadLocations();
        return;
    }

    // First load
    if (!__loc_all || __loc_all.length === 0) {
        loc_loadLocations();
    } else {
        loc_displayPage(__loc_page || 1);
    }
});

// (JQM) Delegated click handlers
$(document)
    .off("vclick", "#btnScanLocationSearch")
    .on("vclick", "#btnScanLocationSearch", function (e) {
        e.preventDefault();
        e.stopPropagation();
        locationlist_scanToSearch();
        return false;
    });

$(document)
    .off("vclick", "#prevPage")
    .on("vclick", "#prevPage", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!$(this).hasClass("disabled")) locationlist_changePage(-1);
        return false;
    });

$(document)
    .off("vclick", "#nextPage")
    .on("vclick", "#nextPage", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (!$(this).hasClass("disabled")) locationlist_changePage(1);
        return false;
    });

$(document)
    .off("vclick", "#locationList .jn-location-row")
    .on("vclick", "#locationList .jn-location-row", function (e) {
        e.preventDefault();
        e.stopPropagation();
        locationlist_openSelected($(this));
        return false;
    });


// ---------------------------------------------------------------------------
// Backwards-compatible global wrappers
// (HTML inline handlers follow the existing pattern used in mrnlist.html)
// ---------------------------------------------------------------------------

// Called by: onclick="changePage(-1)" / onclick="changePage(1)"
function changePage(delta) {
    locationlist_changePage(delta);
}
