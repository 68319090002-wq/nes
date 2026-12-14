
// =====================================
// COLLEGE INFIRMARY PHARMACY REPORTS
// =====================================

const reportType = document.getElementById("report-type");
const reportForm = document.getElementById("report-filter-form");

const tableHead = document.getElementById("report-table-head");
const tableBody = document.getElementById("report-table-body");

const reportError = document.getElementById("report-error");
const searchButton = document.getElementById("search-report");

let currentUser = null;
let reportBusy = false;

// =====================================
// API
// =====================================

async function requestReport(url) {
    const response = await fetch(url, {
        method: "GET",
        credentials: "same-origin",
        cache: "no-store"
    });

    const data = await response.json();

    if (response.status === 401) {
        window.location.href = "/";
        throw new Error("กรุณาเข้าสู่ระบบใหม่");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "ไม่สามารถโหลดรายงานได้");
    }

    return data;
}

// =====================================
// FORMAT
// =====================================

function formatNumber(value) {
    return Number(value || 0).toLocaleString("th-TH");
}

function formatReportDate(value) {
    if (!value) return "-";

    let date;

    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        date = new Date(`${value}T12:00:00`);
    } else {
        date = new Date(value.replace(" ", "T"));
    }

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// =====================================
// SAFE TABLE
// =====================================

function createCell(value) {
    const td = document.createElement("td");
    td.textContent = value ?? "-";
    return td;
}

function createBadge(label, className) {
    const badge = document.createElement("span");
    badge.className = `status-badge ${className}`;
    badge.textContent = label;
    return badge;
}

