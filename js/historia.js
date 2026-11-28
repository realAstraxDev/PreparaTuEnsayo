import {
    auth,
    authReady,
    db,
    onAuthStateChanged,
    doc,
    setDoc,
    serverTimestamp
} from "./firebase.js";


/* =========================================
   CONFIGURACIÓN GENERAL
========================================= */

const CONFIG = {
    examCode: "hcs",
    totalQuestions: 55,
    durationSeconds: 2 * 60 * 60 + 20 * 60,

    dataUrl: "/data/hcs.json",

    admissionProcesses: ["2026", "2027"],

    axes: [
        "Números",
        "Álgebra y funciones",
        "Geometría",
        "Probabilidad y estadística"
    ],

    skills: [
        "Resolver problemas",
        "Modelar",
        "Representar",
        "Argumentar"
    ],

    difficulties: [
        "Básica",
        "Intermedia",
        "Avanzada"
    ]
};

const LETTERS = ["A", "B", "C", "D"];


/* =========================================
   ESTADO
========================================= */

let questions = [];
let answers = {};

let currentIndex = 0;

let remainingSeconds = CONFIG.durationSeconds;
let elapsedSeconds = 0;

let timerInterval = null;

let currentUser = null;

let examFinished = false;
let examStarted = false;
let isFinishing = false;


/* =========================================
   ELEMENTOS HTML
========================================= */

const $ = id => document.getElementById(id);

const elements = {
    loadingModal: $("loadingModal"),
    loadingTitle: $("loadingTitle"),
    loadingMessage: $("loadingMessage"),
    loadingStatus: $("loadingStatus"),
    loadingProgress: $("loadingProgress"),

    dashboard: $("examDashboard"),

    progressSection: $("examProgress")?.closest(
        ".m1-progress-section"
    ),

    examLayout: $("examLayout"),
    emptyState: $("emptyState"),
    resultsScreen: $("resultsScreen"),

    totalQuestions: $("totalQuestions"),
    answeredQuestions: $("answeredQuestions"),
    correctQuestions: $("correctQuestions"),
    incorrectQuestions: $("incorrectQuestions"),

    timer: $("timer"),
    accuracy: $("accuracy"),

    progressText: $("progressText"),
    examProgress: $("examProgress"),

    questionNumber: $("questionNumber"),
    questionAxis: $("questionAxis"),
    questionContent: $("questionContent"),

    alternatives: $("alternatives"),

    questionExplanation: $("questionExplanation"),
    questionFormula: $("questionFormula"),
    questionFormulaContent: $("questionFormulaContent"),
    questionResolution: $("questionResolution"),
    toggleExplanation: $("toggleExplanation"),

    questionGrid: $("questionGrid"),
    navigationCount: $("navigationCount"),

    previousButton: $("previousButton"),
    nextButton: $("nextButton"),
    finishButton: $("finishButton"),

    confirmModal: $("confirmModal"),
    confirmMessage: $("confirmMessage"),

    confirmFinish: $("confirmFinish"),
    cancelFinish: $("cancelFinish"),

    saveStatus: $("saveStatus"),
    reviewList: $("reviewList"),

    userMode: $("userMode"),

    restartButton: $("restartButton"),

    finalAccuracy: $("finalAccuracy"),
    finalAccuracyBar: $("finalAccuracyBar"),
    finalCorrect: $("finalCorrect"),
    finalIncorrect: $("finalIncorrect"),
    finalUnanswered: $("finalUnanswered"),
    finalTime: $("finalTime"),

    currentYear: $("currentYear")
};


/* =========================================
   VALIDACIÓN HTML
========================================= */

