
import {
    auth,
    db,
    authReady,
    onAuthStateChanged,
    signOut,
    doc,
    getDoc
} from "./firebase.js";

const accountButton = document.getElementById("accountButton");
const accountDropdown = document.getElementById("accountDropdown");
const accountWrapper = document.getElementById("accountWrapper");
const logoutButton = document.getElementById("logoutButton");

let authenticated = false;
let accountSuspended = false;

function closeAccountMenu() {
    if (!accountDropdown || !accountButton || !accountWrapper) return;

    accountDropdown.hidden = true;
    accountButton.setAttribute("aria-expanded", "false");
    accountWrapper.classList.remove("dropdown-open");
}

function openAccountMenu() {
    if (!accountDropdown || !accountButton || !accountWrapper) return;

    accountDropdown.hidden = false;
    accountButton.setAttribute("aria-expanded", "true");
    accountWrapper.classList.add("dropdown-open");
}

function updateAccountButton(isLoggedIn) {
    authenticated = isLoggedIn;

    if (!accountButton) return;

    if (!isLoggedIn) {
        accountButton.textContent = "Comenzar";
        accountButton.classList.remove("account-logged-in");
        accountButton.classList.add("account-guest");
        closeAccountMenu();
        return;
    }

    accountButton.classList.add("account-logged-in");
    accountButton.classList.remove("account-guest");

    if (accountSuspended) {
        accountButton.textContent = "Cuenta suspendida";
        closeAccountMenu();
    } else {
        accountButton.textContent = "Mi Cuenta";
    }
}

function dispatchSessionEvent(user, status) {
    window.pteUser = user || null;
    window.pteAccountStatus = status;
    window.pteAccountSuspended = status === "suspendida";

    document.dispatchEvent(
        new CustomEvent("pte:auth-changed", {
            detail: {
                user: user || null,
                authenticated: !!user,
                accountStatus: status,
                suspended: status === "suspendida"
            }
        })
    );
}

async function checkAccountStatus(user) {
    try {
        const userRef = doc(db, "users", user.uid);
        const userSnapshot = await getDoc(userRef);

        if (!userSnapshot.exists()) {
            return "sin-perfil";
        }

        const profile = userSnapshot.data();

        return profile.estadoCuenta === "suspendida"
            ? "suspendida"
            : "activa";

    } catch (error) {
        console.error("Error al comprobar el estado de la cuenta:", error);
        return "desconocido";
    }
}

async function initializeSession() {
    try {
        await authReady;

        onAuthStateChanged(auth, async (user) => {
            window.pteUser = user || null;

            if (!user) {
                accountSuspended = false;
                localStorage.removeItem("pte_guest_mode");

                updateAccountButton(false);
                dispatchSessionEvent(null, "sin-sesion");
                return;
            }

            localStorage.removeItem("pte_guest_mode");

            // Evita mostrar el estado anterior mientras se consulta Firestore.
            accountSuspended = false;
            updateAccountButton(true);
            dispatchSessionEvent(user, "comprobando");

            const status = await checkAccountStatus(user);

            // Comprueba que el usuario no haya cambiado durante la consulta.
            if (auth.currentUser?.uid !== user.uid) return;

            accountSuspended = status === "suspendida";

            updateAccountButton(true);
            dispatchSessionEvent(user, status);
        });

    } catch (error) {
        console.error("Error al comprobar la sesión:", error);

        accountSuspended = false;
        updateAccountButton(false);
        dispatchSessionEvent(null, "error");
    }
}

// Botón principal de cuenta.
accountButton?.addEventListener("click", () => {
    if (!authenticated) {
        window.location.href = "/auth/login/";
        return;
    }

    if (accountSuspended) {
        alert(
            "Tu cuenta se encuentra suspendida. " +
            "Contacta con el equipo de PreparaTuEnsayo."
        );
        return;
    }

    if (!accountDropdown || accountDropdown.hidden) {
        openAccountMenu();
    } else {
        closeAccountMenu();
    }
});

// Cerrar al hacer clic fuera.
document.addEventListener("click", (event) => {
    if (accountWrapper && !accountWrapper.contains(event.target)) {
        closeAccountMenu();
    }
});

// Cerrar con Escape.
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
        closeAccountMenu();
    }
});

// Cerrar sesión.
logoutButton?.addEventListener("click", async () => {
    logoutButton.disabled = true;

    const label = logoutButton.querySelector("span");

    if (label) {
        label.textContent = "Cerrando sesión...";
    }

    try {
        await signOut(auth);

        localStorage.removeItem("pte_guest_mode");
        window.location.href = "/";

    } catch (error) {
        console.error("Error al cerrar la sesión:", error);

        logoutButton.disabled = false;

        if (label) {
            label.textContent = "Cerrar sesión";
        }

        alert("No se pudo cerrar la sesión. Inténtalo nuevamente.");
    }
});

initializeSession();
