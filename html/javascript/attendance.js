import {
  collection, getDocs, addDoc, deleteDoc,
  query, where, Timestamp, doc
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import {
  createUserWithEmailAndPassword
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
  initializeApp 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
  getAuth, signOut 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import { auth, db } from './firebase-config.js';
import { $, toast, showPage } from './utils.js';
import { loadLecturerDashboard } from './dashboard.js';

// ─── Load Take Attendance Page ────────────────────────────────
export async function loadAttendancePage() {
  try {
    const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
    const container = $('attendance-students-list');
    container.innerHTML = '';

    snap.forEach(d => {
      const s = d.data();
      const uid = d.id;
      const row = document.createElement('div');
      row.className = 'att-row';
      row.innerHTML = `
        <span>${s.name} <small>(${s.studentId || ''})</small></span>
        <div class="att-toggle">
          <label><input type="radio" name="att-${uid}" value="present" checked> Present</label>
          <label><input type="radio" name="att-${uid}" value="absent"> Absent</label>
        </div>`;
      row.dataset.uid       = uid;
      row.dataset.name      = s.name;
      row.dataset.studentId = s.studentId || '';
      container.appendChild(row);
    });

    showPage('page-lecturer-attendance');
  } catch (e) {
    toast('Failed to load students: ' + e.message, 'error');
  }
}

// ─── Submit Attendance ────────────────────────────────────────
export function initSubmitAttendance(getCurrentUser) {
  $('btn-submit-attendance').addEventListener('click', async () => {
    const currentUser = getCurrentUser();
    const courseCode  = $('att-course').value.trim();
    if (!courseCode) return toast('Enter course code', 'error');

    const rows = document.querySelectorAll('.att-row');
    if (rows.length === 0) return toast('No students found', 'error');

    const btn = $('btn-submit-attendance');
    btn.disabled = true;

    try {
      for (const row of rows) {
        const uid    = row.dataset.uid;
        const name   = row.dataset.name;
        const sid    = row.dataset.studentId;
        const status = document.querySelector(`input[name="att-${uid}"]:checked`).value;
        await addDoc(collection(db, 'attendance'), {
          studentId:    uid,
          studentName:  name,
          studentCode:  sid,
          courseCode,
          status,
          date:         Timestamp.now(),
          lecturerId:   currentUser.uid,
          lecturerName: currentUser.name
        });
      }
      toast(`Attendance saved for ${courseCode}!`, 'success');
      await loadLecturerDashboard(currentUser);
      showPage('page-lecturer-dashboard');
    } catch(e) { 
      toast(e.message, 'error'); 
    } finally {
      btn.disabled = false;
    }
  });
}

// ─── Load Reports Page ────────────────────────────────────────
export async function loadReportsPage(currentUser) {
  try {
    const attSnap = await getDocs(query(
      collection(db, 'attendance'), where('lecturerId', '==', currentUser.uid)
    ));
    const courses = new Set();
    attSnap.forEach(d => courses.add(d.data().courseCode));

    const classFilter = $('report-class-filter');
    classFilter.innerHTML = '<option value="">All Classes</option>';
    courses.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c; opt.textContent = c;
      classFilter.appendChild(opt);
    });

    const today = new Date();
    const monthAgo = new Date(); monthAgo.setDate(today.getDate() - 30);
    $('report-date-to').value   = today.toISOString().split('T')[0];
    $('report-date-from').value = monthAgo.toISOString().split('T')[0];

    $('report-table-wrap').style.display = 'none';
    $('export-btns').style.display = 'none';

    showPage('page-lecturer-reports');
  } catch (e) {
    toast('Error loading reports: ' + e.message, 'error');
  }
}

