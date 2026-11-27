
document.addEventListener("DOMContentLoaded", () => {

    const searchInput = document.getElementById("resourceSearch");
    const searchButton = document.getElementById("searchButton");

    const filtersContainer = document.getElementById("resourceFilters");
    const categoryButtons = document.querySelectorAll("[data-category]");

    const resourceCards = [...document.querySelectorAll(".resource-card")];

    const resourceCount = document.getElementById("resourceCount");
    const emptyMessage = document.getElementById("resourcesEmpty");
    const clearButton = document.getElementById("clearFilters");

    let activeFilter = "todos";
    let searchTerm = "";

    function normalizeText(text) {
        return text
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function renderResources() {

        let visibleCount = 0;

        resourceCards.forEach(card => {

            const category = card.dataset.category || "";
            const title = card.dataset.title || "";
            const content = card.textContent || "";

            const matchesCategory =
                activeFilter === "todos" ||
                category === activeFilter;

            const searchableText = normalizeText(
                title + " " + content + " " + category
            );

            const matchesSearch =
                !searchTerm ||
                searchableText.includes(normalizeText(searchTerm));

            const visible = matchesCategory && matchesSearch;

            card.hidden = !visible;

            if (visible) visibleCount++;
        });

        resourceCount.textContent =
            `${visibleCount} ${visibleCount === 1 ? "recurso" : "recursos"}`;

        emptyMessage.hidden = visibleCount !== 0;
    }

    function setFilter(filter) {

        activeFilter = filter;

        document.querySelectorAll(".filter-button").forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.filter === filter
            );
        });

        renderResources();
    }

    // Filtros de la biblioteca
    filtersContainer.addEventListener("click", event => {

        const button = event.target.closest("[data-filter]");

        if (!button) return;

        setFilter(button.dataset.filter);
    });

    // Categorías superiores
    categoryButtons.forEach(button => {

        button.addEventListener("click", () => {

            const category = button.dataset.category;

            setFilter(category === "matematica" ? "matematica" : category);

            document.getElementById("biblioteca").scrollIntoView({
                behavior: "smooth"
            });
        });
    });

    // Búsqueda
    function performSearch() {
        searchTerm = searchInput.value;
        renderResources();

        document.getElementById("biblioteca").scrollIntoView({
            behavior: "smooth"
        });
    }

    searchButton.addEventListener("click", performSearch);

    searchInput.addEventListener("input", () => {
        searchTerm = searchInput.value;
        renderResources();
    });

    searchInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            performSearch();
        }
    });

    // Sugerencias de búsqueda
    document.querySelectorAll("[data-search]").forEach(button => {

        button.addEventListener("click", () => {

            searchInput.value = button.dataset.search;
            searchTerm = button.dataset.search;

            renderResources();

            document.getElementById("biblioteca").scrollIntoView({
                behavior: "smooth"
            });
        });
    });

    // Limpiar filtros
    clearButton.addEventListener("click", () => {

        searchInput.value = "";
        searchTerm = "";

        setFilter("todos");

        window.scrollTo({
            top: document.getElementById("biblioteca").offsetTop,
            behavior: "smooth"
        });
    });

    renderResources();
});
