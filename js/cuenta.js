
import {
    auth,
    authReady
} from "/js/firebase.js";

import {
    onAuthStateChanged,
    updateProfile,
    signOut
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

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

const saveButton = $("#saveProfile");
const logoutButton = $("#logoutButton");
const profileMessage = $("#profileMessage");
const toast = $("#accountToast");

let currentUser = null;

function showMessage(message, type = "") {
    profileMessage.textContent = message;
    profileMessage.className = `form-message ${type}`;
}

function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");

    setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function formatDate(dateString) {
    if (!dateString) return "No disponible";

    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
        return "No disponible";
    }

    return new Intl.DateTimeFormat("es-CL", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    }).format(date);
}

function updateAvatar(name) {
    const firstLetter = (name || "U").trim().charAt(0).toUpperCase();

    profileAvatar.textContent = firstLetter || "U";
}

function loadProfile(user) {
    const name = user.displayName || "Usuario";

    currentUser = user;

    displayNameInput.value = user.displayName || "";
    emailInput.value = user.email || "";

    accountCreatedInput.value = formatDate(
        user.metadata?.creationTime
    );

    accountTypeInput.value = "Cuenta registrada";

    sidebarName.textContent = name;
    sidebarEmail.textContent = user.email || "Sin correo";

    accountStatus.textContent = "Cuenta activa";

    updateAvatar(name);
}

async function initializeAccount() {
    await authReady;

    onAuthStateChanged(auth, (user) => {
        if (!user) {
            window.location.replace("/login/");
            return;
        }

        loadProfile(user);
    });
}

profileForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser) return;

    const newName = displayNameInput.value.trim();

    if (newName.length < 2) {
        showMessage("El nombre debe tener al menos 2 caracteres.", "error");
        return;
    }

    if (newName.length > 60) {
        showMessage("El nombre no puede superar los 60 caracteres.", "error");
        return;
    }

    saveButton.disabled = true;
    saveButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Guardando...';

    try {
        await updateProfile(currentUser, {
            displayName: newName
        });

        await currentUser.reload();

        currentUser = auth.currentUser;

        loadProfile(currentUser);

        showMessage("Tu información se actualizó correctamente.", "success");
        showToast("Perfil actualizado correctamente.");

    } catch (error) {
        console.error("Error actualizando perfil:", error);

        showMessage(
            "No se pudieron guardar los cambios. Inténtalo nuevamente.",
            "error"
        );

    } finally {
        saveButton.disabled = false;
        saveButton.innerHTML = '<i class="fa-solid fa-check"></i> Guardar cambios';
    }
});

logoutButton.addEventListener("click", async () => {
    const confirmLogout = confirm(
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

initializeAccount().catch((error) => {
    console.error("Error inicializando Mi cuenta:", error);
    showMessage("No se pudo cargar tu cuenta.", "error");
});
