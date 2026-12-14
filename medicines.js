
const categoryFilter = document.getElementById("category-filter");
const categorySelect = document.getElementById("medicine-category");
const medicineDialog = document.getElementById("medicine-dialog");
const medicineForm = document.getElementById("medicine-form");
const tableBody = document.getElementById("medicine-table-body");

let currentMedicines = [];
let currentUser = null;

// เรียก API
async function apiRequest(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
        ...options
    });

    const data = await response.json();

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "เกิดข้อผิดพลาด");
    }

    return data;
}

// แสดงชื่อผู้ใช้งาน
function showUser(user) {
    currentUser = user;

    document.getElementById("sidebar-user-name").textContent =
        user.full_name;

    document.getElementById("topbar-user-name").textContent =
        user.full_name;

    const roles = {
        admin: "ผู้ดูแลระบบ",
        staff: "เจ้าหน้าที่ห้องพยาบาล",
        executive: "ผู้บริหาร"
    };

    document.getElementById("sidebar-user-role").textContent =
        roles[user.role] || user.role;

    if (user.role !== "admin") {
        document.getElementById("add-medicine-button").hidden = true;
    }
}

// แจ้งเตือน
function showPageMessage(message, error = false) {
    const box = document.getElementById("page-message");

    box.textContent = message;
    box.className = error
        ? "page-message error"
        : "page-message";

    box.hidden = false;
}

// เติมข้อมูลลงเซลล์ตาราง
function addCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "-";
    row.appendChild(cell);
    return cell;
}

// โหลดประเภทยา
async function loadCategories() {
    const result = await apiRequest("/api/medicines/categories");

    categoryFilter.replaceChildren();
    categorySelect.replaceChildren();

    const allOption = document.createElement("option");
    allOption.value = "";
    allOption.textContent = "ทุกประเภท";
    categoryFilter.appendChild(allOption);

    const selectOption = document.createElement("option");
    selectOption.value = "";
    selectOption.textContent = "เลือกประเภทยา";
    categorySelect.appendChild(selectOption);

    result.categories.forEach(category => {
        const option1 = document.createElement("option");
        option1.value = category.category_id;
        option1.textContent = category.category_name;

        const option2 = option1.cloneNode(true);

        categoryFilter.appendChild(option1);
        categorySelect.appendChild(option2);
    });
}

// โหลดข้อมูลยา
async function loadMedicines() {
    const search = document.getElementById("search-input").value.trim();
    const categoryId = categoryFilter.value;

    const params = new URLSearchParams();

    if (search) params.set("search", search);
    if (categoryId) params.set("category_id", categoryId);

    const result = await apiRequest(
        `/api/medicines?${params.toString()}`
    );

    currentMedicines = result.medicines;

    renderMedicines(currentMedicines);

    document.getElementById("medicine-count").textContent =
        `${result.total} รายการ`;
}

// แสดงรายการยา
function renderMedicines(items) {
    tableBody.replaceChildren();

    if (!items || items.length === 0) {
        const row = document.createElement("tr");
        const cell = addCell(
            row,
            "ไม่พบข้อมูลยา กรุณาเพิ่มข้อมูลยา"
        );

        cell.colSpan = 7;
        cell.className = "empty-state";

        tableBody.appendChild(row);
        return;
    }

    items.forEach(medicine => {
        const row = document.createElement("tr");

        addCell(row, medicine.medicine_code);
        addCell(row, medicine.medicine_name);
        addCell(row, medicine.category_name);
        addCell(row, medicine.unit);

        addCell(
            row,
            Number(medicine.available_stock).toLocaleString("th-TH")
        );

        addCell(
            row,
            Number(medicine.min_stock).toLocaleString("th-TH")
        );

        const actionCell = document.createElement("td");
        const actionGroup = document.createElement("div");
        actionGroup.className = "action-group";

        if (currentUser && currentUser.role === "admin") {
            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "action-button edit-button";
            editButton.textContent = "แก้ไข";

            editButton.addEventListener("click", () => {
                openEditForm(medicine.medicine_id);
            });

            const disableButton = document.createElement("button");
            disableButton.type = "button";
            disableButton.className = "action-button disable-button";
            disableButton.textContent = "ปิดใช้งาน";

            disableButton.addEventListener("click", () => {
                deactivateMedicine(medicine.medicine_id);
            });

            actionGroup.append(editButton, disableButton);
        } else {
            actionGroup.textContent = "ดูข้อมูล";
        }

        actionCell.appendChild(actionGroup);
        row.appendChild(actionCell);

        tableBody.appendChild(row);
    });
}

