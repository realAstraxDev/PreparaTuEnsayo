
import {
    auth,
    db,
    authReady,
    onAuthStateChanged,
    signOut,
    doc,
    getDoc,
    collection,
    getDocs,
    updateDoc,
    addDoc,
    serverTimestamp
} from "/js/firebase.js";

const $ = (id) => document.getElementById(id);

const elements = {
    loading: $("adminLoading"),
    denied: $("adminDenied"),
    deniedMessage: $("adminDeniedMessage"),
    error: $("adminError"),
    errorMessage: $("adminErrorMessage"),
    dashboard: $("adminDashboard"),

    welcomeName: $("adminWelcomeName"),
    welcomeEmail: $("adminWelcomeEmail"),

    totalUsers: $("totalUsers"),
    totalStudents: $("totalStudents"),
    totalAdmins: $("totalAdmins"),
    totalPendingMessages: $("totalPendingMessages"),

    usersTableBody: $("usersTableBody"),
    usersStatus: $("usersStatus"),
    userSearch: $("userSearch"),
    userRoleFilter: $("userRoleFilter"),
    userStatusFilter: $("userStatusFilter"),

    messagesList: $("messagesList"),
    messagesStatus: $("messagesStatus"),
    importantMessagesButton: $("importantMessagesButton"),
    importantMessagesCount: $("importantMessagesCount"),
    importantMessagesModal: $("importantMessagesModal"),
    importantMessagesList: $("importantMessagesList"),
    closeImportantModal: $("closeImportantModal"),

    userDetailsModal: $("userDetailsModal"),
    userDetailsContent: $("userDetailsContent"),
    closeUserDetails: $("closeUserDetails"),

    activityList: $("activityList"),
    activityStatus: $("activityStatus"),
    refreshActivity: $("refreshActivity"),

    statsStatus: $("adminStatsStatus"),

    retry: $("adminRetry"),
    refreshUsers: $("refreshUsers"),
    refreshMessages: $("refreshMessages"),
    logout: $("adminLogout"),
    toast: $("adminToast"),

    // Modal de acciones de usuario
    actionModal: $("userActionModal"),
    actionTitle: $("userActionTitle"),
    actionDescription: $("userActionDescription"),
    actionEmail: $("userActionEmail"),
    actionUid: $("userActionUid"),
    actionWarning: $("userActionWarning"),
    actionIcon: $("userActionIcon"),
    confirmAction: $("confirmUserAction")
};

let currentUser = null;
let usersCache = [];
let messagesCache = [];
let toastTimeout = null;
let pendingUserAction = null;
let actionInProgress = false;

function showState(state) {
    elements.loading.hidden = state !== "loading";
    elements.denied.hidden = state !== "denied";
    elements.error.hidden = state !== "error";
    elements.dashboard.hidden = state !== "dashboard";
}

function showToast(message) {
    if (!elements.toast) return;

    elements.toast.textContent = message;
    elements.toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
        elements.toast.classList.remove("show");
    }, 3000);
}

function formatDate(value, includeTime = false) {
    if (!value) return "No disponible";

    let date;

    if (typeof value.toDate === "function") {
        date = value.toDate();
    } else {
        date = new Date(value);
    }

    if (Number.isNaN(date.getTime())) {
        return "No disponible";
    }

    return new Intl.DateTimeFormat("es-CL", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        ...(includeTime ? {
            hour: "2-digit",
            minute: "2-digit"
        } : {})
    }).format(date);
}

function getTimestamp(value) {
    if (!value) return 0;
    if (typeof value.toMillis === "function") {
        return value.toMillis();
    }

    const date = new Date(value);

    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
}

function formatRole(role) {
    const roles = {
        estudiante: "Estudiante",
        admin: "Administrador",
        owner: "Propietario"
    };

    return roles[String(role || "").toLowerCase()] || "Sin rol";
}

function createElement(tag, className = "", text = "") {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== "") element.textContent = text;

    return element;
}

