
/* =====================================================
   PREPARATUENSAYO — SIMULADOR PAES M2
   Compatible con /data/m2.json
   Estructura: { titulo, version, preguntas: [...] }
===================================================== */

"use strict";

/* =====================================================
   CONFIGURACIÓN
===================================================== */

const CONFIG = {
    dataUrl: "/data/m2.json",
    totalQuestions: 55,
    duration: 2 * 60 * 60 + 20 * 60,
    mathJaxEnabled: true
};

/* =====================================================
   ELEMENTOS HTML
===================================================== */

function getElement(...ids) {
    for (const id of ids) {
        const element = document.getElementById(id);
        if (element) return element;
    }

    return null;
}

const elements = {
    questionText: getElement("question-text", "questionText"),
    formulaText: getElement("formula-text", "formulaText"),
    solutionText: getElement("solution-text", "solutionText"),

    questionNumber: getElement("question-number", "questionNumber"),
    questionTopic: getElement("question-topic", "questionTopic"),
    questionCounter: getElement("question-counter", "questionCounter"),

    alternatives: getElement("alternatives", "answer-options"),

    formulaButton: getElement("formula-button", "formulaButton"),
    formulaPanel: getElement("formula-panel", "formulaPanel"),

    solutionButton: getElement("solution-button", "solutionButton"),
    solutionPanel: getElement("solution-panel", "solutionPanel"),

    previousButton: getElement("previous-button", "prev-button"),
    nextButton: getElement("next-button"),
    finishButton: getElement("finish-button"),

    questionNavigation: getElement("question-navigation", "question-nav"),

    timer: getElement("timer", "time-remaining"),

    progressBar: getElement("progress-bar", "progress-fill"),
    progressText: getElement("progress-text"),

    answeredCount: getElement("answered-count", "answeredCount"),
    correctCount: getElement("correct-count", "correctCount"),
    incorrectCount: getElement("incorrect-count", "incorrectCount"),
    accuracy: getElement("accuracy", "accuracy-count"),

    loadingModal: getElement("loading-modal", "loadingModal"),
    resultsModal: getElement("results-modal", "resultsModal"),

    resultCorrect: getElement("result-correct"),
    resultIncorrect: getElement("result-incorrect"),
    resultAnswered: getElement("result-answered"),
    resultAccuracy: getElement("result-accuracy"),

    closeResultsButton: getElement("close-results"),
    restartButton: getElement("restart-button")
};

/* =====================================================
   ESTADO
===================================================== */

let allQuestions = [];
let questions = [];
let answers = [];

let currentQuestion = 0;
let remainingTime = CONFIG.duration;

let timerInterval = null;
let finished = false;
let mathJaxReady = false;

/* =====================================================
   UTILIDADES
===================================================== */

function shuffleArray(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}

function setText(element, value) {
    if (element) {
        element.textContent = value ?? "";
    }
}

function formatTime(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return [
        String(hours).padStart(2, "0"),
        String(minutes).padStart(2, "0"),
        String(secs).padStart(2, "0")
    ].join(":");
}

/* =====================================================
   ADAPTACIÓN AUTOMÁTICA DE LATEX
===================================================== */

/*
    El JSON contiene fórmulas de dos tipos:

    1. Con delimitadores:
       \\(2^2=4\\)

    2. Sin delimitadores:
       \\log_{2}(4)

    Esta función detecta algunas expresiones comunes
    y les añade delimitadores para MathJax.
*/

function formatMathText(value, type = "text") {
    if (typeof value !== "string") {
        return "";
    }

    let text = value.trim();

    if (!text) return "";

    // Si ya contiene delimitadores, no duplicarlos.
    if (text.includes("\\(") || text.includes("\\[")) {
        return text;
    }

    // Logaritmos: \log_{2}(4)
    text = text.replace(
        /\\log_\{([^}]+)\}\(([^)]+)\)/g,
        "\\\\(\\\\log_{$1}($2)\\\\)"
    );

    // Potencias y ecuaciones habituales:
    // 2^2=4, 3^3=27, x=4, 10^2=100.
    text = text.replace(
        /(?<![\\\w])((?:\d+|[a-zA-Z])(?:\s*\^\s*\{?[\w-]+\}?)?(?:\s*[=+−\-·*/]\s*(?:\d+|[a-zA-Z]|\([^)]*\)))+)/g,
        "\\\\($1\\\\)"
    );

    // Formato de fórmulas: si sigue habiendo una
    // expresión LaTeX aislada, envolverla completa.
    if (
        type === "formula" &&
        !text.includes("\\(") &&
        !text.includes("\\[") &&
        /\\[a-zA-Z]+|[a-zA-Z]\s*\^|[a-zA-Z]\s*=/.test(text)
    ) {
        text = `\\(${text}\\)`;
    }

    return text;
}

