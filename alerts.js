
// =====================================
// MEDICINE ALERT SYSTEM
// =====================================

const alertError = document.getElementById("alert-error");

// ชื่อบทบาท
const roleNames = {
    admin: "ผู้ดูแลระบบ",
    staff: "เจ้าหน้าที่ห้องพยาบาล",
    executive: "ผู้บริหาร"
};

// แสดงวันที่
function formatAlertDate(value) {
    if (!value) return "-";

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T12:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// เพิ่มข้อมูลในเซลล์
function addAlertCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "-";
    row.appendChild(cell);
    return cell;
}

// แสดงแถวว่าง
function showAlertEmpty(tbodyId, message, columns) {
    const tbody = document.getElementById(tbodyId);
    tbody.replaceChildren();

    const row = document.createElement("tr");
    const cell = addAlertCell(row, message);

    cell.colSpan = columns;
    cell.className = "empty-state";

    tbody.appendChild(row);
}

// เพิ่มข้อมูลจำนวนยา
function formatQuantity(quantity, unit) {
    return `${Number(quantity || 0).toLocaleString("th-TH")} ${unit}`;
}

// =====================================
// แสดงยาหมดสต็อก
// =====================================
function renderOutOfStock(items) {
    const tbody = document.getElementById("out-of-stock-body");

    tbody.replaceChildren();

    document.getElementById("out-label").textContent =
        `${items.length} รายการ`;

    if (items.length === 0) {
        showAlertEmpty(
            "out-of-stock-body",
            "ไม่มีรายการยาหมดสต็อก",
            5
        );
        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        addAlertCell(row, item.medicine_code);
        addAlertCell(row, item.medicine_name);
        addAlertCell(row, item.unit);
        addAlertCell(row, formatQuantity(item.available_stock, item.unit));
        addAlertCell(row, formatQuantity(item.min_stock, item.unit));

        tbody.appendChild(row);
    });
}

// =====================================
// แสดงยาใกล้หมด
// =====================================
function renderLowStock(items) {
    const tbody = document.getElementById("low-stock-body");

    tbody.replaceChildren();

    document.getElementById("low-label").textContent =
        `${items.length} รายการ`;

    if (items.length === 0) {
        showAlertEmpty(
            "low-stock-body",
            "ไม่มีรายการยาใกล้หมด",
            5
        );
        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        addAlertCell(row, item.medicine_code);
        addAlertCell(row, item.medicine_name);
        addAlertCell(row, item.unit);
        addAlertCell(row, formatQuantity(item.available_stock, item.unit));
        addAlertCell(row, formatQuantity(item.min_stock, item.unit));

        tbody.appendChild(row);
    });
}

// =====================================
// แสดงยาหมดอายุ
// =====================================
function renderExpired(items) {
    const tbody = document.getElementById("expired-body");

    tbody.replaceChildren();

    document.getElementById("expired-label").textContent =
        `${items.length} ล็อต`;

    if (items.length === 0) {
        showAlertEmpty(
            "expired-body",
            "ไม่มีล็อตยาหมดอายุที่มีจำนวนคงเหลือ",
            5
        );
        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        addAlertCell(row, item.medicine_code);
        addAlertCell(row, item.medicine_name);
        addAlertCell(row, item.batch_no);
        addAlertCell(row, formatAlertDate(item.expiry_date));
        addAlertCell(row, formatQuantity(item.qty_remaining, item.unit));

        tbody.appendChild(row);
    });
}

// =====================================
// แสดงยาใกล้หมดอายุ
// =====================================
function renderExpiring(items) {
    const tbody = document.getElementById("expiring-body");

    tbody.replaceChildren();

    document.getElementById("expiring-label").textContent =
        `${items.length} ล็อต`;

    if (items.length === 0) {
        showAlertEmpty(
            "expiring-body",
            "ไม่มีล็อตยาใกล้หมดอายุใน 90 วัน",
            5
        );
        return;
    }

    items.forEach(item => {
        const row = document.createElement("tr");

        addAlertCell(row, item.medicine_code);
        addAlertCell(row, item.medicine_name);
        addAlertCell(row, item.batch_no);
        addAlertCell(row, formatAlertDate(item.expiry_date));
        addAlertCell(row, formatQuantity(item.qty_remaining, item.unit));

        tbody.appendChild(row);
    });
}

