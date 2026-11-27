
document.addEventListener("DOMContentLoaded", () => {

    const searchInput = document.getElementById("examSearch");
    const examGrid = document.getElementById("examGrid");
    const filterContainer = document.getElementById("categoryFilters");
    const resultsCount = document.getElementById("resultsCount");
    const noResults = document.getElementById("noResults");
    const resetButton = document.getElementById("resetFilters");

    if (!searchInput || !examGrid || !filterContainer) return;

    const cards = [...examGrid.querySelectorAll(".catalog-card")];

    let activeCategory = "all";
    let searchTerm = "";

    // Normaliza texto para que las búsquedas ignoren tildes.
    function normalizeText(value) {
        return String(value || "")
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    // Actualiza las tarjetas visibles.
    function updateResults() {

        let visibleCount = 0;

        cards.forEach(card => {

            const category = card.dataset.category || "";
            const searchableContent = normalizeText(
                [
                    card.dataset.search,
                    card.textContent,
                    category
                ].join(" ")
            );

            const matchesCategory =
                activeCategory === "all" ||
                category === activeCategory;

            const matchesSearch =
                !searchTerm ||
                searchableContent.includes(normalizeText(searchTerm));

            const visible = matchesCategory && matchesSearch;

            card.hidden = !visible;

            if (visible) {
                visibleCount++;
            }
        });

        // Actualizar contador.
        if (resultsCount) {
            resultsCount.textContent =
                `${visibleCount} ${visibleCount === 1 ? "prueba" : "pruebas"}`;
        }

        // Mostrar mensaje cuando no hay resultados.
        if (noResults) {
            noResults.hidden = visibleCount !== 0;
        }
    }

    // Seleccionar categoría.
    function setCategory(category) {

        activeCategory = category;

        filterContainer.querySelectorAll(".filter-button").forEach(button => {

            const isActive = button.dataset.filter === category;

            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });

        updateResults();
    }

    // Eventos de filtros.
    filterContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-filter]");

        if (!button) return;

        setCategory(button.dataset.filter);
    });

    // Buscador en tiempo real.
    searchInput.addEventListener("input", () => {

        searchTerm = searchInput.value;

        updateResults();
    });

    // Tecla Escape limpia la búsqueda.
    searchInput.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            searchInput.value = "";
            searchTerm = "";

            updateResults();
        }
    });

    // Limpiar todos los filtros.
    function resetFilters() {

        searchInput.value = "";
        searchTerm = "";

        setCategory("all");

        searchInput.focus();
    }

    if (resetButton) {
        resetButton.addEventListener("click", resetFilters);
    }

    // Inicializar filtros y resultados.
    filterContainer.querySelectorAll(".filter-button").forEach(button => {
        button.setAttribute(
            "aria-pressed",
            String(button.dataset.filter === "all")
        );
    });

    updateResults();

    // Año automático del footer.
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Iconos Lucide, si la librería está disponible.
    if (window.lucide) {
        window.lucide.createIcons();
    }

});
