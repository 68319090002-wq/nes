
const medicineSelect = document.getElementById("medicine-id");
const stockOutForm = document.getElementById("stock-out-form");
const submitButton = document.getElementById("submit-stock-button");
const submitButtonText = document.getElementById(
    "stock-out-submit-text"
);

const submitSpinner = submitButton.querySelector(
    ".stock-loading-spinner"
);

function setStockOutLoading(isLoading) {
    submitButton.setAttribute(
        "aria-busy",
        String(isLoading)
    );

    submitButtonText.textContent = isLoading
        ? "กำลังบันทึก..."
        : "บันทึกการเบิกจ่าย";

    submitSpinner.hidden = !isLoading;
}

let currentUser = null;
let currentAvailability = null;

// แสดงข้อความแจ้งเตือน
function showPageMessage(message, type = "success") {
    const element = document.getElementById("page-message");

    element.textContent = message;
    element.className = type === "error"
        ? "page-message error"
        : "page-message";

    element.hidden = false;
}

// เรียก API แบบ GET
async function getApi(url) {
    const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store"
    });

    const data = await response.json();

    if (response.status === 401) {
        window.location.href = "/";
        throw new Error("กรุณาเข้าสู่ระบบใหม่");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "ไม่สามารถโหลดข้อมูลได้");
    }

    return data;
}

