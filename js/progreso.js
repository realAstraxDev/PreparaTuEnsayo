
import {
    auth,
    authReady,
    db,
    onAuthStateChanged,
    signOut,
    collection,
    getDocs
} from "/js/firebase.js";

/* =========================================
   ELEMENTOS
========================================= */

const elements = {
    loading: document.getElementById("progressLoading"),
    error: document.getElementById("progressError"),
    errorMessage: document.getElementById("progressErrorMessage"),
    login: document.getElementById("progressLogin"),
    content: document.getElementById("progressContent"),

    retryButton: document.getElementById("retryButton"),
    logoutButton: document.getElementById("logoutButton"),

    profileAvatar: document.getElementById("profileAvatar"),
    sidebarName: document.getElementById("sidebarName"),
    sidebarEmail: document.getElementById("sidebarEmail"),
    accountStatus: document.getElementById("accountStatus"),

    welcomeName: document.getElementById("welcomeName"),

    statExams: document.getElementById("statExams"),
    statAccuracy: document.getElementById("statAccuracy"),
    statCorrect: document.getElementById("statCorrect"),
    statTime: document.getElementById("statTime"),

    performanceCorrect: document.getElementById("performanceCorrect"),
    performanceIncorrect: document.getElementById("performanceIncorrect"),
    performanceUnanswered: document.getElementById("performanceUnanswered"),

    barCorrect: document.getElementById("barCorrect"),
    barIncorrect: document.getElementById("barIncorrect"),
    barUnanswered: document.getElementById("barUnanswered"),

    filterType: document.getElementById("filterType"),
    historyList: document.getElementById("historyList"),
    historyEmpty: document.getElementById("historyEmpty")
};

/* =========================================
   VARIABLES
========================================= */

let currentUser = null;
let allExams = [];
let isInitialized = false;

/* =========================================
   UTILIDADES
========================================= */

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function showState(state) {
    elements.loading.hidden = state !== "loading";
    elements.error.hidden = state !== "error";
    elements.login.hidden = state !== "login";
    elements.content.hidden = state !== "content";

    refreshIcons();
}

function formatNumber(value) {
    return new Intl.NumberFormat("es-CL").format(
        Number(value) || 0
    );
}

function formatPercentage(value) {
    return `${(Number(value) || 0).toFixed(1).replace(".", ",")}%`;
}

function formatDuration(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);

    if (hours > 0) {
        return `${hours} h ${minutes} min`;
    }

    return `${minutes} min`;
}

function formatTotalDuration(seconds) {
    const total = Math.max(0, Math.floor(Number(seconds) || 0));

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);

    if (hours > 0) {
        return `${hours} h`;
    }

    return `${minutes} min`;
}

function getExamDate(data) {
    const possibleDates = [
        data.fechaFinalizacion,
        data.createdAt,
        data.fechaInicio
    ];

    for (const value of possibleDates) {
        if (!value) continue;

        if (value instanceof Date && !Number.isNaN(value.getTime())) {
            return value;
        }

        if (typeof value.toDate === "function") {
            const date = value.toDate();

            if (!Number.isNaN(date.getTime())) {
                return date;
            }
        }

        if (typeof value === "number") {
            const date = new Date(value);

            if (!Number.isNaN(date.getTime())) {
                return date;
            }
        }

        if (typeof value === "string") {
            const date = new Date(value);

            if (!Number.isNaN(date.getTime())) {
                return date;
            }
        }
    }

    return null;
}