// ─── Generate Report ─────────────────────────────────────────
export function initGenerateReport(getCurrentUser) {
  $('btn-generate-report').addEventListener('click', async () => {
    const currentUser = getCurrentUser();
    const classFilter = $('report-class-filter').value;
    const dateFrom    = $('report-date-from').value;
    const dateTo      = $('report-date-to').value;

    if (!dateFrom || !dateTo) return toast('Please select a date range', 'error');

    const from = new Date(dateFrom); from.setHours(0,0,0,0);
    const to   = new Date(dateTo);   to.setHours(23,59,59,999);

    const attSnap = await getDocs(query(
      collection(db, 'attendance'), where('lecturerId', '==', currentUser.uid)
    ));

    const studentMap = {};

    attSnap.forEach(d => {
      const att     = d.data();
      const attDate = att.date.toDate();

      if (attDate < from || attDate > to) return;
      if (classFilter && att.courseCode !== classFilter) return;

      const uid = att.studentId;
      if (!studentMap[uid]) {
        studentMap[uid] = {
          name:    att.studentName,
          id:      att.studentCode || '-',
          present: 0,
          absent:  0
        };
      }
      att.status === 'present' ? studentMap[uid].present++ : studentMap[uid].absent++;
    });

    const tbody = $('reports-table-body');
    tbody.innerHTML = '';

    if (Object.keys(studentMap).length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;">No records found for selected filters.</td></tr>';
    } else {
      Object.values(studentMap).forEach(s => {
        const total = s.present + s.absent;
        const pct   = total ? Math.round(s.present / total * 100) : 0;
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${s.id}</td>
          <td>${s.name}</td>
          <td>${total}</td>
          <td>${s.present}</td>
          <td>${s.absent}</td>
          <td>${pct}%</td>`;
        tbody.appendChild(tr);
      });
    }

    $('report-table-wrap').style.display = 'block';
    $('export-btns').style.display = 'flex';
    toast('Report generated!', 'success');
  });
}

// ─── Export to PDF ────────────────────────────────────────────
export function initExportPDF() {
  $('btn-export-pdf').addEventListener('click', async () => {
    const { jsPDF } = window.jspdf;
    const table = $('report-table');
    if (!table) return;

    toast('Generating PDF...', 'info');

    const canvas = await html2canvas(table, { scale: 2, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/png');

    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();

    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text('Attendance Report', pageW / 2, 15, { align: 'center' });
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Generated: ${new Date().toLocaleDateString('en-GB')}`, pageW / 2, 22, { align: 'center' });

    const imgW = pageW - 20;
    const imgH = (canvas.height * imgW) / canvas.width;
    pdf.addImage(imgData, 'PNG', 10, 28, imgW, Math.min(imgH, pageH - 35));

    pdf.save('attendance-report.pdf');
    toast('PDF downloaded!', 'success');
  });
}

// ─── Export to JPG ────────────────────────────────────────────
export function initExportJPG() {
  $('btn-export-jpg').addEventListener('click', async () => {
    const table = $('report-table');
    if (!table) return;

    toast('Generating image...', 'info');

    const canvas = await html2canvas(table, { scale: 2, backgroundColor: '#a8c0e0' });
    const link   = document.createElement('a');
    link.download = 'attendance-report.jpg';
    link.href     = canvas.toDataURL('image/jpeg', 0.95);
    link.click();

    toast('JPG downloaded!', 'success');
  });
}

// ─── Students Page — list with search, delete, and working EDIT ───
export async function loadStudentsPage(filterText = '') {
  try {
    const snap  = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
    const tbody = $('students-table-body');
    tbody.innerHTML = '';
    const search = filterText.toLowerCase();

    snap.forEach(d => {
      const s   = d.data();
      const uid = d.id;
      if (search &&
          !s.name?.toLowerCase().includes(search) &&
          !s.email?.toLowerCase().includes(search) &&
          !String(s.studentId || '').toLowerCase().includes(search)) return;

      const tr = document.createElement('tr');
      // Store dynamic user data right on the row so the edit click can grab it instantly
      tr.dataset.uid = uid;
      tr.dataset.name = s.name;
      tr.dataset.email = s.email;
      tr.dataset.sid = s.studentId || '';
      
      tr.innerHTML = `
        <td>${s.studentId || '-'}</td>
        <td>${s.name}</td>
        <td>${s.email}</td>
        <td>
          <button class="btn-edit-student" style="background: none; border: none; cursor: pointer; font-size: 1.1rem; margin-right: 8px;">
            ✏️
          </button>
          <button class="btn-danger btn-del-student" data-uid="${uid}" data-name="${s.name}">
            🗑 Remove
          </button>
        </td>`;
      tbody.appendChild(tr);
    });

    // ─── WIRE THE EDIT BUTTONS ───
    document.querySelectorAll('.btn-edit-student').forEach(btn => {
      btn.addEventListener('click', () => {
        const row = btn.closest('tr');
        
        // 1. Fill out your existing modal fields with the student's current info
        $('add-stu-uid').value   = row.dataset.uid; // Hidden field to track that this is an EDIT
        $('add-stu-name').value  = row.dataset.name;
        $('add-stu-email').value = row.dataset.email;
        $('add-stu-id').value    = row.dataset.sid;
        
        // 2. Morph the modal look to show we are editing
        $('modal-add-title').textContent = 'EDIT STUDENT DETAILS';
        $('btn-confirm-add-student').textContent = 'UPDATE DETAILS';

        // 3. Lock email and password fields (Firebase auth accounts can't easily change emails client-side)
        $('add-stu-email').disabled = true;
        $('add-stu-pass').disabled = true;
        $('add-stu-pass').placeholder = "🔒 Locked during edit";

        // 4. Reveal your existing modal overlay
        $('modal-add-student').classList.remove('hidden');
      });
    });

    // ─── WIRE THE DELETE BUTTONS ───
    document.querySelectorAll('.btn-del-student').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm(`Remove student "${btn.dataset.name}"? This cannot be undone.`)) return;
        try {
          await deleteDoc(doc(db, 'users', btn.dataset.uid));
          toast(`${btn.dataset.name} removed.`, 'success');
          loadStudentsPage($('student-search')?.value || '');
        } catch(e) { toast(e.message, 'error'); }
      });
    });

    showPage('page-lecturer-students');
  } catch (e) {
    toast('Error loading student list: ' + e.message, 'error');
  }
}