function validateHTML() {
    const requiredElements = [
        "loadingModal",
        "loadingTitle",
        "loadingMessage",
        "loadingStatus",
        "loadingProgress",

        "examDashboard",
        "examProgress",
        "examLayout",
        "emptyState",
        "resultsScreen",

        "totalQuestions",
        "answeredQuestions",
        "correctQuestions",
        "incorrectQuestions",

        "timer",
        "accuracy",
        "progressText",

        "questionNumber",
        "questionAxis",
        "questionContent",
        "alternatives",

        "questionExplanation",
        "questionFormula",
        "questionFormulaContent",
        "questionResolution",
        "toggleExplanation",

        "questionGrid",
        "navigationCount",

        "previousButton",
        "nextButton",
        "finishButton",

        "confirmModal",
        "confirmMessage",
        "confirmFinish",
        "cancelFinish",

        "saveStatus",
        "reviewList",

        "restartButton",
        "currentYear",
        "userMode",

        "finalAccuracy",
        "finalAccuracyBar",
        "finalCorrect",
        "finalIncorrect",
        "finalUnanswered",
        "finalTime"
    ];

    const missing = requiredElements.filter(id => !$(id));

    if (missing.length > 0) {
        throw new Error(
            `Faltan elementos HTML necesarios: ${missing.join(", ")}`
        );
    }

    return true;
}


/* =========================================
   UTILIDADES
========================================= */

function setLoading(progress, status, message = "") {
    if (elements.loadingProgress) {
        elements.loadingProgress.style.width =
            `${Math.max(0, Math.min(100, progress))}%`;
    }

    if (elements.loadingStatus) {
        elements.loadingStatus.textContent = status;
    }

    if (message && elements.loadingMessage) {
        elements.loadingMessage.textContent = message;
    }
}

function hideLoading() {
    if (elements.loadingModal) {
        elements.loadingModal.hidden = true;
    }
}

function showLoading(title, message) {
    if (elements.loadingTitle) {
        elements.loadingTitle.textContent = title;
    }

    if (elements.loadingMessage) {
        elements.loadingMessage.textContent = message;
    }

    if (elements.loadingModal) {
        elements.loadingModal.hidden = false;
    }
}

function formatTime(seconds) {
    const safeSeconds = Math.max(0, Math.floor(seconds));

    const hours = Math.floor(safeSeconds / 3600);
    const minutes = Math.floor((safeSeconds % 3600) / 60);
    const secs = safeSeconds % 60;

    return [
        hours,
        minutes,
        secs
    ].map(value => String(value).padStart(2, "0")).join(":");
}

function randomId() {
    const characters =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

    const values = new Uint8Array(6);

    crypto.getRandomValues(values);

    return Array.from(values)
        .map(value => characters[value % characters.length])
        .join("");
}

function generateExamCode() {
    return `${CONFIG.examCode}_${randomId()}`;
}

function shuffle(array) {
    const result = [...array];

    for (let i = result.length - 1; i > 0; i--) {
        const values = new Uint32Array(1);

        crypto.getRandomValues(values);

        const j = values[0] % (i + 1);

        [result[i], result[j]] = [result[j], result[i]];
    }

    return result;
}


/* =========================================
   NORMALIZACIÓN MATEMÁTICA
========================================= */

function normalizeMath(value) {
    let text = String(value ?? "");

    const replacements = [
        [/\/frac\b/g, "\\frac"],
        [/\/sqrt\b/g, "\\sqrt"],
        [/\/times\b/g, "\\times"],
        [/\/cdot\b/g, "\\cdot"],
        [/\/pi\b/g, "\\pi"],
        [/\/theta\b/g, "\\theta"],
        [/\/geq\b/g, "\\geq"],
        [/\/leq\b/g, "\\leq"],
        [/\/neq\b/g, "\\neq"],
        [/\/infty\b/g, "\\infty"],
        [/\/sum\b/g, "\\sum"],
        [/\/int\b/g, "\\int"],
        [/\/pm\b/g, "\\pm"],
        [/\/approx\b/g, "\\approx"]
    ];

    for (const [pattern, replacement] of replacements) {
        text = text.replace(pattern, replacement);
    }

    return text;
}


/* =========================================
   MATHJAX
========================================= */