function createButton(text, className, callback, icon = "") {
    const button = document.createElement("button");

    button.type = "button";
    button.className = className;

    if (icon) {
        const iconElement = document.createElement("i");
        iconElement.className = icon;
        button.appendChild(iconElement);
    }

    button.append(document.createTextNode(text));
    button.addEventListener("click", callback);

    return button;
}

function createRoleBadge(role) {
    return createElement(
        "span",
        `admin-role-badge role-${String(role || "").toLowerCase()}`,
        formatRole(role)
    );
}

function createStatusBadge(status) {
    const suspended = status === "suspendida";

    return createElement(
        "span",
        `admin-account-status ${suspended ? "suspended" : "active"}`,
        suspended ? "Suspendida" : "Activa"
    );
}

// ==========================================
// USUARIOS
// ==========================================

function setTableMessage(message) {
    elements.usersTableBody.replaceChildren();

    const row = document.createElement("tr");
    const cell = createElement("td", "table-placeholder", message);

    cell.colSpan = 6;
    row.appendChild(cell);
    elements.usersTableBody.appendChild(row);
}

function renderUsers() {
    const search = (elements.userSearch?.value || "")
        .trim()
        .toLowerCase();

    const roleFilter = elements.userRoleFilter?.value || "todos";
    const statusFilter = elements.userStatusFilter?.value || "todos";

    const filteredUsers = usersCache.filter((user) => {
        const matchesSearch =
            String(user.email || "").toLowerCase().includes(search) ||
            String(user.uid || "").toLowerCase().includes(search);

        const matchesRole =
            roleFilter === "todos" || user.rol === roleFilter;

        const status = user.estadoCuenta || "activa";

        const matchesStatus =
            statusFilter === "todos" || status === statusFilter;

        return matchesSearch && matchesRole && matchesStatus;
    });

    elements.usersTableBody.replaceChildren();

    if (!filteredUsers.length) {
        setTableMessage("No se encontraron usuarios con esos filtros.");
        elements.usersStatus.textContent = "Sin resultados.";
        return;
    }

    filteredUsers.sort((a, b) =>
        getTimestamp(b.fechaRegistro) - getTimestamp(a.fechaRegistro)
    );

    for (const user of filteredUsers) {
        const row = document.createElement("tr");

        const userCell = document.createElement("td");
        const userInfo = createElement("div", "admin-user-info");

        const avatar = createElement(
            "span",
            "admin-user-avatar",
            (user.email || "U").charAt(0).toUpperCase()
        );

        const details = createElement("span", "admin-user-details");

        details.append(
            createElement("strong", "", user.email || "Correo no disponible"),
            createElement("small", "", user.uid || "UID no disponible")
        );

        userInfo.append(avatar, details);
        userCell.appendChild(userInfo);

        const roleCell = document.createElement("td");
        roleCell.appendChild(createRoleBadge(user.rol));

        const statusCell = document.createElement("td");
        statusCell.appendChild(
            createStatusBadge(user.estadoCuenta || "activa")
        );

        const planCell = createElement("td", "", user.plan || "Sin plan");

        const dateCell = createElement(
            "td",
            "",
            formatDate(user.fechaRegistro)
        );

        const actionsCell = createElement("td", "admin-user-actions");

        actionsCell.appendChild(
            createButton(
                "Ver",
                "admin-small-button",
                () => openUserDetails(user),
                "fa-solid fa-eye"
            )
        );

        if (user.rol !== "owner" && user.uid !== currentUser?.uid) {
            actionsCell.appendChild(
                createButton(
                    user.rol === "admin" ? "Quitar admin" : "Hacer admin",
                    "admin-small-button",
                    () => changeUserRole(user),
                    user.rol === "admin"
                        ? "fa-solid fa-user-minus"
                        : "fa-solid fa-user-shield"
                )
            );

            actionsCell.appendChild(
                createButton(
                    user.estadoCuenta === "suspendida"
                        ? "Reactivar"
                        : "Suspender",
                    user.estadoCuenta === "suspendida"
                        ? "admin-small-button success"
                        : "admin-small-button warning",
                    () => toggleUserSuspension(user),
                    user.estadoCuenta === "suspendida"
                        ? "fa-solid fa-unlock"
                        : "fa-solid fa-ban"
                )
            );
        }

        row.append(
            userCell,
            roleCell,
            statusCell,
            planCell,
            dateCell,
            actionsCell
        );

        elements.usersTableBody.appendChild(row);
    }

    elements.usersStatus.textContent =
        `${filteredUsers.length} de ${usersCache.length} usuario(s).`;
}