/* =====================================================
   MATHJAX
===================================================== */

async function waitForMathJax() {
    if (!CONFIG.mathJaxEnabled || !window.MathJax) {
        console.warn("MathJax no está disponible.");
        return;
    }

    try {
        if (window.MathJax.startup?.promise) {
            await window.MathJax.startup.promise;
        }

        mathJaxReady = true;

    } catch (error) {
        console.error("Error iniciando MathJax:", error);
    }
}

async function renderMath(element) {
    if (!element || !mathJaxReady || !window.MathJax) {
        return;
    }

    try {
        window.MathJax.typesetClear([element]);

        await window.MathJax.typesetPromise([element]);

    } catch (error) {
        console.error("Error renderizando fórmulas:", error);
    }
}

/* =====================================================
   CARGA DEL BANCO DE PREGUNTAS
===================================================== */

async function loadQuestions() {
    try {
        showLoading(true);

        await waitForMathJax();

        const response = await fetch(CONFIG.dataUrl, {
            cache: "no-store"
        });

        if (!response.ok) {
            throw new Error(
                `Error cargando JSON: ${response.status}`
            );
        }

        const data = await response.json();

        /*
            ESTRUCTURA REAL DEL ARCHIVO:

            {
                "titulo": "Banco de práctica M2",
                "version": 1,
                "preguntas": [...]
            }
        */

        if (!data || !Array.isArray(data.preguntas)) {
            throw new Error(
                "El JSON no contiene un arreglo válido llamado 'preguntas'."
            );
        }

        if (data.preguntas.length === 0) {
            throw new Error("El banco de preguntas está vacío.");
        }

        allQuestions = data.preguntas.filter(question => {
            return (
                question.id &&
                question.enunciado &&
                Array.isArray(question.alternativas) &&
                question.correcta
            );
        });

        if (allQuestions.length === 0) {
            throw new Error("No hay preguntas con una estructura válida.");
        }

        const params = new URLSearchParams(window.location.search);
        const requestedCount = Number(params.get("cantidad"));

        const total = (
            Number.isInteger(requestedCount) &&
            requestedCount > 0
        )
            ? Math.min(requestedCount, allQuestions.length)
            : Math.min(CONFIG.totalQuestions, allQuestions.length);

        questions = shuffleArray(allQuestions).slice(0, total);

        answers = new Array(questions.length).fill(null);

        currentQuestion = 0;
        remainingTime = CONFIG.duration;
        finished = false;

        renderQuestion();
        renderNavigation();
        updateStats();
        updateTimer();

        startTimer();

        showLoading(false);

    } catch (error) {
        console.error(error);

        showLoading(false);

        if (elements.questionText) {
            elements.questionText.textContent =
                "No se pudieron cargar las preguntas. Comprueba la ruta y el formato de /data/m2.json.";
        }

        alert(
            "Error al cargar el ensayo. Revisa la consola del navegador."
        );
    }
}

/* =====================================================
   MODALES
===================================================== */

function showLoading(show) {
    elements.loadingModal?.classList.toggle("hidden", !show);
}

function showResults(show) {
    elements.resultsModal?.classList.toggle("hidden", !show);
}

/* =====================================================
   RENDERIZAR PREGUNTA
===================================================== */

function renderQuestion() {
    const question = questions[currentQuestion];

    if (!question) return;

    setText(
        elements.questionNumber,
        `Pregunta ${currentQuestion + 1}`
    );

    setText(
        elements.questionCounter,
        `${currentQuestion + 1} / ${questions.length}`
    );

    setText(
        elements.questionTopic,
        question.eje || "Matemáticas"
    );

    // Enunciado
    if (elements.questionText) {
        elements.questionText.textContent =
            formatMathText(question.enunciado, "text");
    }

    // Fórmula aplicable
    if (elements.formulaText) {
        elements.formulaText.textContent =
            formatMathText(
                question.formula || "No hay una fórmula específica.",
                "formula"
            );
    }

    // Ocultar paneles al cambiar de pregunta
    elements.formulaPanel?.classList.add("hidden");
    elements.solutionPanel?.classList.add("hidden");

    renderAlternatives(question);
    renderSolution(question);

    updateNavigationButtons();
    updateStats();

    renderMath(elements.questionText);
}

/* =====================================================
   ALTERNATIVAS
===================================================== */

