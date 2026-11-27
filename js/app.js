
/* =========================================
   PREPARATUENSAYO
   FUNCIONES PRINCIPALES
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    // ICONOS
    if (window.lucide) {
        window.lucide.createIcons();
    }


    // AÑO AUTOMÁTICO
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }


    // MENÚ MÓVIL
    const menuToggle = document.getElementById("menuToggle");
    const navLinks = document.getElementById("navLinks");

    if (menuToggle && navLinks) {

        menuToggle.addEventListener("click", () => {

            const isOpen = navLinks.classList.toggle("open");

            menuToggle.setAttribute("aria-expanded", String(isOpen));

            menuToggle.innerHTML = isOpen
                ? '<i data-lucide="x"></i>'
                : '<i data-lucide="menu"></i>';

            if (window.lucide) {
                window.lucide.createIcons();
            }
        });


        // CERRAR MENÚ AL SELECCIONAR UNA SECCIÓN
        navLinks.querySelectorAll("a").forEach(link => {

            link.addEventListener("click", () => {

                navLinks.classList.remove("open");

                menuToggle.setAttribute("aria-expanded", "false");

                menuToggle.innerHTML = '<i data-lucide="menu"></i>';

                if (window.lucide) {
                    window.lucide.createIcons();
                }
            });

        });

    }


    // NAVEGACIÓN ACTIVA
    const sections = document.querySelectorAll("main section[id]");
    const navigationLinks = document.querySelectorAll(".nav-link");

    const observer = new IntersectionObserver((entries) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                navigationLinks.forEach(link => {
                    link.classList.remove("active");

                    if (link.getAttribute("href") === `#${entry.target.id}`) {
                        link.classList.add("active");
                    }
                });

            }

        });

    }, {
        rootMargin: "-30% 0px -60% 0px"
    });

    sections.forEach(section => observer.observe(section));


    // AVISO DE ENSAYOS PRÓXIMAMENTE
    const examLinks = document.querySelectorAll("[data-exam]");

    examLinks.forEach(link => {

        link.addEventListener("click", (event) => {

            event.preventDefault();

            const exam = link.dataset.exam;

            alert(
                `La sección ${exam} estará disponible próximamente en PreparaTuEnsayo.`
            );

        });

    });

});