async function loadUsers() {
    setTableMessage("Cargando usuarios...");

    const snapshot = await getDocs(collection(db, "users"));

    usersCache = snapshot.docs.map((item) => ({
        ...item.data(),
        uid: item.id
    }));

    updateUserCounters();
    renderUsers();
}

function updateUserCounters() {
    elements.totalUsers.textContent = usersCache.length;

    elements.totalStudents.textContent = usersCache.filter(
        (user) => user.rol === "estudiante"
    ).length;

    elements.totalAdmins.textContent = usersCache.filter(
        (user) => user.rol === "admin"
    ).length;
}

// ==========================================
// MODAL DE ACCIONES ADMINISTRATIVAS
// ==========================================

const actionConfig = {
    grant: {
        title: "Otorgar administrador",
        description: "Estás a punto de otorgar permisos administrativos a esta cuenta.",
        button: "Otorgar permisos",
        warning: "El usuario podrá acceder a las funciones administrativas habilitadas para su rol.",
        icon: "fa-user-shield",
        danger: false
    },

    remove: {
        title: "Quitar administrador",
        description: "Estás a punto de retirar los permisos administrativos de esta cuenta.",
        button: "Quitar permisos",
        warning: "El usuario perderá su rol de administrador y volverá a ser estudiante.",
        icon: "fa-user-minus",
        danger: true
    },

    suspend: {
        title: "Suspender cuenta",
        description: "Estás a punto de suspender esta cuenta en PreparaTuEnsayo.",
        button: "Suspender cuenta",
        warning: "El usuario tendrá bloqueado el acceso a las funciones protegidas de la plataforma.",
        icon: "fa-ban",
        danger: true
    },

    reactivate: {
        title: "Reactivar cuenta",
        description: "Estás a punto de reactivar esta cuenta.",
        button: "Reactivar cuenta",
        warning: "El usuario recuperará el acceso a las funciones de la plataforma.",
        icon: "fa-circle-check",
        danger: false
    }
};

function openUserActionModal(user, action) {
    const config = actionConfig[action];

    if (!config || !user?.uid) return;

    if (
        user.rol === "owner" ||
        user.uid === currentUser?.uid
    ) {
        showToast("No puedes modificar esta cuenta.");
        return;
    }

    if (!elements.actionModal) {
        showToast("No se encontró el modal de confirmación.");
        return;
    }

    pendingUserAction = {
        uid: user.uid,
        email: user.email || "Sin correo",
        action
    };

    elements.actionTitle.textContent = config.title;
    elements.actionDescription.textContent = config.description;
    elements.actionEmail.textContent = user.email || "Sin correo";
    elements.actionUid.textContent = `UID: ${user.uid}`;
    elements.actionWarning.textContent = config.warning;

    elements.actionIcon.replaceChildren();

    const icon = document.createElement("i");
    icon.className = `fa-solid ${config.icon}`;
    elements.actionIcon.appendChild(icon);

    elements.actionIcon.classList.toggle("danger", config.danger);
    elements.actionWarning.classList.toggle("danger", config.danger);
    elements.confirmAction.classList.toggle("danger", config.danger);

    elements.confirmAction.textContent = config.button;
    elements.confirmAction.disabled = false;

    elements.actionModal.classList.add("active");
    elements.actionModal.setAttribute("aria-hidden", "false");

    document.body.classList.add("admin-modal-open");
    elements.confirmAction.focus();
}

