
import {
    auth,
    authReady,
    onAuthStateChanged
} from "/js/firebase.js";

import {
    getFunctions,
    httpsCallable
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-functions.js";

import app from "/js/firebase.js";

/* =========================================
   CONFIGURACIÓN
========================================= */

const functions = getFunctions(app, "us-central1");

const getAdminDashboard = httpsCallable(
    functions,
    "getAdminDashboard"
);

const PAGE_SIZE = 10;

let dashboardData = null;
let currentPage = 1;
let isAdmin = false;

/* =========================================
   ELEMENTOS
========================================= */

const $ = id => document.getElementById(id);

const elements = {
    loading: $("adminLoading"),
    denied: $("adminDenied"),
    error: $("adminError"),
    errorMessage: $("adminErrorMessage"),
    content: $("adminContent"),

    refresh: $("refreshButton"),
    retry: $("errorRetryButton"),

    totalUsers: $("totalUsers"),
    totalExams: $("totalExams"),
    averageAccuracy: $("averageAccuracy"),
    totalStudyTime: $("totalStudyTime"),

    examRanking: $("examRanking"),
    recentExams: $("recentExams"),

    usersTable: $("usersTable"),
    usersCount: $("usersCount"),
    userSearch: $("userSearch"),
    usersPagination: $("usersPagination"),

    lastUpdate: $("lastUpdate")
};

/* =========================================
   VALIDACIÓN DE ELEMENTOS
========================================= */

function validateElements() {
    const required = [
        "loading",
        "denied",
        "error",
        "content",
        "totalUsers",
        "totalExams",
        "averageAccuracy",
        "totalStudyTime",
        "examRanking",
        "recentExams",
        "usersTable",
        "userSearch"
    ];

    const missing = required.filter(
        key => !elements[key]
    );

    if (missing.length) {
        throw new Error(
            `Faltan elementos HTML del panel: ${missing.join(", ")}`
        );
    }
}

/* =========================================
   ESTADOS
========================================= */

function showState(state) {
    elements.loading.hidden = state !== "loading";
    elements.denied.hidden = state !== "denied";
    elements.error.hidden = state !== "error";
    elements.content.hidden = state !== "content";

    if (elements.refresh) {
        elements.refresh.disabled = state === "loading";
    }

    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function showError(message) {
    if (elements.errorMessage) {
        elements.errorMessage.textContent = message;
    }

    showState("error");
}

/* =========================================
   FORMATO
========================================= */

function formatNumber(value) {
    return new Intl.NumberFormat("es-CL").format(
        Number(value) || 0
    );
}

function formatPercentage(value) {
    return `${(Number(value) || 0)
        .toFixed(1)
        .replace(".", ",")}%`;
}

function formatDuration(seconds) {
    const total = Math.max(0, Number(seconds) || 0);

    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);

    if (hours > 0) {
        return `${hours} h ${minutes} min`;
    }

    return `${minutes} min`;
}

function formatDate(value) {
    if (!value) return "No disponible";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "No disponible";
    }

    return new Intl.DateTimeFormat("es-CL", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    }).format(date);
}

/* =========================================
   CARGA DE DATOS
========================================= */

async function fetchDashboard() {
    const result = await getAdminDashboard();

    if (!result || !result.data) {
        throw new Error(
            "La función no devolvió información."
        );
    }

    return result.data;
}

/* =========================================
   ESTADÍSTICAS
========================================= */

function renderStatistics(data) {
    const stats = data.stats || {};

    elements.totalUsers.textContent =
        formatNumber(stats.totalUsers);

    elements.totalExams.textContent =
        formatNumber(stats.totalExams);

    elements.averageAccuracy.textContent =
        formatPercentage(stats.averageAccuracy);

    elements.totalStudyTime.textContent =
        formatDuration(stats.totalStudyTime);

    if (elements.usersCount) {
        elements.usersCount.textContent =
            formatNumber(stats.totalUsers);
    }
}

/* =========================================
   RANKING
========================================= */

function renderRanking(ranking = []) {
    elements.examRanking.replaceChildren();

    const fragment = document.createDocumentFragment();

    const maxValue = Math.max(
        1,
        ...ranking.map(item => Number(item.total) || 0)
    );

    ranking.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "ranking-item";

        const position = document.createElement("div");
        position.className = "ranking-position";
        position.textContent = `#${index + 1}`;

        const info = document.createElement("div");
        info.className = "ranking-info";

        const title = document.createElement("strong");
        title.textContent = item.name || "Ensayo";

        const track = document.createElement("div");
        track.className = "ranking-track";

        const fill = document.createElement("div");
        fill.className = "ranking-fill";

        fill.style.width =
            `${((Number(item.total) || 0) / maxValue) * 100}%`;

        track.appendChild(fill);
        info.append(title, track);

        const total = document.createElement("span");
        total.className = "ranking-total";

        total.textContent =
            `${formatNumber(item.total)} ensayos`;

        row.append(position, info, total);
        fragment.appendChild(row);
    });

    if (!ranking.length) {
        const empty = document.createElement("p");

        empty.className = "table-muted";
        empty.textContent =
            "Todavía no hay ensayos completados.";

        fragment.appendChild(empty);
    }

    elements.examRanking.appendChild(fragment);
}

/* =========================================
   ACTIVIDAD RECIENTE
========================================= */

