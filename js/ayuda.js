
const searchInput = document.getElementById("helpSearch");
const clearSearch = document.getElementById("clearSearch");
const faqItems = [...document.querySelectorAll(".faq-item")];
const categoryButtons = [...document.querySelectorAll(".category-card")];

const noResults = document.getElementById("noResults");
const resetSearch = document.getElementById("resetSearch");

let activeCategory = "todos";

function normalizeText(text) {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
}

function filterQuestions() {
    const search = normalizeText(searchInput.value);

    let visibleCount = 0;

    faqItems.forEach((item) => {
        const category = item.dataset.category;

        const question = normalizeText(
            item.querySelector(".faq-question").textContent
        );

        const answer = normalizeText(
            item.querySelector(".faq-answer").textContent
        );

        const matchesCategory =
            activeCategory === "todos" ||
            category === activeCategory;

        const matchesSearch =
            !search ||
            question.includes(search) ||
            answer.includes(search);

        const visible = matchesCategory && matchesSearch;

        item.hidden = !visible;

        if (!visible) {
            item.classList.remove("open");
        }

        if (visible) {
            visibleCount++;
        }
    });

    noResults.hidden = visibleCount > 0;

    clearSearch.classList.toggle(
        "visible",
        searchInput.value.length > 0
    );
}

categoryButtons.forEach((button) => {
    button.addEventListener("click", () => {
        activeCategory = button.dataset.category;

        categoryButtons.forEach((categoryButton) => {
            categoryButton.classList.toggle(
                "active",
                categoryButton === button
            );
        });

        filterQuestions();
    });
});

searchInput.addEventListener("input", filterQuestions);

clearSearch.addEventListener("click", () => {
    searchInput.value = "";
    filterQuestions();
    searchInput.focus();
});

resetSearch.addEventListener("click", () => {
    activeCategory = "todos";
    searchInput.value = "";

    categoryButtons.forEach((button) => {
        button.classList.toggle(
            "active",
            button.dataset.category === "todos"
        );
    });

    filterQuestions();
});

faqItems.forEach((item) => {
    const question = item.querySelector(".faq-question");

    question.addEventListener("click", () => {
        const isOpen = item.classList.contains("open");

        // Mantener una sola pregunta abierta.
        faqItems.forEach((faq) => {
            faq.classList.remove("open");
            faq.querySelector(".faq-question")
                .setAttribute("aria-expanded", "false");
        });

        if (!isOpen) {
            item.classList.add("open");
            question.setAttribute("aria-expanded", "true");
        }
    });

    question.setAttribute("aria-expanded", "false");
});

filterQuestions();
