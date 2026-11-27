
const {onCall, HttpsError} = require("firebase-functions/v2/https");

const {initializeApp} = require("firebase-admin/app");

const {
  getAuth,
} = require("firebase-admin/auth");

const {
  getFirestore,
} = require("firebase-admin/firestore");

/* =========================================
   INICIALIZACIÓN
========================================= */

initializeApp();

const db = getFirestore();
const auth = getAuth();

/* =========================================
   CONFIGURACIÓN
========================================= */

const REGION = "us-central1";

const EXAM_TYPES = {
  m1: "Competencia Matemática 1",
  m2: "Competencia Matemática 2",
  cl: "Competencia Lectora",
  cs: "Ciencias",
  hcs: "Historia y Ciencias Sociales",
};

/* =========================================
   UTILIDADES
========================================= */

function getDate(value) {
  if (!value) return null;

  if (value.toDate && typeof value.toDate === "function") {
    return value.toDate();
  }

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ?
        null :
        date;
}

function getDateFromExam(data) {
  return (
    getDate(data.fechaFinalizacion) ||
        getDate(data.completedAt) ||
        getDate(data.fecha) ||
        getDate(data.createdAt) ||
        getDate(data.timestamp)
  );
}

function getExamType(data) {
  const raw = String(
      data.tipo ||
        data.tipoEnsayo ||
        data.examType ||
        data.codigo ||
        data.examName ||
        "",
  ).toLowerCase();

  if (raw.includes("m1")) return "m1";
  if (raw.includes("m2")) return "m2";
  if (raw.includes("cl")) return "cl";
  if (raw.includes("hcs")) return "hcs";
  if (raw.includes("cs")) return "cs";

  return "otro";
}

function getExamName(type) {
  return EXAM_TYPES[type] || "Otro ensayo";
}

function getResponses(data) {
  return Array.isArray(data.respuestas) ?
        data.respuestas :
        [];
}

function getCorrectAnswers(data) {
  const responses = getResponses(data);

  if (responses.length) {
    return responses.filter(
        (response) => response.correcta === true,
    ).length;
  }

  return Math.max(
      0,
      Number(data.correctas ?? data.correctAnswers ?? 0),
  );
}

function getIncorrectAnswers(data) {
  const responses = getResponses(data);

  if (responses.length) {
    return responses.filter(
        (response) =>
          response.respuesta !== null &&
                response.respuesta !== undefined &&
                response.respuesta !== "" &&
                response.correcta === false,
    ).length;
  }

  return Math.max(
      0,
      Number(data.incorrectas ?? data.incorrectAnswers ?? 0),
  );
}

function getPrecision(data) {
  const correct = getCorrectAnswers(data);
  const incorrect = getIncorrectAnswers(data);

  const answered = correct + incorrect;

  if (answered > 0) {
    return (correct / answered) * 100;
  }

  const stored = Number(
      data.precision ?? data.accuracy,
  );

  if (!Number.isFinite(stored)) return 0;

  return stored <= 1 ?
        stored * 100 :
        stored;
}

function getStudyTime(data) {
  const seconds = Number(
      data.tiempoTotal ??
        data.tiempoSegundos ??
        data.duracionSegundos ??
        data.studyTimeSeconds ??
        0,
  );

  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds;
  }

  const milliseconds = Number(
      data.tiempoMilisegundos ??
        data.durationMs ??
        0,
  );

  if (Number.isFinite(milliseconds) && milliseconds > 0) {
    return milliseconds / 1000;
  }

  const start = getDate(
      data.fechaInicio || data.startedAt,
  );

  const end = getDate(
      data.fechaFinalizacion || data.completedAt,
  );

  if (start && end && end >= start) {
    return Math.floor(
        (end.getTime() - start.getTime()) / 1000,
    );
  }

  return 0;
}

function getUserId(document) {
  return (
    document.data().uid ||
        document.ref.parent.parent?.id ||
        null
  );
}

/* =========================================
   OBTENER TODAS LAS CUENTAS
========================================= */

