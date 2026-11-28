
import {
    auth,
    db,
    authReady,
    onAuthStateChanged,
    doc,
    getDoc
} from "/js/firebase.js";

const adminButton = document.getElementById("adminNavLink");

if (adminButton) {
    adminButton.hidden = true;
}

async function checkAdminAccess(user) {
    if (!adminButton) return;

    adminButton.hidden = true;

    if (!user) return;

    try {
        await user.getIdToken(true);

        const userRef = doc(db, "users", user.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
            console.warn("No existe el perfil del usuario en Firestore.");
            return;
        }

        const userData = userSnap.data();

        console.log("UID:", user.uid);
        console.log("Rol Firestore:", userData.rol);

        const isAdmin = ["admin", "owner"].includes(userData.rol);

        adminButton.hidden = !isAdmin;

    } catch (error) {
        console.error("Error comprobando rol:", error);
        adminButton.hidden = true;
    }
}

await authReady;

onAuthStateChanged(auth, checkAdminAccess);