async function waitForMathJax() {
    const maxAttempts = 200;
    let attempts = 0;

    while (
        !window.MathJax?.typesetPromise &&
        attempts < maxAttempts
    ) {
        await new Promise(resolve => setTimeout(resolve, 50));
        attempts++;
    }

    if (!window.MathJax?.typesetPromise) {
        throw new Error(
            "No se pudo cargar MathJax. Comprueba tu conexión a internet."
        );
    }

    if (window.MathJax.startup?.promise) {
        await window.MathJax.startup.promise;
    }
}

async function renderMath(container) {
    if (!container) return;

    try {
        await waitForMathJax();

        await window.MathJax.typesetPromise([container]);

        const errors = container.querySelectorAll(
            "mjx-merror, .mjx-merror"
        );

        errors.forEach(error => {
            const fallback = document.createElement("span");

            fallback.className = "math-fallback";
            fallback.textContent =
                "[Expresión matemática no disponible]";

            error.replaceWith(fallback);
        });

    } catch (error) {
        console.error("Error de MathJax:", error);
    }
}

function setSafeMathText(element, value) {
    if (!element) return;

    element.textContent = normalizeMath(value);
}


/* =========================================
   VALIDACIÓN DE PREGUNTAS
========================================= */

function validateQuestion(question) {
    if (!question || typeof question !== "object") {
        return false;
    }

    const validAdmission =
        Array.isArray(question.admisiones) &&
        question.admisiones.some(admission =>
            CONFIG.admissionProcesses.includes(admission)
        );

    const validResolution =
        Array.isArray(question.resolucion) &&
        question.resolucion.length > 0 &&
        question.resolucion.every(step =>
            typeof step === "string" ||
            (
                step &&
                typeof step === "object" &&
                typeof step.texto === "string" &&
                (
                    step.operacion === undefined ||
                    typeof step.operacion === "string"
                )
            )
        );

    return (
        typeof question.id === "string" &&
        question.id.trim().length > 0 &&

        typeof question.eje === "string" &&
        CONFIG.axes.includes(question.eje) &&

        typeof question.contenido === "string" &&
        question.contenido.trim().length > 0 &&

        CONFIG.skills.includes(question.habilidad) &&

        CONFIG.difficulties.includes(question.dificultad) &&

        validAdmission &&

        typeof question.enunciado === "string" &&
        question.enunciado.trim().length > 0 &&

        Array.isArray(question.alternativas) &&
        question.alternativas.length === 4 &&
        question.alternativas.every(alternative =>
            typeof alternative === "string" &&
            alternative.trim().length > 0
        ) &&

        Number.isInteger(question.correcta) &&
        question.correcta >= 0 &&
        question.correcta <= 3 &&

        validResolution &&

        (
            question.formula === undefined ||
            typeof question.formula === "string"
        )
    );
}


/* =========================================
   CARGAR BANCO JSON
========================================= */

async function loadQuestionBank() {
    setLoading(25, "Buscando banco de preguntas...");

    const response = await fetch(CONFIG.dataUrl, {
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(
            "No se pudo cargar /data/m1.json. Comprueba que el archivo exista."
        );
    }

    setLoading(45, "Leyendo preguntas...");

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error(
            "El archivo m1.json contiene un JSON inválido."
        );
    }

    const bank = Array.isArray(data)
        ? data
        : data?.preguntas;

    if (!Array.isArray(bank)) {
        throw new Error(
            'El JSON debe contener un arreglo llamado "preguntas".'
        );
    }

    const uniqueIds = new Set();

    const validQuestions = bank.filter(question => {
        if (!validateQuestion(question)) return false;

        if (uniqueIds.has(question.id)) return false;

        uniqueIds.add(question.id);

        return true;
    });

    if (validQuestions.length < CONFIG.totalQuestions) {
        throw new Error(
            `Solo existen ${validQuestions.length} preguntas válidas. ` +
            `Se necesitan al menos ${CONFIG.totalQuestions}.`
        );
    }

    setLoading(70, "Comprobando procesos de admisión...");

    const selectedQuestions = shuffle(validQuestions)
        .slice(0, CONFIG.totalQuestions);

    setLoading(85, "Preparando ensayo...");

    return selectedQuestions;
}


