const getOtpBtn = document.querySelector(".otp-btn");
const loginCard = document.querySelector(".login-card");

let currentEmail = "";
let countdown;

async function requestOtp(email) {
    const response = await fetch("/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email })
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to send OTP.");
    }
    return data;
}

getOtpBtn.addEventListener("click", async function () {
    const email = document.querySelector(".email-input").value.trim();

    if (!email || !email.includes("@")) {
        alert("Please enter a valid email address");
        return;
    }

    getOtpBtn.disabled = true;
    getOtpBtn.textContent = "SENDING...";

    try {
        await requestOtp(email);
        currentEmail = email;

        loginCard.innerHTML = `
            <h2>Enter Your OTP</h2>
            <p>Enter the 4-digit OTP sent to <strong>${email}</strong>.</p>

            <div class="otp-boxes">
                <input type="text" maxlength="1" inputmode="numeric">
                <input type="text" maxlength="1" inputmode="numeric">
                <input type="text" maxlength="1" inputmode="numeric">
                <input type="text" maxlength="1" inputmode="numeric">
            </div>

            <p id="timer">Time remaining: 01:00</p>

            <button class="otp-btn" id="verifyBtn">VERIFY OTP</button>

            <button class="resend-btn" id="resendBtn" disabled>
                RESEND OTP
            </button>
        `;

        const boxes = document.querySelectorAll(".otp-boxes input");

        boxes.forEach((box, index) => {
            box.addEventListener("input", () => {
                box.value = box.value.replace(/[^0-9]/g, "");
                if (box.value && index < 3) {
                    boxes[index + 1].focus();
                }
            });

            box.addEventListener("keydown", event => {
                if (event.key === "Backspace" && !box.value && index > 0) {
                    boxes[index - 1].focus();
                }
            });
        });

        boxes[0].focus();
        startTimer();
    } catch (error) {
        alert(error.message);
        getOtpBtn.disabled = false;
        getOtpBtn.textContent = "GET OTP";
    }
});

function startTimer() {
    let time = 60;
    const timer = document.getElementById("timer");
    const resendBtn = document.getElementById("resendBtn");

    resendBtn.disabled = true;
    timer.textContent = "Time remaining: 01:00";

    clearInterval(countdown);

    countdown = setInterval(() => {
        time--;
        const seconds = String(time).padStart(2, "0");
        timer.textContent = `Time remaining: 00:${seconds}`;

        if (time <= 0) {
            clearInterval(countdown);
            timer.textContent = "OTP time expired!";
            resendBtn.disabled = false;
        }
    }, 1000);
}

document.addEventListener("click", async function (event) {
    if (event.target.id === "resendBtn") {
        const resendBtn = event.target;
        resendBtn.disabled = true;

        try {
            await requestOtp(currentEmail);
            startTimer();
            alert("New OTP sent to your email!");
        } catch (error) {
            alert(error.message);
            resendBtn.disabled = false;
        }
    }

    if (event.target.id === "verifyBtn") {
        const boxes = document.querySelectorAll(".otp-boxes input");
        const otp = Array.from(boxes).map(box => box.value).join("");

        if (otp.length !== 4) {
            alert("Please enter all 4 digits.");
            return;
        }

        const verifyBtn = event.target;
        verifyBtn.disabled = true;
        verifyBtn.textContent = "VERIFYING...";

        try {
            const response = await fetch("/verify-otp", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: currentEmail, otp })
            });

            const data = await response.json();

            if (!response.ok || !data.success) {
                alert(data.message || "Incorrect OTP.");
                verifyBtn.disabled = false;
                verifyBtn.textContent = "VERIFY OTP";
                return;
            }

            clearInterval(countdown);

            // Extract clean user name if server didn't send one
            const fallbackPrefix = currentEmail.split("@")[0].split(/[._\-0-9]+/).filter(Boolean)[0] || "User";
            let finalName = data.userName || (fallbackPrefix.charAt(0).toUpperCase() + fallbackPrefix.slice(1).toLowerCase());
            if (finalName.toLowerCase().startsWith("vikash")) {
                finalName = "Vikash";
            }

            // Save session and redirect to dashboard
            sessionStorage.setItem("isAuthenticated", "true");
            sessionStorage.setItem("userEmail", currentEmail);
            sessionStorage.setItem("userName", finalName);

            window.location.href = "/dashboard";
        } catch (error) {
            alert("Server error while verifying OTP.");
            verifyBtn.disabled = false;
            verifyBtn.textContent = "VERIFY OTP";
        }
    }
});