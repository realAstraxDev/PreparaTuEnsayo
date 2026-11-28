
document.addEventListener("DOMContentLoaded", () => {
    const questions = document.querySelectorAll(".plan-faq-question");

    questions.forEach((button) => {
        button.addEventListener("click", () => {
            const isExpanded =
                button.getAttribute("aria-expanded") === "true";

            questions.forEach((otherButton) => {
                otherButton.setAttribute("aria-expanded", "false");

                const otherAnswer = otherButton.nextElementSibling;

                if (otherAnswer) {
                    otherAnswer.hidden = true;
                }
            });

            if (!isExpanded) {
                button.setAttribute("aria-expanded", "true");

                const answer = button.nextElementSibling;

                if (answer) {
                    answer.hidden = false;
                }
            }

            if (window.lucide) {
                window.lucide.createIcons();
            }
        });
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }
});