function closeUserActionModal() {
    if (actionInProgress) return;

    elements.actionModal?.classList.remove("active");
    elements.actionModal?.setAttribute("aria-hidden", "true");

    pendingUserAction = null;

    document.body.classList.remove("admin-modal-open");

    if (elements.confirmAction) {
        elements.confirmAction.disabled = false;
    }
}

async function confirmUserAction() {
    if (!pendingUserAction || !currentUser || actionInProgress) return;

    const { uid, action } = pendingUserAction;
    const config = actionConfig[action];

    actionInProgress = true;
    elements.confirmAction.disabled = true;
    elements.confirmAction.textContent = "Procesando...";

    try {
        // Revalidar la cuenta del propietario.
        const ownerSnapshot = await getDoc(
            doc(db, "users", currentUser.uid)
        );

        if (
            !ownerSnapshot.exists() ||
            ownerSnapshot.data().rol !== "owner" ||
            ownerSnapshot.data().estadoCuenta === "suspendida"
        ) {
            throw new Error("No tienes autorización para realizar esta acción.");
        }

        // Revalidar el usuario de destino.
        const userRef = doc(db, "users", uid);
        const userSnapshot = await getDoc(userRef);

        if (!userSnapshot.exists()) {
            throw new Error("El usuario ya no existe.");
        }

        const userData = userSnapshot.data();

        if (userData.rol === "owner" || uid === currentUser.uid) {
            throw new Error("No puedes modificar esta cuenta.");
        }

        let changes = {};
        let activity = "";

        switch (action) {
            case "grant":
                if (userData.rol === "admin") {
                    throw new Error("Este usuario ya es administrador.");
                }

                changes = { rol: "admin" };
                activity = "Nuevo administrador";
                break;

            case "remove":
                if (userData.rol !== "admin") {
                    throw new Error("Este usuario no es administrador.");
                }

                changes = { rol: "estudiante" };
                activity = "Retiro de administrador";
                break;

            case "suspend":
                if (userData.estadoCuenta === "suspendida") {
                    throw new Error("Esta cuenta ya está suspendida.");
                }

                changes = { estadoCuenta: "suspendida" };
                activity = "Cuenta suspendida";
                break;

            case "reactivate":
                if (userData.estadoCuenta !== "suspendida") {
                    throw new Error("Esta cuenta no está suspendida.");
                }

                changes = { estadoCuenta: "activa" };
                activity = "Cuenta reactivada";
                break;

            default:
                throw new Error("Acción no válida.");
        }

        await updateDoc(userRef, changes);

        await logAdminActivity(activity, {
            uid,
            email: userData.email || ""
        });

        usersCache = usersCache.map((item) =>
            item.uid === uid
                ? { ...item, ...changes }
                : item
        );

        updateUserCounters();
        renderUsers();

        closeUserActionModal();

        showToast(`${config.title}: acción completada.`);

    } catch (error) {
        console.error("Error en acción administrativa:", error);

        elements.confirmAction.textContent =
            config?.button || "Confirmar acción";

        elements.confirmAction.disabled = false;

        showToast(
            error.message || "No se pudo completar la acción."
        );

    } finally {
        actionInProgress = false;
    }
}

// ==========================================
// MENSAJES
// ==========================================

function renderMessageCard(message) {
    const article = createElement(
        "article",
        `admin-message ${message.leido ? "is-read" : "is-unread"} ${message.importante ? "is-important" : ""}`
    );

    const header = createElement("div", "admin-message-header");
    const identity = createElement("div", "admin-message-identity");

    identity.append(
        createElement("strong", "", message.nombre || "Usuario"),
        createElement("small", "", message.email || "Sin correo")
    );

    const badges = createElement("div", "admin-message-badges");

    badges.append(
        createElement(
            "span",
            `message-status ${message.estado === "pendiente" ? "pending" : "resolved"}`,
            message.estado || "Sin estado"
        ),
        createElement(
            "span",
            `message-read-status ${message.leido ? "read" : "unread"}`,
            message.leido ? "Leído" : "No leído"
        )
    );

    header.append(identity, badges);

    const subject = createElement(
        "h3",
        "",
        message.asunto || "Sin asunto"
    );

    const content = createElement(
        "p",
        "admin-message-content",
        message.mensaje || "Sin contenido"
    );

    const date = createElement(
        "small",
        "admin-message-date",
        formatDate(message.createdAt, true)
    );

    const actions = createElement("div", "admin-message-actions");

    actions.append(
        createButton(
            message.importante ? "Quitar importante" : "Marcar importante",
            "admin-small-button",
            () => toggleMessageImportant(message),
            message.importante
                ? "fa-solid fa-star"
                : "fa-regular fa-star"
        ),
        createButton(
            message.leido ? "Marcar no leído" : "Marcar leído",
            "admin-small-button",
            () => toggleMessageRead(message),
            message.leido
                ? "fa-solid fa-envelope"
                : "fa-solid fa-envelope-open"
        )
    );

    article.append(header, subject, content, date, actions);

    return article;
}

