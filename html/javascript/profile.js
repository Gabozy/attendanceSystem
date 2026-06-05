import {
  doc, updateDoc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import { db } from './firebase-config.js';
import { changePassword } from './auth.js';
import { $, toast, showPage } from './utils.js';

// ─── Lecturer Profile ─────────────────────────────────────────
export function loadLecturerProfile(currentUser) {
  $('lp-name').value    = currentUser.name    || '';
  $('lp-email').value   = currentUser.email   || '';
  $('lp-staffid').value = currentUser.staffId || '';
  $('lp-phone').value   = currentUser.phone   || '';
  showPage('page-lecturer-profile');
}

export function initUpdateLecturerProfile(getUser) {
  $('btn-update-lprofile').addEventListener('click', async () => {
    const currentUser = getUser();
    const name    = $('lp-name').value.trim();
    const phone   = $('lp-phone').value.trim();
    const newPass = $('lp-pass').value.trim();
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), { name, phone });
      if (newPass) await changePassword(newPass);
      currentUser.name  = name;
      currentUser.phone = phone;
      toast('Profile updated!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  });
}

// ─── Student Profile ──────────────────────────────────────────
export function loadStudentProfile(currentUser) {
  $('sp-name').value      = currentUser.name      || '';
  $('sp-email').value     = currentUser.email     || '';
  $('sp-studentid').value = currentUser.studentId || '';
  $('sp-phone').value     = currentUser.phone     || '';
  showPage('page-student-profile');
}

export function initUpdateStudentProfile(getUser) {
  $('btn-update-sprofile').addEventListener('click', async () => {
    const currentUser = getUser();
    const name    = $('sp-name').value.trim();
    const phone   = $('sp-phone').value.trim();
    const newPass = $('sp-pass').value.trim();
    try {
      await updateDoc(doc(db, 'users', currentUser.uid), { name, phone });
      if (newPass) await changePassword(newPass);
      currentUser.name  = name;
      currentUser.phone = phone;
      toast('Profile updated!', 'success');
    } catch(e) { toast(e.message, 'error'); }
  });
}