async function getAllUsers() {
  const users = [];

  let pageToken;

  do {
    const result = await auth.listUsers(
        1000,
        pageToken,
    );

    users.push(...result.users);

    pageToken = result.pageToken;
  } while (pageToken);

  return users;
}

/* =========================================
   FUNCIÓN PRINCIPAL
========================================= */

exports.getAdminDashboard = onCall(
    {
      region: REGION,
      cors: true,
      timeoutSeconds: 120,
      memory: "512MiB",
    },

    async (request) => {
      /* -------------------------------
           SEGURIDAD
        -------------------------------- */

      if (!request.auth) {
        throw new HttpsError(
            "unauthenticated",
            "Debes iniciar sesión.",
        );
      }

      if (request.auth.token.admin !== true) {
        throw new HttpsError(
            "permission-denied",
            "No tienes permisos administrativos.",
        );
      }

      try {
        /* -------------------------------
               USUARIOS
            -------------------------------- */

        const authUsers = await getAllUsers();

        const usersMap = new Map();

        const users = authUsers.map((user) => {
          const userData = {
            uid: user.uid,
            name: user.displayName || "Sin nombre",
            email: user.email || "",
            createdAt: user.metadata.creationTime || null,
            disabled: user.disabled,
          };

          usersMap.set(user.uid, userData);

          return userData;
        });

        /* -------------------------------
               ENSAYOS FINALIZADOS
            -------------------------------- */

        const snapshot = await db
            .collectionGroup("pruebas")
            .where("estado", "==", "finalizada")
            .get();

        const ranking = {};

        Object.keys(EXAM_TYPES).forEach((type) => {
          ranking[type] = 0;
        });

        let totalCorrect = 0;
        let totalAnswered = 0;
        let totalStudyTime = 0;

        const recentExams = [];

        snapshot.forEach((document) => {
          const data = document.data();

          const type = getExamType(data);

          const correct = getCorrectAnswers(data);
          const incorrect = getIncorrectAnswers(data);

          const answered = correct + incorrect;

          const precision = getPrecision(data);

          const studyTime = getStudyTime(data);

          const date = getDateFromExam(data);

          const uid = getUserId(document);

          const user = usersMap.get(uid);

          /* Estadísticas generales */

          totalCorrect += correct;
          totalAnswered += answered;
          totalStudyTime += studyTime;

          /* Ranking */

          if (ranking[type] !== undefined) {
            ranking[type]++;
          }

          /* Actividad reciente */

          recentExams.push({
            examName: getExamName(type),
            userName: user?.name || "Usuario",
            date: date ? date.toISOString() : null,
            precision: Number(precision.toFixed(2)),
          });
        });

        /* -------------------------------
               ORDENAR ACTIVIDAD
            -------------------------------- */

        recentExams.sort((a, b) => {
          return new Date(b.date || 0) -
                    new Date(a.date || 0);
        });

        const latestExams = recentExams.slice(0, 10);

        /* -------------------------------
               RANKING FINAL
            -------------------------------- */

        const finalRanking = Object.entries(ranking)
            .map(([type, total]) => ({
              type,
              name: EXAM_TYPES[type],
              total,
            }))
            .sort((a, b) => b.total - a.total);

        /* -------------------------------
               ESTADÍSTICAS
            -------------------------------- */

        const averageAccuracy = totalAnswered > 0 ?
                (totalCorrect / totalAnswered) * 100 :
                0;

        /* -------------------------------
               RESPUESTA
            -------------------------------- */

        return {
          stats: {
            totalUsers: users.length,
            totalExams: snapshot.size,
            averageAccuracy: Number(
                averageAccuracy.toFixed(2),
            ),
            totalStudyTime: Math.floor(totalStudyTime),
          },

          ranking: finalRanking,

          recentExams: latestExams,

          users,

          generatedAt: new Date().toISOString(),
        };
      } catch (error) {
        console.error(
            "Error en getAdminDashboard:",
            error,
        );

        if (error instanceof HttpsError) {
          throw error;
        }

        throw new HttpsError(
            "internal",
            "No fue posible obtener la información administrativa.",
        );
      }
    },
);
