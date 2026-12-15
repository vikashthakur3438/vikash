sessionStorage.removeItem("playWelcomeSong");
if (window.speechSynthesis) { window.speechSynthesis.cancel(); window.speechSynthesis.speak = () => {}; }
// STRICT MFA GUARD: Redirect back to / if MFA was not completed
if (
    sessionStorage.getItem("isAuthenticated") !== "true" ||
    sessionStorage.getItem("mfaVerified") !== "true"
) {
    window.location.replace("/");
}

const STORAGE_KEY = "ucc_portal_records_v3";
const operatorName = sessionStorage.getItem("userName") || "Vikash";
const userBadgeName = document.getElementById("userBadgeName");
if (userBadgeName) userBadgeName.textContent = operatorName;

const SAMPLE_PROOF_DATA_URI =
    "data:image/svg+xml;utf8," +
    encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="300" viewBox="0 0 520 300">
            <rect width="520" height="300" fill="#0f172a"/>
            <rect x="20" y="20" width="480" height="260" rx="10" fill="#111c33" stroke="#38bdf8" stroke-width="2"/>
            <text x="260" y="130" fill="#38bdf8" font-family="Arial" font-size="22" font-weight="bold" text-anchor="middle">VERIFIED UCC CONSENT RECORD</text>
            <text x="260" y="168" fill="#cbd5e1" font-family="Arial" font-size="14" text-anchor="middle">Authenticated Compliance Proof</text>
        </svg>`
    );

const DEFAULT_RECORDS = [
    { id: 1, didNumber: "8071108849", pilotNumber: "8071108800", complaintNumber: "8969890016", complaintDate: "12-Dec-26", isoDate: "2026-12-12", lastModifyDate: "13-Dec-26 08:12 AM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 2, didNumber: "8071108850", pilotNumber: "8071108800", complaintNumber: "8928970575", complaintDate: "21-Oct-26", isoDate: "2026-10-21", lastModifyDate: "22-Oct-26 09:40 AM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 3, didNumber: "8071108852", pilotNumber: "8071108800", complaintNumber: "8928970575", complaintDate: "22-Oct-26", isoDate: "2026-10-22", lastModifyDate: "22-Oct-26 11:12 AM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 4, didNumber: "8071021172", pilotNumber: "8071021100", complaintNumber: "8920499412", complaintDate: "18-Nov-26", isoDate: "2026-11-18", lastModifyDate: "19-Nov-26 01:20 PM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 5, didNumber: "8071445411", pilotNumber: "8071445400", complaintNumber: "8898233903", complaintDate: "21-Oct-26", isoDate: "2026-10-21", lastModifyDate: "22-Oct-26 03:10 PM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 6, didNumber: "8071021177", pilotNumber: "8071021100", complaintNumber: "8891366696", complaintDate: "05-Dec-26", isoDate: "2026-12-05", lastModifyDate: "-", status: "Consent to be Uploaded", proofUrl: "" },
    { id: 7, didNumber: "8071445415", pilotNumber: "8071445400", complaintNumber: "8800581165", complaintDate: "07-Nov-26", isoDate: "2026-11-07", lastModifyDate: "08-Nov-26 10:05 AM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 8, didNumber: "8071445418", pilotNumber: "8071445400", complaintNumber: "8810224910", complaintDate: "14-Nov-26", isoDate: "2026-11-14", lastModifyDate: "15-Nov-26 04:18 PM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 9, didNumber: "8071108861", pilotNumber: "8071108800", complaintNumber: "8826109934", complaintDate: "01-Dec-26", isoDate: "2026-12-01", lastModifyDate: "02-Dec-26 02:45 PM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI },
    { id: 10, didNumber: "8071021184", pilotNumber: "8071021100", complaintNumber: "8851402298", complaintDate: "09-Dec-26", isoDate: "2026-12-09", lastModifyDate: "10-Dec-26 09:30 AM", status: "Approved", proofUrl: SAMPLE_PROOF_DATA_URI }
];

function loadRecords() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) return JSON.parse(saved);
    } catch (_e) {}
    return [...DEFAULT_RECORDS];
}

function saveRecords() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(recordsData));
    } catch (_e) {}
}

let recordsData = loadRecords();
let activeStatusFilter = "All";
let currentPage = 1;
let itemsPerPage = 10;
let activeUploadRecordId = null;
let currentPreviewRecordId = null;

// DOM Elements
const recordsTableBody = document.getElementById("recordsTableBody");
const emptyStateBox = document.getElementById("emptyStateBox");
const totalCount = document.getElementById("totalCount");
const pendingCount = document.getElementById("pendingCount");
const approvedCount = document.getElementById("approvedCount");
const searchInput = document.getElementById("searchInput");
const clearSearchTextBtn = document.getElementById("clearSearchTextBtn");
const dateFromInput = document.getElementById("dateFromInput");
const dateToInput = document.getElementById("dateToInput");
const clearFiltersBtn = document.getElementById("clearFiltersBtn");
const emptyResetBtn = document.getElementById("emptyResetBtn");
const itemsPerPageSelect = document.getElementById("itemsPerPageSelect");
const showingText = document.getElementById("showingText");
const pageIndicatorText = document.getElementById("pageIndicatorText");
const prevPageBtn = document.getElementById("prevPageBtn");
const nextPageBtn = document.getElementById("nextPageBtn");

const addNumberModal = document.getElementById("addNumberModal");
const modalHeadingText = document.getElementById("modalHeadingText");
const editRecordIdInput = document.getElementById("editRecordIdInput");
const openAddModalBtn = document.getElementById("openAddModalBtn");
const closeAddModalBtn = document.getElementById("closeAddModalBtn");
const cancelAddModalBtn = document.getElementById("cancelAddModalBtn");
const addNumberForm = document.getElementById("addNumberForm");
const setTodayDateBtn = document.getElementById("setTodayDateBtn");

const viewProofModal = document.getElementById("viewProofModal");
const closeProofModalBtn = document.getElementById("closeProofModalBtn");
const proofPreviewImg = document.getElementById("proofPreviewImg");
const proofCaptionText = document.getElementById("proofCaptionText");
const modalUploadProofBtn = document.getElementById("modalUploadProofBtn");
const modalDownloadProofBtn = document.getElementById("modalDownloadProofBtn");

const rowUploadInput = document.getElementById("rowUploadInput");
const bulkUploadBtn = document.getElementById("bulkUploadBtn");
const bulkCsvInput = document.getElementById("bulkCsvInput");
const downloadExcelBtn = document.getElementById("downloadExcelBtn");
const userDropdownBtn = document.getElementById("userDropdownBtn");
const userDropdownMenu = document.getElementById("userDropdownMenu");
const resetSampleBtn = document.getElementById("resetSampleBtn");
const logoutBtn = document.getElementById("logoutBtn");
const replayWelcomeBtn = document.getElementById("replayWelcomeBtn");
const dashboardToastContainer = document.getElementById("dashboardToastContainer");

function showToast(msg) {
    if (!dashboardToastContainer) return;
    const div = document.createElement("div");
    div.className = "toast-msg";
    div.textContent = msg;
    dashboardToastContainer.appendChild(div);
    setTimeout(() => div.remove(), 3500);
}

// Welcome Synth Song + Voice Greeting
function playWelcomeSongAndVoice(name) {
    try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const ctx = new AudioCtx();
        const notes = [
            { freq: 261.63, time: 0.0, duration: 1.4 },
            { freq: 329.63, time: 0.18, duration: 1.4 },
            { freq: 392.00, time: 0.36, duration: 1.5 },
            { freq: 493.88, time: 0.54, duration: 1.7 },
            { freq: 587.33, time: 0.72, duration: 1.9 }
        ];
        notes.forEach((n) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(n.freq, ctx.currentTime + n.time);
            gain.gain.setValueAtTime(0.0001, ctx.currentTime + n.time);
            gain.gain.exponentialRampToValueAtTime(0.07, ctx.currentTime + n.time + 0.12);
            gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + n.time + n.duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(ctx.currentTime + n.time);
            osc.stop(ctx.currentTime + n.time + n.duration + 0.05);
        });
    } catch (_e) {}

    setTimeout(() => {
        if ("speechSynthesis" in window) {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(`Welcome ${name} sir`);
            utter.rate = 0.96;
            window.speechSynthesis.speak(utter);
        }
    }, 500);
}

window.addEventListener("DOMContentLoaded", () => {
    renderTable();
    if (sessionStorage.getItem("playWelcomeSong") === "true") {
        sessionStorage.removeItem("playWelcomeSong");
        playWelcomeSongAndVoice(operatorName);
    }
});

if (replayWelcomeBtn) {
    replayWelcomeBtn.addEventListener("click", () => playWelcomeSongAndVoice(operatorName));
}

function getTodayIso() {
    return new Date().toISOString().split("T")[0];
}

function formatDisplayDate(isoDateStr) {
    if (!isoDateStr) return "-";
    const parts = isoDateStr.split("-");
    if (parts.length !== 3) return isoDateStr;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const yr = parts[0].slice(-2);
    const mon = months[parseInt(parts[1], 10) - 1] || parts[1];
    return `${parts[2]}-${mon}-${yr}`;
}

function formatNowTimestamp() {
    const now = new Date();
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dd = String(now.getDate()).padStart(2, "0");
    const mon = months[now.getMonth()];
    const yr = String(now.getFullYear()).slice(-2);
    let hrs = now.getHours();
    const mins = String(now.getMinutes()).padStart(2, "0");
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12 || 12;
    return `${dd}-${mon}-${yr} ${String(hrs).padStart(2, "0")}:${mins} ${ampm}`;
}

function getFilteredRecords() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : "";
    const fromVal = dateFromInput ? dateFromInput.value : "";
    const toVal = dateToInput ? dateToInput.value : "";

    return recordsData.filter((rec) => {
        if (activeStatusFilter !== "All" && rec.status !== activeStatusFilter) return false;
        if (query) {
            const hay = `${rec.didNumber} ${rec.pilotNumber} ${rec.complaintNumber} ${rec.complaintDate}`.toLowerCase();
            if (!hay.includes(query)) return false;
        }
        if (fromVal && rec.isoDate && rec.isoDate < fromVal) return false;
        if (toVal && rec.isoDate && rec.isoDate > toVal) return false;
        return true;
    });
}

function updateKpiCounts() {
    if (totalCount) totalCount.textContent = recordsData.length;
    if (pendingCount) pendingCount.textContent = recordsData.filter((r) => r.status === "Consent to be Uploaded").length;
    if (approvedCount) approvedCount.textContent = recordsData.filter((r) => r.status === "Approved").length;
}

function renderTable() {
    updateKpiCounts();
    const filtered = getFilteredRecords();
    const totalItems = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    if (currentPage > totalPages) currentPage = totalPages;

    const startIdx = (currentPage - 1) * itemsPerPage;
    const pageRows = filtered.slice(startIdx, startIdx + itemsPerPage);

    if (emptyStateBox) emptyStateBox.hidden = totalItems > 0;

    if (recordsTableBody) {
        recordsTableBody.innerHTML = pageRows
            .map((rec, idx) => {
                const isApproved = rec.status === "Approved";
                const isUploaded = Boolean(rec.proofUrl);

                const statusPill = isApproved
                    ? `<span class="status-badge approved">Approved</span>`
                    : `<span class="status-badge pending">Pending Upload</span>`;

                const viewBtn = isUploaded
                    ? `<button type="button" class="action-btn view" onclick="handleViewProof(${rec.id})"><i class="ri-eye-line"></i> View</button>`
                    : "";

                const uploadBtn = `<button type="button" class="action-btn upload" onclick="handleTriggerUpload(${rec.id})"><i class="ri-upload-2-line"></i> Upload</button>`;

                const downloadBtn = `<button type="button" class="action-btn download" ${isUploaded ? "" : "disabled"} onclick="handleDownloadProof(${rec.id})"><i class="ri-download-line"></i> Download</button>`;

                return `
                    <tr>
                        <td>${startIdx + idx + 1}</td>
                        <td><span class="copyable-num" title="Click to copy" onclick="copyText('${rec.didNumber}')">${rec.didNumber}</span></td>
                        <td><span class="copyable-num" title="Click to copy" onclick="copyText('${rec.pilotNumber}')">${rec.pilotNumber}</span></td>
                        <td><span class="copyable-num" title="Click to copy" onclick="copyText('${rec.complaintNumber}')">${rec.complaintNumber}</span></td>
                        <td>${rec.complaintDate || "-"}</td>
                        <td>${rec.lastModifyDate || "-"}</td>
                        <td>${statusPill}</td>
                        <td>
                            <div class="row-actions">
                                ${viewBtn}
                                ${uploadBtn}
                                ${downloadBtn}
                                <button type="button" class="action-btn icon-only" title="Edit record" onclick="openEditModal(${rec.id})"><i class="ri-edit-line"></i></button>
                                <button type="button" class="action-btn icon-only delete" title="Delete record" onclick="deleteRecord(${rec.id})"><i class="ri-delete-bin-line"></i></button>
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    }

    const fromDisplay = totalItems === 0 ? 0 : startIdx + 1;
    const toDisplay = Math.min(startIdx + itemsPerPage, totalItems);
    if (showingText) showingText.textContent = `Showing ${fromDisplay} to ${toDisplay} of ${totalItems} records`;
    if (pageIndicatorText) pageIndicatorText.textContent = `Page ${currentPage} of ${totalPages}`;
    if (prevPageBtn) prevPageBtn.disabled = currentPage <= 1;
    if (nextPageBtn) nextPageBtn.disabled = currentPage >= totalPages;
}