function renderAlternatives(question) {
    const container = elements.alternatives;

    if (!container) return;

    container.replaceChildren();

    question.alternativas.forEach(alternative => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "m2-alternative";

        const letter = document.createElement("span");
        letter.className = "m2-alternative-letter";
        letter.textContent = alternative.id;

        const text = document.createElement("span");
        text.className = "m2-alternative-text";

        text.textContent = formatMathText(
            alternative.texto,
            "text"
        );

        button.append(letter, text);

        const selected = answers[currentQuestion] === alternative.id;

        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));

        button.addEventListener("click", () => {
            selectAnswer(alternative.id);
        });

        container.appendChild(button);

        renderMath(text);
    });
}

/* =====================================================
   SELECCIONAR RESPUESTA
===================================================== */

function selectAnswer(answerId) {
    if (finished) return;

    answers[currentQuestion] = answerId;

    renderAlternatives(questions[currentQuestion]);

    updateStats();
    updateNavigation();
}

/* =====================================================
   RESOLUCIÓN
===================================================== */

/*
    El JSON actual guarda:

    "resolucion": "Texto explicativo..."

    Por eso se transforma automáticamente en pasos.
    Si una resolución contiene varias oraciones,
    cada oración se muestra como un paso independiente.
*/

function splitResolution(resolution) {
    if (Array.isArray(resolution)) {
        return resolution;
    }

    if (typeof resolution !== "string" || !resolution.trim()) {
        return [
            {
                titulo: "Desarrollo",
                texto: "No hay una resolución disponible."
            }
        ];
    }

    const sentences = resolution
        .split(/(?<=[.!?])\s+/)
        .filter(sentence => sentence.trim());

    return sentences.map((sentence, index) => ({
        titulo: sentences.length > 1
            ? `Paso ${index + 1}`
            : "Desarrollo",
        texto: sentence.trim()
    }));
}


function renderResolution(resolucion) {
    const container = document.getElementById("solution-text");

    if (!container) return;

    // Compatibilidad con resoluciones antiguas y nuevas
    if (typeof resolucion === "string") {
        container.innerHTML = `<div class="m2-solution-step">
            <div class="m2-step-content">${resolucion}</div>
        </div>`;
    } else if (Array.isArray(resolucion)) {
        container.innerHTML = resolucion.map((step, index) => {
            // Compatibilidad con objetos y textos simples
            const texto = typeof step === "string"
                ? step
                : step.texto || "";

            const titulo = typeof step === "object"
                ? step.titulo || `Paso ${index + 1}`
                : `Paso ${index + 1}`;

            const operacion = typeof step === "object"
                ? step.operacion || ""
                : "";

            return `
                <div class="m2-solution-step">
                    <div class="m2-step-number">${index + 1}</div>
                    <div class="m2-step-content">
                        <strong>${titulo}</strong>
                        <div>${texto}</div>
                        ${operacion ? `<div class="m2-step-operation">${operacion}</div>` : ""}
                    </div>
                </div>
            `;
        }).join("");
    } else {
        container.textContent = "No hay una resolución disponible.";
    }

    // Procesar las fórmulas que se acaban de insertar
    if (window.MathJax?.typesetPromise) {
        MathJax.typesetPromise([container]).catch(console.error);
    }
}


/* =====================================================
   BOTONES DE FÓRMULA Y RESOLUCIÓN
===================================================== */

function setupExplanationButtons() {
    elements.formulaButton?.addEventListener("click", async () => {
        if (!elements.formulaPanel) return;

        const opening = elements.formulaPanel.classList.contains("hidden");

        elements.formulaPanel.classList.toggle("hidden");

        if (opening) {
            await renderMath(elements.formulaText);
        }
    });

    elements.solutionButton?.addEventListener("click", async () => {
        if (!elements.solutionPanel) return;

        const opening = elements.solutionPanel.classList.contains("hidden");

        elements.solutionPanel.classList.toggle("hidden");

        if (opening) {
            await renderMath(elements.solutionText);
        }
    });
}

/* =====================================================
   NAVEGACIÓN
===================================================== */

function goToQuestion(index) {
    if (finished) return;

    if (index < 0 || index >= questions.length) return;

    currentQuestion = index;

    renderQuestion();
}

function updateNavigationButtons() {
    if (elements.previousButton) {
        elements.previousButton.disabled = currentQuestion === 0;
    }

    if (elements.nextButton) {
        elements.nextButton.disabled =
            currentQuestion === questions.length - 1;
    }
}

function setupNavigationButtons() {
    elements.previousButton?.addEventListener("click", () => {
        goToQuestion(currentQuestion - 1);
    });

    elements.nextButton?.addEventListener("click", () => {
        goToQuestion(currentQuestion + 1);
    });
}

/* =====================================================
   NAVEGADOR DE PREGUNTAS
===================================================== */

