
/* =========================================
   PLANIFICACIÓN DE ESTUDIO PAES
   PreparaTuEnsayo
========================================= */

const STORAGE_KEY = "preparatuensayo_study_planner_v1";

const SUBJECTS = {
    m1: "Competencia Matemática 1 (M1)",
    m2: "Competencia Matemática 2 (M2)",
    cl: "Competencia Lectora",
    hcs: "Historia y Ciencias Sociales",
    cs: "Ciencias"
};

const SUBJECT_COLORS = {
    m1: "#2563EB",
    m2: "#7C3AED",
    cl: "#0891B2",
    hcs: "#D97706",
    cs: "#059669"
};

const form = document.getElementById("studyForm");
const subjectInput = document.getElementById("sessionSubject");
const dateInput = document.getElementById("sessionDate");
const timeInput = document.getElementById("sessionTime");
const durationInput = document.getElementById("sessionDuration");
const topicInput = document.getElementById("sessionTopic");
const notesInput = document.getElementById("sessionNotes");

const totalSessions = document.getElementById("totalSessions");
const totalTime = document.getElementById("totalTime");
const totalSubjects = document.getElementById("totalSubjects");

const distributionList = document.getElementById("distributionList");
const sessionsList = document.getElementById("sessionsList");
const formMessage = document.getElementById("formMessage");
const clearSessionsButton = document.getElementById("clearSessions");

let sessions = loadSessions();

/* =========================================
   FECHAS
========================================= */

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function parseLocalDate(dateString) {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day);
}

function formatDate(dateString) {
    const date = parseLocalDate(dateString);

    return new Intl.DateTimeFormat("es-CL", {
        day: "numeric",
        month: "long",
        year: "numeric"
    }).format(date);
}

function getDateParts(dateString) {
    const date = parseLocalDate(dateString);

    return {
        day: date.getDate(),
        month: new Intl.DateTimeFormat("es-CL", {
            month: "short"
        }).format(date).replace(".", "")
    };
}

/* =========================================
   ALMACENAMIENTO
========================================= */

function loadSessions() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (!saved) {
            return [];
        }

        const parsed = JSON.parse(saved);

        if (!Array.isArray(parsed)) {
            return [];
        }

        return parsed.filter((session) => {
            return (
                session &&
                typeof session.id === "string" &&
                Object.hasOwn(SUBJECTS, session.subject) &&
                typeof session.date === "string" &&
                /^\d{4}-\d{2}-\d{2}$/.test(session.date) &&
                typeof session.time === "string" &&
                /^\d{2}:\d{2}$/.test(session.time) &&
                Number.isInteger(session.duration) &&
                session.duration > 0 &&
                session.duration <= 180 &&
                typeof session.topic === "string" &&
                typeof session.notes === "string"
            );
        });
    } catch (error) {
        console.error("Error leyendo la planificación:", error);
        return [];
    }
}

function saveSessions() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
        return true;
    } catch (error) {
        console.error("Error guardando la planificación:", error);
        showMessage(
            "No se pudo guardar. Comprueba el almacenamiento disponible en tu navegador.",
            true
        );
        return false;
    }
}

/* =========================================
   UTILIDADES
========================================= */

function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
        return window.crypto.randomUUID();
    }

    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function formatDuration(minutes) {
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours === 0) {
        return `${remainingMinutes} min`;
    }

    if (remainingMinutes === 0) {
        return `${hours} h`;
    }

    return `${hours} h ${remainingMinutes} min`;
}

function showMessage(message, isError = false) {
    formMessage.textContent = message;
    formMessage.classList.toggle("error", isError);
}

function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}

function createIcon(name) {
    const icon = document.createElement("i");
    icon.setAttribute("data-lucide", name);
    return icon;
}

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

/* =========================================
   RESUMEN
========================================= */

function renderStats() {
    const minutes = sessions.reduce(
        (total, session) => total + session.duration,
        0
    );

    const uniqueSubjects = new Set(
        sessions.map((session) => session.subject)
    );

    totalSessions.textContent = sessions.length;
    totalTime.textContent = formatDuration(minutes);
    totalSubjects.textContent = uniqueSubjects.size;
}

/* =========================================
   DISTRIBUCIÓN POR PRUEBA
========================================= */

function renderDistribution() {
    distributionList.replaceChildren();

    if (sessions.length === 0) {
        distributionList.appendChild(
            createElement(
                "p",
                "study-muted",
                "Agrega sesiones para visualizar tu distribución."
            )
        );
        return;
    }

    const totals = {};

    Object.keys(SUBJECTS).forEach((subject) => {
        totals[subject] = 0;
    });

    sessions.forEach((session) => {
        totals[session.subject] += session.duration;
    });

    const totalMinutes = Object.values(totals).reduce(
        (sum, value) => sum + value,
        0
    );

    Object.entries(totals)
        .filter(([, minutes]) => minutes > 0)
        .sort((a, b) => b[1] - a[1])
        .forEach(([subject, minutes]) => {
            const percentage = (minutes / totalMinutes) * 100;

            const item = createElement("div", "study-distribution-item");
            const info = createElement("div", "study-distribution-info");

            info.appendChild(
                createElement("strong", "", SUBJECTS[subject])
            );

            info.appendChild(
                createElement(
                    "span",
                    "",
                    `${formatDuration(minutes)} · ${Math.round(percentage)}%`
                )
            );

            const track = createElement("div", "study-progress-track");
            const fill = createElement("div", "study-progress-fill");

            fill.style.width = `${percentage}%`;
            fill.style.backgroundColor = SUBJECT_COLORS[subject];

            track.appendChild(fill);
            item.append(info, track);
            distributionList.appendChild(item);
        });
}

