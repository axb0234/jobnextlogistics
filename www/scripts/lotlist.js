/*
    File: lotlist.js
    Purpose:
      - Lot Management entry screen
      - User searches by MATERIAL keyword -> calls api/mobileprojectsgetstockitemsbymaterial
      - Shows results as list (initially empty)
      - Scan Lot stores scanned lot code for next screen (we will wire to lot detail page later)
*/

let currentData = [];
let currentPage = 1;
const PAGE_SIZE = 10;

function getApiUrl_stockItemsByMaterial() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/mobileprojectsgetstockitemsbymaterial";
}

function api_getStockItemsByMaterial(materialKeyword) {
    const auth = JSON.parse(sessionStorage.getItem("auth"));
    const url = getApiUrl_stockItemsByMaterial();

    const payload = {
        "UserID": auth.UserID,
        "Token": auth.Token,
        "MATERIAL": materialKeyword
    };

    // Try GET first, then POST fallback (some endpoints vary in server config)
    const d = $.Deferred();

    $.ajax({ type: "GET", url: url, data: payload, timeout: 30000 })
        .done(function (data) { d.resolve(data); })
        .fail(function () {
            $.ajax({ type: "POST", url: url, data: payload, timeout: 30000 })
                .done(function (data) { d.resolve(data); })
                .fail(function (jqXHR2) { d.reject(jqXHR2); });
        });

    return d.promise();
}

function getApiUrl_lotInfo() {
    const license = JSON.parse(sessionStorage.getItem("license"));
    return "https://" + license.serverroot + "/api/MobileSCMStockLotInfo";
}

function api_getLotInfoByCode(lotCode) {
    const auth = JSON.parse(sessionStorage.getItem("auth") || "null");
    if (!auth || !auth.UserID || !auth.Token) throw new Error("Missing auth session.");

    return $.ajax({
        type: "GET",
        url: getApiUrl_lotInfo(),
        data: {
            "UserID": auth.UserID,
            "Token": auth.Token,
            "LOTCODE": lotCode
        },
        timeout: 30000
    });
}


function showError(msg) {
    $("#ErrorMessage").text(msg || "Unknown error.");
    new bootstrap.Toast($("#ErrorDialog")).show();
}

function setBusy(isBusy) {
    if (isBusy) $('body').addClass('busy');
    else $('body').removeClass('busy');
}

function lotlist_openLotWiseBreakupByIndex(idx) {
    const r = currentData[idx];
    if (!r) return false;

    // Store header context for lotwisebreakup page
    sessionStorage.setItem("LotWiseContext", JSON.stringify({
        materialId: r.materialId,
        jobId: r.jobId,
        item: r.item || "",
        jobDesc: r.jobDesc || "",
        uom: r.stockUOM || r.purchaseUOM || "",
        closingStock: r.closingStock || ""
    }));


    // Navigate
    window.location.href =
        "lotwisebreakup.html?mid=" + encodeURIComponent(r.materialId) +
        "&jid=" + encodeURIComponent(r.jobId);

    return false;
}


function clearResults() {
    currentData = [];
    currentPage = 1;
    $("#lotlistCount").text("0");
    $("#lotList").empty().append(
        '<div class="text-center p-3" id="lotEmptyHint">Enter a material keyword and tap <b>Search</b>.</div>'
    );
    $("#pagingInfo").text("");
    $("#prevPage").prop("disabled", true);
    $("#nextPage").prop("disabled", true);
}

async function doSearch() {
    try {
        const keyword = ($("#searchMaterialKeyword").val() || "").trim();
        if (!keyword) {
            showError("Enter a material keyword to search.");
            clearResults();
            return;
        }

        setBusy(true);

        const data = await api_getStockItemsByMaterial(keyword);

        if (!Array.isArray(data) || data.length === 0) {
            currentData = [];
            $("#lotlistCount").text("0");
            $("#lotList").empty().append('<div class="text-center p-3">No records found</div>');
            $("#pagingInfo").text("Showing 0 of 0");
            $("#prevPage").prop("disabled", true);
            $("#nextPage").prop("disabled", true);
            return;
        }

        currentData = data;
        $("#lotlistCount").text(String(currentData.length));
        displayPage(1);

    } catch (e) {
        console.error("Search error:", e);
        showError("Failed to load stock items.");
        clearResults();
    } finally {
        setBusy(false);
    }
}

function displayPage(pageNum) {
    const startIndex = (pageNum - 1) * PAGE_SIZE;
    const endIndex = startIndex + PAGE_SIZE;
    const pageItems = currentData.slice(startIndex, endIndex);

    $("#lotList").empty();

    if (pageItems.length === 0) {
        $("#lotList").append('<div class="text-center p-3">No records found</div>');
    } else {
        pageItems.forEach((item, i) => {
            const idx = startIndex + i; // index into currentData
            $("#lotList").append(convertStockToList(item, idx));
        });
    }

    currentPage = pageNum;
    updatePaginationControls();
}

function updatePaginationControls() {
    const total = currentData.length;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    if (total === 0) {
        $("#pagingInfo").text("");
        $("#prevPage").prop("disabled", true);
        $("#nextPage").prop("disabled", true);
        return;
    }

    const startIndex = ((currentPage - 1) * PAGE_SIZE) + 1;
    const endIndex = Math.min(currentPage * PAGE_SIZE, total);

    $("#pagingInfo").text(`Showing ${startIndex}-${endIndex} of ${total}`);
    $("#prevPage").prop("disabled", currentPage === 1);
    $("#nextPage").prop("disabled", currentPage >= totalPages);
}

