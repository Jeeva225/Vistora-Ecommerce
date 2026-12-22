const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authMessage = document.getElementById("auth-message");

// Show Login Form
function showLogin() {
    loginForm.style.display = "block";
    registerForm.style.display = "none";
    authMessage.textContent = "";
}

// Show Register Form
function showRegister() {
    loginForm.style.display = "none";
    registerForm.style.display = "block";
    authMessage.textContent = "";
}

// Registration
registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name = document.getElementById("register-name").value;
    const email = document.getElementById("register-email").value;
    const password = document.getElementById("register-password").value;

    try {
        const response = await fetch("/api/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        authMessage.textContent = data.message;
        authMessage.style.color = response.ok ? "green" : "red";

        if (response.ok) {
            registerForm.reset();
            showLogin();
            authMessage.textContent = "Registration successful! Please login.";
            authMessage.style.color = "green";
        }

    } catch (error) {
        authMessage.textContent = "Unable to connect to server.";
        authMessage.style.color = "red";
    }
});

// Login
loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("login-email").value;
    const password = document.getElementById("login-password").value;

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok) {
            authMessage.textContent = data.message;
            authMessage.style.color = "red";
            return;
        }

        if (!data.user || !data.user.id) {
            authMessage.textContent = "User details not received.";
            authMessage.style.color = "red";
            return;
        }
        window.localStorage.setItem(
        "shopKartToken",
        data.token
       );

        window.localStorage.setItem(
            "shopKartUser",
            JSON.stringify(data.user)
        );

        if (data.user.role === "admin") {
    window.location.href = "/admin.html";
} else {
    window.location.href = "/";
}

    } catch (error) {
        authMessage.textContent = "Unable to connect to server.";
        authMessage.style.color = "red";
    }
});