/* =========================================
   ESTADÍSTICAS
========================================= */

function getStatistics() {
    let answered = 0;
    let correct = 0;

    questions.forEach((question, index) => {
        const answer = answers[index];

        if (answer === undefined || answer === null) {
            return;
        }

        answered++;

        if (answer === question.correcta) {
            correct++;
        }
    });

    const incorrect = answered - correct;
    const unanswered = questions.length - answered;

    const precision = answered > 0
        ? Number(((correct / answered) * 100).toFixed(1))
        : 0;

    return {
        total: questions.length,
        answered,
        correct,
        incorrect,
        unanswered,
        precision
    };
}

function updateStatistics() {
    const stats = getStatistics();

    elements.totalQuestions.textContent = stats.total;
    elements.answeredQuestions.textContent = stats.answered;
    elements.correctQuestions.textContent = stats.correct;
    elements.incorrectQuestions.textContent = stats.incorrect;

    elements.accuracy.textContent =
        `${stats.precision}%`;

    elements.progressText.textContent =
        `${stats.answered} de ${stats.total} preguntas`;

    elements.navigationCount.textContent =
        `${stats.answered}/${stats.total}`;

    const progress = stats.total > 0
        ? (stats.answered / stats.total) * 100
        : 0;

    elements.examProgress.style.width = `${progress}%`;
}


/* =========================================
   EXPLICACIÓN DE LA PREGUNTA
========================================= */

function renderQuestionExplanation(question) {
    const {
        questionExplanation,
        questionFormula,
        questionFormulaContent,
        questionResolution,
        toggleExplanation
    } = elements;

    questionExplanation.hidden = true;

    questionResolution.replaceChildren();
    questionFormulaContent.replaceChildren();

    // Fórmula

    if (question.formula && question.formula.trim()) {
        questionFormula.hidden = false;

        const formula = document.createElement("div");

        formula.className = "formula-content";
        formula.textContent = normalizeMath(question.formula);

        questionFormulaContent.appendChild(formula);
    } else {
        questionFormula.hidden = true;
    }

    // Resolución paso a paso

    question.resolucion.forEach((step, index) => {
        const container = document.createElement("article");

        container.className = "question-resolution-step";

        const title = document.createElement("h4");
        const description = document.createElement("p");

        if (typeof step === "string") {
            title.textContent = `Paso ${index + 1}`;
            description.textContent = step;
        } else {
            title.textContent =
                step.titulo || `Paso ${index + 1}`;

            description.textContent =
                step.texto || "";
        }

        container.append(title, description);

        if (
            typeof step === "object" &&
            step.operacion
        ) {
            const operation = document.createElement("div");

            operation.className = "resolution-operation";

            operation.textContent =
                normalizeMath(step.operacion);

            container.appendChild(operation);
        }

        questionResolution.appendChild(container);
    });

    // Reiniciar botón en cada pregunta

    toggleExplanation.hidden = false;

    toggleExplanation.textContent =
        "Ver fórmula y resolución";

    toggleExplanation.setAttribute(
        "aria-expanded",
        "false"
    );

    questionExplanation.hidden = true;
}

async function toggleQuestionExplanation() {
    const isHidden = elements.questionExplanation.hidden;

    elements.questionExplanation.hidden = !isHidden;

    elements.toggleExplanation.textContent = isHidden
        ? "Ocultar fórmula y resolución"
        : "Ver fórmula y resolución";

    elements.toggleExplanation.setAttribute(
        "aria-expanded",
        String(isHidden)
    );

    if (isHidden) {
        await renderMath(elements.questionExplanation);
    }
}


/* =========================================
   NAVEGACIÓN DE PREGUNTAS
========================================= */