function renderMessages() {
    elements.messagesList.replaceChildren();

    const sorted = [...messagesCache].sort((a, b) =>
        getTimestamp(b.createdAt) - getTimestamp(a.createdAt)
    );

    if (!sorted.length) {
        const empty = createElement("div", "admin-empty");

        empty.append(
            createElement("i", "fa-regular fa-envelope-open"),
            createElement("strong", "", "No hay mensajes registrados"),
            createElement("p", "", "Las nuevas consultas aparecerán aquí.")
        );

        elements.messagesList.appendChild(empty);
        elements.messagesStatus.textContent = "Bandeja vacía.";
        elements.importantMessagesCount.textContent = "0";
        return;
    }

    for (const message of sorted) {
        elements.messagesList.appendChild(renderMessageCard(message));
    }

    const unread = sorted.filter((message) => !message.leido).length;
    const important = sorted.filter((message) => message.importante).length;

    elements.messagesStatus.textContent =
        `${sorted.length} mensaje(s), ${unread} sin leer.`;

    elements.importantMessagesCount.textContent = important;
}

function renderImportantMessages() {
    elements.importantMessagesList.replaceChildren();

    const important = messagesCache
        .filter((message) => message.importante)
        .sort((a, b) =>
            getTimestamp(b.createdAt) - getTimestamp(a.createdAt)
        );

    if (!important.length) {
        const empty = createElement("div", "admin-empty");

        empty.append(
            createElement("i", "fa-regular fa-star"),
            createElement("strong", "", "No hay mensajes importantes"),
            createElement("p", "", "Marca mensajes con la estrella para guardarlos aquí.")
        );

        elements.importantMessagesList.appendChild(empty);
        return;
    }

    for (const message of important) {
        elements.importantMessagesList.appendChild(
            renderMessageCard(message)
        );
    }
}

async function loadMessages() {
    elements.messagesList.textContent = "Cargando mensajes...";

    const snapshot = await getDocs(
        collection(db, "contactMessages")
    );

    messagesCache = snapshot.docs.map((item) => ({
        ...item.data(),
        id: item.id,
        importante: item.data().importante === true,
        leido: item.data().leido === true
    }));

    elements.totalPendingMessages.textContent =
        messagesCache.filter(
            (message) => message.estado === "pendiente"
        ).length;

    renderMessages();
}

async function updateMessage(message, changes, activityName) {
    try {
        await updateDoc(
            doc(db, "contactMessages", message.id),
            changes
        );

        messagesCache = messagesCache.map((item) =>
            item.id === message.id
                ? { ...item, ...changes }
                : item
        );

        renderMessages();

        if (
            elements.importantMessagesModal &&
            !elements.importantMessagesModal.hidden
        ) {
            renderImportantMessages();
        }

        showToast(activityName);

    } catch (error) {
        console.error("Error actualizando mensaje:", error);
        showToast("No se pudo actualizar el mensaje.");
    }
}

function toggleMessageImportant(message) {
    return updateMessage(
        message,
        { importante: !message.importante },
        message.importante
            ? "Mensaje quitado de importantes."
            : "Mensaje marcado como importante."
    );
}

