// 1. Protect Dashboard: Redirect back to login if OTP was not verified
if (sessionStorage.getItem("isAuthenticated") !== "true") {
    window.location.href = "/";
}

// 2. Load Logged-In User's Name & Email into Topbar and Profile Menu
const loggedInName = sessionStorage.getItem("userName") || "User";
const loggedInEmail = sessionStorage.getItem("userEmail") || "";

const welcomeUserText = document.getElementById("welcomeUserText");
const profileUserName = document.getElementById("profileUserName");
const profileUserEmail = document.getElementById("profileUserEmail");

if (welcomeUserText) welcomeUserText.textContent = `Welcome ${loggedInName}`;
if (profileUserName) profileUserName.textContent = loggedInName;
if (profileUserEmail) profileUserEmail.textContent = loggedInEmail;

// 3. Dashboard Table Data
const uccRecords = [
    { id: 1, did: "8071108849", complaintNum: "8969890016", status: "Approved", capturedAt: "26-Aug-26 01:26 PM", uploadedFor: "8969890016" },
    { id: 2, did: "8071108850", complaintNum: "8928970575", status: "Approved", capturedAt: "21-Oct-26 11:36 PM", uploadedFor: "8928970575" },
    { id: 3, did: "8071108852", complaintNum: "8928970575", status: "Approved", capturedAt: "21-Oct-26 11:37 PM", uploadedFor: "8928970575" },
    { id: 4, did: "8071021172", complaintNum: "8920499412", status: "Approved", capturedAt: "18-Nov-26 05:57 PM", uploadedFor: "8920499412" },
    { id: 5, did: "8071445411", complaintNum: "8898233903", status: "Approved", capturedAt: "21-Oct-26 11:37 PM", uploadedFor: "8898233903" },
    { id: 6, did: "8071021177", complaintNum: "8891366696", status: "Consent to be Uploaded", capturedAt: "", uploadedFor: "" },
    { id: 7, did: "8071445415", complaintNum: "8800581165", status: "Approved", capturedAt: "07-Nov-26 03:28 PM", uploadedFor: "8800581165" },
    { id: 8, did: "8071445449", complaintNum: "8800441153", status: "Approved", capturedAt: "27-Nov-26 04:14 PM", uploadedFor: "8800441153" },
    { id: 9, did: "8071021174", complaintNum: "8699697273", status: "Validation Pending with Cl", capturedAt: "04-Dec-26 02:11 PM", uploadedFor: "8699697273" },
    { id: 10, did: "8071445415", complaintNum: "8374374321", status: "Approved", capturedAt: "07-Nov-26 03:26 PM", uploadedFor: "8374374321" }
];

const tableBody = document.getElementById("uccTableBody");
const consentSelect = document.getElementById("consentStatus");
const filterGoBtn = document.getElementById("filterGoBtn");
const menuToggle = document.getElementById("menuToggle");
const sidebar = document.getElementById("sidebar");
const profileBtn = document.getElementById("profileBtn");
const dropdownMenu = document.getElementById("dropdownMenu");
const exportExcelBtn = document.getElementById("exportExcelBtn");
const tableFilterBtn = document.getElementById("tableFilterBtn");
const logoutBtn = document.getElementById("logoutBtn");
const consentFileInput = document.getElementById("consentFileInput");

let activeUploadRecordId = null;

function updateStats() {
    document.getElementById("statTotal").textContent = uccRecords.length;
    document.getElementById("statUpload").textContent = uccRecords.filter(r => r.status === "Consent to be Uploaded").length;
    document.getElementById("statPending").textContent = uccRecords.filter(r => r.status === "Validation Pending with Cl").length;
    document.getElementById("statApproved").textContent = uccRecords.filter(r => r.status === "Approved").length;
    document.getElementById("statRejected").textContent = uccRecords.filter(r => r.status === "Rejected").length;
}

function renderTable(rows) {
    tableBody.innerHTML = "";

    if (rows.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; padding: 24px; color: #6c7582;">
                    No records found for this filter.
                </td>
            </tr>
        `;
        return;
    }

    rows.forEach((row, index) => {
        const actionCellHtml = row.status === "Consent to be Uploaded"
            ? `<button type="button" class="upload-action-btn" data-id="${row.id}">Upload</button>`
            : "";

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td class="row-num">${index + 1}</td>
            <td>${row.did}</td>
            <td>${row.complaintNum}</td>
            <td>${row.status}</td>
            <td>${actionCellHtml}</td>
            <td>${row.capturedAt}</td>
            <td>${row.uploadedFor}</td>
        `;
        tableBody.appendChild(tr);
    });
}

updateStats();
renderTable(uccRecords);

// Upload Action Button
tableBody.addEventListener("click", (event) => {
    if (event.target.classList.contains("upload-action-btn")) {
        activeUploadRecordId = Number(event.target.dataset.id);
        consentFileInput.value = "";
        consentFileInput.click();
    }
});

consentFileInput.addEventListener("change", () => {
    if (!consentFileInput.files.length || activeUploadRecordId === null) return;

    const fileName = consentFileInput.files[0].name;
    const record = uccRecords.find(r => r.id === activeUploadRecordId);

    if (record) {
        const now = new Date();
        const formattedDate = now.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "2-digit"
        }).replace(/ /g, "-");
        const formattedTime = now.toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        });

        record.status = "Validation Pending with Cl";
        record.capturedAt = `${formattedDate} ${formattedTime}`;
        record.uploadedFor = record.complaintNum;

        updateStats();
        filterGoBtn.click();
        alert(`File "${fileName}" uploaded successfully for DID ${record.did}!`);
    }

    activeUploadRecordId = null;
});

// Status Filter
filterGoBtn.addEventListener("click", () => {
    const selectedStatus = consentSelect.value;
    if (selectedStatus === "All") {
        renderTable(uccRecords);
        return;
    }
    renderTable(uccRecords.filter(item => item.status === selectedStatus));
});

// Red Filter Quick Search
tableFilterBtn.addEventListener("click", () => {
    const query = prompt("Search by DID number, Complaint number, or Status:");
    if (query === null) return;

    const term = query.trim().toLowerCase();
    if (!term) {
        renderTable(uccRecords);
        return;
    }

    renderTable(uccRecords.filter(item =>
        item.did.toLowerCase().includes(term) ||
        item.complaintNum.toLowerCase().includes(term) ||
        item.status.toLowerCase().includes(term)
    ));
});

// Sidebar Toggle
menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("collapsed");
});

// Profile Dropdown & Logout
profileBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    dropdownMenu.classList.toggle("show");
});

document.addEventListener("click", (event) => {
    if (!event.target.closest("#profileDropdown")) {
        dropdownMenu.classList.remove("show");
    }
});

logoutBtn.addEventListener("click", () => {
    sessionStorage.clear();
    window.location.href = "/";
});

// Download MS Excel (.xlsx)
exportExcelBtn.addEventListener("click", () => {
    const trs = Array.from(tableBody.querySelectorAll("tr"));
    const excelData = [
        ["S.No", "DID number", "Complaint received number", "Consent Status", "Action", "Last Captured Date & Time", "Consent Uploaded For"]
    ];

    trs.forEach(tr => {
        const cells = Array.from(tr.querySelectorAll("td"));
        if (cells.length === 7) {
            excelData.push(cells.map(td => td.textContent.trim()));
        }
    });

    const worksheet = XLSX.utils.aoa_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "UCC Report");

    XLSX.writeFile(workbook, "Cl_UCC_Report.xlsx");
});