function changePage(direction) {
    const totalPages = Math.ceil(currentData.length / PAGE_SIZE);
    let newPage = currentPage;

    if (direction === -1 && currentPage > 1) newPage--;
    if (direction === 1 && currentPage < totalPages) newPage++;

    if (newPage !== currentPage) displayPage(newPage);
}

function safeNum(x) {
    if (x === null || x === undefined || x === "") return "";
    return String(x);
}

function lotlist_openLotWiseBreakup(r) {
    // store context to show header nicely in lotwisebreakup.html
    sessionStorage.setItem("LotWiseContext", JSON.stringify({
        materialId: r.materialId,
        jobId: r.jobId,
        item: r.item || "",
        jobDesc: r.jobDesc || ""
    }));

    // go to breakup screen
    window.location.href =
        "lotwisebreakup.html?mid=" + encodeURIComponent(r.materialId) +
        "&jid=" + encodeURIComponent(r.jobId);

    return false;
}


function convertStockToList(r, idx) {
    const closing = `${safeNum(r.closingStock)} ${safeNum(r.stockUOM)}`.trim();
    const onOrder = `${safeNum(r.qtyOnOrder)} ${safeNum(r.purchaseUOM)}`.trim();

    return `
        <a href="#"
           data-role="none"
           data-enhance="false"
           data-ajax="false"
           class="list-group-item list-group-item-action flex-column align-items-start js-open-lotwise"
           data-idx="${idx}">
            <div class="d-flex w-100 justify-content-between align-items-start">
                <h5 class="mb-1">${r.item || ""}</h5>
                <i class="fa fa-chevron-right opacity-50"></i>
            </div>

            <div class="d-flex w-100 justify-content-between">
                <p class="mb-1">${r.jobDesc || ""}</p>
            </div>

            <div class="d-flex w-100 justify-content-between">
                <small><b>Closing:</b> ${closing || "-"}</small>
                <small><b>On Order:</b> ${onOrder || "-"}</small>
            </div>
        </a>
    `;
}


async function lotlist_scanLot() {
    try {
        if (!window.jnQr || typeof window.jnQr.scanText !== "function") {
            showError("QR/Barcode scanner not available.");
            return;
        }

        // 1) Scan
        const scannedText = await window.jnQr.scanText({ prompt: "Scan Lot QR/Barcode" });

        // 2) Extract LOTCODE (supports both raw codes and structured QR text)
        let lotCode = scannedText;

        if (window.jnQr && typeof window.jnQr.parseQrText === "function") {
            const parsed = window.jnQr.parseQrText(scannedText);
            if (parsed && parsed.entityCode) lotCode = parsed.entityCode;
        }

        lotCode = String(lotCode || "").trim();
        if (!lotCode) return;

        // 3) Resolve lot info via API
        setBusy(true);
        const resp = await api_getLotInfoByCode(lotCode);

        if (!Array.isArray(resp) || resp.length === 0) {
            showError("Scanned code is not a valid Lot Code.");
            return;
        }

        const lot = resp[0];

        // 4) Save session context so lotdetail.html can render nicely
        sessionStorage.setItem("SelectedLot", JSON.stringify({
            lot_uid: lot.lot_uid || null,
            lot_id: lot.lot_id || null,
            lot_code: lot.lot_code || lotCode
        }));

        // Reuse same header context keys used elsewhere (Material + Job + UOM)
        sessionStorage.setItem("LotWiseContext", JSON.stringify({
            materialId: null, // not returned by this API
            jobId: lot.job_id || null,
            item: ((lot.material_code ? lot.material_code + " - " : "") + (lot.material_description || "")).trim(),
            jobDesc: ((lot.job_code ? lot.job_code + " - " : "") + (lot.JobName || "")).trim(),
            uom: lot.StockingUOM || "",
            closingStock: "" // not returned by this API
        }));

        // Optional: keep full lot info for later (expiry/putaway/rate etc.)
        sessionStorage.setItem("LotDetailInfo", JSON.stringify(lot));

        // 5) Navigate to lotdetail
        if (!lot.lot_uid) {
            showError("Lot found but LotUID is missing.");
            return;
        }

        window.location.href = "lotdetail.html?lotuid=" + encodeURIComponent(lot.lot_uid);
        return;

    } catch (e) {
        // cancel from scanner
        if (e && (e.code === "CANCELLED" || e === "cancelled")) return;

        console.error("Scan lot error:", e);
        showError("Failed to scan Lot code.");
    } finally {
        setBusy(false);
    }
}


$(document).ready(function () {
    console.log("Lot list page ready!");
    clearResults();

    // Search button
    $(document).off("click", "#btnSearchLots").on("click", "#btnSearchLots", function (e) {
        e.preventDefault();
        e.stopPropagation();
        doSearch();
    });

    // Enter key triggers search
    $(document).off("keydown", "#searchMaterialKeyword").on("keydown", "#searchMaterialKeyword", function (e) {
        if (e.key === "Enter") {
            e.preventDefault();
            doSearch();
        }
    });

    // Scan Lot button
    $(document).off("click", "#btnScanLot").on("click", "#btnScanLot", function (e) {
        e.preventDefault();
        e.stopPropagation();
        lotlist_scanLot();
    });

    // Tap a row -> open lotwise breakup
    $(document).off("click", ".js-open-lotwise").on("click", ".js-open-lotwise", function (e) {
        e.preventDefault();
        e.stopPropagation();
        const idx = parseInt($(this).attr("data-idx"), 10);
        return lotlist_openLotWiseBreakupByIndex(idx);
    });

});