/* =========================================
   AGENDA DE SESIONES
========================================= */

function renderSessions() {
    sessionsList.replaceChildren();

    const sortedSessions = [...sessions].sort((a, b) => {
        const dateComparison = a.date.localeCompare(b.date);

        if (dateComparison !== 0) {
            return dateComparison;
        }

        return a.time.localeCompare(b.time);
    });

    if (sortedSessions.length === 0) {
        const empty = createElement("div", "study-empty");
        const iconContainer = createElement("div", "study-empty-icon");

        iconContainer.appendChild(createIcon("calendar-plus"));

        empty.append(
            iconContainer,
            createElement("h3", "", "Tu agenda está vacía"),
            createElement(
                "p",
                "",
                "Agrega tu primera sesión para comenzar a organizarte."
            )
        );

        sessionsList.appendChild(empty);
        refreshIcons();
        return;
    }

    sortedSessions.forEach((session) => {
        const card = createElement("article", "study-session-card");
        const main = createElement("div", "study-session-main");
        const dateBox = createElement("div", "study-session-date");
        const dateParts = getDateParts(session.date);

        dateBox.append(
            createElement("strong", "", String(dateParts.day)),
            createElement("span", "", dateParts.month)
        );

        const details = createElement("div", "study-session-details");

        const subject = createElement(
            "span",
            "study-session-subject",
            SUBJECTS[session.subject]
        );

        const title = createElement(
            "h3",
            "",
            session.topic || "Sesión de estudio"
        );

        const dateText = createElement(
            "p",
            "",
            formatDate(session.date)
        );

        const meta = createElement("div", "study-session-meta");

        meta.append(
            createElement("span", "", `Hora: ${session.time}`),
            createElement("span", "", formatDuration(session.duration))
        );

        details.append(subject, title, dateText, meta);

        if (session.notes) {
            details.appendChild(
                createElement("p", "", `Nota: ${session.notes}`)
            );
        }

        main.append(dateBox, details);

        const deleteButton = createElement(
            "button",
            "study-delete-session"
        );

        deleteButton.type = "button";
        deleteButton.setAttribute(
            "aria-label",
            `Eliminar sesión de ${SUBJECTS[session.subject]}`
        );
        deleteButton.title = "Eliminar sesión";
        deleteButton.appendChild(createIcon("trash-2"));

        deleteButton.addEventListener("click", () => {
            deleteSession(session.id);
        });

        card.append(main, deleteButton);
        sessionsList.appendChild(card);
    });

    refreshIcons();
}

/* =========================================
   ACTUALIZAR PANTALLA
========================================= */

function renderAll() {
    renderStats();
    renderDistribution();
    renderSessions();
}

/* =========================================
   AGREGAR SESIÓN
========================================= */

form.addEventListener("submit", (event) => {
    event.preventDefault();

    const subject = subjectInput.value;
    const date = dateInput.value;
    const time = timeInput.value;
    const duration = Number(durationInput.value);
    const topic = topicInput.value.trim();
    const notes = notesInput.value.trim();

    if (!Object.hasOwn(SUBJECTS, subject)) {
        showMessage("Selecciona una prueba válida.", true);
        return;
    }

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        showMessage("Selecciona una fecha válida.", true);
        return;
    }

    if (!time || !/^\d{2}:\d{2}$/.test(time)) {
        showMessage("Selecciona una hora válida.", true);
        return;
    }

    if (!Number.isInteger(duration) || duration < 1 || duration > 180) {
        showMessage("Selecciona una duración válida.", true);
        return;
    }

    if (topic.length > 100 || notes.length > 300) {
        showMessage("Revisa el largo de los campos.", true);
        return;
    }

    const newSession = {
        id: createId(),
        subject,
        date,
        time,
        duration,
        topic,
        notes,
        createdAt: new Date().toISOString()
    };

    sessions.push(newSession);

    if (!saveSessions()) {
        sessions.pop();
        return;
    }

    renderAll();
    form.reset();

    durationInput.value = "60";
    dateInput.value = getLocalDateString();

    showMessage("Sesión agregada correctamente.");
});

/* =========================================
   ELIMINAR SESIÓN
========================================= */

function deleteSession(id) {
    const previousSessions = sessions;
    sessions = sessions.filter((session) => session.id !== id);

    if (!saveSessions()) {
        sessions = previousSessions;
        return;
    }

    renderAll();
    showMessage("Sesión eliminada.");
}

/* =========================================
   BORRAR PLANIFICACIÓN
========================================= */

clearSessionsButton.addEventListener("click", () => {
    if (sessions.length === 0) {
        showMessage("No hay sesiones para eliminar.", true);
        return;
    }

    const confirmed = window.confirm(
        "¿Estás seguro de que deseas borrar toda tu planificación? Esta acción no se puede deshacer."
    );

    if (!confirmed) {
        return;
    }

    const previousSessions = sessions;
    sessions = [];

    if (!saveSessions()) {
        sessions = previousSessions;
        return;
    }

    renderAll();
    showMessage("La planificación fue borrada.");
});

/* =========================================
   INICIALIZACIÓN
========================================= */

dateInput.value = getLocalDateString();
renderAll();
