
require("dotenv").config();
const medicineRoutes = require("./src/routes/medicine.routes");
const express = require("express");
const path = require("path");
const session = require("express-session");

const db = require("./src/config/database");
const authRoutes = require("./src/routes/auth.routes");

const app = express();
const PORT = process.env.PORT || 3000;
const dashboardRoutes = require("./src/routes/dashboard.routes");
const stockRoutes = require("./src/routes/stock.routes");
const alertsRoutes = require("./src/routes/alerts.routes");
const reportsRoutes = require("./src/routes/reports.routes");
const usersRoutes = require("./src/routes/users.routes");
// ตรวจสอบรหัสลับ Session
if (!process.env.SESSION_SECRET) {
    throw new Error("ไม่พบ SESSION_SECRET ในไฟล์ .env");
}

app.disable("x-powered-by");

// อ่านข้อมูลจากเว็บไซต์
app.use(express.json({ limit: "20kb" }));
app.use(express.urlencoded({ extended: false }));

// ระบบจัดการ Session
app.use(session({
    name: "college.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: 8 * 60 * 60 * 1000
    }
}));

// เปิดใช้งานไฟล์หน้าเว็บไซต์
app.use(express.static(path.join(__dirname, "public")));

// เชื่อมต่อระบบ Login
app.use("/api/auth", authRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/medicines", medicineRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/alerts", alertsRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/users", usersRoutes);
// หน้าแรกสำหรับทดสอบ
app.get("/", (req, res) => {
    res.send(`
        <h1 style="color: green;">
            College Infirmary Pharmacy App
        </h1>
        <p>ระบบจัดการคลังยาของห้องพยาบาล</p>
        <p>Server is running successfully!</p>
    `);
});

// ตรวจสอบเซิร์ฟเวอร์
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        message: "Server is running"
    });
});

// ตรวจสอบฐานข้อมูล
app.get("/api/db-check", (req, res) => {
    try {
        const result = db.prepare(`
            SELECT COUNT(*) AS total
            FROM medicine_categories
        `).get();

        res.json({
            success: true,
            message: "Database connected",
            categories: result.total
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            success: false,
            message: "Database error"
        });
    }
});

// เริ่มต้นเซิร์ฟเวอร์
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("College Infirmary Pharmacy App");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("--------------------------------");
});
