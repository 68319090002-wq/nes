
"use strict";

const $ = id => document.getElementById(id);

let users = [];

const roleNames = {
    admin: "ผู้ดูแลระบบ",
    staff: "เจ้าหน้าที่ห้องพยาบาล",
    executive: "ผู้บริหาร"
};

async function api(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options.headers
        }
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(
            data.message || `HTTP ${response.status}`
        );
    }

    return data;
}

function showMessage(id, message, type = "success") {
    $(id).textContent = message;
    $(id).className = type;
}

async function checkAuth() {
    const data = await api("/api/auth/me");
    const user = data.user || data.data;

    if (!user || user.role !== "admin") {
        alert("หน้านี้สำหรับผู้ดูแลระบบเท่านั้น");
        location.replace("/index.html");
        return false;
    }

    $("currentUser").textContent =
        user.full_name || user.fullName || user.username;

    return true;
}

async function loadUsers() {
    try {
        const data = await api("/api/users");

        users = data.users || [];

        $("totalUsers").textContent = users.length;

        $("totalAdmin").textContent =
            users.filter(u => u.role === "admin").length;

        $("totalStaff").textContent =
            users.filter(u => u.role === "staff").length;

        $("totalExecutive").textContent =
            users.filter(u => u.role === "executive").length;

        renderUsers();

    } catch (error) {
        showMessage("message", error.message, "error");
    }
}

function createCell(row, value) {
    const td = document.createElement("td");
    td.textContent = value;
    row.appendChild(td);
    return td;
}

function renderUsers() {
    const keyword =
        $("searchInput").value.trim().toLowerCase();

    const filtered = users.filter(user =>
        [
            user.username,
            user.full_name,
            roleNames[user.role]
        ].some(value =>
            String(value || "")
                .toLowerCase()
                .includes(keyword)
        )
    );

    const tbody = $("usersTable");
    tbody.replaceChildren();

    if (!filtered.length) {
        const row = tbody.insertRow();
        const cell = createCell(row, "ไม่พบข้อมูลผู้ใช้งาน");
        cell.colSpan = 6;
        cell.style.textAlign = "center";
        return;
    }

    filtered.forEach((user, index) => {
        const row = tbody.insertRow();
        const active = Number(user.is_active) === 1;

        createCell(row, index + 1);
        createCell(row, user.username);
        createCell(row, user.full_name);
        createCell(row, roleNames[user.role] || user.role);

        const statusCell = row.insertCell();
        const badge = document.createElement("span");

        badge.className =
            `status ${active ? "enabled" : "disabled"}`;

        badge.textContent =
            active ? "เปิดใช้งาน" : "ปิดใช้งาน";

        statusCell.appendChild(badge);

        const actionCell = row.insertCell();
        const button = document.createElement("button");

        button.className = active
            ? "action action-disable"
            : "action action-enable";
        button.textContent =
            active ? "ปิดบัญชี" : "เปิดบัญชี";

        // ไม่อนุญาตให้เปลี่ยนสถานะ Admin ผ่านหน้านี้
        button.disabled = user.role === "admin";

        button.addEventListener("click", () => {
            changeStatus(user, button);
        });

        actionCell.appendChild(button);
    });
}

async function changeStatus(user, button) {
    const nextStatus = Number(user.is_active) !== 1;

    const action = nextStatus
        ? "เปิดใช้งาน"
        : "ปิดใช้งาน";

    if (!confirm(`ยืนยัน${action}บัญชี ${user.username}?`)) {
        return;
    }

    button.disabled = true;

    try {

        await api(`/api/users/${user.user_id}/status`, {
            method: "PATCH",
            body: JSON.stringify({
                is_active: Number(nextStatus) === 1
            })
        });


        showMessage("message", "เปลี่ยนสถานะสำเร็จ");

        await loadUsers();

    } catch (error) {
        showMessage("message", error.message, "error");
        button.disabled = false;
    }
}

function openModal() {
    $("userForm").reset();
    $("formMessage").textContent = "";
    $("userModal").hidden = false;
    $("username").focus();
}

function closeModal() {
    $("userModal").hidden = true;
    $("userForm").reset();
}

$("addBtn").addEventListener("click", openModal);

$("cancelBtn").addEventListener("click", closeModal);

$("searchInput").addEventListener("input", renderUsers);

$("userForm").addEventListener("submit", async event => {
    event.preventDefault();

    const payload = {
        username: $("username").value.trim(),
        full_name: $("fullName").value.trim(),
        password: $("password").value,
        role: $("role").value
    };

    $("saveBtn").disabled = true;

    try {
        await api("/api/users", {
            method: "POST",
            body: JSON.stringify(payload)
        });

        closeModal();

        showMessage("message", "เพิ่มผู้ใช้งานสำเร็จ");

        await loadUsers();

    } catch (error) {
        showMessage("formMessage", error.message, "error");

    } finally {
        $("saveBtn").disabled = false;
    }
});

$("logoutBtn").addEventListener("click", async () => {
    try {
        await api("/api/auth/logout", {
            method: "POST"
        });

        location.replace("/index.html");

    } catch (error) {
        showMessage("message", error.message, "error");
    }
});

async function init() {
    try {
        if (await checkAuth()) {
            await loadUsers();
        }
    } catch (error) {
        alert("กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบ");
        location.replace("/index.html");
    }
}

init();