function renderQuestionGrid() {
    elements.questionGrid.replaceChildren();

    questions.forEach((question, index) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "question-jump";

        button.textContent = String(index + 1);

        button.setAttribute(
            "aria-label",
            `Ir a pregunta ${index + 1}`
        );

        if (answers[index] !== undefined) {
            button.classList.add("answered");
        }

        if (index === currentIndex) {
            button.classList.add("current");
            button.setAttribute("aria-current", "step");
        }

        button.addEventListener("click", () => {
            currentIndex = index;
            renderQuestion();
        });

        elements.questionGrid.appendChild(button);
    });
}


/* =========================================
   MOSTRAR PREGUNTA
========================================= */

async function renderQuestion() {
    if (!questions.length || examFinished) return;

    const question = questions[currentIndex];

    elements.questionNumber.textContent =
        `PREGUNTA ${currentIndex + 1} DE ${questions.length}`;

    elements.questionAxis.textContent =
        question.eje.toUpperCase();

    setSafeMathText(
        elements.questionContent,
        question.enunciado
    );

    // Actualizar fórmula y resolución de esta pregunta.
    renderQuestionExplanation(question);

    // Alternativas.

    elements.alternatives.replaceChildren();

    question.alternativas.forEach((alternative, index) => {
        const button = document.createElement("button");

        button.type = "button";
        button.className = "alternative";

        if (answers[currentIndex] === index) {
            button.classList.add("selected");
            button.setAttribute("aria-pressed", "true");
        } else {
            button.setAttribute("aria-pressed", "false");
        }

        const letter = document.createElement("span");

        letter.className = "alternative-letter";
        letter.textContent = LETTERS[index];

        const text = document.createElement("span");

        text.className = "alternative-text";

        setSafeMathText(text, alternative);

        button.append(letter, text);

        button.addEventListener("click", () => {
            if (examFinished) return;

            answers[currentIndex] = index;

            renderQuestion();
            updateStatistics();
        });

        elements.alternatives.appendChild(button);
    });

    // Botones de navegación.

    elements.previousButton.disabled =
        currentIndex === 0;

    elements.nextButton.replaceChildren();

    const nextText = document.createTextNode(
        currentIndex === questions.length - 1
            ? "Última pregunta"
            : "Siguiente"
    );

    const icon = document.createElement("i");

    icon.setAttribute(
        "data-lucide",
        currentIndex === questions.length - 1
            ? "check"
            : "arrow-right"
    );

    elements.nextButton.append(nextText, icon);

    renderQuestionGrid();
    updateStatistics();

    if (window.lucide) {
        window.lucide.createIcons();
    }

    await renderMath(elements.questionContent);
    await renderMath(elements.alternatives);
}

function nextQuestion() {
    if (currentIndex < questions.length - 1) {
        currentIndex++;
        renderQuestion();
    }
}

function previousQuestion() {
    if (currentIndex > 0) {
        currentIndex--;
        renderQuestion();
    }
}


/* =========================================
   TEMPORIZADOR
========================================= */

function updateTimer() {
    if (examFinished) return;

    if (remainingSeconds <= 0) {
        remainingSeconds = 0;

        elements.timer.textContent = "00:00:00";

        clearInterval(timerInterval);
        timerInterval = null;

        finishExam();

        return;
    }

    remainingSeconds--;
    elapsedSeconds++;

    elements.timer.textContent =
        formatTime(remainingSeconds);

    if (remainingSeconds <= 300) {
        elements.timer.classList.add("timer-warning");
    }
}

function startTimer() {
    if (timerInterval) {
        clearInterval(timerInterval);
    }

    elements.timer.classList.remove("timer-warning");

    elements.timer.textContent =
        formatTime(remainingSeconds);

    timerInterval = setInterval(updateTimer, 1000);
}


/* =========================================
   CONFIRMACIÓN DE FINALIZACIÓN
========================================= */

function askFinish() {
    if (examFinished || isFinishing) return;

    const stats = getStatistics();

    elements.confirmMessage.textContent =
        `Has respondido ${stats.answered} de ${stats.total} preguntas. ` +
        `Quedan ${stats.unanswered} sin responder. ¿Quieres finalizar?`;

    elements.confirmModal.hidden = false;

    elements.confirmFinish.focus();
}