// ─── Add/Edit Student Modal Logic ────────────────────────────────────────
export function initAddStudent() {
  // Open modal normally for creating a new student
  $('btn-open-add-student').addEventListener('click', () => {
    clearAddForm(); // Resets everything to clean blank states
    $('modal-add-student').classList.remove('hidden');
  });

  $('btn-close-modal').addEventListener('click', () => {
    $('modal-add-student').classList.add('hidden');
    clearAddForm();
  });

  $('modal-add-student').addEventListener('click', e => {
    if (e.target === $('modal-add-student')) {
      $('modal-add-student').classList.add('hidden');
      clearAddForm();
    }
  });

  // Action Confirmation Button
  $('btn-confirm-add-student').addEventListener('click', async () => {
    const studentUid = $('add-stu-uid').value; // Check if an ID exists
    const name       = $('add-stu-name').value.trim();
    const email      = $('add-stu-email').value.trim();
    const sid        = $('add-stu-id').value.trim();
    const pass       = $('add-stu-pass').value.trim();

    const isEditMode = (studentUid !== '');

    // ──────────────────────────────────────────────────────────
    // SCENARIO A: LECTURER IS EDITING AN EXISTING STUDENT
    // ──────────────────────────────────────────────────────────
    if (isEditMode) {
      if (!name || !sid) return toast('Name and Student ID cannot be empty', 'error');

      const btn = $('btn-confirm-add-student');
      btn.textContent = 'Updating...'; btn.disabled = true;

      try {
        // Point right to the targeted student's document in Firestore
        const userRef = doc(db, 'users', studentUid);
        
        // Push updates to Firestore
        const { updateDoc } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
        await updateDoc(userRef, {
          name: name,
          studentId: sid
        });

        toast(`${name}'s details updated!`, 'success');
        $('modal-add-student').classList.add('hidden');
        clearAddForm();
        loadStudentsPage(); // Refresh table view immediately
      } catch (e) {
        toast('Update failed: ' + e.message, 'error');
      } finally {
        btn.textContent = 'UPDATE DETAILS'; btn.disabled = false;
      }
      return; // Stop here so we don't hit creation logic below
    }

    // ──────────────────────────────────────────────────────────
    // SCENARIO B: LECTURER IS ADDING A NEW STUDENT (Your original code)
    // ──────────────────────────────────────────────────────────
    if (!name || !email || !sid || !pass) return toast('Fill all fields', 'error');
    if (pass.length < 6) return toast('Password must be at least 6 characters', 'error');

    const btn = $('btn-confirm-add-student');
    btn.textContent = 'Adding...'; btn.disabled = true;

    const { initializeApp } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js");
    const { getAuth, signOut } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js");
    
    const tempApp = initializeApp(auth.app.options, "SecondaryAdminApp");
    const tempAuth = getAuth(tempApp);

    try {
      const cred = await createUserWithEmailAndPassword(tempAuth, email, pass);
      const { setDoc, doc: firestoreDoc } = await import("https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js");
      await setDoc(firestoreDoc(db, 'users', cred.user.uid), {
        name, email, studentId: sid, phone: '', role: 'student', photoURL: ''
      });
      await signOut(tempAuth);

      toast(`${name} added successfully!`, 'success');
      $('modal-add-student').classList.add('hidden');
      clearAddForm();
      loadStudentsPage(); 
    } catch(e) {
      toast(e.code === 'auth/email-already-in-use' ? 'This email is already registered.' : e.message, 'error');
    } finally {
      btn.textContent = 'ADD STUDENT'; btn.disabled = false;
      tempApp.delete().catch(() => {});
    }
  });
}

function clearAddForm() {
  $('add-stu-name').value  = '';
  $('add-stu-email').value = '';
  $('add-stu-id').value    = '';
  $('add-stu-pass').value  = '';
}