// =====================================
// แสดงข้อมูลสรุป
// =====================================
function renderSummary(summary) {
    const values = {
        "count-out-of-stock": summary.outOfStockCount,
        "count-low-stock": summary.lowStockCount,
        "count-expired": summary.expiredBatchCount,
        "count-expiring": summary.expiringBatchCount,
        "total-alerts": summary.totalAlerts
    };

    for (const [id, value] of Object.entries(values)) {
        document.getElementById(id).textContent =
            Number(value || 0).toLocaleString("th-TH");
    }
}

// =====================================
// โหลดข้อมูลแจ้งเตือนจาก API
// =====================================
async function loadAlerts() {
    alertError.hidden = true;

    const successBox = document.getElementById("alert-success");
    successBox.hidden = true;

    try {
        const response = await fetch("/api/alerts", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            window.location.href = "/";
            return;
        }

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || "ไม่สามารถโหลดข้อมูลแจ้งเตือนได้"
            );
        }

        // สรุปข้อมูล
        renderSummary(result.summary);

        // ตารางแจ้งเตือน
        renderOutOfStock(result.outOfStock || []);
        renderLowStock(result.lowStock || []);
        renderExpired(result.expired || []);
        renderExpiring(result.expiring || []);

        // เวลาที่ตรวจสอบล่าสุด
        document.getElementById("last-checked").textContent =
            new Date().toLocaleString("th-TH", {
                dateStyle: "medium",
                timeStyle: "short"
            });

        return true;

    } catch (error) {
        console.error("Alert loading error:", error);

        alertError.textContent = error.message;
        alertError.hidden = false;

        return false;
    }
}

// =====================================
// โหลดข้อมูลผู้ใช้งาน
// =====================================
async function loadAlertUser() {
    const response = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store"
    });

    if (!response.ok) {
        window.location.href = "/";
        throw new Error("กรุณาเข้าสู่ระบบใหม่");
    }

    const result = await response.json();
    const user = result.user;

    document.getElementById("sidebar-user-name").textContent =
        user.full_name;

    document.getElementById("topbar-user-name").textContent =
        user.full_name;

    document.getElementById("sidebar-user-role").textContent =
        roleNames[user.role] || "ผู้ใช้งาน";
}


// =====================================
// ปุ่มรีเฟรช + VISUAL FEEDBACK
// =====================================

document.getElementById("refresh-alerts")
    .addEventListener("click", async () => {

        const button =
            document.getElementById("refresh-alerts");

        const buttonText =
            document.getElementById("refresh-alerts-text");

        // ป้องกันการกดซ้ำ
        if (!buttonText || button.disabled) return;

        // แสดงสถานะกำลังตรวจสอบ
        button.disabled = true;
        button.setAttribute("aria-busy", "true");

        buttonText.textContent = "กำลังตรวจสอบ...";

        try {

            const success = await loadAlerts();

            if (success) {

                const successBox =
                    document.getElementById("alert-success");

                successBox.textContent =
                    "ตรวจสอบข้อมูลคลังยาล่าสุดเรียบร้อยแล้ว";

                successBox.hidden = false;

            }

        } finally {

            // คืนสถานะปุ่ม
            button.disabled = false;
            button.setAttribute("aria-busy", "false");

            buttonText.textContent = "รีเฟรชข้อมูล";

        }

    });



// =====================================
// ออกจากระบบ
// =====================================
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
            alert(error.message);
        }
    });

// =====================================
// เริ่มต้นหน้าแจ้งเตือน
// =====================================
async function initializeAlerts() {
    try {
        await loadAlertUser();
        await loadAlerts();

    } catch (error) {
        console.error(error);
    }
}

initializeAlerts();