function closeFinishModal() {
    elements.confirmModal.hidden = true;

    elements.finishButton.focus();
}


/* =========================================
   RESOLUCIÓN PARA REVISIÓN FINAL
========================================= */

function createResolution(question) {
    const explanation = document.createElement("div");

    explanation.className = "review-explanation";

    const heading = document.createElement("strong");

    heading.textContent = "Resolución paso a paso";

    explanation.appendChild(heading);

    if (question.formula) {
        const formula = document.createElement("div");

        formula.className = "review-formula";

        formula.textContent =
            normalizeMath(question.formula);

        explanation.appendChild(formula);
    }

    question.resolucion.forEach((step, index) => {
        const container = document.createElement("div");

        container.className = "review-step";

        const title = document.createElement("h5");
        const description = document.createElement("p");

        if (typeof step === "string") {
            title.textContent = `Paso ${index + 1}`;
            description.textContent = step;
        } else {
            title.textContent =
                step.titulo || `Paso ${index + 1}`;

            description.textContent =
                step.texto || "";
        }

        container.append(title, description);

        if (
            typeof step === "object" &&
            step.operacion
        ) {
            const operation = document.createElement("div");

            operation.className = "review-operation";

            operation.textContent =
                normalizeMath(step.operacion);

            container.appendChild(operation);
        }

        explanation.appendChild(container);
    });

    return explanation;
}


/* =========================================
   REVISIÓN FINAL
========================================= */

function renderReview() {
    elements.reviewList.replaceChildren();

    questions.forEach((question, index) => {
        const selected = answers[index];

        const isAnswered = selected !== undefined;

        const isCorrect =
            isAnswered && selected === question.correcta;

        const card = document.createElement("article");

        card.className = "review-card";

        const title = document.createElement("h4");

        title.textContent =
            `Pregunta ${index + 1} · ${question.eje}`;

        const metadata = document.createElement("p");

        metadata.className = "review-metadata";

        metadata.textContent =
            `${question.contenido} · ${question.habilidad} · ${question.dificultad}`;

        const statement = document.createElement("p");

        statement.className = "review-question";

        setSafeMathText(statement, question.enunciado);

        const result = document.createElement("p");

        if (!isAnswered) {
            result.textContent = "Sin responder.";
            result.className = "review-unanswered";
        } else if (isCorrect) {
            result.textContent = "Tu respuesta fue correcta.";
            result.className = "review-correct";
        } else {
            result.textContent = "Tu respuesta fue incorrecta.";
            result.className = "review-wrong";
        }

        const selectedAnswer = document.createElement("p");

        if (isAnswered) {
            selectedAnswer.textContent =
                `Tu respuesta: ${LETTERS[selected]}. ` +
                question.alternativas[selected];
        } else {
            selectedAnswer.textContent =
                "Tu respuesta: No contestada.";
        }

        const correctAnswer = document.createElement("p");

        correctAnswer.className = "review-correct-answer";

        correctAnswer.textContent =
            `Respuesta correcta: ${LETTERS[question.correcta]}. ` +
            question.alternativas[question.correcta];

        const explanation = createResolution(question);

        card.append(
            title,
            metadata,
            statement,
            result,
            selectedAnswer,
            correctAnswer,
            explanation
        );

        elements.reviewList.appendChild(card);
    });
}


/* =========================================
   GUARDAR RESULTADO EN FIRESTORE
========================================= */



