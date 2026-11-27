
/* =========================================
   PREPARATUENSAYO
   SISTEMA GLOBAL DE ACCESO
   Modal: Iniciar sesión / Invitado
========================================= */

(() => {

    "use strict";

    // CONFIGURACIÓN
    const CONFIG = {
        cooldown: 10 * 60 * 1000, // 10 minutos
        firstAppearanceDelay: 2000, // 5 segundos
        loginUrl: "/auth/login",
        storageKey: "pte_last_auth_modal_2",
        guestKey: "pte_guest_mode"
    };


    // EVITAR PÁGINAS DE AUTENTICACIÓN
    const excludedPaths = [
        "/auth/login",
        "/auth/register"
    ];

    const currentPath = window.location.pathname.replace(/\/$/, "");

    if (excludedPaths.includes(currentPath)) return;


    // COMPROBAR ALMACENAMIENTO
    function getLastAppearance() {

        try {
            return Number(localStorage.getItem(CONFIG.storageKey)) || 0;
        } catch {
            return 0;
        }

    }


    function saveLastAppearance() {

        try {
            localStorage.setItem(
                CONFIG.storageKey,
                Date.now().toString()
            );
        } catch (error) {
            console.warn("No se pudo guardar la fecha del modal.");
        }

    }


    // COMPROBAR SI CORRESPONDE MOSTRAR EL MODAL
    function canShowModal() {

        const lastAppearance = getLastAppearance();

        return Date.now() - lastAppearance >= CONFIG.cooldown;

    }


    // CREAR ESTILOS
    function createStyles() {

        if (document.getElementById("pte-auth-styles")) return;

        const style = document.createElement("style");

        style.id = "pte-auth-styles";

        style.textContent = `

            .pte-modal-overlay {
                position: fixed;
                inset: 0;
                z-index: 99999;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                background: rgba(15, 23, 42, 0.58);
                backdrop-filter: blur(5px);
                opacity: 0;
                visibility: hidden;
                transition: opacity .25s ease,
                            visibility .25s ease;
                font-family: 'Inter', sans-serif;
            }

            .pte-modal-overlay.pte-visible {
                opacity: 1;
                visibility: visible;
            }

            .pte-modal {
                position: relative;
                width: 100%;
                max-width: 440px;
                padding: 35px;
                border: 1px solid #E2E8F0;
                border-radius: 22px;
                background: #FFFFFF;
                box-shadow: 0 25px 80px rgba(15,23,42,.22);
                transform: translateY(15px) scale(.98);
                transition: transform .25s ease;
            }

            .pte-visible .pte-modal {
                transform: translateY(0) scale(1);
            }

            .pte-modal-close {
                position: absolute;
                top: 17px;
                right: 17px;
                width: 35px;
                height: 35px;
                display: grid;
                place-items: center;
                border: none;
                border-radius: 9px;
                background: #F1F5F9;
                color: #64748B;
                font-size: 21px;
                cursor: pointer;
                transition: .2s ease;
            }

            .pte-modal-close:hover {
                background: #E2E8F0;
                color: #12316B;
            }

            .pte-modal-logo {
                width: 57px;
                height: 57px;
                display: grid;
                place-items: center;
                margin-bottom: 22px;
                border-radius: 16px;
                background: #EFF6FF;
                color: #1D4ED8;
                font-size: 27px;
            }

            .pte-modal-label {
                color: #1D4ED8;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 1.3px;
            }

            .pte-modal h2 {
                margin: 10px 0;
                color: #12316B;
                font-size: 27px;
                line-height: 1.25;
                letter-spacing: -.8px;
            }

            .pte-modal-description {
                margin-bottom: 25px;
                color: #64748B;
                font-size: 13px;
                line-height: 1.8;
            }

            .pte-modal-actions {
                display: flex;
                flex-direction: column;
                gap: 11px;
            }

            .pte-modal-button {
                min-height: 49px;
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 9px;
                padding: 12px 18px;
                border: 1px solid transparent;
                border-radius: 10px;
                font-family: inherit;
                font-size: 12px;
                font-weight: 700;
                text-decoration: none;
                cursor: pointer;
                transition: .2s ease;
            }

            .pte-modal-primary {
                background: #1D4ED8;
                color: #FFFFFF;
            }

            .pte-modal-primary:hover {
                background: #12316B;
                transform: translateY(-2px);
            }

            .pte-modal-secondary {
                background: #FFFFFF;
                border-color: #E2E8F0;
                color: #12316B;
            }

            .pte-modal-secondary:hover {
                background: #EFF6FF;
                border-color: #BFDBFE;
            }

            .pte-modal-note {
                margin-top: 20px;
                color: #94A3B8;
                font-size: 10px;
                line-height: 1.6;
                text-align: center;
            }

            body.pte-modal-open {
                overflow: hidden;
            }

            @media(max-width: 480px) {

                .pte-modal {
                    padding: 27px 23px;
                    border-radius: 18px;
                }

                .pte-modal h2 {
                    font-size: 24px;
                }

            }

            @media(prefers-reduced-motion: reduce) {

                .pte-modal-overlay,
                .pte-modal {
                    transition: none;
                }

            }

        `;

        document.head.appendChild(style);

    }


    // CONSTRUIR MODAL
    function createModal() {

        if (document.getElementById("pteAuthModal")) return;

        createStyles();

        const overlay = document.createElement("div");

        overlay.id = "pteAuthModal";
        overlay.className = "pte-modal-overlay";

        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute("aria-labelledby", "pteModalTitle");

        overlay.innerHTML = `

            <div class="pte-modal">

                <button
                    class="pte-modal-close"
                    id="pteModalClose"
                    aria-label="Cerrar ventana"
                    type="button">
                    &times;
                </button>

                <div class="pte-modal-logo">
                    <i data-lucide="graduation-cap"></i>
                </div>

                <span class="pte-modal-label">
                    PREPARATUENSAYO
                </span>

                <h2 id="pteModalTitle">
                    ¡Tu preparación comienza aquí!
                </h2>

                <p class="pte-modal-description">
                    Inicia sesión para acceder a tu experiencia
                    personalizada o continúa como invitado y
                    comienza a explorar la plataforma.
                </p>

                <div class="pte-modal-actions">

                    <a
                        href="${CONFIG.loginUrl}"
                        class="pte-modal-button pte-modal-primary"
                        id="pteLoginButton">

                        <i data-lucide="log-in"></i>
                        Iniciar sesión

                    </a>

                    <button
                        class="pte-modal-button pte-modal-secondary"
                        id="pteGuestButton"
                        type="button">

                        <i data-lucide="user-round"></i>
                        Continuar como invitado

                    </button>

                </div>

                <p class="pte-modal-note">
                    Puedes continuar navegando sin crear una cuenta.
                </p>

            </div>

        `;

        document.body.appendChild(overlay);

        if (window.lucide) {
            window.lucide.createIcons();
        }


        // CERRAR MODAL
        const closeButton = document.getElementById("pteModalClose");
        const guestButton = document.getElementById("pteGuestButton");
        const loginButton = document.getElementById("pteLoginButton");

        function closeModal() {

            overlay.classList.remove("pte-visible");
            document.body.classList.remove("pte-modal-open");

            setTimeout(() => {
                overlay.remove();
            }, 250);

        }


        closeButton.addEventListener("click", () => {

            closeModal();

        });


        // CONTINUAR COMO INVITADO
        guestButton.addEventListener("click", () => {

            try {
                localStorage.setItem(CONFIG.guestKey, "true");
            } catch (error) {
                console.warn("No se pudo guardar el modo invitado.");
            }

            closeModal();

        });


        // AL IR AL LOGIN, EL REGISTRO DE APARICIÓN YA ESTÁ GUARDADO
        loginButton.addEventListener("click", () => {

            closeModal();

        });


        // CERRAR AL HACER CLICK FUERA
        overlay.addEventListener("click", event => {

            if (event.target === overlay) {
                closeModal();
            }

        });


        // CERRAR CON ESCAPE
        function handleEscape(event) {

            if (event.key === "Escape") {
                closeModal();
                document.removeEventListener("keydown", handleEscape);
            }

        }

        document.addEventListener("keydown", handleEscape);


        // MOSTRAR
        requestAnimationFrame(() => {

            overlay.classList.add("pte-visible");
            document.body.classList.add("pte-modal-open");

            closeButton.focus();

        });

    }


    // INICIALIZAR SISTEMA
    function initializeAuthModal() {

        if (!canShowModal()) return;

        setTimeout(() => {

            // Volver a comprobar por si cambió el estado.
            if (!canShowModal()) return;

            saveLastAppearance();
            createModal();

        }, CONFIG.firstAppearanceDelay);

    }


    // ESPERAR A QUE EXISTA EL BODY
    if (document.readyState === "loading") {

        document.addEventListener(
            "DOMContentLoaded",
            initializeAuthModal
        );

    } else {

        initializeAuthModal();

    }


})();