function setTable(headers, rows) {
    tableHead.replaceChildren();
    tableBody.replaceChildren();

    const headerRow = document.createElement("tr");

    headers.forEach(header => {
        const th = document.createElement("th");
        th.textContent = header;
        headerRow.appendChild(th);
    });

    tableHead.appendChild(headerRow);

    if (rows.length === 0) {
        const row = document.createElement("tr");
        const cell = createCell("ไม่พบข้อมูลในรายงานนี้");

        cell.colSpan = headers.length;
        cell.className = "empty-state";

        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    rows.forEach(row => {
        tableBody.appendChild(row);
    });
}

// =====================================
// SUMMARY CARDS
// =====================================

// =====================================
// REPORT SUMMARY SVG ICONS
// =====================================

function createReportIcon(label) {

    const icons = {

        "รายการยาทั้งหมด": {
            color: "",
            path: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>'
        },

        "ยาใกล้หมด": {
            color: "warning",
            path: '<path d="M12 3 2 21h20L12 3z"/><path d="M12 9v5M12 17h.01"/>'
        },

        "ยาหมดสต็อก": {
            color: "danger",
            path: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="m9 10 6 6m0-6-6 6M3 8h18"/>'
        },

        "รายการยาที่มีล็อตหมดอายุ": {
            color: "danger",
            path: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m9 3 4 4m0-4-4 4"/>'
        },

        "รายการธุรกรรมทั้งหมด": {
            color: "",
            path: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h8"/>'
        },

        "รายการรับยาเข้า": {
            color: "success",
            path: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M12 7v10m-4-4 4 4 4-4"/>'
        },

        "รายการเบิกจ่าย": {
            color: "info",
            path: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M12 18V8m-4 4 4-4 4 4"/>'
        },

        "จำนวนรายการยา": {
            color: "",
            path: '<path d="M3 7 12 3l9 4v10l-9 4-9-4V7zM3 7l9 5 9-5M12 12v9"/>'
        },

        "ล็อตยาที่หมดอายุ": {
            color: "danger",
            path: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18m-12 3 6 5m0-5-6 5"/>'
        },

        "ล็อตยาใกล้หมดอายุ": {
            color: "warning",
            path: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'
        },

        "ล็อตยาที่ต้องตรวจสอบ": {
            color: "",
            path: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2M9 12l2 2 4-4"/>'
        },

        "ระยะเวลาเฝ้าระวัง": {
            color: "info",
            path: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18M8 14h2m4 0h2m-8 3h2"/>'
        }
    };

    const config = icons[label] || {
        color: "",
        path: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 16v-3m4 3V8m4 8v-5"/>'
    };

    const icon = document.createElement("div");

    icon.className =
        `report-stat-icon ${config.color}`.trim();

    icon.setAttribute("aria-hidden", "true");

    icon.innerHTML = `
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="23"
            height="23"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round">

            ${config.path}

        </svg>
    `;

    return icon;
}


function renderSummaryCards(items) {

    const container =
        document.getElementById("report-summary");

    container.replaceChildren();

    items.forEach(item => {

        const card = document.createElement("article");

        card.className = "report-stat-card";

        // สร้าง SVG Icon
        const icon = createReportIcon(item.label);

        // ชื่อรายการ
        const label = document.createElement("p");

        label.textContent = item.label;

        // จำนวน
        const value = document.createElement("h2");

        value.textContent = formatNumber(item.value);

        // หน่วยนับ
        const unit = document.createElement("span");

        unit.textContent = item.unit || "";

        card.append(icon, label, value, unit);

        container.appendChild(card);

    });

}


// =====================================
// REPORT HEADING
// =====================================

function setReportHeading(title, description, date) {
    document.getElementById("result-title").textContent = title;

    document.getElementById("result-description").textContent =
        description;

    document.getElementById("report-date").textContent =
        `ข้อมูล ณ วันที่ ${formatReportDate(date)}`;

    document.getElementById("print-report-title").textContent =
        title;

    document.getElementById("print-report-date").textContent =
        `วันที่จัดทำรายงาน ${formatReportDate(date)}`;
}

function setReportTotal(total, unit = "รายการ") {
    document.getElementById("report-total").textContent =
        `${formatNumber(total)} ${unit}`;
}

// =====================================
// 1. STOCK REPORT
// =====================================

function renderStockReport(data) {
    const items = data.medicines || [];

    setReportHeading(
        "รายงานยาคงเหลือ",
        "สรุปรายการยาและจำนวนยาพร้อมเบิกในคลัง",
        data.reportDate
    );

    const lowStock = items.filter(
        item => Number(item.available_stock) <= Number(item.min_stock)
    );

    const outOfStock = items.filter(
        item => Number(item.available_stock) === 0
    );

    const expiredItems = items.filter(
        item => Number(item.expired_stock) > 0
    );

    renderSummaryCards([
        {
            label: "รายการยาทั้งหมด",
            value: items.length,
            unit: "รายการยา"
        },
        {
            label: "ยาใกล้หมด",
            value: lowStock.length,
            unit: "รายการยา"
        },
        {
            label: "ยาหมดสต็อก",
            value: outOfStock.length,
            unit: "รายการยา"
        },
        {
            label: "รายการยาที่มีล็อตหมดอายุ",
            value: expiredItems.length,
            unit: "รายการยา"
        }
    ]);

    const rows = items.map(item => {
        const row = document.createElement("tr");

        row.appendChild(createCell(item.medicine_code));
        row.appendChild(createCell(item.medicine_name));
        row.appendChild(createCell(item.category_name));

        row.appendChild(createCell(
            `${formatNumber(item.available_stock)} ${item.unit}`
        ));

        row.appendChild(createCell(
            formatNumber(item.min_stock)
        ));

        row.appendChild(createCell(
            `${formatNumber(item.expired_stock)} ${item.unit}`
        ));

        return row;
    });

    document.getElementById("table-title").textContent =
        "รายละเอียดรายการยาคงเหลือ";

    document.getElementById("table-description").textContent =
        "จำนวนยาพร้อมเบิกและจำนวนยาในล็อตหมดอายุ";

    setTable([
        "รหัสยา",
        "ชื่อยา",
        "ประเภท",
        "พร้อมเบิก",
        "จำนวนขั้นต่ำ",
        "หมดอายุ"
    ], rows);

    setReportTotal(items.length);
}

// =====================================
// 2. TRANSACTION REPORT
// =====================================

function renderTransactionReport(data) {
    const items = data.transactions || [];

    const received = items.filter(
        item => item.transaction_type === "IN"
    );

    const dispensed = items.filter(
        item => item.transaction_type === "OUT"
    );

    setReportHeading(
        "รายงานรับยาเข้าและเบิกจ่าย",
        "ประวัติธุรกรรมของคลังยา",
        new Date().toISOString().slice(0, 10)
    );

    renderSummaryCards([
        {
            label: "รายการธุรกรรมทั้งหมด",
            value: items.length,
            unit: "รายการ"
        },
        {
            label: "รายการรับยาเข้า",
            value: received.length,
            unit: "รายการ"
        },
        {
            label: "รายการเบิกจ่าย",
            value: dispensed.length,
            unit: "รายการ"
        },
        {
            label: "จำนวนรายการยา",
            value: items.reduce(
                (sum, item) => sum + Number(item.item_count || 0),
                0
            ),
            unit: "รายการยาในธุรกรรม"
        }
    ]);

    const rows = items.map(item => {
        const row = document.createElement("tr");

        row.appendChild(
            createCell(formatReportDate(item.transaction_date))
        );

        row.appendChild(
            createCell(item.reference_no || "-")
        );

        const typeCell = document.createElement("td");

        if (item.transaction_type === "IN") {
            typeCell.appendChild(
                createBadge("รับยาเข้า", "report-type-in")
            );
        } else {
            typeCell.appendChild(
                createBadge("เบิกจ่าย", "report-type-out")
            );
        }

        row.appendChild(typeCell);

        row.appendChild(
            createCell(formatNumber(item.item_count))
        );

        row.appendChild(
            createCell(formatNumber(item.total_quantity))
        );

        row.appendChild(
            createCell(item.full_name)
        );

        return row;
    });

    document.getElementById("table-title").textContent =
        "รายละเอียดธุรกรรม";

    document.getElementById("table-description").textContent =
        "รายการรับยาเข้าและเบิกจ่ายตามเงื่อนไขที่เลือก";

    setTable([
        "วันที่",
        "เลขที่เอกสาร",
        "ประเภท",
        "จำนวนรายการยา",
        "จำนวนรวม",
        "ผู้บันทึก"
    ], rows);

    setReportTotal(items.length);
}

// =====================================
// 3. EXPIRY REPORT
// =====================================

function renderExpiryReport(data) {
    const expired = data.expired || [];
    const expiring = data.expiring || [];

    const items = [
        ...expired.map(item => ({
            ...item,
            status: "expired"
        })),
        ...expiring.map(item => ({
            ...item,
            status: "expiring"
        }))
    ].sort(
        (a, b) =>
            a.expiry_date.localeCompare(b.expiry_date)
    );

    setReportHeading(
        "รายงานยาใกล้หมดอายุและหมดอายุ",
        `ตรวจสอบล็อตยาที่หมดอายุและจะหมดอายุภายใน ${data.warningDays} วัน`,
        data.reportDate
    );

    renderSummaryCards([
        {
            label: "ล็อตยาที่หมดอายุ",
            value: data.summary.expiredCount,
            unit: "ล็อต"
        },
        {
            label: "ล็อตยาใกล้หมดอายุ",
            value: data.summary.expiringCount,
            unit: "ล็อต"
        },
        {
            label: "ล็อตยาที่ต้องตรวจสอบ",
            value: items.length,
            unit: "ล็อต"
        },
        {
            label: "ระยะเวลาเฝ้าระวัง",
            value: data.warningDays,
            unit: "วัน"
        }
    ]);

    const rows = items.map(item => {
        const row = document.createElement("tr");

        row.appendChild(createCell(item.medicine_code));
        row.appendChild(createCell(item.medicine_name));
        row.appendChild(createCell(item.batch_no));

        row.appendChild(
            createCell(formatReportDate(item.expiry_date))
        );

        row.appendChild(
            createCell(
                `${formatNumber(item.qty_remaining)} ${item.unit}`
            )
        );

        const statusCell = document.createElement("td");

        if (item.status === "expired") {
            statusCell.appendChild(
                createBadge("หมดอายุ", "report-status-expired")
            );
        } else {
            statusCell.appendChild(
                createBadge("ใกล้หมดอายุ", "report-status-expiring")
            );
        }

        row.appendChild(statusCell);

        return row;
    });

    document.getElementById("table-title").textContent =
        "รายละเอียดล็อตยาตามวันหมดอายุ";

    document.getElementById("table-description").textContent =
        "รายการล็อตยาเรียงตามวันหมดอายุ";

    setTable([
        "รหัสยา",
        "ชื่อยา",
        "เลขล็อต",
        "วันหมดอายุ",
        "จำนวนคงเหลือ",
        "สถานะ"
    ], rows);

    setReportTotal(items.length, "ล็อต");
}

// =====================================
// SHOW FILTERS
// =====================================

function updateFilters() {
    const selected = reportType.value;

    document.querySelectorAll(".transaction-filter")
        .forEach(element => {
            element.hidden = selected !== "transactions";
        });

    document.querySelectorAll(".expiry-filter")
        .forEach(element => {
            element.hidden = selected !== "expiry";
        });

    if (selected === "stock") {
        document.getElementById("result-title").textContent =
            "รายงานยาคงเหลือ";
    }

    if (selected === "transactions") {
        document.getElementById("result-title").textContent =
            "รายงานรับยาเข้าและเบิกจ่าย";
    }

    if (selected === "expiry") {
        document.getElementById("result-title").textContent =
            "รายงานยาใกล้หมดอายุและหมดอายุ";
    }
}

// =====================================
// LOAD REPORT
// =====================================

async function loadReport() {
    if (reportBusy) return;

    const selected = reportType.value;

    let url = "";

    if (selected === "stock") {
        url = "/api/reports/stock";
    }

    if (selected === "transactions") {
        const type =
            document.getElementById("transaction-type").value;

        const from =
            document.getElementById("date-from").value;

        const to =
            document.getElementById("date-to").value;

        if (from && to && from > to) {
            reportError.textContent =
                "วันที่เริ่มต้นต้องไม่มากกว่าวันที่สิ้นสุด";

            reportError.hidden = false;
            return;
        }

        const params = new URLSearchParams();

        if (type) params.set("type", type);
        if (from) params.set("from", from);
        if (to) params.set("to", to);

        url = `/api/reports/transactions?${params.toString()}`;
    }

    if (selected === "expiry") {
        const days =
            document.getElementById("warning-days").value;

        url = `/api/reports/expiry?days=${encodeURIComponent(days)}`;
    }


    reportBusy = true;

    searchButton.disabled = true;
    searchButton.setAttribute("aria-busy", "true");

    document.getElementById("search-report-text")
        .textContent = "กำลังค้นหา...";

    document.getElementById("print-report")
        .disabled = true;

    reportError.hidden = true;


    try {
        const data = await requestReport(url);

        if (selected === "stock") {
            renderStockReport(data);
        }

        if (selected === "transactions") {
            renderTransactionReport(data);
        }

        if (selected === "expiry") {
            renderExpiryReport(data);
        }

    } catch (error) {
        console.error(error);

        reportError.textContent = error.message;
        reportError.hidden = false;


    } finally {

        reportBusy = false;

        searchButton.disabled = false;
        searchButton.setAttribute("aria-busy", "false");

        document.getElementById("search-report-text")
            .textContent = "ค้นหารายงาน";

        document.getElementById("print-report")
            .disabled = false;

    }

}

// =====================================
// CURRENT USER
// =====================================

async function loadReportUser() {
    const result = await requestReport("/api/auth/me");
    currentUser = result.user;

    const roles = {
        admin: "ผู้ดูแลระบบ",
        staff: "เจ้าหน้าที่ห้องพยาบาล",
        executive: "ผู้บริหาร"
    };

    document.getElementById("sidebar-user-name").textContent =
        currentUser.full_name;

    document.getElementById("sidebar-user-role").textContent =
        roles[currentUser.role] || "ผู้ใช้งาน";

    document.getElementById("topbar-user-name").textContent =
        currentUser.full_name;
}

// =====================================
// EVENTS
// =====================================

reportType.addEventListener("change", updateFilters);

reportForm.addEventListener("submit", event => {
    event.preventDefault();
    loadReport();
});

// พิมพ์รายงาน
document.getElementById("print-report")
    .addEventListener("click", () => {
        if (!tableBody.children.length) return;
        window.print();
    });

// ออกจากระบบ
document.getElementById("logout-button")
    .addEventListener("click", async () => {
        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({})
            });

            if (!response.ok) {
                throw new Error("ออกจากระบบไม่สำเร็จ");
            }

            window.location.href = "/";

        } catch (error) {
            reportError.textContent = error.message;
            reportError.hidden = false;
        }
    });

// =====================================
// INITIALIZE
// =====================================

async function initializeReports() {
    updateFilters();

    try {
        await loadReportUser();
        await loadReport();

    } catch (error) {
        reportError.textContent = error.message;
        reportError.hidden = false;
    }
}

initializeReports();