async function saveExam() {
    try {
        await authReady;

        const user = auth.currentUser;

        if (!user) {
            console.warn("Usuario invitado: ensayo no guardado.");
            return false;
        }

        if (!db) {
            throw new Error("Firestore no está inicializado.");
        }

        const stats = getStatistics();

        // Código único del ensayo.
        const examId = "hcs_" +
            Math.random().toString(36).substring(2, 8).toUpperCase();

        const examResult = {
            codigo: examId,
            uid: user.uid,

            tipoPrueba: "hcs",
            titulo: "Ensayo PAES Historia y Ciencias Sociales",

            fechaInicio: new Date(Date.now() - elapsedSeconds * 1000),

            fechaFinalizacion: serverTimestamp(),

            duracionSegundos: elapsedSeconds,
            tiempoRestanteSegundos: Math.max(
    0,
    (2 * 60 * 60 + 20 * 60) - elapsedSeconds
),

            preguntasTotales: questions.length,
            preguntasRespondidas: stats.answered,
            correctas: stats.correct,
            incorrectas: stats.incorrect,
            sinResponder: stats.unanswered,
            precision: stats.precision,

            respuestas: questions.map((question, index) => {
    const answer = answers instanceof Map
        ? answers.get(index)
        : Array.isArray(answers)
            ? answers[index]
            : answers[index];

    return {
        preguntaId: question.id,
        respuesta: answer ?? null,
        correcta: answer === question.correcta
    };
}),

            estado: "finalizada",
            createdAt: serverTimestamp()
        };

        
const examRef = doc(
    db,
    "users",
    user.uid,
    "pruebas",
    examId
);

await setDoc(examRef, examResult);

        console.log("Ensayo guardado correctamente:", examId);

        if (elements.saveStatus) {
            elements.saveStatus.textContent =
                "Ensayo guardado correctamente.";

            elements.saveStatus.classList.remove("save-error");
        }

        return true;

    } catch (error) {
        console.error("Error guardando ensayo:", error);
        console.error("Código:", error.code);
        console.error("Mensaje:", error.message);

        if (elements.saveStatus) {
            elements.saveStatus.textContent =
                `Error al guardar: ${error.code || error.message}`;

            elements.saveStatus.classList.add("save-error");
        }

        return false;
    }
}


/* =========================================
   FINALIZAR ENSAYO
========================================= */


async function finishExam() {
    if (examFinished || isFinishing) return;

    isFinishing = true;
    examFinished = true;

    clearInterval(timerInterval);
    timerInterval = null;

    elements.confirmModal.hidden = true;
    elements.examLayout.hidden = true;
    elements.dashboard.hidden = true;

    if (elements.progressSection) {
        elements.progressSection.hidden = true;
    }

    elements.resultsScreen.hidden = false;

    const stats = getStatistics();

    elements.finalAccuracy.textContent = `${stats.precision}%`;
    elements.finalAccuracyBar.style.width = `${stats.precision}%`;
    elements.finalCorrect.textContent = stats.correct;
    elements.finalIncorrect.textContent = stats.incorrect;
    elements.finalUnanswered.textContent = stats.unanswered;
    elements.finalTime.textContent = formatTime(elapsedSeconds);

    renderReview();

    // Guarda el ensayo sin necesitar argumentos.
    await saveExam();

    await renderMath(elements.reviewList);

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (window.lucide) {
        window.lucide.createIcons();
    }
}


/* =========================================
   SESIÓN FIREBASE
========================================= */

async function getCurrentUser() {
    await authReady;

    return new Promise((resolve, reject) => {
        let unsubscribe = null;

        unsubscribe = onAuthStateChanged(
            auth,
            user => {
                if (unsubscribe) {
                    unsubscribe();
                }

                resolve(user);
            },
            error => {
                if (unsubscribe) {
                    unsubscribe();
                }

                reject(error);
            }
        );
    });
}


/* =========================================
   MOSTRAR ERROR DE INICIO
========================================= */

