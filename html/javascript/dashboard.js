import { 
  collection, getDocs, query, where 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { db } from './firebase-config.js';
import { $ } from './utils.js';

export async function loadLecturerDashboard(currentUser) {
  if (!currentUser) return;

  // Set topbar greeting text elements
  if ($('lec-welcome')) {
    $('lec-welcome').textContent = `WELCOME, ${(currentUser.name || 'LECTURER').toUpperCase()}`;
  }

  try {
    // 1. Fetch total registered student population count
    const studentsSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
    const totalStudentsHeadcount = studentsSnap.size;
    if ($('stat-total')) $('stat-total').textContent = totalStudentsHeadcount;

    // 2. Fetch all historical attendance logs
    const attendanceSnap = await getDocs(collection(db, 'attendance'));

    let totalPresentOverall = 0;
    let totalAbsentOverall = 0;
    let presentTodayCount = 0;
    let absentTodayCount = 0;

    // Build standard date matching format for "Today" (DD/MM/YYYY)
    const todayStr = new Date().toLocaleDateString('en-GB');
    
    // Matrix map object container to group records by [Date + ClassCode]
    const summaryGroups = {};

    attendanceSnap.forEach(docSnap => {
      const data = docSnap.data();
      const status = data.status ? data.status.toLowerCase() : 'absent';
      
      // Parse Firebases' complex Timestamp structures safely
      let dateObject = new Date();
      if (data.date && typeof data.date.toDate === 'function') {
        dateObject = data.date.toDate();
      } else if (data.date) {
        dateObject = new Date(data.date);
      }
      
      const sessionDateStr = dateObject.toLocaleDateString('en-GB'); // "DD/MM/YYYY"
      const courseCode = data.courseCode || data.class || 'UNKNOWN';

      // ─── A: Global Cards Counter Summary ───
      if (status === 'present') {
        totalPresentOverall++;
        if (sessionDateStr === todayStr) presentTodayCount++;
      } else {
        totalAbsentOverall++;
        if (sessionDateStr === todayStr) absentTodayCount++;
      }

      // ─── B: Group-by Matrix Logic for Table Row Item ───
      const groupKey = `${sessionDateStr}_${courseCode}`;

      if (!summaryGroups[groupKey]) {
        summaryGroups[groupKey] = {
          // Extracts "DD/MM" from the string to match your layout design cleanly
          dateDisplay: sessionDateStr.substring(0, 5), 
          classCode: courseCode,
          presentCount: 0,
          absentCount: 0
        };
      }

      if (status === 'present') {
        summaryGroups[groupKey].presentCount++;
      } else {
        summaryGroups[groupKey].absentCount++;
      }
    });

    // Write computed values directly out to metric dashboard summary cards
    if ($('stat-present')) $('stat-present').textContent = presentTodayCount;
    if ($('stat-absent'))  $('stat-absent').textContent = absentTodayCount;

    const totalCalculatedLogsSum = totalPresentOverall + totalAbsentOverall;
    const generalPerformanceRatio = totalCalculatedLogsSum 
      ? Math.round((totalPresentOverall / totalCalculatedLogsSum) * 100) 
      : 0;
    if ($('stat-pct')) $('stat-pct').textContent = `${generalPerformanceRatio}%`;

    // 3. Render Aggregate Data Rows onto Dashboard View Table
    const tableBodyElement = $('recent-att-body');
    if (tableBodyElement) {
      tableBodyElement.innerHTML = '';

      // Turn mapping hash matrix list into sortable array structures
      const compiledRowsArray = Object.values(summaryGroups).sort((a, b) => {
        return b.dateDisplay.localeCompare(a.dateDisplay); // Shows latest items descending down
      });

      if (compiledRowsArray.length === 0) {
        tableBodyElement.innerHTML = `<tr><td colspan="5" style="text-align:center; opacity:0.6; padding:15px;">No attendance sessions discovered.</td></tr>`;
      } else {
        compiledRowsArray.forEach(row => {
          const classSessionTotal = row.presentCount + row.absentCount;
          const classSessionPercentage = classSessionTotal 
            ? Math.round((row.presentCount / classSessionTotal) * 100) 
            : 0;

          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${row.dateDisplay}</strong></td>
            <td>${row.classCode}</td>
            <td>${row.presentCount}</td>
            <td>${row.absentCount}</td>
            <td><span class="pct-badge">${classSessionPercentage}%</span></td>
          `;
          tableBodyElement.appendChild(tr);
        });
      }
    }

  } catch (err) {
    console.error("Dashboard table compilation script broke processing rows: ", err);
  }
}

// 💡 ADDED TO PREVENT THE APP.JS SYNTAX CRASH
export async function loadStudentDashboard(currentUser) {
  if (!currentUser) return;
  
  if ($('stu-welcome')) {
    $('stu-welcome').textContent = `WELCOME, ${(currentUser.name || 'STUDENT').toUpperCase()}`;
  }
  
  // Custom student metric loops can live here later!
}