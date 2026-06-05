// ─── DOM Helpers ─────────────────────────────────────────────
export const $ = id => document.getElementById(id);
export const show = id => { const el = $(id); if (el) el.classList.remove('hidden'); };
export const hide = id => { const el = $(id); if (el) el.classList.add('hidden'); };

// ─── Toast Notification ──────────────────────────────────────
export const toast = (msg, type = 'info') => {
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3000);
};

// ─── Page Navigation ─────────────────────────────────────────
const pages = [
  'page-role', 'page-login', 'page-register-lecturer', 'page-register-student',
  'page-lecturer-dashboard', 'page-lecturer-students', 'page-lecturer-attendance',
  'page-lecturer-reports', 'page-lecturer-profile',
  'page-student-dashboard', 'page-student-profile'
];

export function showPage(id) {
  pages.forEach(p => hide(p));
  show(id);
}

// ─── Wire Duplicated Sidebar Nav Buttons ─────────────────────
export function wireNavButtons() {
  const lecNavMap = {
    'lnav-dashboard2': 'lnav-dashboard', 'lnav-dashboard3': 'lnav-dashboard',
    'lnav-dashboard4': 'lnav-dashboard', 'lnav-dashboard5': 'lnav-dashboard',
    'lnav-students3':  'lnav-students',  'lnav-students4':  'lnav-students',
    'lnav-students5':  'lnav-students',
    'lnav-attendance2': 'lnav-attendance', 'lnav-attendance4': 'lnav-attendance',
    'lnav-attendance5': 'lnav-attendance',
    'lnav-reports2': 'lnav-reports', 'lnav-reports3': 'lnav-reports',
    'lnav-reports5': 'lnav-reports',
    'lnav-profile2': 'lnav-profile', 'lnav-profile3': 'lnav-profile',
    'lnav-profile4': 'lnav-profile',
  };

  Object.entries(lecNavMap).forEach(([id, target]) => {
    const el = $(id);
    const tgt = $(target);
    if (el && tgt) el.addEventListener('click', () => tgt.click());
  });

  const snd = $('snav-dashboard2');
  const sdn = $('snav-dashboard');
  if (snd && sdn) snd.addEventListener('click', () => sdn.click());
}