function showInitializationError(error) {
    console.error("No se pudo iniciar M1:", error);

    clearInterval(timerInterval);
    timerInterval = null;

    if (elements.dashboard) {
        elements.dashboard.hidden = true;
    }

    if (elements.progressSection) {
        elements.progressSection.hidden = true;
    }

    if (elements.examLayout) {
        elements.examLayout.hidden = true;
    }

    if (elements.resultsScreen) {
        elements.resultsScreen.hidden = true;
    }

    if (elements.emptyState) {
        elements.emptyState.hidden = false;

        const paragraph = elements.emptyState.querySelector("p");

        if (paragraph) {
            paragraph.textContent =
                error.message ||
                "Ocurrió un error inesperado al iniciar el ensayo.";
        }
    }

    if (elements.loadingTitle) {
        elements.loadingTitle.textContent =
            "M1 todavía no está disponible";
    }

    if (elements.loadingMessage) {
        elements.loadingMessage.textContent =
            error.message || "Ocurrió un error inesperado.";
    }

    if (elements.loadingStatus) {
        elements.loadingStatus.textContent =
            "No se pudo iniciar el ensayo.";
    }

    if (elements.loadingProgress) {
        elements.loadingProgress.style.width = "100%";
    }

    hideLoading();
}


/* =========================================
   INICIALIZAR ENSAYO
========================================= */

async function initializeExam() {
    try {
        showLoading(
            "Preparando tu ensayo",
            "Estamos preparando las preguntas, fórmulas y recursos matemáticos."
        );

        setLoading(10, "Comprobando estructura...");

        validateHTML();

        setLoading(15, "Comprobando sesión...");

        currentUser = await getCurrentUser();

        elements.userMode.textContent = currentUser
            ? `Conectado: ${currentUser.displayName || currentUser.email}`
            : "Modo invitado";

        setLoading(25, "Buscando banco de preguntas...");

        questions = await loadQuestionBank();

        answers = {};

        currentIndex = 0;

        remainingSeconds = CONFIG.durationSeconds;

        elapsedSeconds = 0;

        examFinished = false;
        isFinishing = false;

        examStarted = true;

        elements.dashboard.hidden = false;

        if (elements.progressSection) {
            elements.progressSection.hidden = false;
        }

        elements.examLayout.hidden = false;
        elements.emptyState.hidden = true;
        elements.resultsScreen.hidden = true;

        setLoading(95, "Preparando interfaz...");

        updateStatistics();

        await renderQuestion();

        startTimer();

        setLoading(100, "¡Todo listo!");

        await new Promise(resolve => setTimeout(resolve, 350));

        hideLoading();

    } catch (error) {
        showInitializationError(error);
    }
}


/* =========================================
   EVENTOS
========================================= */

function initializeEvents() {
    // Fórmula y resolución.

    elements.toggleExplanation.addEventListener(
        "click",
        toggleQuestionExplanation
    );

    // Navegación.

    elements.previousButton.addEventListener(
        "click",
        previousQuestion
    );

    elements.nextButton.addEventListener(
        "click",
        nextQuestion
    );

    // Finalización.

    elements.finishButton.addEventListener(
        "click",
        askFinish
    );

    elements.cancelFinish.addEventListener(
        "click",
        closeFinishModal
    );

    elements.confirmFinish.addEventListener(
        "click",
        finishExam
    );

    // Reiniciar.

    elements.restartButton.addEventListener(
        "click",
        () => window.location.reload()
    );

    // Cerrar modal al pulsar fuera.

    elements.confirmModal.addEventListener(
        "click",
        event => {
            if (event.target === elements.confirmModal) {
                closeFinishModal();
            }
        }
    );

    // Atajos de teclado.

    document.addEventListener("keydown", event => {
        if (!elements.confirmModal.hidden) {
            if (event.key === "Escape") {
                closeFinishModal();
            }

            return;
        }

        if (!examStarted || examFinished) return;

        if (event.key === "ArrowRight") {
            nextQuestion();
        }

        if (event.key === "ArrowLeft") {
            previousQuestion();
        }
    });
}


/* =========================================
   ARRANQUE GENERAL
========================================= */

async function startApplication() {
    try {
        if (elements.currentYear) {
            elements.currentYear.textContent =
                new Date().getFullYear();
        }

        // Validar antes de registrar eventos.

        validateHTML();

        if (window.lucide) {
            window.lucide.createIcons();
        }

        initializeEvents();

        await initializeExam();

    } catch (error) {
        showInitializationError(error);
    }
}

startApplication();