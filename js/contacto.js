
import { db } from "/js/firebase.js";

import {
    collection,
    addDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const contactForm = document.getElementById("contactForm");
const messageInput = document.getElementById("message");
const characterCount = document.getElementById("characterCount");
const submitButton = document.getElementById("submitButton");

const modal = document.getElementById("contactModal");
const modalIcon = document.getElementById("modalIcon");
const modalTitle = document.getElementById("modalTitle");
const modalDescription = document.getElementById("modalDescription");

const closeModalButton = document.getElementById("closeContactModal");
const confirmModalButton = document.getElementById("confirmContactModal");

let previousFocus = null;

function showModal(type, title, message) {
    previousFocus = document.activeElement;

    modal.classList.remove("modal-success", "modal-error");
    modal.classList.add(
        type === "success" ? "modal-success" : "modal-error"
    );

    modalIcon.textContent = type === "success" ? "✓" : "!";
    modalTitle.textContent = title;
    modalDescription.textContent = message;

    modal.hidden = false;
    document.body.classList.add("modal-open");

    closeModalButton.focus();
}

function closeModal() {
    modal.hidden = true;
    document.body.classList.remove("modal-open");

    if (previousFocus) {
        previousFocus.focus();
    }
}

closeModalButton.addEventListener("click", closeModal);
confirmModalButton.addEventListener("click", closeModal);

modal.addEventListener("click", (event) => {
    if (event.target.hasAttribute("data-close-modal")) {
        closeModal();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) {
        closeModal();
    }
});

messageInput.addEventListener("input", () => {
    characterCount.textContent = messageInput.value.length;
});

contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!contactForm.reportValidity()) {
        return;
    }

    const name = document.getElementById("name").value.trim();
    const email = document.getElementById("email").value.trim().toLowerCase();
    const subject = document.getElementById("subject").value;
    const message = messageInput.value.trim();

    if (
        name.length < 2 ||
        name.length > 80 ||
        email.length > 254 ||
        message.length < 10 ||
        message.length > 3000
    ) {
        showModal(
            "error",
            "Revisa tus datos",
            "Comprueba que tu nombre, correo y mensaje sean válidos."
        );
        return;
    }

    const originalButtonContent = submitButton.innerHTML;

    submitButton.disabled = true;
    submitButton.textContent = "Enviando mensaje...";

    try {
        await addDoc(collection(db, "contactMessages"), {
            nombre: name,
            email,
            asunto: subject,
            mensaje: message,
            estado: "pendiente",
            createdAt: serverTimestamp()
        });

        contactForm.reset();
        characterCount.textContent = "0";

        showModal(
            "success",
            "¡Mensaje recibido!",
            "Tu consulta se guardó correctamente. Gracias por contactar con PreparaTuEnsayo."
        );

    } catch (error) {
        console.error("Error guardando mensaje de contacto:", error);

        showModal(
            "error",
            "No se pudo enviar",
            "No pudimos guardar tu mensaje. Inténtalo nuevamente más tarde."
        );

    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = originalButtonContent;
    }
});