function renderRecentExams(exams = []) {
    elements.recentExams.replaceChildren();

    if (!exams.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent =
            "Todavía no hay actividad registrada.";

        row.appendChild(cell);
        elements.recentExams.appendChild(row);

        return;
    }

    const fragment = document.createDocumentFragment();

    exams.forEach(exam => {
        const row = document.createElement("tr");

        const values = [
            exam.examName || "Ensayo",
            exam.userName || "Usuario",
            formatDate(exam.date),
            formatPercentage(exam.precision)
        ];

        values.forEach((value, index) => {
            const cell = document.createElement("td");

            cell.textContent = value;

            if (index === 2) {
                cell.classList.add("table-muted");
            }

            row.appendChild(cell);
        });

        fragment.appendChild(row);
    });

    elements.recentExams.appendChild(fragment);
}

/* =========================================
   USUARIOS
========================================= */

function getFilteredUsers() {
    const search = elements.userSearch.value
        .trim()
        .toLowerCase();

    const users = dashboardData?.users || [];

    if (!search) return users;

    return users.filter(user => {
        const name = String(user.name || "").toLowerCase();
        const email = String(user.email || "").toLowerCase();

        return name.includes(search) || email.includes(search);
    });
}

function renderUsers() {
    const users = getFilteredUsers();

    const totalPages = Math.max(
        1,
        Math.ceil(users.length / PAGE_SIZE)
    );

    currentPage = Math.min(currentPage, totalPages);

    const start = (currentPage - 1) * PAGE_SIZE;

    const pageUsers = users.slice(
        start,
        start + PAGE_SIZE
    );

    elements.usersTable.replaceChildren();

    if (!pageUsers.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");

        cell.colSpan = 4;
        cell.textContent = "No se encontraron usuarios.";

        row.appendChild(cell);
        elements.usersTable.appendChild(row);
    }

    pageUsers.forEach(user => {
        const row = document.createElement("tr");

        const nameCell = document.createElement("td");
        nameCell.textContent = user.name || "Sin nombre";

        const emailCell = document.createElement("td");
        emailCell.textContent = user.email || "Sin correo";

        const dateCell = document.createElement("td");
        dateCell.textContent = formatDate(user.createdAt);
        dateCell.className = "table-muted";

        const statusCell = document.createElement("td");
        const status = document.createElement("span");

        status.className = user.disabled
            ? "admin-status disabled"
            : "admin-status";

        status.textContent = user.disabled
            ? "Deshabilitada"
            : "Activa";

        statusCell.appendChild(status);

        row.append(
            nameCell,
            emailCell,
            dateCell,
            statusCell
        );

        elements.usersTable.appendChild(row);
    });

    if (elements.usersPagination) {
        elements.usersPagination.textContent =
            `Página ${currentPage} de ${totalPages} · ${formatNumber(users.length)} resultados`;
    }
}

/* =========================================
   RENDERIZADO GENERAL
========================================= */

function renderDashboard(data) {
    dashboardData = data;

    renderStatistics(data);
    renderRanking(data.ranking || []);
    renderRecentExams(data.recentExams || []);

    currentPage = 1;

    renderUsers();

    if (elements.lastUpdate) {
        elements.lastUpdate.textContent =
            formatDate(data.generatedAt);
    }

    showState("content");
}

/* =========================================
   CARGA DEL PANEL
========================================= */

async function loadDashboard() {
    if (!isAdmin) {
        showState("denied");
        return;
    }

    showState("loading");

    try {
        const data = await fetchDashboard();

        renderDashboard(data);

    } catch (error) {
        console.error(
            "Error cargando administración:",
            error
        );

        const code = error.code || "";

        if (
            code === "functions/permission-denied" ||
            code === "functions/unauthenticated"
        ) {
            showState("denied");
            return;
        }

        let message =
            "No fue posible obtener los datos administrativos.";

        if (code === "functions/not-found") {
            message =
                "La función getAdminDashboard no está desplegada en us-central1.";
        } else if (code === "functions/internal") {
            message =
                "La función presentó un error interno. Revisa los registros de Cloud Functions.";
        } else if (code === "functions/unavailable") {
            message =
                "Cloud Functions no está disponible. Comprueba tu conexión y el despliegue.";
        }

        showError(message);
    }
}

/* =========================================
   EVENTOS
========================================= */

function initializeEvents() {
    elements.refresh?.addEventListener(
        "click",
        loadDashboard
    );

    elements.retry?.addEventListener(
        "click",
        loadDashboard
    );

    elements.userSearch.addEventListener("input", () => {
        currentPage = 1;
        renderUsers();
    });
}

/* =========================================
   AUTENTICACIÓN
========================================= */

async function initialize() {
    try {
        validateElements();
        initializeEvents();

        showState("loading");

        await authReady;

        onAuthStateChanged(auth, async user => {
            if (!user) {
                window.location.href = "/auth/login/";
                return;
            }

            try {
                const token = await user.getIdTokenResult(true);

                isAdmin = token.claims.admin === true;

                if (!isAdmin) {
                    showState("denied");
                    return;
                }

                await loadDashboard();

            } catch (error) {
                console.error(
                    "Error verificando administrador:",
                    error
                );

                showState("denied");
            }
        });

    } catch (error) {
        console.error(
            "Error inicializando administración:",
            error
        );

        showError(
            error.message || "No fue posible inicializar el panel."
        );
    }
}

initialize();
