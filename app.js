
const authShell = document.getElementById("auth-shell");
const dashboardView = document.getElementById("dashboard-view");

const loadingView = document.getElementById("loading-view");
const setupView = document.getElementById("setup-view");
const loginView = document.getElementById("login-view");

const roleNames = {
    admin: "ผู้ดูแลระบบ",
    staff: "เจ้าหน้าที่ห้องพยาบาล",
    executive: "ผู้บริหาร"
};

// สลับหน้าจอ
function showAuthView(view) {
    dashboardView.hidden = true;
    authShell.hidden = false;

    loadingView.hidden = true;
    setupView.hidden = true;
    loginView.hidden = true;

    view.hidden = false;
}

// ส่งคำขอไปยัง API
async function sendRequest(url, data) {
    const response = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(data)
    });

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || "เกิดข้อผิดพลาด");
    }

    return result;
}

// แสดงข้อความแจ้งเตือน
function showMessage(id, message, type = "error") {
    const element = document.getElementById(id);

    element.textContent = message;
    element.className = `message ${type}`;
}

// เพิ่มข้อมูลในช่องตารางอย่างปลอดภัย
function createCell(value) {
    const td = document.createElement("td");
    td.textContent = value ?? "-";
    return td;
}

// แสดงวันที่
function formatDate(value) {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// ใส่ตัวเลขในการ์ด
function setStat(id, value) {
    const element = document.getElementById(id);

    element.textContent = Number(value || 0).toLocaleString("th-TH");
}

// แสดงรายการยาใกล้หมด
function renderLowStock(items) {
    const tbody = document.getElementById("low-stock-body");
    tbody.replaceChildren();

    if (!items || items.length === 0) {
        const tr = document.createElement("tr");
        const td = createCell("ยังไม่มีรายการยาใกล้หมด");
        td.colSpan = 3;
        td.className = "empty-state";
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    items.forEach(item => {
        const tr = document.createElement("tr");

        tr.appendChild(createCell(item.medicine_name));

        tr.appendChild(
            createCell(
                `${Number(item.available_stock).toLocaleString("th-TH")} ${item.unit}`
            )
        );

        tr.appendChild(
            createCell(
                `${Number(item.min_stock).toLocaleString("th-TH")} ${item.unit}`
            )
        );

        tbody.appendChild(tr);
    });
}

// แสดงรายการยาใกล้หมดอายุ
function renderExpiryAlerts(items) {
    const container = document.getElementById("expiry-list");
    container.replaceChildren();

    if (!items || items.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = "ยังไม่มีรายการแจ้งเตือนวันหมดอายุ";
        container.appendChild(empty);
        return;
    }

    items.forEach(item => {
        const row = document.createElement("div");
        row.className = "alert-item";

        const info = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = item.medicine_name;

        const detail = document.createElement("small");
        detail.textContent =
            `ล็อต ${item.batch_no} · คงเหลือ ${item.qty_remaining} ${item.unit}`;

        info.append(name, detail);

        const badge = document.createElement("span");

        if (item.status === "expired") {
            badge.className = "status-badge expired";
            badge.textContent = "หมดอายุ";
        } else {
            badge.className = "status-badge expiring";
            badge.textContent = "ใกล้หมดอายุ";
        }

        row.append(info, badge);
        container.appendChild(row);
    });
}

// แสดงประวัติการรับเข้าและเบิกจ่าย
function renderTransactions(items) {
    const tbody = document.getElementById("transaction-body");
    tbody.replaceChildren();

    if (!items || items.length === 0) {
        const tr = document.createElement("tr");
        const td = createCell("ยังไม่มีประวัติการรับเข้าและเบิกจ่าย");
        td.colSpan = 5;
        td.className = "empty-state";
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }

    items.forEach(item => {
        const tr = document.createElement("tr");

        tr.appendChild(createCell(formatDate(item.transaction_date)));
        tr.appendChild(createCell(item.reference_no || "-"));

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");

        if (item.transaction_type === "IN") {
            badge.className = "status-badge in";
            badge.textContent = "รับยาเข้า";
        } else {
            badge.className = "status-badge out";
            badge.textContent = "เบิกจ่าย";
        }

        typeCell.appendChild(badge);
        tr.appendChild(typeCell);

        tr.appendChild(createCell(item.item_count));
        tr.appendChild(createCell(item.full_name));

        tbody.appendChild(tr);
    });
}

// โหลดข้อมูล Dashboard จากฐานข้อมูล
async function loadDashboard() {
    const errorBox = document.getElementById("dashboard-error");
    errorBox.hidden = true;

    try {
        const response = await fetch("/api/dashboard", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.status === 401) {
            showAuthView(loginView);
            return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "ไม่สามารถโหลดข้อมูลได้"
            );
        }

        // แสดงข้อมูลผู้ใช้งาน
        const user = data.user || {};

        document.getElementById("sidebar-user-name").textContent =
            user.full_name || "ผู้ใช้งาน";

        document.getElementById("topbar-user-name").textContent =
            user.full_name || "ผู้ใช้งาน";

        document.getElementById("sidebar-user-role").textContent =
            roleNames[user.role] || "ผู้ใช้งาน";

        document.getElementById("today-date").textContent =
            new Date().toLocaleDateString("th-TH", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            });

        // แสดงข้อมูลสรุป
        const summary = data.summary || {};

        setStat("stat-medicines", summary.totalMedicines);
        setStat("stat-units", summary.totalUnits);
        setStat("stat-low-stock", summary.lowStockCount);
        setStat("stat-expired", summary.expiredBatchCount);
        setStat("stat-expiring", summary.expiringBatchCount);

        // แสดงข้อมูลในตาราง
        renderLowStock(data.lowStockMedicines);
        renderExpiryAlerts(data.expiryAlerts);
        renderTransactions(data.recentTransactions);

    } catch (error) {
        errorBox.textContent = error.message;
        errorBox.hidden = false;
        console.error("Dashboard error:", error);
    }
}