window.copyText = function (val) {
    if (navigator.clipboard) {
        navigator.clipboard.writeText(val);
        showToast(`Copied ${val}`);
    }
};

window.handleViewProof = function (id) {
    const rec = recordsData.find((r) => r.id === id);
    if (!rec || !rec.proofUrl) return;
    currentPreviewRecordId = id;
    proofPreviewImg.src = rec.proofUrl;
    proofCaptionText.textContent = `DID: ${rec.didNumber} · Complaint: ${rec.complaintNumber} · Date: ${rec.complaintDate}`;
    viewProofModal.classList.add("open");
};

window.handleTriggerUpload = function (id) {
    activeUploadRecordId = id;
    if (rowUploadInput) rowUploadInput.click();
};

window.handleDownloadProof = function (id) {
    const rec = recordsData.find((r) => r.id === id);
    if (!rec || !rec.proofUrl) return;
    const link = document.createElement("a");
    link.href = rec.proofUrl;
    link.download = `Consent_${rec.didNumber}.png`;
    link.click();
    showToast(`Downloaded proof for ${rec.didNumber}`);
};

if (modalUploadProofBtn) {
    modalUploadProofBtn.addEventListener("click", () => {
        if (currentPreviewRecordId !== null) {
            handleTriggerUpload(currentPreviewRecordId);
        }
    });
}