function toggleMessageRead(message) {
    return updateMessage(
        message,
        { leido: !message.leido },
        message.leido
            ? "Mensaje marcado como no leído."
            : "Mensaje marcado como leído."
    );
}

function openImportantMessages() {
    renderImportantMessages();

    elements.importantMessagesModal.hidden = false;
    document.body.classList.add("admin-modal-open");
}

function closeImportantMessages() {
    elements.importantMessagesModal.hidden = true;
    document.body.classList.remove("admin-modal-open");
}

// ==========================================
// DETALLES Y PRUEBAS DE USUARIOS
// ==========================================

async function loadUserTests(uid) {
    const snapshot = await getDocs(
        collection(db, "users", uid, "pruebas")
    );

    const counts = {
        total: snapshot.size,
        m1: 0,
        m2: 0,
        cl: 0,
        cs: 0,
        hcs: 0
    };

    for (const item of snapshot.docs) {
        const prefix = item.id.split("_")[0].toLowerCase();

        if (
            Object.prototype.hasOwnProperty.call(counts, prefix) &&
            prefix !== "total"
        ) {
            counts[prefix]++;
        }
    }

    return counts;
}

async function openUserDetails(user) {
    elements.userDetailsContent.replaceChildren();

    elements.userDetailsModal.hidden = false;
    document.body.classList.add("admin-modal-open");

    elements.userDetailsContent.appendChild(
        createElement(
            "p",
            "admin-modal-loading",
            "Consultando información y pruebas del usuario..."
        )
    );

    try {
        const tests = await loadUserTests(user.uid);

        elements.userDetailsContent.replaceChildren();

        const identity = createElement("div", "admin-detail-identity");

        identity.appendChild(
            createElement(
                "div",
                "admin-user-avatar large",
                (user.email || "U").charAt(0).toUpperCase()
            )
        );

        const identityText = createElement("div");

        identityText.append(
            createElement("h3", "", user.email || "Sin correo"),
            createElement("small", "", `UID: ${user.uid}`)
        );

        identity.appendChild(identityText);

        const profile = createElement("div", "admin-detail-grid");

        const fields = [
            ["Rol", formatRole(user.rol)],
            ["Estado", user.estadoCuenta || "activa"],
            ["Plan", user.plan || "Sin plan"],
            ["Fecha de registro", formatDate(user.fechaRegistro)],
            ["UID", user.uid]
        ];

        for (const [label, value] of fields) {
            const item = createElement("div", "admin-detail-field");

            item.append(
                createElement("small", "", label),
                createElement("strong", "", value)
            );

            profile.appendChild(item);
        }

        const testsSection = createElement("section", "admin-test-stats");

        testsSection.appendChild(
            createElement("h3", "", "Pruebas realizadas")
        );

        const testGrid = createElement("div", "admin-test-grid");

        const testTypes = [
            ["Total", tests.total],
            ["Matemática M1", tests.m1],
            ["Matemática M2", tests.m2],
            ["Competencia Lectora", tests.cl],
            ["Ciencias", tests.cs],
            ["Historia", tests.hcs]
        ];

        for (const [label, count] of testTypes) {
            const item = createElement("div", "admin-test-stat");

            item.append(
                createElement("span", "", label),
                createElement("strong", "", count)
            );

            testGrid.appendChild(item);
        }

        testsSection.appendChild(testGrid);

        elements.userDetailsContent.append(
            identity,
            profile,
            testsSection
        );

    } catch (error) {
        console.error("Error consultando pruebas:", error);

        elements.userDetailsContent.replaceChildren(
            createElement(
                "p",
                "admin-error-text",
                "No se pudieron consultar las pruebas. Comprueba las reglas de Firestore."
            )
        );
    }
}

function closeUserDetails() {
    elements.userDetailsModal.hidden = true;
    document.body.classList.remove("admin-modal-open");
}

// ==========================================
// HISTORIAL ADMINISTRATIVO
// ==========================================

