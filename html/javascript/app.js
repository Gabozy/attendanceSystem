import { $, showPage, wireNavButtons } from './utils.js';
import { state, initLogin, initRegisterLecturer, initRegisterStudent, initLogout } from './auth.js';
import { loadLecturerDashboard, loadStudentDashboard } from './dashboard.js';
import {
  loadAttendancePage, loadReportsPage, loadStudentsPage,
  initSubmitAttendance, initGenerateReport, initExportPDF,
  initExportJPG, initAddStudent
} from './attendance.js';
import { loadLecturerProfile, initUpdateLecturerProfile, loadStudentProfile, initUpdateStudentProfile } from './profile.js';

// ─── Make loadDashboard use shared state ──────────────────────
async function goToDashboard() {
  if (state.currentRole === 'lecturer') {
    await loadLecturerDashboard(state.currentUser); 
    showPage('page-lecturer-dashboard');
  } else if (state.currentRole === 'student') {
    await loadStudentDashboard(state.currentUser);
    showPage('page-student-dashboard');
  }
  
  // Wire listeners once DOM view updates are completed
  wireSidebarNavButtons();
}

// ─── Expose selectRole globally so HTML onclick= works ────────
window.selectRole = function(role) {
  state.currentRole = role;
  showPage('page-login');
  $('login-role-label').textContent = role === 'lecturer' ? 'Lecturer Login' : 'Student Login';
};

// ─── Init all modules ─────────────────────────────────────────
initLogin(goToDashboard);
initRegisterLecturer(goToDashboard);
initRegisterStudent(goToDashboard);
initLogout();
initSubmitAttendance(() => state.currentUser);
initUpdateLecturerProfile(() => state.currentUser);
initUpdateStudentProfile(() => state.currentUser);
initGenerateReport(() => state.currentUser);
initExportPDF();
initExportJPG();
initAddStudent(() => state.currentUser); 
wireNavButtons();

// ─── Dynamic Sidebar Binder ───────────────────────────────────
function wireSidebarNavButtons() {
  if (state.currentRole === 'lecturer') {
    // Lecturer Sidebar Navigation
    if ($('lnav-dashboard')) $('lnav-dashboard').onclick = async () => {
      await loadLecturerDashboard(state.currentUser);
      showPage('page-lecturer-dashboard');
    };

    if ($('lnav-students')) $('lnav-students').onclick = () => {
      loadStudentsPage().then(() => {
        const s = $('student-search');
        if (s) s.oninput = e => loadStudentsPage(e.target.value);
      });
    };

    if ($('lnav-attendance'))   $('lnav-attendance').onclick = () => loadAttendancePage();
    if ($('lnav-reports'))      $('lnav-reports').onclick    = () => loadReportsPage(state.currentUser);
    if ($('lnav-profile'))      $('lnav-profile').onclick    = () => loadLecturerProfile(state.currentUser);

    // Wire duplicate sub-view sidebars to prevent breaking deep page redirects
    if ($('lnav-dashboard2'))  $('lnav-dashboard2').onclick  = () => $('lnav-dashboard').click();
    if ($('lnav-dashboard3'))  $('lnav-dashboard3').onclick  = () => $('lnav-dashboard').click();
    if ($('lnav-dashboard4'))  $('lnav-dashboard4').onclick  = () => $('lnav-dashboard').click();
    if ($('lnav-dashboard5'))  $('lnav-dashboard5').onclick  = () => $('lnav-dashboard').click();
    if ($('lnav-students3'))   $('lnav-students3').onclick   = () => $('lnav-students').click();
    if ($('lnav-students4'))   $('lnav-students4').onclick   = () => $('lnav-students').click();
    if ($('lnav-students5'))   $('lnav-students5').onclick   = () => $('lnav-students').click();
    if ($('lnav-attendance2')) $('lnav-attendance2').onclick = () => $('lnav-attendance').click();
    if ($('lnav-attendance4')) $('lnav-attendance4').onclick = () => $('lnav-attendance').click();
    if ($('lnav-attendance5')) $('lnav-attendance5').onclick = () => $('lnav-attendance').click();
    if ($('lnav-reports2'))    $('lnav-reports2').onclick    = () => $('lnav-reports').click();
    if ($('lnav-reports3'))    $('lnav-reports3').onclick    = () => $('lnav-reports').click();
    if ($('lnav-reports5'))    $('lnav-reports5').onclick    = () => $('lnav-reports').click();
    if ($('lnav-profile2'))    $('lnav-profile2').onclick    = () => $('lnav-profile').click();
    if ($('lnav-profile3'))    $('lnav-profile3').onclick    = () => $('lnav-profile').click();
    if ($('lnav-profile4'))    $('lnav-profile4').onclick    = () => $('lnav-profile').click();

  } else if (state.currentRole === 'student') {
    // Student Sidebar Navigation
    if ($('snav-dashboard')) $('snav-dashboard').onclick = async () => {
      await loadStudentDashboard(state.currentUser);
      showPage('page-student-dashboard');
    };

    if ($('snav-profile')) $('snav-profile').onclick = () => loadStudentProfile(state.currentUser);
    if ($('snav-dashboard2')) $('snav-dashboard2').onclick = () => $('snav-dashboard').click();
  }
}

// ─── Auth page links ──────────────────────────────────────────
if ($('link-to-register')) $('link-to-register').addEventListener('click', () => {
    showPage(state.currentRole === 'lecturer' ? 'page-register-lecturer' : 'page-register-student');
  });
  if ($('link-back-login-l')) $('link-back-login-l').addEventListener('click',     () => showPage('page-login'));
  if ($('link-back-login-s')) $('link-back-login-s').addEventListener('click',     () => showPage('page-login'));
  if ($('link-back-role-login')) $('link-back-role-login').addEventListener('click', () => showPage('page-role'));