if (modalDownloadProofBtn) {
    modalDownloadProofBtn.addEventListener("click", () => {
        if (currentPreviewRecordId !== null) {
            handleDownloadProof(currentPreviewRecordId);
        }
    });
}

window.deleteRecord = function (id) {
    recordsData = recordsData.filter((r) => r.id !== id);
    saveRecords();
    renderTable();
    showToast("Record removed");
};

window.openEditModal = function (id) {
    const rec = recordsData.find((r) => r.id === id);
    if (!rec) return;
    editRecordIdInput.value = String(rec.id);
    modalHeadingText.innerHTML = `<i class="ri-edit-line text-cyan"></i> Edit UCC Number`;
    document.getElementById("newDidInput").value = rec.didNumber;
    document.getElementById("newPilotInput").value = rec.pilotNumber;
    document.getElementById("newComplaintInput").value = rec.complaintNumber;
    document.getElementById("newComplaintDateInput").value = rec.isoDate || getTodayIso();
    document.getElementById("newConsentStatusSelect").value = rec.status;
    addNumberModal.classList.add("open");
};

if (rowUploadInput) {
    rowUploadInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file || activeUploadRecordId === null) return;
        const reader = new FileReader();
        reader.onload = () => {
            const rec = recordsData.find((r) => r.id === activeUploadRecordId);
            if (rec) {
                rec.proofUrl = reader.result;
                rec.status = "Approved";
                rec.lastModifyDate = formatNowTimestamp();
                saveRecords();
                renderTable();

                if (currentPreviewRecordId === rec.id && proofPreviewImg) {
                    proofPreviewImg.src = rec.proofUrl;
                }

                showToast(`Proof uploaded for ${rec.didNumber}`);
            }
            activeUploadRecordId = null;
            rowUploadInput.value = "";
        };
        reader.readAsDataURL(file);
    });
}