// แสดงหน้า Dashboard
async function showDashboard(user) {
    authShell.hidden = true;
    dashboardView.hidden = false;

    document.getElementById("sidebar-user-name").textContent =
        user.full_name || "ผู้ใช้งาน";

    document.getElementById("sidebar-user-role").textContent =
        roleNames[user.role] || "ผู้ใช้งาน";

    document.getElementById("topbar-user-name").textContent =
        user.full_name || "ผู้ใช้งาน";

    await loadDashboard();
}

// ตรวจสอบสถานะการเข้าสู่ระบบ
async function initializeApp() {
    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (response.ok) {
            const result = await response.json();
            await showDashboard(result.user);
            return;
        }

        const statusResponse = await fetch(
            "/api/auth/setup-status",
            { cache: "no-store" }
        );

        const status = await statusResponse.json();

        if (!statusResponse.ok) {
            throw new Error("ตรวจสอบสถานะระบบไม่สำเร็จ");
        }

        if (status.setupRequired) {
            showAuthView(setupView);
        } else {
            showAuthView(loginView);
        }

    } catch (error) {
        loadingView.textContent = error.message;
    }
}

// สร้างบัญชี Admin
document.getElementById("setup-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const username =
            document.getElementById("setup-username").value.trim();

        const fullName =
            document.getElementById("setup-name").value.trim();

        const password =
            document.getElementById("setup-password").value;

        const confirmPassword =
            document.getElementById("confirm-password").value;

        const button = event.currentTarget.querySelector('button[type="submit"]');

        if (password !== confirmPassword) {
            showMessage(
                "setup-message",
                "รหัสผ่านทั้งสองช่องไม่ตรงกัน"
            );
            return;
        }

        button.disabled = true;

        try {
            const result = await sendRequest(
                "/api/auth/setup-admin",
                { username, fullName, password }
            );

            await showDashboard(result.user);

        } catch (error) {
            showMessage("setup-message", error.message);

        } finally {
            button.disabled = false;
        }
    });

// เข้าสู่ระบบ
document.getElementById("login-form")
    .addEventListener("submit", async event => {

        event.preventDefault();

        const username =
            document.getElementById("login-username").value.trim();

        const password =
            document.getElementById("login-password").value;

        const button = event.currentTarget.querySelector('button[type="submit"]');

        button.disabled = true;

        try {
            const result = await sendRequest(
                "/api/auth/login",
                { username, password }
            );

            await showDashboard(result.user);

        } catch (error) {
            showMessage("login-message", error.message);

        } finally {
            button.disabled = false;
        }
    });

// ออกจากระบบ
document.getElementById("logout-button")
    .addEventListener("click", async () => {

        try {
            await sendRequest("/api/auth/logout", {});

            document.getElementById("login-form").reset();

            showAuthView(loginView);

        } catch (error) {
            alert(error.message);
        }
    });

// เริ่มต้นระบบ
initializeApp();