// เปิดหน้าต่างเพิ่มยา
function openAddForm() {
    medicineForm.reset();

    document.getElementById("medicine-id").value = "";
    document.getElementById("dialog-title").textContent =
        "เพิ่มข้อมูลยา";

    document.getElementById("save-button").textContent =
        "บันทึกข้อมูลยา";

    document.getElementById("form-message").textContent = "";

    document.getElementById("min-stock").value = 0;

    medicineDialog.showModal();
}

// เปิดหน้าต่างแก้ไขยา
function openEditForm(id) {
    const medicine = currentMedicines.find(
        item => item.medicine_id === id
    );

    if (!medicine) return;

    medicineForm.reset();

    document.getElementById("medicine-id").value =
        medicine.medicine_id;

    document.getElementById("medicine-code").value =
        medicine.medicine_code;

    document.getElementById("medicine-name").value =
        medicine.medicine_name;

    document.getElementById("generic-name").value =
        medicine.generic_name || "";

    document.getElementById("medicine-category").value =
        medicine.category_id;

    document.getElementById("medicine-unit").value =
        medicine.unit;

    document.getElementById("min-stock").value =
        medicine.min_stock;

    document.getElementById("medicine-description").value =
        medicine.description || "";

    document.getElementById("dialog-title").textContent =
        "แก้ไขข้อมูลยา";

    document.getElementById("save-button").textContent =
        "บันทึกการแก้ไข";

    document.getElementById("form-message").textContent = "";

    medicineDialog.showModal();
}

// บันทึกข้อมูลยา
medicineForm.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("medicine-id").value;

    const payload = {
        medicine_code:
            document.getElementById("medicine-code").value.trim(),

        medicine_name:
            document.getElementById("medicine-name").value.trim(),

        generic_name:
            document.getElementById("generic-name").value.trim(),

        category_id:
            Number(document.getElementById("medicine-category").value),

        unit:
            document.getElementById("medicine-unit").value,

        min_stock:
            Number(document.getElementById("min-stock").value),

        description:
            document.getElementById("medicine-description").value.trim()
    };

    const button = document.getElementById("save-button");

    button.disabled = true;

    try {
        const url = id
            ? `/api/medicines/${encodeURIComponent(id)}`
            : "/api/medicines";

        const method = id ? "PUT" : "POST";

        await apiRequest(url, {
            method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        });

        medicineDialog.close();

        showPageMessage(
            id ? "แก้ไขข้อมูลยาสำเร็จ" : "เพิ่มข้อมูลยาสำเร็จ"
        );

        await loadMedicines();

    } catch (error) {
        document.getElementById("form-message").textContent =
            error.message;

    } finally {
        button.disabled = false;
    }
});

// ปิดการใช้งานยา
async function deactivateMedicine(id) {
    const medicine = currentMedicines.find(
        item => item.medicine_id === id
    );

    if (!medicine) return;

    const confirmed = confirm(
        `ต้องการปิดการใช้งานยา "${medicine.medicine_name}" หรือไม่?`
    );

    if (!confirmed) return;

    try {
        await apiRequest(`/api/medicines/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        showPageMessage("ปิดการใช้งานยาเรียบร้อยแล้ว");

        await loadMedicines();

    } catch (error) {
        showPageMessage(error.message, true);
    }
}

// ปุ่มต่าง ๆ
document.getElementById("add-medicine-button")
    .addEventListener("click", openAddForm);

document.getElementById("close-dialog")
    .addEventListener("click", () => medicineDialog.close());

document.getElementById("cancel-button")
    .addEventListener("click", () => medicineDialog.close());

document.getElementById("search-button")
    .addEventListener("click", () => {
        loadMedicines().catch(error =>
            showPageMessage(error.message, true)
        );
    });

categoryFilter.addEventListener("change", () => {
    loadMedicines().catch(error =>
        showPageMessage(error.message, true)
    );
});

document.getElementById("search-input")
    .addEventListener("keydown", event => {
        if (event.key === "Enter") {
            loadMedicines().catch(error =>
                showPageMessage(error.message, true)
            );
        }
    });

// ออกจากระบบ
document.getElementById("logout-button")
    .addEventListener("click", async () => {
        try {
            await apiRequest("/api/auth/logout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({})
            });

            window.location.href = "/";

        } catch (error) {
            showPageMessage(error.message, true);
        }
    });

// เริ่มต้นระบบ
async function initializeMedicinePage() {
    try {
        const response = await fetch("/api/auth/me", {
            credentials: "same-origin",
            cache: "no-store"
        });

        if (!response.ok) {
            window.location.href = "/";
            return;
        }

        const result = await response.json();

        showUser(result.user);

        await loadCategories();
        await loadMedicines();

    } catch (error) {
        showPageMessage(
            error.message || "ไม่สามารถเปิดหน้าจัดการยาได้",
            true
        );
    }
}

initializeMedicinePage();