// Add / Edit Modal Controls
if (openAddModalBtn) {
    openAddModalBtn.addEventListener("click", () => {
        editRecordIdInput.value = "";
        modalHeadingText.innerHTML = `<i class="ri-phone-fill text-cyan"></i> Add New UCC Number`;
        addNumberForm.reset();
        document.getElementById("newComplaintDateInput").value = getTodayIso();
        addNumberModal.classList.add("open");
    });
}

document.querySelectorAll(".quick-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
        document.getElementById("newPilotInput").value = chip.getAttribute("data-pilot");
    });
});

if (setTodayDateBtn) {
    setTodayDateBtn.addEventListener("click", () => {
        document.getElementById("newComplaintDateInput").value = getTodayIso();
    });
}

function closeAddModal() {
    if (addNumberModal) addNumberModal.classList.remove("open");
}

if (closeAddModalBtn) closeAddModalBtn.addEventListener("click", closeAddModal);
if (cancelAddModalBtn) cancelAddModalBtn.addEventListener("click", closeAddModal);
if (closeProofModalBtn) {
    closeProofModalBtn.addEventListener("click", () => {
        currentPreviewRecordId = null;
        viewProofModal.classList.remove("open");
    });
}

if (addNumberForm) {
    addNumberForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const editId = editRecordIdInput.value ? Number(editRecordIdInput.value) : null;
        const didNumber = document.getElementById("newDidInput").value.trim();
        const pilotNumber = document.getElementById("newPilotInput").value.trim();
        const complaintNumber = document.getElementById("newComplaintInput").value.trim();
        const rawComplaintDate = document.getElementById("newComplaintDateInput").value;
        const status = document.getElementById("newConsentStatusSelect").value;
        const isApproved = status === "Approved";

        if (editId) {
            const existing = recordsData.find((r) => r.id === editId);
            if (existing) {
                existing.didNumber = didNumber;
                existing.pilotNumber = pilotNumber;
                existing.complaintNumber = complaintNumber;
                existing.complaintDate = formatDisplayDate(rawComplaintDate);
                existing.isoDate = rawComplaintDate;
                existing.status = status;
                existing.lastModifyDate = formatNowTimestamp();
                if (isApproved && !existing.proofUrl) existing.proofUrl = SAMPLE_PROOF_DATA_URI;
            }
            showToast(`Updated DID ${didNumber}`);
        } else {
            recordsData.unshift({
                id: Date.now(),
                didNumber,
                pilotNumber,
                complaintNumber,
                complaintDate: formatDisplayDate(rawComplaintDate),
                isoDate: rawComplaintDate,
                lastModifyDate: isApproved ? formatNowTimestamp() : "-",
                status,
                proofUrl: isApproved ? SAMPLE_PROOF_DATA_URI : ""
            });
            showToast(`Added DID ${didNumber}`);
        }

        saveRecords();
        currentPage = 1;
        renderTable();
        addNumberForm.reset();
        closeAddModal();
    });
}

