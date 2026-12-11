const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const app = express();
app.use(express.json());

// ==================== Login Page Routes ====================
app.get("/", (req, res) => {
    res.type("html").send(fs.readFileSync(path.join(__dirname, "cl.html"), "utf8"));
});

app.get("/cl.css", (req, res) => {
    res.type("css").send(fs.readFileSync(path.join(__dirname, "cl.css"), "utf8"));
});

app.get("/cl.js", (req, res) => {
    res.type("js").send(fs.readFileSync(path.join(__dirname, "cl.js"), "utf8"));
});

// ==================== Dashboard Page Routes ====================
app.get("/dashboard", (req, res) => {
    const dashboardPath = fs.existsSync(path.join(__dirname, "dashboard.html"))
        ? path.join(__dirname, "dashboard.html")
        : path.join(__dirname, "dasborad.html");

    res.type("html").send(fs.readFileSync(dashboardPath, "utf8"));
});

app.get("/dashboard.css", (req, res) => {
    res.type("css").send(fs.readFileSync(path.join(__dirname, "dashboard.css"), "utf8"));
});

app.get("/dashboard.js", (req, res) => {
    res.type("js").send(fs.readFileSync(path.join(__dirname, "dashboard.js"), "utf8"));
});

// ==================== OTP Storage & Gmail Setup ====================
const otpStore = new Map();

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// Helper: Extract clean display name from any Gmail address
function extractNameFromEmail(email) {
    const localPart = email.split("@")[0];
    const firstWord = localPart.split(/[._\-0-9]+/).filter(Boolean)[0] || "User";
    let cleanName = firstWord.charAt(0).toUpperCase() + firstWord.slice(1).toLowerCase();

    // Handle combined prefixes like "vikashthakur3438@gmail.com" -> "Vikash"
    if (cleanName.toLowerCase().startsWith("vikash")) {
        cleanName = "Vikash";
    }

    return cleanName;
}

// ==================== Send OTP Route ====================
app.post("/send-otp", async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email address."
        });
    }

    const existing = otpStore.get(email);
    if (existing && Date.now() < existing.expiresAt) {
        return res.status(429).json({
            success: false,
            message: "Please wait before requesting another OTP."
        });
    }

    const otp = String(Math.floor(1000 + Math.random() * 9000));

    otpStore.set(email, {
        otp,
        expiresAt: Date.now() + 60 * 1000,
        attempts: 0
    });

    try {
        await transporter.sendMail({
            from: process.env.GMAIL_USER,
            to: email,
            subject: "Your Cl Compliance Login OTP",
            text: `Your OTP is ${otp}. It is valid for 60 seconds. Do not share it with anyone.`
        });

        console.log("OTP sent to:", email);
        res.json({
            success: true,
            message: "OTP sent successfully!"
        });
    } catch (error) {
        otpStore.delete(email);
        console.error("Email error:", error.message);
        res.status(500).json({
            success: false,
            message: "Gmail error: " + error.message
        });
    }
});

// ==================== Verify OTP Route ====================
app.post("/verify-otp", (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    const saved = otpStore.get(email);

    if (!saved || Date.now() >= saved.expiresAt) {
        otpStore.delete(email);
        return res.status(400).json({
            success: false,
            message: "OTP expired. Please request a new one."
        });
    }

    saved.attempts++;
    if (saved.attempts > 5) {
        otpStore.delete(email);
        return res.status(429).json({
            success: false,
            message: "Too many attempts. Request a new OTP."
        });
    }

    if (saved.otp !== otp) {
        return res.status(400).json({
            success: false,
            message: "Incorrect OTP. Please try again."
        });
    }

    otpStore.delete(email);

    const userName = extractNameFromEmail(email);

    res.json({
        success: true,
        message: "Email verified successfully!",
        userName,
        email
    });
});

// ==================== Start Server ====================
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});