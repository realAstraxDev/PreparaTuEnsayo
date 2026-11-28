
import {
    auth,
    db,
    authReady
} from "/js/firebase.js";

import {
    onAuthStateChanged,
    updateProfile,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

/* =========================================
   ELEMENTOS DEL DOM
========================================= */

const $ = (selector) => document.querySelector(selector);

const profileForm = $("#profileForm");
const displayNameInput = $("#displayName");
const emailInput = $("#email");
const accountCreatedInput = $("#accountCreated");
const accountTypeInput = $("#accountType");

const sidebarName = $("#sidebarName");
const sidebarEmail = $("#sidebarEmail");
const profileAvatar = $("#profileAvatar");
const accountStatus = $("#accountStatus");

const sidebarPlan = $("#sidebarPlan");
const planBadge = $("#planBadge");

const saveButton = $("#saveProfile");
const logoutButton = $("#logoutButton");

const profileMessage = $("#profileMessage");
const toast = $("#accountToast");

/* Modal de contraseña */

const passwordModal = $("#passwordModal");
const openPasswordModalButton = $("#openPasswordModal");
const closePasswordModalButton = $("#closePasswordModal");

const passwordForm = $("#passwordForm");
const currentPasswordInput = $("#currentPassword");
const newPasswordInput = $("#newPassword");
const confirmPasswordInput = $("#confirmPassword");

const passwordMessage = $("#passwordMessage");
const savePasswordButton = $("#savePasswordButton");

/* =========================================
   ESTADO
========================================= */

let currentUser = null;
let previousFocusElement = null;

/* =========================================
   MENSAJES
========================================= */

function showMessage(message, type = "") {
    profileMessage.textContent = message;
    profileMessage.className = `form-message ${type}`;
}

function showPasswordMessage(message, type = "") {
    passwordMessage.textContent = message;
    passwordMessage.className = `password-form-message ${type}`;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    window.setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

/* =========================================
   FORMATO DE FECHAS
========================================= */

function formatDate(value) {
    if (!value) return "No disponible";

    let date;

    if (typeof value.toDate === "function") {
        date = value.toDate();
    } else {
        date = value instanceof Date
            ? value
            : new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        return "No disponible";
    }

    return new Intl.DateTimeFormat("es-CL", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

/* =========================================
   AVATAR
========================================= */

function updateAvatar(name) {
    const firstLetter = (name || "U")
        .trim()
        .charAt(0)
        .toUpperCase();

    profileAvatar.textContent = firstLetter || "U";
}

/* =========================================
   PLAN Y ROL
========================================= */

function formatPlan(plan) {
    const normalizedPlan = String(plan || "gratis").toLowerCase();

    if (normalizedPlan === "premium") {
        return {
            name: "Plan Premium",
            badge: "PREMIUM"
        };
    }

    return {
        name: "Plan gratuito",
        badge: "GRATIS"
    };
}

function formatRole(role) {
    const normalizedRole = String(role || "estudiante")
        .toLowerCase()
        .trim();

    const roles = {
        estudiante: "Estudiante",
        admin: "Administrador",
        owner: "Dueño"
    };

    return roles[normalizedRole] || "Estudiante";
}

/* =========================================
   CARGAR DATOS DE FIRESTORE
========================================= */

async function getUserProfile(user) {
    try {
        const userRef = doc(db, "users", user.uid);
        const snapshot = await getDoc(userRef);

        if (snapshot.exists()) {
            return snapshot.data();
        }

        console.warn(
            "No se encontró el perfil de Firestore para:",
            user.uid
        );

        return null;

    } catch (error) {
        console.error("Error consultando perfil:", error);
        return null;
    }
}

/* =========================================
   CARGAR INFORMACIÓN EN PANTALLA
========================================= */

async function loadProfile(user) {
    currentUser = user;

    const profile = await getUserProfile(user);

    if (!currentUser || currentUser.uid !== user.uid) {
        return;
    }

    const name = user.displayName
        || profile?.nombre
        || "Usuario";

    const plan = formatPlan(profile?.plan);
    const role = formatRole(profile?.rol);

    displayNameInput.value = user.displayName
        || profile?.nombre
        || "";

    emailInput.value = user.email || "";

    accountCreatedInput.value = formatDate(
        profile?.fechaRegistro || user.metadata?.creationTime
    );

    accountTypeInput.value = role;

    sidebarName.textContent = name;
    sidebarEmail.textContent = user.email || "Sin correo";

    updateAvatar(name);

    accountStatus.textContent = "Cuenta activa";

    sidebarPlan.textContent = plan.name;
    planBadge.textContent = plan.badge;
}

/* =========================================
   MODAL DE CONTRASEÑA
========================================= */

function openPasswordModal() {
    if (!passwordModal) return;

    previousFocusElement = document.activeElement;

    passwordForm.reset();
    showPasswordMessage("");

    passwordModal.classList.add("active");
    passwordModal.setAttribute("aria-hidden", "false");

    document.body.classList.add("password-modal-open");

    window.setTimeout(() => {
        currentPasswordInput.focus();
    }, 100);
}

function closePasswordModal() {
    if (!passwordModal || savePasswordButton.disabled) return;

    passwordModal.classList.remove("active");
    passwordModal.setAttribute("aria-hidden", "true");

    document.body.classList.remove("password-modal-open");

    passwordForm.reset();
    showPasswordMessage("");

    if (previousFocusElement) {
        previousFocusElement.focus();
    }
}

openPasswordModalButton?.addEventListener(
    "click",
    openPasswordModal
);

closePasswordModalButton?.addEventListener(
    "click",
    closePasswordModal
);

passwordModal?.querySelectorAll("[data-close-password-modal]")
    .forEach((element) => {
        element.addEventListener("click", closePasswordModal);
    });

document.addEventListener("keydown", (event) => {
    if (
        event.key === "Escape"
        && passwordModal?.classList.contains("active")
    ) {
        closePasswordModal();
    }
});

/* =========================================
   MOSTRAR / OCULTAR CONTRASEÑAS
========================================= */

document.querySelectorAll("[data-password-target]")
    .forEach((button) => {
        button.addEventListener("click", () => {
            const inputId = button.dataset.passwordTarget;
            const input = document.getElementById(inputId);

            if (!input) return;

            const isPassword = input.type === "password";

            input.type = isPassword ? "text" : "password";

            button.innerHTML = isPassword
                ? '<i class="fa-regular fa-eye-slash"></i>'
                : '<i class="fa-regular fa-eye"></i>';

            button.setAttribute(
                "aria-label",
                isPassword ? "Ocultar contraseña" : "Mostrar contraseña"
            );
        });
    });

/* =========================================
   ERRORES DE FIREBASE AUTH
========================================= */

function getPasswordErrorMessage(error) {
    const errorCode = error?.code || "";

    const messages = {
        "auth/wrong-password":
            "La contraseña actual no es correcta.",

        "auth/invalid-credential":
            "La contraseña actual no es correcta o las credenciales no son válidas.",

        "auth/weak-password":
            "La nueva contraseña no cumple los requisitos de seguridad.",

        "auth/requires-recent-login":
            "Por seguridad, vuelve a iniciar sesión antes de cambiar tu contraseña.",

        "auth/too-many-requests":
            "Se realizaron demasiados intentos. Inténtalo más tarde.",

        "auth/network-request-failed":
            "No se pudo conectar. Comprueba tu conexión a internet.",

        "auth/user-disabled":
            "Esta cuenta se encuentra deshabilitada.",

        "auth/user-not-found":
            "No se encontró la cuenta."
    };

    return messages[errorCode]
        || "No se pudo actualizar la contraseña. Inténtalo nuevamente.";
}

/* =========================================
   CAMBIAR CONTRASEÑA
========================================= */

passwordForm?.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser || !auth.currentUser) {
        showPasswordMessage(
            "Tu sesión no está disponible. Inicia sesión nuevamente.",
            "error"
        );
        return;
    }

    const currentPassword = currentPasswordInput.value;
    const newPassword = newPasswordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    if (!currentPassword || !newPassword || !confirmPassword) {
        showPasswordMessage(
            "Completa todos los campos.",
            "error"
        );
        return;
    }

    if (newPassword.length < 8) {
        showPasswordMessage(
            "La nueva contraseña debe tener al menos 8 caracteres.",
            "error"
        );
        return;
    }

    if (newPassword.length > 128) {
        showPasswordMessage(
            "La nueva contraseña es demasiado larga.",
            "error"
        );
        return;
    }

    if (newPassword !== confirmPassword) {
        showPasswordMessage(
            "Las nuevas contraseñas no coinciden.",
            "error"
        );
        confirmPasswordInput.focus();
        return;
    }

    if (currentPassword === newPassword) {
        showPasswordMessage(
            "La nueva contraseña debe ser diferente a la actual.",
            "error"
        );
        return;
    }

    const hasPasswordProvider = currentUser.providerData.some(
        (provider) => provider.providerId === "password"
    );

    if (!hasPasswordProvider) {
        showPasswordMessage(
            "Tu cuenta no tiene una contraseña de acceso. Utiliza el método de inicio de sesión asociado a tu cuenta.",
            "error"
        );
        return;
    }

    savePasswordButton.disabled = true;

    savePasswordButton.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Actualizando...
    `;

    showPasswordMessage("");

    try {
        const credential = EmailAuthProvider.credential(
            currentUser.email,
            currentPassword
        );

        // Verificar nuevamente la identidad del usuario.
        await reauthenticateWithCredential(
            auth.currentUser,
            credential
        );

        // Actualizar contraseña en Firebase Authentication.
        await updatePassword(
            auth.currentUser,
            newPassword
        );

        passwordForm.reset();

        showPasswordMessage(
            "Tu contraseña se actualizó correctamente.",
            "success"
        );

        showToast("Contraseña actualizada correctamente.");

        // Cerrar el modal después de mostrar el resultado.
        window.setTimeout(() => {
            passwordModal.classList.remove("active");
            passwordModal.setAttribute("aria-hidden", "true");

            document.body.classList.remove("password-modal-open");

            if (previousFocusElement) {
                previousFocusElement.focus();
            }

            showPasswordMessage("");
        }, 1400);

    } catch (error) {
        console.error("Error cambiando contraseña:", error);

        showPasswordMessage(
            getPasswordErrorMessage(error),
            "error"
        );

    } finally {
        savePasswordButton.disabled = false;

        savePasswordButton.innerHTML = `
            <i class="fa-solid fa-shield-halved"></i>
            Actualizar contraseña
        `;
    }
});

/* =========================================
   INICIALIZACIÓN
========================================= */

async function initializeAccount() {
    await authReady;

    onAuthStateChanged(auth, async (user) => {
        if (!user) {
            currentUser = null;
            window.location.replace("/auth/login/");
            return;
        }

        try {
            await loadProfile(user);
        } catch (error) {
            console.error("Error cargando perfil:", error);

            showMessage(
                "No se pudo cargar toda la información de tu cuenta.",
                "error"
            );
        }
    });
}

/* =========================================
   ACTUALIZAR PERFIL
========================================= */

profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) return;

    const newName = displayNameInput.value.trim();

    if (newName.length < 2) {
        showMessage(
            "El nombre debe tener al menos 2 caracteres.",
            "error"
        );
        return;
    }

    if (newName.length > 60) {
        showMessage(
            "El nombre no puede superar los 60 caracteres.",
            "error"
        );
        return;
    }

    saveButton.disabled = true;

    saveButton.innerHTML = `
        <i class="fa-solid fa-spinner fa-spin"></i>
        Guardando...
    `;

    showMessage("");

    try {
        await updateProfile(currentUser, {
            displayName: newName
        });

        await currentUser.reload();

        currentUser = auth.currentUser;

        await loadProfile(currentUser);

        showMessage(
            "Tu información se actualizó correctamente.",
            "success"
        );

        showToast("Perfil actualizado correctamente.");

    } catch (error) {
        console.error("Error actualizando perfil:", error);

        showMessage(
            "No se pudieron guardar los cambios. Inténtalo nuevamente.",
            "error"
        );

    } finally {
        saveButton.disabled = false;

        saveButton.innerHTML = `
            <i class="fa-solid fa-check"></i>
            Guardar cambios
        `;
    }
});

/* =========================================
   CERRAR SESIÓN
========================================= */

logoutButton.addEventListener("click", async () => {
    const confirmLogout = window.confirm(
        "¿Estás seguro de que deseas cerrar sesión?"
    );

    if (!confirmLogout) return;

    logoutButton.disabled = true;

    try {
        await signOut(auth);

        localStorage.removeItem("pte_guest_mode");

        window.location.replace("/");

    } catch (error) {
        console.error("Error cerrando sesión:", error);

        showToast("No se pudo cerrar la sesión.");

        logoutButton.disabled = false;
    }
});

/* =========================================
   ICONOS Y AÑO
========================================= */

function initializeVisualElements() {
    if (window.lucide) {
        window.lucide.createIcons();
    }

    const yearElement = $("#currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }
}

/* =========================================
   INICIO
========================================= */

initializeVisualElements();

initializeAccount().catch((error) => {
    console.error("Error inicializando Mi cuenta:", error);

    showMessage(
        "No se pudo inicializar tu cuenta. Inténtalo nuevamente.",
        "error"
    );
});