// KPI Cards Filter
document.querySelectorAll(".kpi-card").forEach((card) => {
    card.addEventListener("click", () => {
        document.querySelectorAll(".kpi-card").forEach((c) => c.classList.remove("active"));
        card.classList.add("active");
        activeStatusFilter = card.getAttribute("data-filter");
        currentPage = 1;
        renderTable();
    });
});

// Search & Date Filters
if (searchInput) {
    searchInput.addEventListener("input", () => {
        if (clearSearchTextBtn) clearSearchTextBtn.hidden = !searchInput.value;
        currentPage = 1;
        renderTable();
    });
}

if (clearSearchTextBtn) {
    clearSearchTextBtn.addEventListener("click", () => {
        searchInput.value = "";
        clearSearchTextBtn.hidden = true;
        currentPage = 1;
        renderTable();
    });
}

if (dateFromInput) dateFromInput.addEventListener("change", () => { currentPage = 1; renderTable(); });
if (dateToInput) dateToInput.addEventListener("change", () => { currentPage = 1; renderTable(); });

function resetAllFilters() {
    activeStatusFilter = "All";
    document.querySelectorAll(".kpi-card").forEach((c) => {
        c.classList.toggle("active", c.getAttribute("data-filter") === "All");
    });
    if (searchInput) searchInput.value = "";
    if (clearSearchTextBtn) clearSearchTextBtn.hidden = true;
    if (dateFromInput) dateFromInput.value = "";
    if (dateToInput) dateToInput.value = "";
    currentPage = 1;
    renderTable();
}

