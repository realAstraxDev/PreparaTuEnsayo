
import { auth, db, authPersistence } from "./firebase.js";

import {
    createUserWithEmailAndPassword,
    updateProfile
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

document.addEventListener("DOMContentLoaded", async () => {
    const form = document.getElementById("register-form");

    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const passwordInput = document.getElementById("password");
    const confirmInput = document.getElementById("confirm-password");
    const termsInput = document.getElementById("terms");

    const registerButton = document.getElementById("register-button");
    const message = document.getElementById("form-message");

    if (window.lucide) lucide.createIcons();

    document.querySelectorAll("[data-toggle]").forEach(button => {
        button.addEventListener("click", () => {
            const input = document.getElementById(button.dataset.toggle);
            const visible = input.type === "password";

            input.type = visible ? "text" : "password";
            button.innerHTML = visible
                ? '<i data-lucide="eye-off"></i>'
                : '<i data-lucide="eye"></i>';

            if (window.lucide) lucide.createIcons();
        });
    });

    passwordInput.addEventListener("input", () => {
        const password = passwordInput.value;
        const bar = document.getElementById("strength-bar");
        const text = document.getElementById("strength-text");

        let score = 0;
        if (password.length >= 8) score++;
        if (password.length >= 12) score++;
        if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
        if (/\d/.test(password)) score++;
        if (/[^A-Za-z0-9]/.test(password)) score++;

        const levels = [
            ["0%", "Mínimo 8 caracteres", "#E2E8F0"],
            ["20%", "Muy débil", "#EF4444"],
            ["40%", "Débil", "#F97316"],
            ["60%", "Regular", "#EAB308"],
            ["80%", "Buena", "#22C55E"],
            ["100%", "Muy buena", "#15803D"]
        ];

        const level = password.length ? levels[score] : levels[0];

        bar.style.width = level[0];
        bar.style.background = level[2];
        text.textContent = level[1];
    });

    function showMessage(text, type = "error") {
        message.textContent = text;
        message.className = `form-message show ${type}`;
    }

    function clearErrors() {
        document.querySelectorAll(".field-error").forEach(el => {
            el.textContent = "";
        });

        message.textContent = "";
        message.className = "form-message";
    }

    function validate() {
        clearErrors();

        let valid = true;
        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const password = passwordInput.value;

        if (name.length < 2) {
            document.getElementById("name-error").textContent =
                "Ingresa tu nombre completo.";
            valid = false;
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            document.getElementById("email-error").textContent =
                "Ingresa un correo válido.";
            valid = false;
        }

        if (password.length < 8) {
            document.getElementById("password-error").textContent =
                "La contraseña debe tener al menos 8 caracteres.";
            valid = false;
        }

        if (password !== confirmInput.value) {
            document.getElementById("confirm-password-error").textContent =
                "Las contraseñas no coinciden.";
            valid = false;
        }

        if (!termsInput.checked) {
            document.getElementById("terms-error").textContent =
                "Debes aceptar los términos y condiciones.";
            valid = false;
        }

        return valid;
    }

    form.addEventListener("submit", async event => {
        event.preventDefault();

        if (!validate()) return;

        registerButton.disabled = true;
        registerButton.querySelector("span").textContent = "Creando cuenta...";

        try {
            await authPersistence;

            const name = nameInput.value.trim();
            const email = emailInput.value.trim();
            const password = passwordInput.value;

            // Crear usuario en Firebase Authentication
            const credential = await createUserWithEmailAndPassword(
                auth,
                email,
                password
            );

            const user = credential.user;

            // Guardar nombre en el perfil de Firebase
            await updateProfile(user, {
                displayName: name
            });

            // Crear perfil en Firestore
            await setDoc(doc(db, "usuarios", user.uid), {
                uid: user.uid,
                nombre: name,
                email: user.email,
                rol: "estudiante",
                fechaRegistro: serverTimestamp(),
                progreso: {
                    ensayosCompletados: 0
                }
            });

            localStorage.removeItem("pte_guest_mode");

            showMessage(
                "¡Cuenta creada correctamente! Redirigiendo...",
                "success"
            );

            setTimeout(() => {
                window.location.href = "/ensayos/";
            }, 1500);

        } catch (error) {
            console.error("Error de registro:", error);

            const errors = {
                "auth/email-already-in-use": "Este correo ya tiene una cuenta.",
                "auth/invalid-email": "El correo electrónico no es válido.",
                "auth/weak-password": "La contraseña es demasiado débil.",
                "auth/network-request-failed": "Revisa tu conexión a Internet.",
                "permission-denied": "No se pudo guardar el perfil. Revisa las reglas de Firestore."
            };

            showMessage(errors[error.code] || "No se pudo crear la cuenta. Inténtalo nuevamente.");

        } finally {
            registerButton.disabled = false;
            registerButton.querySelector("span").textContent = "Crear mi cuenta";
        }
    });
});