function renderNavigation() {
    const container = elements.questionNavigation;

    if (!container) return;

    container.replaceChildren();

    questions.forEach((question, index) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "m2-navigation-item";
        button.textContent = index + 1;

        button.addEventListener("click", () => {
            goToQuestion(index);
        });

        container.appendChild(button);
    });

    updateNavigation();
}

function updateNavigation() {
    const container = elements.questionNavigation;

    if (!container) return;

    const buttons = container.querySelectorAll("button");

    buttons.forEach((button, index) => {
        button.classList.toggle(
            "active",
            index === currentQuestion
        );

        button.classList.toggle(
            "answered",
            answers[index] !== null
        );

        button.setAttribute(
            "aria-current",
            index === currentQuestion ? "true" : "false"
        );
    });
}

/* =====================================================
   ESTADÍSTICAS
===================================================== */

function getStats() {
    let answered = 0;
    let correct = 0;
    let incorrect = 0;

    questions.forEach((question, index) => {
        if (answers[index] === null) return;

        answered++;

        if (answers[index] === question.correcta) {
            correct++;
        } else {
            incorrect++;
        }
    });

    const accuracy = answered > 0
        ? Math.round((correct / answered) * 100)
        : 0;

    return {
        answered,
        correct,
        incorrect,
        accuracy,
        unanswered: questions.length - answered
    };
}

function updateStats() {
    const stats = getStats();

    setText(elements.answeredCount, stats.answered);
    setText(elements.correctCount, stats.correct);
    setText(elements.incorrectCount, stats.incorrect);
    setText(elements.accuracy, `${stats.accuracy}%`);

    const progress = questions.length > 0
        ? (stats.answered / questions.length) * 100
        : 0;

    if (elements.progressBar) {
        elements.progressBar.style.width = `${progress}%`;
    }

    setText(
        elements.progressText,
        `${stats.answered} de ${questions.length} respondidas`
    );

    updateNavigation();
}

/* =====================================================
   TEMPORIZADOR
===================================================== */

function updateTimer() {
    setText(elements.timer, formatTime(remainingTime));

    elements.timer?.classList.toggle(
        "time-warning",
        remainingTime <= 10 * 60
    );
}

function startTimer() {
    clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        if (finished) return;

        remainingTime--;

        updateTimer();

        if (remainingTime <= 0) {
            finishExam(true);
        }
    }, 1000);
}

/* =====================================================
   FINALIZAR ENSAYO
===================================================== */

function finishExam(timeExpired = false) {
    if (finished) return;

    if (!timeExpired) {
        const stats = getStats();

        const message = stats.unanswered > 0
            ? `Tienes ${stats.unanswered} pregunta(s) sin responder. ¿Deseas finalizar igualmente?`
            : "¿Estás seguro de que deseas finalizar el ensayo?";

        if (!confirm(message)) return;
    }

    finished = true;

    clearInterval(timerInterval);

    renderResults();
    showResults(true);

    if (timeExpired) {
        alert("Se acabó el tiempo. Tu ensayo ha finalizado.");
    }
}

/* =====================================================
   RESULTADOS
===================================================== */

function renderResults() {
    const stats = getStats();

    setText(elements.resultCorrect, stats.correct);
    setText(elements.resultIncorrect, stats.incorrect);
    setText(elements.resultAnswered, stats.answered);
    setText(elements.resultAccuracy, `${stats.accuracy}%`);

    setText(
        getElement("result-unanswered"),
        stats.unanswered
    );

    setText(
        getElement("result-total"),
        questions.length
    );
}

/* =====================================================
   REINICIAR ENSAYO
===================================================== */

function restartExam() {
    if (!confirm("¿Deseas comenzar un nuevo ensayo? Se perderá el progreso actual.")) {
        return;
    }

    clearInterval(timerInterval);

    showResults(false);

    questions = shuffleArray(allQuestions).slice(0, questions.length);

    answers = new Array(questions.length).fill(null);

    currentQuestion = 0;
    remainingTime = CONFIG.duration;
    finished = false;

    renderQuestion();
    renderNavigation();
    updateStats();
    updateTimer();

    startTimer();
}

/* =====================================================
   EVENTOS
===================================================== */

function setupEvents() {
    setupExplanationButtons();
    setupNavigationButtons();

    elements.finishButton?.addEventListener("click", () => {
        finishExam(false);
    });

    elements.closeResultsButton?.addEventListener("click", () => {
        showResults(false);
    });

    elements.restartButton?.addEventListener("click", restartExam);
}

/* =====================================================
   INICIALIZACIÓN
===================================================== */

async function initM2() {
    setupEvents();

    await loadQuestions();
}

document.addEventListener("DOMContentLoaded", initM2);
