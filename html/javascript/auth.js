import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  doc, setDoc, getDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { auth, db } from './firebase-config.js';
import { $, toast, showPage } from './utils.js';

// ─── Shared state object — passed by reference so app.js stays in sync ───
export const state = { currentUser: null, currentRole: null, isLoggingIn: false };

// ─── Login ───────────────────────────────────────────────────────────────
export function initLogin(onSuccess) {
  $('btn-login').addEventListener('click', async () => {
    if (state.isLoggingIn) return;
    const email = $('login-email').value.trim();
    const pass  = $('login-pass').value.trim();
    if (!email || !pass) return toast('Please fill all fields', 'error');

    state.isLoggingIn = true;
    const btn = $('btn-login');
    btn.textContent = 'Logging in...';
    btn.disabled = true;

    try {
      const cred = await signInWithEmailAndPassword(auth, email, pass);
      let snap;
      for (let i = 0; i < 3; i++) {
        snap = await getDoc(doc(db, 'users', cred.user.uid));
        if (snap.exists()) break;
        await new Promise(r => setTimeout(r, 600));
      }
      if (!snap || !snap.exists()) {
        await signOut(auth);
        toast('Profile not found. Please register again.', 'error');
        state.isLoggingIn = false;
        btn.textContent = 'LOGIN'; btn.disabled = false;
        return;
      }
      const data = snap.data();
      if (state.currentRole && data.role !== state.currentRole) {
        await signOut(auth);
        toast('Wrong role selected. Go back and pick ' + data.role + '.', 'error');
        state.isLoggingIn = false;
        btn.textContent = 'LOGIN'; btn.disabled = false;
        return;
      }
      state.currentUser = { uid: cred.user.uid, ...data };
      state.currentRole = data.role;
      await onSuccess();
    } catch(e) {
      const msg = e.code === 'auth/invalid-credential' ? 'Wrong email or password.'
                : e.code === 'auth/user-not-found'     ? 'No account with this email.'
                : e.code === 'auth/wrong-password'     ? 'Wrong password.'
                : e.code === 'auth/too-many-requests'  ? 'Too many attempts. Wait a moment.'
                : e.message;
      toast(msg, 'error');
    }
    state.isLoggingIn = false;
    btn.textContent = 'LOGIN'; btn.disabled = false;
  });
}

// ─── Register Lecturer ───────────────────────────────────────────────────
export function initRegisterLecturer(onSuccess) {
  $('btn-register-lecturer').addEventListener('click', async () => {
    const name  = $('rl-name').value.trim();
    const email = $('rl-email').value.trim();
    const sid   = $('rl-staffid').value.trim();
    const pass  = $('rl-pass').value.trim();
    const conf  = $('rl-conf').value.trim();
    if (!name || !email || !sid || !pass || !conf) return toast('Fill all fields', 'error');
    if (pass !== conf) return toast('Passwords do not match', 'error');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await setDoc(doc(db, 'users', cred.user.uid), {
        name, email, staffId: sid, phone: '', role: 'lecturer', photoURL: ''
      });
      state.currentUser = { uid: cred.user.uid, name, email, staffId: sid, phone: '', role: 'lecturer', photoURL: '' };
      state.currentRole = 'lecturer';
      toast('Lecturer account created!', 'success');
      await onSuccess();
    } catch(e) { toast(e.message, 'error'); }
  });
}

// ─── Register Student ────────────────────────────────────────────────────
export function initRegisterStudent(onSuccess) {
  $('btn-register-student').addEventListener('click', async () => {
    const name  = $('rs-name').value.trim();
    const email = $('rs-email').value.trim();
    const sid   = $('rs-studentid').value.trim();
    const pass  = $('rs-pass').value.trim();
    const conf  = $('rs-conf').value.trim();
    if (!name || !email || !sid || !pass || !conf) return toast('Fill all fields', 'error');
    if (pass !== conf) return toast('Passwords do not match', 'error');
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, pass);
      await setDoc(doc(db, 'users', cred.user.uid), {
        name, email, studentId: sid, phone: '', role: 'student', photoURL: ''
      });
      state.currentUser = { uid: cred.user.uid, name, email, studentId: sid, phone: '', role: 'student', photoURL: '' };
      state.currentRole = 'student';
      toast('Student account created!', 'success');
      await onSuccess();
    } catch(e) { toast(e.message, 'error'); }
  });
}

// ─── Logout ──────────────────────────────────────────────────────────────
export function initLogout() {
  document.querySelectorAll('.btn-logout').forEach(btn => {
    btn.addEventListener('click', async () => {
      await signOut(auth);
      state.currentUser = null;
      state.currentRole = null;
      showPage('page-role');
      toast('Logged out successfully');
    });
  });
}


// ─── Session Restore on Page Refresh ─────────────────────────────────────
export function initSessionRestore(onSuccess) {
  let sessionRestored = false;
  onAuthStateChanged(auth, async user => {
    if (state.isLoggingIn || sessionRestored) return;
    if (user) {
      sessionRestored = true;
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (snap.exists()) {
          state.currentUser = { uid: user.uid, ...snap.data() };
          state.currentRole = state.currentUser.role;
          await onSuccess();
        } else {
          console.warn("User authenticated, but no matching document found in 'users' collection.");
        }
      } catch(e) { 
        console.error('Session restore error:', e);
        toast('Database connection failed. Check your connection or Firebase rules.', 'error');
      }
    }
  });
}

// ─── Update Password ─────────────────────────────────────────────────────
export async function changePassword(newPass) {
  if (!newPass) return;
  await updatePassword(auth.currentUser, newPass);
}