
import { auth } from "./firebase.js";

import {
    signInWithEmailAndPassword,
    setPersistence,
    browserLocalPersistence,
    browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("login-form");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const togglePassword = document.getElementById("toggle-password");
    const guestButton = document.getElementById("guest-button");
    const loginButton = document.getElementById("login-button");
    const message = document.getElementById("form-message");

    if (window.lucide) lucide.createIcons();

    togglePassword.addEventListener("click", () => {
        const visible = passwordInput.type === "password";
        passwordInput.type = visible ? "text" : "password";

        togglePassword.innerHTML = visible
            ? '<i data-lucide="eye-off"></i>'
            : '<i data-lucide="eye"></i>';

        if (window.lucide) lucide.createIcons();
    });

    function showMessage(text, type = "error") {
        message.textContent = text;
        message.className = `form-message show ${type}`;
    }

    function clearErrors() {
        document.getElementById("email-error").textContent = "";
        document.getElementById("password-error").textContent = "";
        message.textContent = "";
        message.className = "form-message";
    }

    function validate() {
        clearErrors();

        let valid = true;
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            document.getElementById("email-error").textContent =
                "Ingresa un correo válido.";
            valid = false;
        }

        if (!password) {
            document.getElementById("password-error").textContent =
                "Ingresa tu contraseña.";
            valid = false;
        }

        return valid;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!validate()) return;

        loginButton.disabled = true;
        loginButton.querySelector("span").textContent = "Iniciando sesión...";

        try {
            const persistence = document.getElementById("remember").checked
                ? browserLocalPersistence
                : browserSessionPersistence;

            await setPersistence(auth, persistence);

            await signInWithEmailAndPassword(
                auth,
                emailInput.value.trim(),
                passwordInput.value
            );

            localStorage.removeItem("pte_guest_mode");

            showMessage("¡Bienvenido! Redirigiendo...", "success");

            setTimeout(() => {
                window.location.href = "/ensayos/";
            }, 900);

        } catch (error) {
            console.error("Error de inicio de sesión:", error);

            const errors = {
                "auth/invalid-credential": "Correo o contraseña incorrectos.",
                "auth/user-disabled": "Esta cuenta se encuentra deshabilitada.",
                "auth/too-many-requests": "Demasiados intentos. Inténtalo más tarde.",
                "auth/network-request-failed": "Revisa tu conexión a Internet."
            };

            showMessage(errors[error.code] || "No se pudo iniciar sesión.");

        } finally {
            loginButton.disabled = false;
            loginButton.querySelector("span").textContent = "Iniciar sesión";
        }
    });

    guestButton.addEventListener("click", () => {
        localStorage.setItem("pte_guest_mode", "true");
        window.location.href = "/ensayos/";
    });
});
