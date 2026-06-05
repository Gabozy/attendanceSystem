import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCC0C1JZoERrUtxXUX-i3ezD_d1DkQOOrE",
  authDomain: "attendance-system-ccfed.firebaseapp.com",
  projectId: "attendance-system-ccfed",
  storageBucket: "attendance-system-ccfed.firebasestorage.app",
  messagingSenderId: "56001373767",
  appId: "1:56001373767:web:600eaad8ebde0a5f0eb362"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