async function logAdminActivity(action, target) {
    try {
        await addDoc(collection(db, "adminActivity"), {
            actorUid: currentUser.uid,
            actorEmail: currentUser.email || "",
            accion: action,
            objetivoUid: target.uid || "",
            objetivoEmail: target.email || "",
            createdAt: serverTimestamp()
        });

        await loadActivity();

    } catch (error) {
        // El registro no debe invalidar una acción ya realizada.
        console.error("No se pudo guardar la actividad:", error);
    }
}

async function loadActivity() {
    elements.activityList.replaceChildren();

    elements.activityList.appendChild(
        createElement("p", "table-placeholder", "Cargando actividad...")
    );

    try {
        const snapshot = await getDocs(
            collection(db, "adminActivity")
        );

        const activities = snapshot.docs.map((item) => ({
            ...item.data(),
            id: item.id
        }));

        activities.sort((a, b) =>
            getTimestamp(b.createdAt) - getTimestamp(a.createdAt)
        );

        elements.activityList.replaceChildren();

        if (!activities.length) {
            elements.activityList.appendChild(
                createElement(
                    "p",
                    "admin-empty",
                    "Todavía no hay acciones administrativas registradas."
                )
            );

            elements.activityStatus.textContent = "Sin actividad.";
            return;
        }

        for (const activity of activities.slice(0, 30)) {
            const item = createElement("article", "admin-activity-item");

            const icon = createElement("span", "admin-activity-icon");

            const iconElement = document.createElement("i");
            iconElement.className = "fa-solid fa-clock-rotate-left";

            icon.appendChild(iconElement);

            const content = createElement("div", "admin-activity-content");

            content.append(
                createElement(
                    "strong",
                    "",
                    activity.accion || "Acción administrativa"
                ),
                createElement(
                    "p",
                    "",
                    `${activity.actorEmail || "Propietario"} → ${activity.objetivoEmail || activity.objetivoUid || "Sin destinatario"}`
                ),
                createElement(
                    "small",
                    "",
                    formatDate(activity.createdAt, true)
                )
            );

            item.append(icon, content);
            elements.activityList.appendChild(item);
        }

        elements.activityStatus.textContent =
            `${activities.length} acción(es) registradas.`;

    } catch (error) {
        console.error("Error cargando actividad:", error);

        elements.activityList.replaceChildren(
            createElement(
                "p",
                "admin-error-text",
                "No se pudo cargar el historial de actividad."
            )
        );

        elements.activityStatus.textContent =
            "Comprueba los permisos de Firestore.";
    }
}

// ==========================================
// DASHBOARD Y AUTORIZACIÓN
// ==========================================

async function loadDashboardData() {
    elements.statsStatus.textContent = "Actualizando información...";

    const results = await Promise.allSettled([
        loadUsers(),
        loadMessages(),
        loadActivity()
    ]);

    const failed = results.filter(
        (result) => result.status === "rejected"
    );

    if (failed.length) {
        console.error("Errores al cargar el panel:", failed);

        elements.statsStatus.textContent =
            "Algunas secciones no pudieron cargarse. Comprueba las reglas de Firestore.";
    } else {
        elements.statsStatus.textContent =
            "Información cargada correctamente.";
    }
}

async function verifyOwner(user) {
    showState("loading");

    if (!user) {
        window.location.replace("/auth/login/");
        return;
    }

    currentUser = user;

    try {
        const userSnapshot = await getDoc(
            doc(db, "users", user.uid)
        );

        if (!userSnapshot.exists()) {
            elements.deniedMessage.textContent =
                "No encontramos el perfil asociado a tu cuenta.";

            showState("denied");
            return;
        }

        const userData = userSnapshot.data();
        const role = String(userData.rol || "")
            .toLowerCase()
            .trim();

        if (role !== "owner") {
            elements.deniedMessage.textContent =
                "Esta sección está reservada exclusivamente para el propietario de PreparaTuEnsayo.";

            showState("denied");
            return;
        }

        if (userData.estadoCuenta === "suspendida") {
            elements.deniedMessage.textContent =
                "La cuenta del propietario aparece suspendida. Revisa su estado en Firestore.";

            showState("denied");
            return;
        }

        elements.welcomeName.textContent =
            user.displayName || "Propietario";

        elements.welcomeEmail.textContent =
            user.email || "Correo no disponible";

        showState("dashboard");

        await loadDashboardData();

    } catch (error) {
        console.error("Error verificando propietario:", error);

        elements.errorMessage.textContent =
            error.code === "permission-denied"
                ? "Firestore no permitió verificar tu perfil. Revisa las reglas de seguridad."
                : "No pudimos comprobar tus permisos. Inténtalo nuevamente.";

        showState("error");
    }
}

