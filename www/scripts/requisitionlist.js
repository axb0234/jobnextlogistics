(() => {
	// -----------------------------
	// Helpers (auth + base URL)
	// -----------------------------
	const getVal = (...keys) => {
		for (const k of keys) {
			const v = sessionStorage.getItem(k) || localStorage.getItem(k);
			if (v !== null && v !== undefined && String(v).trim() !== "") return v;
		}
		return null;
	};

	const getAuth = () => {
		const UserID = getVal("UserID", "userId", "userid");
		const Token = getVal("Token", "token");
		return { UserID, Token };
	};

	const getBaseUrl = () => {
		let b = getVal("baseUrl", "baseURL", "BaseUrl", "BaseURL");
		if (!b) b = "https://jobnext.aspirtek.com/";
		if (!b.endsWith("/")) b += "/";
		return b;
	};

	const apiGet = (endpoint, data) => $.ajax({
		type: "GET",
		url: getBaseUrl() + "omni/api/" + endpoint,
		data
	});

	const escapeHtml = (s) => String(s ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#039;");

	// -----------------------------
	// State
	// -----------------------------
	const PAGE_SIZE_DEFAULT = 10;

	const state = {
		stockTransfer: 0,    // 0=Normal, 1=ST
		search: "",
		page: 1,
		pageSize: PAGE_SIZE_DEFAULT,
		totalRows: 0,
		rows: []
	};

	let searchTimer = null;

	// -----------------------------
	// UI
	// -----------------------------
	const setToggleUI = () => {
		const btnN = document.getElementById("btnReqNormal");
		const btnS = document.getElementById("btnReqST");
		if (!btnN || !btnS) return;

		if (state.stockTransfer === 0) {
			btnN.classList.add("btn-toggle-active");
			btnS.classList.remove("btn-toggle-active");
		} else {
			btnS.classList.add("btn-toggle-active");
			btnN.classList.remove("btn-toggle-active");
		}
	};

	const render = () => {
		const list = document.getElementById("reqList");
		const lblPage = document.getElementById("lblPage");
		const lblPagerInfo = document.getElementById("lblPagerInfo");
		const lblTotalRows = document.getElementById("lblTotalRows");

		if (!list) return;
		list.innerHTML = "";

		const totalPages = Math.max(1, Math.ceil((state.totalRows || 0) / state.pageSize));

		if (lblPage) lblPage.textContent = `${state.page} / ${totalPages}`;
		if (lblPagerInfo) lblPagerInfo.textContent = `${state.totalRows || 0} items`;
		if (lblTotalRows) lblTotalRows.textContent = `${state.totalRows || 0}`;

		if (!state.rows || state.rows.length === 0) {
			list.innerHTML = `<div class="content small-muted">No requisitions found.</div>`;
			return;
		}

		state.rows.forEach(r => {
			const mrUid = r.mr_uid;
			const code = r.mr_code || "MR";
			const job = r.job || r.job_code || "";
			const dt = r.mr_date || "";
			const status = r.status || "";
			const eligible = String(r.EligibleForPick || "0") === "1";

			const item = document.createElement("a");
			item.href = "#";
			item.className = "list-group-item";

			item.innerHTML = `
				<div class="d-flex justify-content-between align-items-start">
					<div style="min-width:0;">
						<div class="font-700">${escapeHtml(code)}</div>
						<div class="small-muted text-truncate">${escapeHtml(job)}</div>
						<div class="small-muted">${escapeHtml(dt)}</div>
					</div>
					<div class="d-flex flex-column align-items-end gap-1">
						<div class="badge-soft">${escapeHtml(status)}</div>
						<div class="badge-soft">${eligible ? "Eligible" : "Not eligible"}</div>
					</div>
				</div>
			`;

			item.addEventListener("click", (ev) => {
				ev.preventDefault();

				if (!eligible) {
					alert("This requisition is not eligible for picking (only Approved / Partly Filled should be picked).");
					return;
				}

				// Save selection for picklist screen
				sessionStorage.setItem("MRUID", mrUid || "");
				sessionStorage.setItem("SCM_SelectedMR", JSON.stringify(r || {}));
				sessionStorage.setItem("SCM_Requisition_StockTransfer", String(state.stockTransfer));

				// Go to Pick List screen (you’ll build/adjust this next)
				window.location.href = "picklist.html";
			});

			list.appendChild(item);
		});
	};

	// -----------------------------
	// Data load
	// -----------------------------
	const load = async () => {
		const { UserID, Token } = getAuth();
		if (!UserID || !Token) {
			alert("Session expired. Please login again.");
			return;
		}

		const payload = {
			UserID,
			Token,
			StockTransfer: state.stockTransfer,
			Search: state.search || undefined,
			FromDate: undefined,
			ToDate: undefined,
			Page: state.page,
			PageSize: state.pageSize
		};

		try {
			const res = await apiGet("MobileSCMGetRequisitionList", payload);
			const rows = Array.isArray(res) ? res : [];
			state.rows = rows;

			state.totalRows = rows.length > 0
				? parseInt(rows[0].total_rows || "0", 10)
				: 0;

			// If server echoes Page/PageSize, align state to it
			if (rows.length > 0) {
				const p = parseInt(rows[0].Page || state.page, 10);
				const ps = parseInt(rows[0].PageSize || state.pageSize, 10);
				if (!Number.isNaN(p)) state.page = p;
				if (!Number.isNaN(ps)) state.pageSize = ps;
			}

			render();
		} catch (e) {
			state.rows = [];
			state.totalRows = 0;
			render();
			alert("Unable to load requisitions. Please check network/API.");
		}
	};

	// -----------------------------
	// Events
	// -----------------------------
	const wire = () => {
		document.getElementById("btnBack")?.addEventListener("click", (e) => {
			e.preventDefault();
			window.history.back();
		});

		document.getElementById("btnReqNormal")?.addEventListener("click", async (e) => {
			e.preventDefault();
			state.stockTransfer = 0;
			state.page = 1;
			setToggleUI();
			await load();
		});

		document.getElementById("btnReqST")?.addEventListener("click", async (e) => {
			e.preventDefault();
			state.stockTransfer = 1;
			state.page = 1;
			setToggleUI();
			await load();
		});

		document.getElementById("txtSearch")?.addEventListener("input", (e) => {
			state.search = (e.target.value || "").trim();
			state.page = 1;

			// debounce
			if (searchTimer) clearTimeout(searchTimer);
			searchTimer = setTimeout(() => load(), 350);
		});

		document.getElementById("btnPrev")?.addEventListener("click", async (e) => {
			e.preventDefault();
			state.page = Math.max(1, state.page - 1);
			await load();
		});

		document.getElementById("btnNext")?.addEventListener("click", async (e) => {
			e.preventDefault();
			const totalPages = Math.max(1, Math.ceil((state.totalRows || 0) / state.pageSize));
			state.page = Math.min(totalPages, state.page + 1);
			await load();
		});
	};

	// -----------------------------
	// Init
	// -----------------------------
	const init = async () => {
		setToggleUI();
		wire();
		await load();
	};

	document.addEventListener("DOMContentLoaded", init);
})();