function formatDate(date) {
    if (!date) return "Fecha no disponible";

    return new Intl.DateTimeFormat("es-CL", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}

function getExamName(type) {
    const names = {
        m1: "Matemática 1",
        m2: "Matemática 2",
        cl: "Competencia Lectora",
        cs: "Ciencias",
        hcs: "Historia y Ciencias Sociales"
    };

    return names[String(type || "").toLowerCase()] || "Ensayo PAES";
}

function getExamIcon(type) {
    const icons = {
        m1: "calculator",
        m2: "calculator",
        cl: "book-open",
        cs: "flask-conical",
        hcs: "landmark"
    };

    return icons[String(type || "").toLowerCase()] || "file-text";
}

function safeText(value, fallback = "") {
    if (value === null || value === undefined || value === "") {
        return fallback;
    }

    return String(value);
}

/* =========================================
   PERFIL
========================================= */

function renderProfile(user) {
    const name = user.displayName || "Usuario";
    const email = user.email || "Correo no disponible";

    elements.sidebarName.textContent = name;
    elements.sidebarEmail.textContent = email;

    elements.profileAvatar.textContent = name
        .trim()
        .charAt(0)
        .toUpperCase() || "U";

    elements.accountStatus.textContent = "Cuenta activa";

    const firstName = name.trim().split(/\s+/)[0];

    elements.welcomeName.textContent = `¡Hola, ${firstName}!`;

    refreshIcons();
}

/* =========================================
   FIRESTORE
========================================= */

function normalizeExam(snapshot) {
    const data = snapshot.data();

    return {
        id: snapshot.id,
        codigo: safeText(data.codigo, snapshot.id),
        tipoPrueba: safeText(data.tipoPrueba, "otro").toLowerCase(),
        titulo: safeText(data.titulo, getExamName(data.tipoPrueba)),

        preguntasTotales: Number(data.preguntasTotales) || 0,
        preguntasRespondidas: Number(data.preguntasRespondidas) || 0,
        correctas: Number(data.correctas) || 0,
        incorrectas: Number(data.incorrectas) || 0,
        sinResponder: Number(data.sinResponder) || 0,

        precision: Number(data.precision) || 0,
        duracionSegundos: Number(data.duracionSegundos) || 0,

        estado: safeText(data.estado, ""),
        fecha: getExamDate(data)
    };
}

async function fetchExams() {
    if (!currentUser) {
        throw new Error("No hay una sesión activa.");
    }

    if (!db) {
        throw new Error("Firestore no está inicializado.");
    }

    const examsCollection = collection(
        db,
        "users",
        currentUser.uid,
        "pruebas"
    );

    const snapshot = await getDocs(examsCollection);

    const exams = snapshot.docs
        .map(normalizeExam)
        .filter(exam => exam.estado === "finalizada");

    exams.sort((a, b) => {
        const dateA = a.fecha?.getTime() || 0;
        const dateB = b.fecha?.getTime() || 0;

        return dateB - dateA;
    });

    return exams;
}

/* =========================================
   ESTADÍSTICAS
========================================= */

function calculateStatistics(exams) {
    const totalExams = exams.length;

    const totalCorrect = exams.reduce(
        (sum, exam) => sum + exam.correctas,
        0
    );

    const totalIncorrect = exams.reduce(
        (sum, exam) => sum + exam.incorrectas,
        0
    );

    const totalUnanswered = exams.reduce(
        (sum, exam) => sum + exam.sinResponder,
        0
    );

    const totalAnswered = totalCorrect + totalIncorrect;

    const totalQuestions = exams.reduce(
        (sum, exam) => sum + exam.preguntasTotales,
        0
    );

    const totalTime = exams.reduce(
        (sum, exam) => sum + exam.duracionSegundos,
        0
    );

    const averagePrecision = totalExams > 0
        ? exams.reduce((sum, exam) => sum + exam.precision, 0) / totalExams
        : 0;

    return {
        totalExams,
        totalCorrect,
        totalIncorrect,
        totalUnanswered,
        totalAnswered,
        totalQuestions,
        totalTime,
        averagePrecision
    };
}

function renderStatistics(exams) {
    const stats = calculateStatistics(exams);

    elements.statExams.textContent = formatNumber(stats.totalExams);
    elements.statAccuracy.textContent = formatPercentage(stats.averagePrecision);
    elements.statCorrect.textContent = formatNumber(stats.totalCorrect);
    elements.statTime.textContent = formatTotalDuration(stats.totalTime);

    elements.performanceCorrect.textContent = formatNumber(stats.totalCorrect);
    elements.performanceIncorrect.textContent = formatNumber(stats.totalIncorrect);
    elements.performanceUnanswered.textContent = formatNumber(stats.totalUnanswered);

    const total = stats.totalCorrect +
        stats.totalIncorrect +
        stats.totalUnanswered;

    const correctPercentage = total > 0
        ? (stats.totalCorrect / total) * 100
        : 0;

    const incorrectPercentage = total > 0
        ? (stats.totalIncorrect / total) * 100
        : 0;

    const unansweredPercentage = total > 0
        ? (stats.totalUnanswered / total) * 100
        : 0;

    elements.barCorrect.style.width = `${correctPercentage}%`;
    elements.barIncorrect.style.width = `${incorrectPercentage}%`;
    elements.barUnanswered.style.width = `${unansweredPercentage}%`;
}

/* =========================================
   HISTORIAL
========================================= */

function createHistoryCard(exam) {
    const article = document.createElement("article");
    article.className = "history-card";

    const main = document.createElement("div");
    main.className = "history-main";

    const icon = document.createElement("div");
    icon.className = "history-icon";

    const iconElement = document.createElement("i");
    iconElement.setAttribute("data-lucide", getExamIcon(exam.tipoPrueba));

    icon.appendChild(iconElement);

    const info = document.createElement("div");
    info.className = "history-info";

    const title = document.createElement("h3");
    title.textContent = exam.titulo || getExamName(exam.tipoPrueba);

    const date = document.createElement("p");
    date.textContent = formatDate(exam.fecha);

    const details = document.createElement("div");
    details.className = "history-details";

    const correctDetail = document.createElement("span");
    correctDetail.className = "history-detail";
    correctDetail.textContent = `${formatNumber(exam.correctas)} correctas`;

    const incorrectDetail = document.createElement("span");
    incorrectDetail.className = "history-detail";
    incorrectDetail.textContent = `${formatNumber(exam.incorrectas)} incorrectas`;

    const unansweredDetail = document.createElement("span");
    unansweredDetail.className = "history-detail";
    unansweredDetail.textContent = `${formatNumber(exam.sinResponder)} sin responder`;

    const timeDetail = document.createElement("span");
    timeDetail.className = "history-detail";
    timeDetail.textContent = formatDuration(exam.duracionSegundos);

    details.append(
        correctDetail,
        incorrectDetail,
        unansweredDetail,
        timeDetail
    );

    info.append(title, date, details);
    main.append(icon, info);

    const result = document.createElement("div");
    result.className = "history-result";

    const precision = document.createElement("strong");
    precision.textContent = formatPercentage(exam.precision);

    const label = document.createElement("span");
    label.textContent = "Precisión";

    result.append(precision, label);

    article.append(main, result);

    return article;
}

function renderHistory(exams) {
    elements.historyList.replaceChildren();

    const selectedType = elements.filterType.value;

    const filteredExams = selectedType === "all"
        ? exams
        : exams.filter(exam => exam.tipoPrueba === selectedType);

    elements.historyEmpty.hidden = filteredExams.length !== 0;

    if (filteredExams.length === 0) {
        refreshIcons();
        return;
    }

    const fragment = document.createDocumentFragment();

    filteredExams.forEach(exam => {
        fragment.appendChild(createHistoryCard(exam));
    });

    elements.historyList.appendChild(fragment);

    refreshIcons();
}

/* =========================================
   CARGA PRINCIPAL
========================================= */

async function loadProgress() {
    if (!currentUser) {
        showState("login");
        return;
    }

    showState("loading");

    try {
        allExams = await fetchExams();

        renderProfile(currentUser);
        renderStatistics(allExams);
        renderHistory(allExams);

        showState("content");

    } catch (error) {
        console.error("Error cargando el progreso:", error);

        elements.errorMessage.textContent =
            error.code === "permission-denied"
                ? "No tienes permisos para consultar estos resultados. Comprueba las reglas de Firestore."
                : "Ocurrió un problema al consultar tus ensayos. Inténtalo nuevamente.";

        showState("error");
    }
}

/* =========================================
   EVENTOS
========================================= */

function initializeEvents() {
    elements.filterType.addEventListener("change", () => {
        renderHistory(allExams);
    });

    elements.retryButton.addEventListener("click", async () => {
        await loadProgress();
    });

    elements.logoutButton.addEventListener("click", async () => {
        try {
            elements.logoutButton.disabled = true;
            await signOut(auth);

            window.location.href = "/login/";

        } catch (error) {
            console.error("Error cerrando sesión:", error);

            elements.logoutButton.disabled = false;
            alert("No fue posible cerrar sesión. Inténtalo nuevamente.");
        }
    });
}

/* =========================================
   INICIALIZACIÓN
========================================= */

async function initialize() {
    if (isInitialized) return;

    isInitialized = true;

    initializeEvents();
    showState("loading");

    try {
        await authReady;

        onAuthStateChanged(auth, async user => {
            currentUser = user;

            if (!user) {
                allExams = [];
                showState("login");
                return;
            }

            await loadProgress();
        });

    } catch (error) {
        console.error("Error inicializando Mi progreso:", error);

        elements.errorMessage.textContent =
            "No fue posible iniciar la conexión con tu cuenta.";

        showState("error");
    }
}

initialize();
