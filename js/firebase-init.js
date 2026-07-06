// ===== MOKAP Temizlik — Firebase başlatma (tüm sayfalarda ortak) =====
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBwAKGus071C9bS8t5f_w4M9E75fE8T59w",
  authDomain: "mokap-e87ea.firebaseapp.com",
  projectId: "mokap-e87ea",
  storageBucket: "mokap-e87ea.firebasestorage.app",
  messagingSenderId: "483558639828",
  appId: "1:483558639828:web:05e0edd3663bf1d88a5341",
  measurementId: "G-7QBKF3C20L",
};

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
