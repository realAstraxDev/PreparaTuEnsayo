
import { auth, authReady } from "./firebase.js";

import {
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

const accountButton = document.getElementById("accountButton");
const accountDropdown = document.getElementById("accountDropdown");
const accountWrapper = document.getElementById("accountWrapper");
const logoutButton = document.getElementById("logoutButton");

let authenticated = false;

function closeAccountMenu() {
    accountDropdown.hidden = true;
    accountButton.setAttribute("aria-expanded", "false");
    accountWrapper.classList.remove("dropdown-open");
}

function openAccountMenu() {
    accountDropdown.hidden = false;
    accountButton.setAttribute("aria-expanded", "true");
    accountWrapper.classList.add("dropdown-open");
}

function updateAccountButton(isLoggedIn) {
    authenticated = isLoggedIn;

    if (isLoggedIn) {
        accountButton.textContent = "Mi Cuenta";
        accountButton.classList.add("account-logged-in");
        accountButton.classList.remove("account-guest");
    } else {
        accountButton.textContent = "Comenzar";
        accountButton.classList.remove("account-logged-in");
        accountButton.classList.add("account-guest");
        closeAccountMenu();
    }
}

async function initializeSession() {
    try {
        await authReady;

        onAuthStateChanged(auth, (user) => {
            window.pteUser = user || null;

            if (user) {
                localStorage.removeItem("pte_guest_mode");
                updateAccountButton(true);
            } else {
                updateAccountButton(false);
            }

            document.dispatchEvent(
                new CustomEvent("pte:auth-changed", {
                    detail: {
                        user: user || null,
                        authenticated: !!user
                    }
                })
            );
        });

    } catch (error) {
        console.error("Error al comprobar la sesión:", error);
        updateAccountButton(false);
    }
}

// Click en el botón principal
accountButton.addEventListener("click", () => {
    if (!authenticated) {
        window.location.href = "/auth/login/";
        return;
    }

    if (accountDropdown.hidden) {
        openAccountMenu();
    } else {
        closeAccountMenu();
    }
});

// Cerrar al hacer clic fuera
document.addEventListener("click", (event) => {
    if (!accountWrapper.contains(event.target)) {
        closeAccountMenu();
    }
});

// Cerrar con Escape
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeAccountMenu();
    }
});

// Cerrar sesión
logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.querySelector("span").textContent = "Cerrando sesión...";

    try {
        await signOut(auth);

        localStorage.removeItem("pte_guest_mode");

        window.location.href = "/";

    } catch (error) {
        console.error("Error al cerrar sesión:", error);

        logoutButton.disabled = false;
        logoutButton.querySelector("span").textContent = "Cerrar sesión";

        alert("No se pudo cerrar la sesión. Inténtalo nuevamente.");
    }
});

initializeSession();