// ==========================================
// ACTUALIZACIONES
// ==========================================

async function refreshUsers() {
    try {
        await loadUsers();
        showToast("Usuarios actualizados.");
    } catch (error) {
        console.error(error);
        showToast("No se pudieron actualizar los usuarios.");
    }
}

async function refreshMessages() {
    try {
        await loadMessages();
        showToast("Mensajes actualizados.");
    } catch (error) {
        console.error(error);
        showToast("No se pudieron cargar los mensajes.");
    }
}

async function refreshActivity() {
    await loadActivity();
    showToast("Actividad actualizada.");
}

async function logout() {
    if (!auth.currentUser) return;

    try {
        elements.logout.disabled = true;

        await signOut(auth);
        window.location.replace("/auth/login/");

    } catch (error) {
        console.error("Error cerrando sesión:", error);
        showToast("No se pudo cerrar la sesión.");

        elements.logout.disabled = false;
    }
}

// ==========================================
// EVENTOS
// ==========================================

elements.retry?.addEventListener("click", () => {
    verifyOwner(auth.currentUser);
});

elements.refreshUsers?.addEventListener("click", refreshUsers);
elements.refreshMessages?.addEventListener("click", refreshMessages);
elements.refreshActivity?.addEventListener("click", refreshActivity);
elements.logout?.addEventListener("click", logout);

elements.userSearch?.addEventListener("input", renderUsers);
elements.userRoleFilter?.addEventListener("change", renderUsers);
elements.userStatusFilter?.addEventListener("change", renderUsers);

elements.importantMessagesButton?.addEventListener(
    "click",
    openImportantMessages
);

elements.closeImportantModal?.addEventListener(
    "click",
    closeImportantMessages
);

elements.closeUserDetails?.addEventListener(
    "click",
    closeUserDetails
);

// Cerrar modales por clic en el fondo.
elements.importantMessagesModal?.addEventListener("click", (event) => {
    if (event.target === elements.importantMessagesModal) {
        closeImportantMessages();
    }
});

elements.userDetailsModal?.addEventListener("click", (event) => {
    if (event.target === elements.userDetailsModal) {
        closeUserDetails();
    }
});

// Modal de acciones administrativas.
elements.actionModal?.querySelectorAll("[data-close-modal]")
    .forEach((button) => {
        button.addEventListener("click", closeUserActionModal);
    });

elements.actionModal?.addEventListener("click", (event) => {
    if (event.target === elements.actionModal) {
        closeUserActionModal();
    }
});

elements.confirmAction?.addEventListener(
    "click",
    confirmUserAction
);

document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    if (elements.actionModal?.classList.contains("active")) {
        closeUserActionModal();
        return;
    }

    if (
        elements.importantMessagesModal &&
        !elements.importantMessagesModal.hidden
    ) {
        closeImportantMessages();
        return;
    }

    if (
        elements.userDetailsModal &&
        !elements.userDetailsModal.hidden
    ) {
        closeUserDetails();
    }
});

// ==========================================
// INICIALIZACIÓN
// ==========================================

async function initialize() {
    showState("loading");

    try {
        await authReady;

        onAuthStateChanged(auth, (user) => {
            verifyOwner(user);
        });

    } catch (error) {
        console.error("Error inicializando panel:", error);

        elements.errorMessage.textContent =
            "No se pudo inicializar la autenticación.";

        showState("error");
    }
}

initialize();