if (clearFiltersBtn) clearFiltersBtn.addEventListener("click", resetAllFilters);
if (emptyResetBtn) emptyResetBtn.addEventListener("click", resetAllFilters);

if (itemsPerPageSelect) {
    itemsPerPageSelect.addEventListener("change", () => {
        itemsPerPage = parseInt(itemsPerPageSelect.value, 10) || 10;
        currentPage = 1;
        renderTable();
    });
}

if (prevPageBtn) {
    prevPageBtn.addEventListener("click", () => {
        if (currentPage > 1) {
            currentPage--;
            renderTable();
        }
    });
}

if (nextPageBtn) {
    nextPageBtn.addEventListener("click", () => {
        currentPage++;
        renderTable();
    });
}

// Export CSV & Import CSV
if (downloadExcelBtn) {
    downloadExcelBtn.addEventListener("click", () => {
        const rows = getFilteredRecords();
        const header = ["#", "DID Number", "Pilot Number", "Complaint Received Number", "Complaint Date", "Last Modify Date", "Consent Status"];
        const csvLines = [header.join(",")];
        rows.forEach((r, idx) => {
            csvLines.push([idx + 1, `"${r.didNumber}"`, `"${r.pilotNumber}"`, `"${r.complaintNumber}"`, `"${r.complaintDate}"`, `"${r.lastModifyDate}"`, `"${r.status}"`].join(","));
        });
        const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "UCC_Compliance_Report.csv";
        a.click();
        URL.revokeObjectURL(url);
        showToast("Exported Excel CSV report");
    });
}

if (bulkUploadBtn && bulkCsvInput) {
    bulkUploadBtn.addEventListener("click", () => bulkCsvInput.click());
    bulkCsvInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const lines = String(reader.result).split(/\r?\n/).filter(Boolean);
            let added = 0;
            lines.slice(1).forEach((line) => {
                const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
                if (cols.length >= 3) {
                    const today = getTodayIso();
                    recordsData.unshift({
                        id: Date.now() + added,
                        didNumber: cols[0],
                        pilotNumber: cols[1],
                        complaintNumber: cols[2],
                        complaintDate: cols[3] || formatDisplayDate(today),
                        isoDate: today,
                        lastModifyDate: "-",
                        status: "Consent to be Uploaded",
                        proofUrl: ""
                    });
                    added++;
                }
            });
            saveRecords();
            renderTable();
            showToast(`Imported ${added} records`);
            bulkCsvInput.value = "";
        };
        reader.readAsText(file);
    });
}

// User Dropdown, Reset Demo Data & Logout
if (userDropdownBtn && userDropdownMenu) {
    userDropdownBtn.addEventListener("click", () => userDropdownMenu.classList.toggle("open"));
}

if (resetSampleBtn) {
    resetSampleBtn.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEY);
        recordsData = [...DEFAULT_RECORDS];
        resetAllFilters();
        showToast("Restored default sample records");
    });
}

if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
        sessionStorage.clear();
        window.location.href = "/";
    });
}