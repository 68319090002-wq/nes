
const medicineSelect = document.getElementById("medicine-id");
const stockForm = document.getElementById("stock-in-form");
const submitButton = document.getElementById("submit-stock-button");

let currentUser = null;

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

// แสดงข้อมูลในเซลล์อย่างปลอดภัย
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

// กำหนดวันขั้นต่ำของวันหมดอายุ
function setExpiryMinimum() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Bangkok",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const dateParts = {};

    parts.forEach(part => {
        dateParts[part.type] = part.value;
    });

    const today =
        `${dateParts.year}-${dateParts.month}-${dateParts.day}`;

    document.getElementById("expiry-date").min = today;
}

// โหลดข้อมูลยาในระบบ
async function loadMedicines() {
    const result = await getApi("/api/medicines");

    medicineSelect.replaceChildren();

    const firstOption = document.createElement("option");
    firstOption.value = "";
    firstOption.textContent = result.medicines.length
        ? "เลือกชื่อยา"
        : "ยังไม่มีข้อมูลยาในระบบ";

    medicineSelect.appendChild(firstOption);

    result.medicines.forEach(medicine => {
        const option = document.createElement("option");

        option.value = medicine.medicine_id;
        option.textContent =
            `${medicine.medicine_code} - ${medicine.medicine_name}`;

        medicineSelect.appendChild(option);
    });
}

// โหลดล็อตยาในคลัง
async function loadBatches() {
    const tbody = document.getElementById("batch-table-body");

    try {
        const result = await getApi("/api/stock/batches");

        tbody.replaceChildren();

        if (result.batches.length === 0) {
            const row = document.createElement("tr");
            const cell = addCell(
                row,
                "ยังไม่มีรายการล็อตยาในคลัง"
            );

            cell.colSpan = 6;
            cell.className = "empty-state";

            tbody.appendChild(row);
            return;
        }

        result.batches.forEach(batch => {
            const row = document.createElement("tr");

            addCell(row, batch.medicine_code);
            addCell(row, batch.medicine_name);
            addCell(row, batch.batch_no);
            addCell(row, formatDate(batch.expiry_date));

            addCell(
                row,
                Number(batch.qty_received_total).toLocaleString("th-TH")
            );

            addCell(
                row,
                `${Number(batch.qty_remaining).toLocaleString("th-TH")} ${batch.unit}`
            );

            tbody.appendChild(row);
        });

    } catch (error) {
        tbody.replaceChildren();

        const row = document.createElement("tr");
        const cell = addCell(row, error.message);
        cell.colSpan = 6;
        cell.className = "empty-state";

        tbody.appendChild(row);
    }
}

// โหลดประวัติธุรกรรม
async function loadTransactions() {
    const tbody = document.getElementById("transaction-table-body");

    try {
        const result = await getApi("/api/stock/transactions");

        tbody.replaceChildren();

        if (result.transactions.length === 0) {
            const row = document.createElement("tr");
            const cell = addCell(
                row,
                "ยังไม่มีประวัติการรับเข้าและเบิกจ่าย"
            );

            cell.colSpan = 5;
            cell.className = "empty-state";

            tbody.appendChild(row);
            return;
        }

        result.transactions.forEach(transaction => {
            const row = document.createElement("tr");

            addCell(row, formatDate(transaction.transaction_date));
            addCell(row, transaction.reference_no || "-");

            const typeCell = document.createElement("td");
            const badge = document.createElement("span");

            if (transaction.transaction_type === "IN") {
                badge.className = "status-badge in";
                badge.textContent = "รับยาเข้า";
            } else {
                badge.className = "status-badge out";
                badge.textContent = "เบิกจ่าย";
            }

            typeCell.appendChild(badge);
            row.appendChild(typeCell);

            addCell(
                row,
                Number(transaction.total_quantity).toLocaleString("th-TH")
            );

            addCell(row, transaction.full_name);

            tbody.appendChild(row);
        });

    } catch (error) {
        tbody.replaceChildren();

        const row = document.createElement("tr");
        const cell = addCell(row, error.message);
        cell.colSpan = 5;
        cell.className = "empty-state";

        tbody.appendChild(row);
    }
}

// โหลดข้อมูลผู้ใช้งาน
async function loadCurrentUser() {
    const result = await getApi("/api/auth/me");

    currentUser = result.user;

    document.getElementById("sidebar-user-name").textContent =
        currentUser.full_name;

    document.getElementById("topbar-user-name").textContent =
        currentUser.full_name;

    const roleNames = {
        admin: "ผู้ดูแลระบบ",
        staff: "เจ้าหน้าที่ห้องพยาบาล",
        executive: "ผู้บริหาร"
    };

    document.getElementById("sidebar-user-role").textContent =
        roleNames[currentUser.role] || "ผู้ใช้งาน";

    // ผู้บริหารไม่มีสิทธิ์รับยาเข้า
    if (currentUser.role === "executive") {
        document.getElementById("stock-form-section").hidden = true;

        showPageMessage(
            "บัญชีผู้บริหารสามารถตรวจสอบข้อมูลคลังยาได้ แต่ไม่มีสิทธิ์รับยาเข้า",
            "error"
        );
    }
}

// บันทึกข้อมูลรับยาเข้า
stockForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser ||
        !["admin", "staff"].includes(currentUser.role)) {
        showPageMessage(
            "บัญชีของคุณไม่มีสิทธิ์รับยาเข้า",
            "error"
        );
        return;
    }

    const payload = {
        medicine_id: Number(medicineSelect.value),

        batch_no:
            document.getElementById("batch-no").value.trim(),

        expiry_date:
            document.getElementById("expiry-date").value,

        quantity:
            Number(document.getElementById("quantity").value),

        reference_no:
            document.getElementById("reference-no").value.trim(),

        note:
            document.getElementById("note").value.trim()
    };

    if (!payload.medicine_id) {
        showPageMessage("กรุณาเลือกชื่อยา", "error");
        return;
    }

    if (!Number.isSafeInteger(payload.quantity) ||
        payload.quantity <= 0) {
        showPageMessage(
            "จำนวนรับเข้าต้องเป็นจำนวนเต็มมากกว่าศูนย์",
            "error"
        );
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "กำลังบันทึก...";

    try {
        const result = await postApi(
            "/api/stock/in",
            payload
        );

        showPageMessage(
            `${result.message} จำนวน ${result.data.quantity.toLocaleString("th-TH")} หน่วย`
        );

        stockForm.reset();
        setExpiryMinimum();

        await Promise.all([
            loadBatches(),
            loadTransactions()
        ]);

    } catch (error) {
        showPageMessage(error.message, "error");

    } finally {
        submitButton.disabled = false;
        submitButton.textContent = "บันทึกรับยาเข้า";
    }
});

// รีเฟรชข้อมูลล็อตยา
document.getElementById("refresh-batches")
    .addEventListener("click", async () => {
        try {
            await loadBatches();
            showPageMessage("รีเฟรชข้อมูลเรียบร้อยแล้ว");
        } catch (error) {
            showPageMessage(error.message, "error");
        }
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
async function initializeStockPage() {
    setExpiryMinimum();

    try {
        await loadCurrentUser();

        if (currentUser.role === "executive") {
            await loadBatches();
            await loadTransactions();
            return;
        }

        await Promise.all([
            loadMedicines(),
            loadBatches(),
            loadTransactions()
        ]);

    } catch (error) {
        showPageMessage(error.message, "error");
    }
}

initializeStockPage();
