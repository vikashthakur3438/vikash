document.addEventListener("DOMContentLoaded", () => {
    const OPERATORS = {
        vikash: { password: "12345", displayName: "Vikash" },
        vishal: { password: "12345", displayName: "Vishal" }
    };

    // Exact elements from your cl.html
    const credentialsForm = document.getElementById("credentialsForm");
    const usernameInput = document.getElementById("usernameInput");
    const gmailInput = document.getElementById("gmailInput");
    const passwordInput = document.getElementById("passwordInput");
    const togglePasswordBtn = document.getElementById("togglePasswordBtn");
    const togglePasswordIcon = document.getElementById("togglePasswordIcon");
    const sendOtpBtn = document.getElementById("sendOtpBtn");
    const step1Feedback = document.getElementById("step1Feedback");
    const operatorRecognizedBadge = document.getElementById("operatorRecognizedBadge");

    const step1Panel = document.getElementById("step1Panel");
    const step2Panel = document.getElementById("step2Panel");
    const tabStep1 = document.getElementById("tabStep1");
    const tabStep2 = document.getElementById("tabStep2");

    const otpForm = document.getElementById("otpForm");
    const otpInput = document.getElementById("otpInput");
    const otpSentDescription = document.getElementById("otpSentDescription");
    const otpTimerText = document.getElementById("otpTimerText");
    const resendOtpBtn = document.getElementById("resendOtpBtn");
    const verifyOtpBtn = document.getElementById("verifyOtpBtn");
    const backToLoginBtn = document.getElementById("backToLoginBtn");
    const step2Feedback = document.getElementById("step2Feedback");

    let activeUser = null;
    let activeEmail = "";
    let timerInterval = null;

    // Live UTC Clock in Footer
    const liveUtcClock = document.getElementById("liveUtcClock");
    if (liveUtcClock) {
        setInterval(() => {
            liveUtcClock.textContent = new Date().toUTCString().slice(17, 25) + " UTC";
        }, 1000);
    }

    // Operator Badge Recognition
    if (usernameInput && operatorRecognizedBadge) {
        usernameInput.addEventListener("input", () => {
            const val = usernameInput.value.trim().toLowerCase();
            if (OPERATORS[val]) {
                operatorRecognizedBadge.textContent = "VERIFIED ID";
                operatorRecognizedBadge.classList.add("verified");
            } else {
                operatorRecognizedBadge.textContent = "READY";
                operatorRecognizedBadge.classList.remove("verified");
            }
        });
    }

    // Toggle Password Visibility
    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener("click", () => {
            const isHidden = passwordInput.type === "password";
            passwordInput.type = isHidden ? "text" : "password";
            if (togglePasswordIcon) {
                togglePasswordIcon.className = isHidden ? "ri-eye-line" : "ri-eye-off-line";
            }
        });
    }

    function setStep1Msg(msg, isError = true) {
        if (!step1Feedback) return;
        step1Feedback.textContent = msg;
        step1Feedback.style.color = isError ? "#fb7185" : "#38bdf8";
    }

    function setStep2Msg(msg, isError = true) {
        if (!step2Feedback) return;
        step2Feedback.textContent = msg;
        step2Feedback.style.color = isError ? "#fb7185" : "#38bdf8";
    }

    function switchToStep(stepNumber) {
        if (stepNumber === 1) {
            step1Panel.classList.add("active");
            step1Panel.style.display = "";
            step2Panel.classList.remove("active");
            step2Panel.style.display = "";
            tabStep1.classList.add("active");
            tabStep2.classList.remove("active");
        } else {
            step1Panel.classList.remove("active");
            step1Panel.style.display = "none";
            step2Panel.classList.add("active");
            step2Panel.style.display = "block";
            tabStep1.classList.remove("active");
            tabStep2.classList.add("active");
        }
    }

    function startOtpTimer() {
        clearInterval(timerInterval);
        let secondsLeft = 60;
        if (resendOtpBtn) resendOtpBtn.disabled = true;
        if (otpTimerText) otpTimerText.textContent = `Code expires in ${secondsLeft}s`;

        timerInterval = setInterval(() => {
            secondsLeft -= 1;
            if (secondsLeft <= 0) {
                clearInterval(timerInterval);
                if (otpTimerText) otpTimerText.textContent = "Code expired — click Resend OTP";
                if (resendOtpBtn) resendOtpBtn.disabled = false;
            } else {
                if (otpTimerText) otpTimerText.textContent = `Code expires in ${secondsLeft}s`;
            }
        }, 1000);
    }

    // ==================== STEP 1: Username + Gmail + Password ====================
    async function sendEmailOtp(e) {
        if (e) e.preventDefault();

        const rawUser = usernameInput.value.trim().toLowerCase();
        const email = gmailInput.value.trim().toLowerCase();
        const pass = passwordInput.value;

        const operator = OPERATORS[rawUser];
        if (!operator || pass !== operator.password) {
            setStep1Msg("Invalid operator username or password.");
            return;
        }
        if (!email || !email.includes("@")) {
            setStep1Msg("Please enter a valid @gmail.com address.");
            return;
        }

        sendOtpBtn.disabled = true;
        sendOtpBtn.querySelector("span").textContent = "DISPATCHING OTP...";
        setStep1Msg("");

        try {
            const res = await fetch("/auth/send-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username: rawUser, email })
            });

            const rawText = await res.text();
            let data;
            try {
                data = JSON.parse(rawText);
            } catch (_err) {
                throw new Error("Server returned invalid JSON. Ensure node server.js is running.");
            }

            if (!res.ok || !data.success) {
                throw new Error(data.message || "Failed to send OTP.");
            }

            activeUser = { rawUser, ...operator };
            activeEmail = email;

            if (otpSentDescription) {
                otpSentDescription.innerHTML = `Enter the 4-digit verification code dispatched to <strong>${email}</strong>.`;
            }

            switchToStep(2);
            startOtpTimer();
            if (otpInput) {
                otpInput.value = "";
                otpInput.focus();
            }
        } catch (err) {
            setStep1Msg(err.message);
        } finally {
            sendOtpBtn.disabled = false;
            sendOtpBtn.querySelector("span").textContent = "INITIALIZE OTP";
        }
    }

    if (credentialsForm) {
        credentialsForm.addEventListener("submit", sendEmailOtp);
    }

    if (resendOtpBtn) {
        resendOtpBtn.addEventListener("click", () => {
            setStep2Msg("Resending 4-digit OTP...", false);
            sendEmailOtp();
        });
    }

    if (backToLoginBtn) {
        backToLoginBtn.addEventListener("click", () => {
            clearInterval(timerInterval);
            switchToStep(1);
        });
    }

    // ==================== STEP 2: Verify 4-Digit Email OTP ====================
    if (otpForm) {
        otpForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const otp = otpInput.value.replace(/\D/g, "");

            if (otp.length !== 4) {
                setStep2Msg("Please enter the 4-digit OTP from your email.");
                return;
            }

            verifyOtpBtn.disabled = true;
            verifyOtpBtn.querySelector("span").textContent = "VERIFYING...";
            setStep2Msg("");

            try {
                const res = await fetch("/auth/verify-otp", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: activeEmail, otp })
                });
                const data = await res.json();

                if (!res.ok || !data.success) {
                    setStep2Msg(data.message || "Incorrect 4-digit OTP.");
                    verifyOtpBtn.disabled = false;
                    verifyOtpBtn.querySelector("span").textContent = "VERIFY & ENTER";
                    return;
                }

                clearInterval(timerInterval);
                renderGoogleAuthenticatorStep(data);
            } catch (_err) {
                setStep2Msg("Server error verifying OTP.");
                verifyOtpBtn.disabled = false;
                verifyOtpBtn.querySelector("span").textContent = "VERIFY & ENTER";
            }
        });
    }

    // ==================== STEP 3: Google Authenticator QR + 6-Digit Code ====================
    function renderGoogleAuthenticatorStep(qrData) {
        step2Panel.innerHTML = `
            <div class="heading-row">
                <h2 class="auth-heading">GOOGLE AUTHENTICATOR</h2>
                <span class="operator-pill verified">MFA REQUIRED</span>
            </div>
            <p class="auth-subtext">
                ${qrData.enrolled
                    ? "Open <strong>Google Authenticator</strong> on your phone and enter the 6-digit code:"
                    : "Open <strong>Google Authenticator</strong> → Tap <strong>+</strong> → <strong>Scan a QR code</strong>, then enter the 6-digit code:"}
            </p>

            ${!qrData.enrolled ? `
                <div style="text-align:center; margin: 12px 0;">
                    <div style="background:#ffffff; padding:10px; border-radius:12px; display:inline-block;">
                        <img src="${qrData.qrDataUrl}" alt="Google Authenticator QR" style="width:160px; height:160px; display:block;" />
                    </div>
                    <div style="font-size:11px; color:#94a3b8; margin-top:8px;">
                        Setup Key: <strong style="color:#38bdf8;">${qrData.manualKey}</strong>
                    </div>
                </div>
            ` : `
                <div style="text-align:right; margin-bottom:8px;">
                    <button type="button" id="reScanQrBtn" class="link-action-btn">Re-scan QR code</button>
                </div>
            `}

            <form id="gaVerifyForm" class="auth-form" novalidate>
                <div class="input-group">
                    <label for="gaTokenInput">6-DIGIT AUTHENTICATOR CODE</label>
                    <div class="input-wrapper">
                        <i class="ri-qr-code-line leading-icon"></i>
                        <input
                            type="text"
                            id="gaTokenInput"
                            maxlength="6"
                            inputmode="numeric"
                            placeholder="000000"
                            autocomplete="one-time-code"
                            required
                        >
                    </div>
                </div>

                <div id="gaStepFeedback" class="feedback-msg" role="alert"></div>

                <button type="submit" class="primary-auth-btn" id="verifyGaSubmitBtn">
                    <span>VERIFY &amp; UNLOCK DASHBOARD</span>
                    <i class="ri-arrow-right-line btn-arrow"></i>
                </button>
            </form>
        `;

        const gaForm = document.getElementById("gaVerifyForm");
        const gaTokenInput = document.getElementById("gaTokenInput");
        const verifyGaSubmitBtn = document.getElementById("verifyGaSubmitBtn");
        const gaStepFeedback = document.getElementById("gaStepFeedback");
        const reScanQrBtn = document.getElementById("reScanQrBtn");

        gaTokenInput.focus();

        if (reScanQrBtn) {
            reScanQrBtn.addEventListener("click", async () => {
                const res = await fetch("/auth/google-reset", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: activeUser.rawUser })
                });
                const freshQr = await res.json();
                renderGoogleAuthenticatorStep(freshQr);
            });
        }

        gaForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const token = gaTokenInput.value.replace(/\D/g, "");
            if (token.length !== 6) {
                gaStepFeedback.textContent = "Enter the 6-digit code shown in Google Authenticator.";
                gaStepFeedback.style.color = "#fb7185";
                return;
            }

            verifyGaSubmitBtn.disabled = true;
            verifyGaSubmitBtn.querySelector("span").textContent = "AUTHENTICATING...";
            gaStepFeedback.textContent = "";

            try {
                const res = await fetch("/auth/google-verify", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ username: activeUser.rawUser, token })
                });
                const data = await res.json();

                if (!res.ok || !data.success) {
                    gaStepFeedback.textContent = data.message || "Invalid or expired 6-digit code.";
                    gaStepFeedback.style.color = "#fb7185";
                    verifyGaSubmitBtn.disabled = false;
                    verifyGaSubmitBtn.querySelector("span").textContent = "VERIFY & UNLOCK DASHBOARD";
                    return;
                }

                // Unlock & redirect to /dashboard
                sessionStorage.setItem("isAuthenticated", "true");
                sessionStorage.setItem("mfaVerified", "true");
                sessionStorage.setItem("userName", activeUser.displayName);
                sessionStorage.setItem("userEmail", activeEmail);
                sessionStorage.setItem("playWelcomeSong", "true");
                window.location.href = "/dashboard";
            } catch (_err) {
                gaStepFeedback.textContent = "Server error verifying Google Authenticator code.";
                gaStepFeedback.style.color = "#fb7185";
                verifyGaSubmitBtn.disabled = false;
                verifyGaSubmitBtn.querySelector("span").textContent = "VERIFY & UNLOCK DASHBOARD";
            }
        });
    }
});