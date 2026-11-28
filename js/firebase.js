import { initializeApp } from "https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js";

import {
    getAuth,
    setPersistence,
    browserLocalPersistence,
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    getDoc,
    addDoc,
    getDocs,
    collection,
    query,
    where,
    orderBy,
    limit,
    deleteDoc,
    updateDoc,
    serverTimestamp,
    Timestamp
} from "https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyD4XDWrUOUcmIS4wvoOWMqiDVRg2ytu7_g",
  authDomain: "preparatuensayo.firebaseapp.com",
  projectId: "preparatuensayo",
  storageBucket: "preparatuensayo.firebasestorage.app",
  messagingSenderId: "520949360863",
  appId: "1:520949360863:web:1167b35a8be17cee3be16a",
  measurementId: "G-ZZWV73NZE8"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);

export const db = getFirestore(app);


/* =========================================
   PERSISTENCIA DE SESIÓN
========================================= */

export const authReady = setPersistence(
    auth,
    browserLocalPersistence
);


/* =========================================
   FIREBASE AUTH
========================================= */

export {
    onAuthStateChanged,
    signOut
};


/* =========================================
   FIRESTORE
========================================= */

export {
    doc,
    setDoc,
    getDoc,
    addDoc,
    getDocs,
    collection,
    query,
    where,
    orderBy,
    limit,
    deleteDoc,
    updateDoc,
    serverTimestamp,
    Timestamp
};


/* =========================================
   APP
========================================= */

export default app;