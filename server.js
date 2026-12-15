const express = require("express");
const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const app = express();
app.use(express.json());

// Disable browser caching so Chrome always loads the latest HTML/CSS/JS
app.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
    res.setHeader("Pragma", "no-cache");
    res.setHeader("Expires", "0");
    next();
});

// ==================== Page Routes ====================
app.get("/", (_req, res) => {
    res.type("html").send(fs.readFileSync(path.join(__dirname, "cl.html"), "utf8"));
});

app.get("/cl.css", (_req, res) => {
    res.type("css").send(fs.readFileSync(path.join(__dirname, "cl.css"), "utf8"));
});

app.get("/cl.js", (_req, res) => {
    res.type("js").send(fs.readFileSync(path.join(__dirname, "cl.js"), "utf8"));
});

app.get("/dashboard", (_req, res) => {
    const dashboardPath = fs.existsSync(path.join(__dirname, "dashboard.html"))
        ? path.join(__dirname, "dashboard.html")
        : path.join(__dirname, "dasborad.html");
    res.type("html").send(fs.readFileSync(dashboardPath, "utf8"));
});

app.get("/dashboard.css", (_req, res) => {
    res.type("css").send(fs.readFileSync(path.join(__dirname, "dashboard.css"), "utf8"));
});

app.get("/dashboard.js", (_req, res) => {
    res.type("js").send(fs.readFileSync(path.join(__dirname, "dashboard.js"), "utf8"));
});

// ==================== Gmail Transporter ====================
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// ==================== Stores for Email OTP & Google Authenticator ====================
const otpStore = new Map();
const SECRETS_FILE = path.join(__dirname, "google-auth-secrets.json");

function loadSecrets() {
    if (!fs.existsSync(SECRETS_FILE)) return {};
    try {
        return JSON.parse(fs.readFileSync(SECRETS_FILE, "utf8"));
    } catch (_e) {
        return {};
    }
}

function saveSecrets(data) {
    fs.writeFileSync(SECRETS_FILE, JSON.stringify(data, null, 2), "utf8");
}

// ==================== STEP 1 -> STEP 2: Send 4-Digit Email OTP ====================
app.post("/auth/send-otp", async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const username = String(req.body.username || "").trim().toLowerCase();

    if (!email || !email.includes("@")) {
        return res.status(400).json({ success: false, message: "Invalid email received by server: " + email });
    }

    const otp = String(Math.floor(1000 + Math.random() * 9000));
    otpStore.set(email, {
        otp,
        username,
        expiresAt: Date.now() + 2 * 60 * 1000
    });

    try {
        await transporter.sendMail({
            from: process.env.GMAIL_USER,
            to: email,
            subject: `UCC Portal Verification Code: ${otp}`,
            text: `Your UCC Compliance Portal 4-digit verification OTP is: ${otp}\n\nThis code expires in 2 minutes.`
        });
        console.log(`Step 2 OTP [${otp}] sent to ${email}`);
        res.json({ success: true });
    } catch (err) {
        otpStore.delete(email);
        res.status(500).json({ success: false, message: "Gmail send failed: " + err.message });
    }
});

// ==================== STEP 2 -> STEP 3: Verify Email OTP & Generate Google Authenticator QR ====================
app.post("/auth/verify-otp", async (req, res) => {
    const email = String(req.body.email || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").replace(/\D/g, "");

    const saved = otpStore.get(email);
    if (!saved || Date.now() > saved.expiresAt) {
        otpStore.delete(email);
        return res.status(400).json({ success: false, message: "OTP expired. Please request a new one." });
    }

    if (saved.otp !== otp) {
        return res.status(400).json({ success: false, message: "Incorrect 4-digit OTP." });
    }

    const username = saved.username || "vikash";
    otpStore.delete(email);

    const secrets = loadSecrets();
    let record = secrets[username];

    if (!record) {
        const secret = speakeasy.generateSecret({
            length: 20,
            name: `UCC Portal (${username})`,
            issuer: "UCC Compliance Portal"
        });
        record = {
            base32: secret.base32,
            otpauth_url: secret.otpauth_url,
            enrolled: false
        };
        secrets[username] = record;
        saveSecrets(secrets);
    }

    const qrDataUrl = await QRCode.toDataURL(record.otpauth_url);

    res.json({
        success: true,
        username,
        enrolled: record.enrolled,
        qrDataUrl,
        manualKey: record.base32
    });
});

// ==================== STEP 3: Verify 6-Digit Google Authenticator Code ====================
app.post("/auth/google-verify", (req, res) => {
    const username = String(req.body.username || "").trim().toLowerCase();
    const token = String(req.body.token || "").replace(/\D/g, "");

    const secrets = loadSecrets();
    const record = secrets[username];

    if (!record) {
        return res.status(400).json({ success: false, message: "Google Authenticator not set up for this user." });
    }

    const isValid = speakeasy.totp.verify({
        secret: record.base32,
        encoding: "base32",
        token,
        window: 1
    });

    if (!isValid) {
        return res.status(401).json({ success: false, message: "Invalid or expired 6-digit code." });
    }

    if (!record.enrolled) {
        record.enrolled = true;
        saveSecrets(secrets);
    }

    res.json({ success: true, message: "Google Authenticator verified!" });
});

// ==================== Reset QR Code If User Needs to Re-Scan ====================
app.post("/auth/google-reset", async (req, res) => {
    const username = String(req.body.username || "").trim().toLowerCase();
    const secrets = loadSecrets();

    const secret = speakeasy.generateSecret({
        length: 20,
        name: `UCC Portal (${username})`,
        issuer: "UCC Compliance Portal"
    });
    const record = {
        base32: secret.base32,
        otpauth_url: secret.otpauth_url,
        enrolled: false
    };
    secrets[username] = record;
    saveSecrets(secrets);

    const qrDataUrl = await QRCode.toDataURL(record.otpauth_url);
    res.json({
        success: true,
        enrolled: false,
        qrDataUrl,
        manualKey: record.base32
    });
});

// ==================== Start Server ====================
const PORT = 3000;
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
});