// เรียก API แบบ POST
async function postApi(url, payload) {
    const response = await fetch(url, {
        method: "POST",
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (response.status === 401) {
        window.location.href = "/";
        throw new Error("กรุณาเข้าสู่ระบบใหม่");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "ไม่สามารถบันทึกข้อมูลได้");
    }

    return data;
}

// สร้างเซลล์ตารางอย่างปลอดภัย
function addCell(row, value) {
    const cell = document.createElement("td");
    cell.textContent = value ?? "-";
    row.appendChild(cell);
    return cell;
}

// แสดงวันที่
function formatDate(value) {
    if (!value) return "-";

    const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
        ? new Date(`${value}T12:00:00`)
        : new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return date.toLocaleDateString("th-TH", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

// ======================================
// CUSTOM CONFIRMATION MODAL
// ======================================

const dispenseDialog = document.getElementById(
    "dispense-confirm-dialog"
);

let confirmationResolver = null;

// แสดง Popup ยืนยันการเบิกยา
function askDispenseConfirmation(payload) {

    const medicine = currentAvailability.medicine;
    const quantity = Number(payload.quantity);
    const available = Number(currentAvailability.availableStock);

    // แสดงรายละเอียด
    document.getElementById("confirm-medicine-name").textContent =
        medicine.medicine_name;

    document.getElementById("confirm-quantity").textContent =
        `${quantity.toLocaleString("th-TH")} ${medicine.unit}`;

    document.getElementById("confirm-available").textContent =
        `${available.toLocaleString("th-TH")} ${medicine.unit}`;

    document.getElementById("confirm-remaining").textContent =
        `${(available - quantity).toLocaleString("th-TH")} ${medicine.unit}`;

    document.getElementById("confirm-reference").textContent =
        payload.reference_no || "-";

    // แสดงการจัดสรรล็อตตาม FEFO
    const batchList = document.getElementById("confirm-batch-list");
    batchList.replaceChildren();

    let remaining = quantity;

    currentAvailability.batches.forEach(batch => {

        if (remaining <= 0) return;

        const availableInBatch = Number(batch.qty_remaining);

        const take = Math.min(remaining, availableInBatch);

        if (take > 0) {
            const li = document.createElement("li");

            li.textContent =
                `${batch.batch_no} — ${take.toLocaleString("th-TH")} ${medicine.unit} (หมดอายุ ${formatDate(batch.expiry_date)})`;

            batchList.appendChild(li);

            remaining -= take;
        }
    });

    // เปิด Popup ตรงกลางหน้าจอ
    return new Promise(resolve => {

        if (dispenseDialog.open || confirmationResolver) {
            resolve(false);
            return;
        }

        confirmationResolver = resolve;
        dispenseDialog.showModal();
    });
}

// ปิด Popup และส่งผลการกดยืนยันกลับ
function closeDispenseConfirmation(confirmed) {

    if (dispenseDialog.open) {
        dispenseDialog.close();
    }

    const resolve = confirmationResolver;
    confirmationResolver = null;

    if (resolve) {
        resolve(confirmed);
    }
}

// ปุ่มยกเลิก
document.getElementById("cancel-dispense")
    .addEventListener("click", () => {
        closeDispenseConfirmation(false);
    });

// ปุ่มยืนยัน
document.getElementById("confirm-dispense")
    .addEventListener("click", () => {
        closeDispenseConfirmation(true);
    });

// กด ESC เพื่อยกเลิก
dispenseDialog.addEventListener("cancel", event => {
    event.preventDefault();
    closeDispenseConfirmation(false);
});

// คลิกพื้นที่ด้านนอก Popup เพื่อปิด
dispenseDialog.addEventListener("click", event => {

    const rect = dispenseDialog.getBoundingClientRect();

    const outside =
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom;

    if (outside) {
        closeDispenseConfirmation(false);
    }
});

// แสดงจำนวนพร้อมเบิก
function renderAvailability(result) {
    currentAvailability = result;

    const stockBox = document.getElementById("available-stock")
        .closest(".available-stock-box");

    const stockText = document.getElementById("available-stock");
    const message = document.getElementById("availability-message");

    const tbody = document.getElementById("available-batch-body");

    const total = Number(result.availableStock || 0);
    const unit = result.medicine.unit;

    stockText.textContent =
        `${total.toLocaleString("th-TH")} ${unit}`;

    message.textContent = total > 0
        ? "สามารถเบิกจ่ายได้ ระบบจะเลือกล็อตตามลำดับวันหมดอายุ"
        : "ไม่มีล็อตยาที่พร้อมเบิกในขณะนี้";

    stockBox.classList.toggle("no-stock", total <= 0);

    // กำหนดจำนวนสูงสุดตามสต็อกพร้อมเบิก
    const quantityInput = document.getElementById("quantity");

    quantityInput.max = total;
    quantityInput.value = "";

    submitButton.disabled =
        currentUser?.role === "executive" || total <= 0;

    tbody.replaceChildren();

    if (!result.batches || result.batches.length === 0) {
        const row = document.createElement("tr");
        const cell = addCell(
            row,
            "ไม่พบล็อตยาที่สามารถเบิกได้"
        );

        cell.colSpan = 3;
        cell.className = "empty-state";

        tbody.appendChild(row);
        return;
    }

    // ล็อตถูกเรียงจากวันหมดอายุก่อนสุด ตามหลัก FEFO
    result.batches.forEach(batch => {
        const row = document.createElement("tr");

        addCell(row, batch.batch_no);
        addCell(row, formatDate(batch.expiry_date));

        addCell(
            row,
            `${Number(batch.qty_remaining).toLocaleString("th-TH")} ${unit}`
        );

        tbody.appendChild(row);
    });
}

// แสดงข้อความเริ่มต้น
function showEmptyAvailability() {
    currentAvailability = null;

    document.getElementById("available-stock").textContent = "-";

    document.getElementById("availability-message").textContent =
        "กรุณาเลือกยาเพื่อตรวจสอบจำนวนคงเหลือ";

    document.getElementById("available-stock")
        .closest(".available-stock-box")
        .classList.remove("no-stock");

    document.getElementById("quantity").value = "";
    document.getElementById("quantity").removeAttribute("max");

    submitButton.disabled = true;

    const tbody = document.getElementById("available-batch-body");
    tbody.replaceChildren();

    const row = document.createElement("tr");
    const cell = addCell(row, "กรุณาเลือกยา");
    cell.colSpan = 3;
    cell.className = "empty-state";

    tbody.appendChild(row);
}

// โหลดข้อมูลยา
async function loadMedicines() {
    const result = await getApi("/api/medicines");

    medicineSelect.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = "เลือกชื่อยา";

    medicineSelect.appendChild(firstOption);

    result.medicines.forEach(medicine => {
        const option = document.createElement("option");

        option.value = medicine.medicine_id;

        option.textContent =
            `${medicine.medicine_code} - ${medicine.medicine_name}`;

        medicineSelect.appendChild(option);
    });
}

// ตรวจสอบจำนวนยาตามรายการที่เลือก
async function loadAvailability(medicineId) {
    if (!medicineId) {
        showEmptyAvailability();
        return;
    }

    try {
        submitButton.disabled = true;

        document.getElementById("availability-message")
            .textContent = "กำลังตรวจสอบจำนวนยา...";

        const result = await getApi(
            `/api/stock/available/${encodeURIComponent(medicineId)}`
        );

        renderAvailability(result);

    } catch (error) {
        currentAvailability = null;
        showPageMessage(error.message, "error");
        showEmptyAvailability();
    }
}

// โหลดประวัติและแสดงเฉพาะการเบิกจ่าย
async function loadTransactions() {
    const tbody = document.getElementById("transaction-table-body");

    const result = await getApi("/api/stock/transactions");

    tbody.replaceChildren();

    const outgoing = result.transactions.filter(
        item => item.transaction_type === "OUT"
    );

    if (outgoing.length === 0) {
        const row = document.createElement("tr");
        const cell = addCell(
            row,
            "ยังไม่มีประวัติการเบิกจ่าย"
        );

        cell.colSpan = 5;
        cell.className = "empty-state";

        tbody.appendChild(row);
        return;
    }

    outgoing.forEach(transaction => {
        const row = document.createElement("tr");

        addCell(row, formatDate(transaction.transaction_date));
        addCell(row, transaction.reference_no || "-");

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");

        badge.className = "status-badge out";
        badge.textContent = "เบิกจ่าย";

        typeCell.appendChild(badge);
        row.appendChild(typeCell);

        addCell(
            row,
            Number(transaction.total_quantity).toLocaleString("th-TH")
        );

        addCell(row, transaction.full_name);

        tbody.appendChild(row);
    });
}

// โหลดผู้ใช้งานปัจจุบัน
async function loadCurrentUser() {
    const result = await getApi("/api/auth/me");

    currentUser = result.user;

    const roleNames = {
        admin: "ผู้ดูแลระบบ",
        staff: "เจ้าหน้าที่ห้องพยาบาล",
        executive: "ผู้บริหาร"
    };

    document.getElementById("sidebar-user-name").textContent =
        currentUser.full_name;

    document.getElementById("topbar-user-name").textContent =
        currentUser.full_name;

    document.getElementById("sidebar-user-role").textContent =
        roleNames[currentUser.role] || "ผู้ใช้งาน";

    if (currentUser.role === "executive") {
        document.getElementById("stock-out-form-section").hidden = true;

        showPageMessage(
            "บัญชีผู้บริหารสามารถตรวจสอบข้อมูลได้ แต่ไม่มีสิทธิ์เบิกจ่ายยา",
            "error"
        );
    }

    if (!["admin", "staff", "executive"].includes(currentUser.role)) {
        throw new Error("บทบาทผู้ใช้งานไม่ถูกต้อง");
    }
}

// เลือกยาแล้วตรวจสอบสต็อก
medicineSelect.addEventListener("change", async () => {
    await loadAvailability(medicineSelect.value);
});

// บันทึกการเบิกจ่าย
stockOutForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser ||
        !["admin", "staff"].includes(currentUser.role)) {
        showPageMessage(
            "บัญชีของคุณไม่มีสิทธิ์เบิกจ่ายยา",
            "error"
        );
        return;
    }

    if (!currentAvailability) {
        showPageMessage(
            "กรุณาเลือกยาและตรวจสอบจำนวนคงเหลือก่อน",
            "error"
        );
        return;
    }

    const quantity = Number(
        document.getElementById("quantity").value
    );

    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
        showPageMessage(
            "กรุณากรอกจำนวนเบิกเป็นจำนวนเต็มมากกว่าศูนย์",
            "error"
        );
        return;
    }

    if (quantity > currentAvailability.availableStock) {
        showPageMessage(
            "จำนวนที่ต้องการเบิกมากกว่าจำนวนยาที่พร้อมเบิก",
            "error"
        );
        return;
    }

    const payload = {
        medicine_id: Number(medicineSelect.value),
        quantity,

        reference_no:
            document.getElementById("reference-no").value.trim(),

        note:
            document.getElementById("note").value.trim()
    };

    const confirmed = await askDispenseConfirmation(payload);

    if (!confirmed) return;

    submitButton.disabled = true;
    setStockOutLoading(true);

    try {
        const result = await postApi("/api/stock/out", payload);

        const allocations = result.data.allocations
            .map(item =>
                `${item.batch_no}: ${item.quantity} หน่วย`
            )
            .join(", ");

        showPageMessage(
            `${result.message} จำนวน ${result.data.quantity} ${result.data.unit} (${allocations})`
        );

        // ล้างช่องจำนวนและหมายเหตุ แต่เก็บรายการยาที่เลือกไว้
        document.getElementById("quantity").value = "";
        document.getElementById("reference-no").value = "";
        document.getElementById("note").value = "";

        // โหลดจำนวนยาและประวัติใหม่
        await loadAvailability(medicineSelect.value);
        await loadTransactions();

    } catch (error) {
        showPageMessage(error.message, "error");

        // ตรวจสอบสต็อกใหม่ เผื่อมีรายการอื่นเปลี่ยนแปลง
        await loadAvailability(medicineSelect.value);

    } finally {
        setStockOutLoading(false);

        submitButton.disabled =
            !currentUser ||
            !["admin", "staff"].includes(currentUser.role) ||
            !currentAvailability ||
            currentAvailability.availableStock <= 0;
    }
});

// ปุ่มรีเฟรช
document.getElementById("refresh-availability")
    .addEventListener("click", async () => {
        if (!medicineSelect.value) {
            showPageMessage("กรุณาเลือกยาก่อนรีเฟรช", "error");
            return;
        }

        await loadAvailability(medicineSelect.value);
        showPageMessage("ตรวจสอบจำนวนยาล่าสุดแล้ว");
    });

// ออกจากระบบ
document.getElementById("logout-button")
    .addEventListener("click", async () => {

        try {
            await postApi("/api/auth/logout", {});
            window.location.href = "/";

        } catch (error) {
            showPageMessage(error.message, "error");
        }
    });

// เริ่มต้นระบบ
async function initializeStockOutPage() {
    showEmptyAvailability();

    try {
        await loadCurrentUser();

        await loadMedicines();
        await loadTransactions();

    } catch (error) {
        showPageMessage(error.message, "error");
    }
}

initializeStockOutPage();
