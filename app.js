// ============================================================
//  AcademiQ Pro — app.js
//  All UI rendering + event logic, powered by AcademiQDB
// ============================================================

/* ══════════════════════════════════════════════════════════
   STATE
══════════════════════════════════════════════════════════ */
let currentUser = null;
let currentPage = '';
let chatHistory  = [];
let chatBusy     = false;

/* ══════════════════════════════════════════════════════════
   NAV CONFIG
══════════════════════════════════════════════════════════ */
const NAV_MAP = {
  admin:   [
    { id:'dashboard',   label:'Dashboard',   ico:'⊞' },
    { id:'users',       label:'Users',       ico:'👥' },
    { id:'courses',     label:'Courses',     ico:'📖' },
    { id:'assignments', label:'Assignments', ico:'📝' },
    { id:'submissions', label:'Submissions', ico:'📬' },
    { id:'database',    label:'Database',    ico:'🗄️' },
    { id:'downloads',   label:'Downloads',   ico:'⬇️' },
    { id:'ai',          label:'AI Assistant',ico:'✦'  },
  ],
  faculty: [
    { id:'dashboard',   label:'Dashboard',   ico:'⊞' },
    { id:'courses',     label:'My Courses',  ico:'📖' },
    { id:'assignments', label:'Assignments', ico:'📝' },
    { id:'students',    label:'Students',    ico:'👥' },
    { id:'submissions', label:'Submissions', ico:'📬' },
    { id:'downloads',   label:'Resources',   ico:'⬇️' },
    { id:'ai',          label:'AI Assistant',ico:'✦'  },
  ],
  student: [
    { id:'dashboard',   label:'Dashboard',   ico:'⊞' },
    { id:'courses',     label:'My Courses',  ico:'📖' },
    { id:'grades',      label:'Grades',      ico:'📊' },
    { id:'assignments', label:'Assignments', ico:'📝' },
    { id:'downloads',   label:'Downloads',   ico:'⬇️' },
    { id:'ai',          label:'AI Assistant',ico:'✦'  },
  ],
};

/* ══════════════════════════════════════════════════════════
   AUTH
══════════════════════════════════════════════════════════ */
let selRole = 'student';

function selectRole(r) {
  selRole = r;
  document.querySelectorAll('.role-tab').forEach(t => t.classList.toggle('sel', t.dataset.role === r));
  const pre = { student:['student@academiq.edu','student123'], faculty:['faculty@academiq.edu','faculty123'], admin:['admin@academiq.edu','admin123'] };
  document.getElementById('l-email').value = pre[r][0];
  document.getElementById('l-pass').value  = pre[r][1];
}

function quickLogin(role, email, pass) {
  selectRole(role);
  document.getElementById('l-email').value = email;
  document.getElementById('l-pass').value  = pass;
  setTimeout(doLogin, 80);
}

function doLogin() {
  const email = document.getElementById('l-email').value.trim();
  const pass  = document.getElementById('l-pass').value;
  const user  = AcademiQDB.authenticate(email, pass);
  if (!user) { showToast('❌', 'Invalid credentials — try a demo account.'); return; }
  currentUser = user;
  initPortal();
}

function logout() {
  currentUser = null; chatHistory = [];
  document.getElementById('portal').style.display = 'none';
  document.getElementById('login-screen').style.display = 'flex';
  showToast('👋', 'Signed out successfully.');
}

/* ══════════════════════════════════════════════════════════
   PORTAL INIT
══════════════════════════════════════════════════════════ */
function initPortal() {
  document.getElementById('login-screen').style.display = 'none';
  document.getElementById('portal').style.display = 'flex';

  const av = document.getElementById('ua');
  av.textContent = currentUser.initials;
  av.className = 'ua ' + currentUser.role;
  document.getElementById('u-name').textContent = currentUser.name;
  document.getElementById('u-role').textContent =
    currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1) + ' · ' + currentUser.dept;

  buildNav();
  buildSidebar();
  showPage('dashboard');
}

function buildNav() {
  document.getElementById('top-nav').innerHTML = NAV_MAP[currentUser.role].map(n =>
    `<button class="tnav" id="tn-${n.id}" onclick="showPage('${n.id}')">
       <span class="tnav-ico">${n.ico}</span>${n.label}
     </button>`).join('');
}

function buildSidebar() {
  const nav = NAV_MAP[currentUser.role];
  const stats = AcademiQDB.getUserStats();
  const counts = {
    users: stats.total, courses: AcademiQDB.getCourseStats().total,
    assignments: AcademiQDB.getAssignmentStats().total,
    downloads: AcademiQDB.getResources().length,
    students: stats.students,
    submissions: AcademiQDB.getSubmissionStats().total,
  };
  document.getElementById('sidebar').innerHTML = `
    <div class="s-sec">Navigation</div>
    ${nav.map(n => `
      <button class="s-btn" id="sb-${n.id}" onclick="showPage('${n.id}')">
        <div class="s-ico">${n.ico}</div><span>${n.label}</span>
        ${counts[n.id] ? `<span class="s-cnt">${counts[n.id]}</span>` : ''}
      </button>`).join('')}
    <div class="s-div"></div>
    <div class="s-sec">My Account</div>
    <div class="sidebar-user">
      <div class="su-name">${currentUser.name}</div>
      <div class="su-email">${currentUser.email}</div>
      ${currentUser.studentId ? `<div class="su-since">${currentUser.studentId}</div>` : ''}
      <div class="su-since">Since ${currentUser.joined}</div>
    </div>`;
}

function showPage(page) {
  currentPage = page;
  document.querySelectorAll('.tnav,.s-btn').forEach(b => {
    b.classList.toggle('active', b.id === 'tn-' + page);
    b.classList.toggle('on',     b.id === 'sb-' + page);
  });
  const mc = document.getElementById('main-content');
  mc.style.cssText = 'flex:1;overflow-y:auto;padding:28px 30px;display:flex;flex-direction:column;gap:22px;background:var(--bg);';
  const pages = {
    dashboard:renderDashboard, users:renderUsers, courses:renderCourses,
    assignments:renderAssignments, submissions:renderSubmissions,
    database:renderDatabase, downloads:renderDownloads,
    grades:renderGrades, students:renderStudents, ai:renderAI,
  };
  if (pages[page]) pages[page]();
}

/* ══════════════════════════════════════════════════════════
   DASHBOARD
══════════════════════════════════════════════════════════ */
function renderDashboard() {
  const mc = document.getElementById('main-content');
  if      (currentUser.role === 'admin')   mc.innerHTML = adminDash();
  else if (currentUser.role === 'faculty') mc.innerHTML = facultyDash();
  else                                     mc.innerHTML = studentDash();
}

function adminDash() {
  const us = AcademiQDB.getUserStats();
  const cs = AcademiQDB.getCourseStats();
  const as = AcademiQDB.getAssignmentStats();
  const ss = AcademiQDB.getSubmissionStats();
  const anns  = AcademiQDB.getAnnouncements();
  const users = AcademiQDB.getUsers();
  return `
  <div class="page-hdr">
    <div><div class="ph-title">Admin Dashboard</div>
    <div class="ph-sub">${new Date().toLocaleDateString('en-US',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="showPage('database')">🗄️ Database</button>
      <button class="btn btn-primary btn-sm" onclick="openModal('add-user')">+ Add User</button>
    </div>
  </div>
  <div class="welcome-banner">
    <div class="wb-stripe"></div><div class="wb-ico">🛡️</div>
    <div><div class="wb-t">Welcome back, ${currentUser.name}!</div>
    <div class="wb-d">Full admin access active. ${cs.active} courses running · ${us.students} students · ${us.faculty} faculty · ${ss.pending} submissions pending review.</div></div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-ico">👥</div><div class="stat-label">Total Users</div><div class="stat-val">${us.total}</div><div class="stat-note" style="color:var(--green)">↑ 2 this month</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-ico">📖</div><div class="stat-label">Active Courses</div><div class="stat-val">${cs.active}</div><div class="stat-note">${cs.upcoming} upcoming</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-ico">📝</div><div class="stat-label">Assignments</div><div class="stat-val">${as.total}</div><div class="stat-note">${as.open} open</div></div>
    <div class="stat-card" style="--c:#c0392b"><div class="stat-ico">📬</div><div class="stat-label">Pending Reviews</div><div class="stat-val">${ss.pending}</div><div class="stat-note" style="color:var(--red)">Needs grading</div></div>
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-hdr"><div class="card-title">Recent Users</div><div class="card-link" onclick="showPage('users')">View All →</div></div>
      <div class="tbl-wrap"><table><thead><tr><th>Name</th><th>Role</th><th>Department</th><th>Status</th></tr></thead><tbody>
        ${users.slice(0,6).map(u=>`<tr>
          <td><div style="display:flex;align-items:center;gap:9px;"><div class="av-circle" style="background:${u.color}">${u.initials}</div><span style="font-weight:600">${u.name}</span></div></td>
          <td><span class="badge ${roleBadge(u.role)}">${u.role}</span></td>
          <td class="td-dim">${u.dept}</td>
          <td><span class="badge b-green">${u.status}</span></td>
        </tr>`).join('')}
      </tbody></table></div>
    </div>
    <div class="card">
      <div class="card-hdr"><div class="card-title">Announcements</div><div class="card-link" onclick="openModal('add-announce')">+ Post</div></div>
      ${anns.map(a=>`
        <div class="ann-item">
          <div class="ann-dot ${a.priority==='high'?'ann-high':'ann-norm'}"></div>
          <div><div class="ann-title">${a.title}</div><div class="ann-meta">${a.date} · ${a.author}</div></div>
          <button class="btn btn-danger btn-sm" style="margin-left:auto;flex-shrink:0" onclick="deleteAnnounce(${a.id})">✕</button>
        </div>`).join('')}
    </div>
  </div>`;
}

function facultyDash() {
  const myCourses = AcademiQDB.getCourses({ facId: currentUser.id });
  const myAssignments = AcademiQDB.getAssignments({ facId: currentUser.id });
  const ss = AcademiQDB.getSubmissionStats();
  const totalStudents = myCourses.reduce((s,c)=>s+c.enrolled,0);
  return `
  <div class="page-hdr">
    <div><div class="ph-title">Faculty Dashboard</div><div class="ph-sub">Fall 2024 — Teaching Overview</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="showPage('downloads')">📥 Resources</button>
      <button class="btn btn-primary btn-sm" onclick="openModal('add-assignment')">+ Assignment</button>
    </div>
  </div>
  <div class="welcome-banner">
    <div class="wb-stripe"></div><div class="wb-ico">👨‍🏫</div>
    <div><div class="wb-t">Good day, ${currentUser.name}!</div>
    <div class="wb-d">${myCourses.length} active courses · ${totalStudents} enrolled students · ${ss.pending} submissions awaiting grading.</div></div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-ico">📖</div><div class="stat-label">My Courses</div><div class="stat-val">${myCourses.length}</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-ico">🎓</div><div class="stat-label">Students</div><div class="stat-val">${totalStudents}</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-ico">📝</div><div class="stat-label">Assignments</div><div class="stat-val">${myAssignments.length}</div></div>
    <div class="stat-card" style="--c:#c0392b"><div class="stat-ico">📬</div><div class="stat-label">Pending Review</div><div class="stat-val">${ss.pending}</div><div class="stat-note" style="color:var(--red)">Needs attention</div></div>
  </div>
  <div class="card">
    <div class="card-hdr"><div class="card-title">My Courses</div><div class="card-link" onclick="showPage('courses')">All Courses →</div></div>
    <div class="grid-2">
      ${myCourses.map(c=>`
        <div class="course-card">
          <div class="cc-head">
            <div><div class="cc-name">${c.name}</div><div class="cc-code">${c.id}</div></div>
            <span class="badge ${c.status==='active'?'b-green':'b-blue'}">${c.status}</span>
          </div>
          <div class="cc-meta">
            <span>👥 ${c.enrolled}/${c.capacity}</span>
            <span>📚 ${c.credits} cr</span>
            <span>🏫 ${c.room}</span>
          </div>
          <div class="prog-bar"><div class="prog-fill" style="width:${pct(c.enrolled,c.capacity)}%;background:${c.enrolled/c.capacity>.9?'var(--red)':'var(--accent)'}"></div></div>
          <div style="font-size:11px;color:var(--ink4);margin-top:4px;">${pct(c.enrolled,c.capacity)}% full · ${c.schedule}</div>
        </div>`).join('')}
    </div>
  </div>`;
}

function studentDash() {
  const myGrades = AcademiQDB.getGrades({ studentId: currentUser.id });
  const cgpa = AcademiQDB.calcCGPA(currentUser.id);
  const mySubs = AcademiQDB.getSubmissions({ studentId: currentUser.id });
  const openAssignments = AcademiQDB.getAssignments({ status:'open' }).slice(0,4);
  const totalCredits = myGrades.reduce((s,g)=>{
    const c = AcademiQDB.getCourseById(g.courseId);
    return s + (c?.credits||3);
  }, 0);
  return `
  <div class="page-hdr">
    <div><div class="ph-title">Student Dashboard</div>
    <div class="ph-sub">Fall 2024 · ${currentUser.name} · ${currentUser.studentId||''}</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="showPage('downloads')">📥 Downloads</button>
      <button class="btn btn-accent btn-sm" onclick="showPage('ai')">✦ Ask AI</button>
    </div>
  </div>
  <div class="welcome-banner">
    <div class="wb-stripe"></div><div class="wb-ico">🎓</div>
    <div><div class="wb-t">Welcome, ${currentUser.name.split(' ')[0]}!</div>
    <div class="wb-d">${myGrades.length} courses this semester · CGPA: <strong style="color:var(--accent)">${cgpa}</strong> · ${mySubs.length} submissions made · Finals in 3 weeks!</div></div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-ico">📖</div><div class="stat-label">Courses</div><div class="stat-val">${myGrades.length}</div></div>
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-ico">⭐</div><div class="stat-label">CGPA</div><div class="stat-val">${cgpa}</div><div class="stat-note" style="color:var(--green)">↑ from last sem</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-ico">📚</div><div class="stat-label">Credits</div><div class="stat-val">${totalCredits}</div></div>
    <div class="stat-card" style="--c:#6a3db8"><div class="stat-ico">📬</div><div class="stat-label">Submitted</div><div class="stat-val">${mySubs.length}</div></div>
  </div>
  <div class="grid-2">
    <div class="card">
      <div class="card-hdr"><div class="card-title">Current Grades</div><div class="card-link" onclick="showPage('grades')">Full Transcript →</div></div>
      ${myGrades.map(g=>`
        <div style="margin-bottom:16px">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:7px">
            <div><div style="font-size:13.5px;font-weight:600">${g.courseName}</div>
            <div style="font-size:11.5px;color:var(--ink4)">${g.courseId}</div></div>
            <div style="text-align:right">
              <div style="font-family:var(--ff-serif);font-size:22px;font-weight:700;color:${gpaColor(g.gpaPoints)}">${g.grade}</div>
              <div style="font-size:11px;color:var(--ink4)">${g.score}%</div>
            </div>
          </div>
          <div class="prog-bar"><div class="prog-fill" style="width:${g.progress}%;background:${gpaColor(g.gpaPoints)}"></div></div>
        </div>`).join('')}
    </div>
    <div class="card">
      <div class="card-hdr"><div class="card-title">Upcoming Deadlines</div><div class="card-link" onclick="showPage('assignments')">All →</div></div>
      ${openAssignments.map(a=>`
        <div style="display:flex;align-items:center;gap:13px;padding:11px 0;border-bottom:1px solid var(--border)">
          <div style="width:36px;height:36px;border-radius:9px;background:var(--bg2);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0">📝</div>
          <div style="flex:1;min-width:0">
            <div style="font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.title}</div>
            <div style="font-size:11.5px;color:var(--ink4)">${a.courseId} · Due ${a.dueDate}</div>
          </div>
          <span class="badge ${a.weight>=30?'b-red':'b-amber'}">${a.weight}%</span>
        </div>`).join('')}
    </div>
  </div>`;
}

/* ══════════════════════════════════════════════════════════
   USERS
══════════════════════════════════════════════════════════ */
function renderUsers() {
  const mc = document.getElementById('main-content');
  const us = AcademiQDB.getUserStats();
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">User Management</div><div class="ph-sub">${us.total} registered accounts</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="doExport('users')">📤 Export CSV</button>
      <button class="btn btn-primary btn-sm" onclick="openModal('add-user')">+ Add User</button>
    </div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#c0392b"><div class="stat-label">Admins</div><div class="stat-val">${us.admins}</div></div>
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-label">Faculty</div><div class="stat-val">${us.faculty}</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-label">Students</div><div class="stat-val">${us.students}</div></div>
    <div class="stat-card" style="--c:#0e8a7a"><div class="stat-label">Active</div><div class="stat-val">${us.active}</div></div>
  </div>
  <div class="card">
    <div class="card-hdr">
      <div class="card-title">All Users</div>
      <div style="display:flex;gap:8px">
        <input type="text" placeholder="🔍  Search…" id="user-search" oninput="refreshUserTable()" style="${inputStyle(200)}"/>
        <select id="user-role-filter" onchange="refreshUserTable()" style="${selectStyle()}">
          <option value="">All Roles</option><option>admin</option><option>faculty</option><option>student</option>
        </select>
      </div>
    </div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Phone</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
      <tbody id="users-tbody">${renderUserRows(AcademiQDB.getUsers())}</tbody>
    </table></div>
  </div>`;
}

function refreshUserTable() {
  const search = document.getElementById('user-search')?.value || '';
  const role   = document.getElementById('user-role-filter')?.value || '';
  const data = AcademiQDB.getUsers({ search, role: role||undefined });
  const tb = document.getElementById('users-tbody');
  if (tb) tb.innerHTML = renderUserRows(data);
}

function renderUserRows(users) {
  return users.map(u => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:9px"><div class="av-circle" style="background:${u.color}">${u.initials}</div><span style="font-weight:600">${u.name}</span></div></td>
      <td class="td-mono">${u.email}</td>
      <td><span class="badge ${roleBadge(u.role)}">${u.role}</span></td>
      <td class="td-dim">${u.dept}</td>
      <td class="td-mono">${u.phone||'—'}</td>
      <td class="td-dim">${u.joined}</td>
      <td><span class="badge b-green">${u.status}</span></td>
      <td><div style="display:flex;gap:5px">
        <button class="btn btn-ghost btn-sm" onclick="openModal('edit-user',${u.id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="confirmDeleteUser(${u.id})">Del</button>
      </div></td>
    </tr>`).join('');
}

function confirmDeleteUser(id) {
  const u = AcademiQDB.getUserById(id);
  if (!u) return;
  if (u.id === currentUser.id) { showToast('⚠️','You cannot delete your own account.'); return; }
  openConfirm(`Delete <strong>${u.name}</strong>? This cannot be undone.`, () => {
    AcademiQDB.deleteUser(id);
    renderUsers();
    showToast('🗑️','User deleted.');
  });
}

/* ══════════════════════════════════════════════════════════
   COURSES
══════════════════════════════════════════════════════════ */
function renderCourses() {
  const mc = document.getElementById('main-content');
  const courses = currentUser.role === 'faculty'
    ? AcademiQDB.getCourses({ facId: currentUser.id })
    : AcademiQDB.getCourses();
  const cs = AcademiQDB.getCourseStats();
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">${currentUser.role==='faculty'?'My Courses':'Course Management'}</div><div class="ph-sub">${courses.length} courses</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="doExport('courses')">📤 Export</button>
      ${currentUser.role==='admin'?`<button class="btn btn-primary btn-sm" onclick="openModal('add-course')">+ Add Course</button>`:''}
    </div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-label">Total</div><div class="stat-val">${cs.total}</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-label">Active</div><div class="stat-val">${cs.active}</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-label">Upcoming</div><div class="stat-val">${cs.upcoming}</div></div>
    <div class="stat-card" style="--c:#6a3db8"><div class="stat-label">Total Enrolled</div><div class="stat-val">${cs.totalEnrolled}</div></div>
  </div>
  <div class="tbl-wrap"><table>
    <thead><tr><th>ID</th><th>Course Name</th><th>Faculty</th><th>Dept</th><th>Enrolled</th><th>Credits</th><th>Room</th><th>Schedule</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${courses.map(c=>`<tr>
      <td><span class="badge b-dim td-mono">${c.id}</span></td>
      <td style="font-weight:600">${c.name}</td>
      <td class="td-dim">${c.faculty}</td>
      <td class="td-dim">${c.dept}</td>
      <td><span style="font-weight:600">${c.enrolled}</span><span class="td-dim">/${c.capacity}</span>
        <div class="prog-bar" style="margin-top:4px;width:80px"><div class="prog-fill" style="width:${pct(c.enrolled,c.capacity)}%;background:${c.enrolled/c.capacity>.9?'var(--red)':'var(--accent)'}"></div></div>
      </td>
      <td>${c.credits}</td>
      <td class="td-dim">${c.room||'—'}</td>
      <td class="td-dim" style="font-size:12px">${c.schedule||'—'}</td>
      <td><span class="badge ${c.status==='active'?'b-green':'b-blue'}">${c.status}</span></td>
      <td><div style="display:flex;gap:5px">
        <button class="btn btn-ghost btn-sm" onclick="showToast('📖','Opening ${c.id}')">Open</button>
        ${currentUser.role!=='student'?`<button class="btn btn-ghost btn-sm" onclick="openModal('edit-course','${c.id}')">Edit</button>`:''}
      </div></td>
    </tr>`).join('')}
    </tbody>
  </table></div>`;
}

/* ══════════════════════════════════════════════════════════
   ASSIGNMENTS
══════════════════════════════════════════════════════════ */
function renderAssignments() {
  const mc = document.getElementById('main-content');
  const filter = currentUser.role==='faculty' ? { facId: currentUser.id } : {};
  const assignments = AcademiQDB.getAssignments(filter);
  const as = AcademiQDB.getAssignmentStats();
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Assignments</div><div class="ph-sub">${assignments.length} assignments · ${as.open} open</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="doExport('assignments')">📤 Export</button>
      ${currentUser.role!=='student'?`<button class="btn btn-primary btn-sm" onclick="openModal('add-assignment')">+ Create</button>`:''}
    </div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-label">Total</div><div class="stat-val">${assignments.length}</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-label">Open</div><div class="stat-val">${assignments.filter(a=>a.status==='open').length}</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-label">Closed</div><div class="stat-val">${assignments.filter(a=>a.status==='closed').length}</div></div>
    <div class="stat-card" style="--c:#6a3db8"><div class="stat-label">Avg Score</div><div class="stat-val">${as.avgScore}%</div></div>
  </div>
  <div class="grid-2">
    ${assignments.map(a=>`
      <div class="card">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:12px">
          <div>
            <div style="font-size:15px;font-weight:700;letter-spacing:-.02em;margin-bottom:6px">${a.title}</div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <span class="badge b-dim td-mono">${a.courseId}</span>
              <span class="badge b-purple">${a.type}</span>
              <span class="badge ${a.status==='open'?'b-green':'b-dim'}">${a.status}</span>
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;margin-left:12px">
            <div style="font-family:var(--ff-serif);font-size:22px;font-weight:700;color:${a.weight>=30?'var(--red)':'var(--amber)'}">${a.weight}%</div>
            <div style="font-size:10px;color:var(--ink4)">weight</div>
          </div>
        </div>
        <div style="font-size:12.5px;color:var(--ink3);margin-bottom:12px;line-height:1.55">${a.description}</div>
        <div class="info-row"><span class="ir-label">📅 Due</span><span class="ir-val">${a.dueDate}</span></div>
        <div class="info-row"><span class="ir-label">📬 Submissions</span><span class="ir-val" style="color:${a.submitted===a.total?'var(--green)':'var(--amber)'}">${a.submitted}/${a.total}</span></div>
        ${a.avgScore?`<div class="info-row"><span class="ir-label">📊 Avg Score</span><span class="ir-val">${a.avgScore}%</span></div>`:''}
        <div style="margin-top:12px">
          <div class="prog-bar"><div class="prog-fill" style="width:${pct(a.submitted,a.total)}%;background:${a.submitted===a.total?'var(--green)':'var(--accent)'}"></div></div>
          <div style="font-size:11px;color:var(--ink4);margin-top:4px">${pct(a.submitted,a.total)}% submitted · ${a.graded} graded</div>
        </div>
        <div style="display:flex;gap:7px;margin-top:14px">
          ${currentUser.role!=='student'?`<button class="btn btn-ghost btn-sm" onclick="showPage('submissions')">Submissions</button>`:''}
          ${currentUser.role!=='student'&&a.status==='open'?`<button class="btn btn-danger btn-sm" onclick="closeAssignment(${a.id})">Close</button>`:''}
          <button class="btn btn-ghost btn-sm" onclick="doExport('assignments')">Export</button>
        </div>
      </div>`).join('')}
  </div>`;
}

function closeAssignment(id) {
  AcademiQDB.updateAssignment(id, { status:'closed' });
  renderAssignments();
  showToast('✅','Assignment closed.');
}

/* ══════════════════════════════════════════════════════════
   GRADES (student)
══════════════════════════════════════════════════════════ */
function renderGrades() {
  const mc = document.getElementById('main-content');
  const myGrades = AcademiQDB.getGrades({ studentId: currentUser.id });
  const cgpa = AcademiQDB.calcCGPA(currentUser.id);
  const totalCredits = myGrades.reduce((s,g)=>{
    const c = AcademiQDB.getCourseById(g.courseId);
    return s + (c?.credits||3);
  },0);
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Academic Transcript</div><div class="ph-sub">Fall 2024 · ${currentUser.name} · ${currentUser.studentId||''}</div></div>
    <div class="ph-actions"><button class="btn btn-primary" onclick="downloadTranscript()">⬇ Download Transcript</button></div>
  </div>
  <div class="grid-3">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-ico">⭐</div><div class="stat-label">CGPA</div><div class="stat-val">${cgpa}</div><div class="stat-note" style="color:var(--green)">↑ from last semester</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-ico">📚</div><div class="stat-label">Total Credits</div><div class="stat-val">${totalCredits}</div></div>
    <div class="stat-card" style="--c:#b87d1a"><div class="stat-ico">📖</div><div class="stat-label">Courses</div><div class="stat-val">${myGrades.length}</div></div>
  </div>
  <div class="card">
    <div class="card-hdr"><div class="card-title">Course Grades</div></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Course</th><th>Name</th><th>Credits</th><th>Score</th><th>Grade</th><th>GPA Pts</th><th>Attendance</th><th>Progress</th></tr></thead>
      <tbody>
        ${myGrades.map(g=>`<tr>
          <td><span class="badge b-dim td-mono">${g.courseId}</span></td>
          <td style="font-weight:600">${g.courseName}</td>
          <td>${AcademiQDB.getCourseById(g.courseId)?.credits||3}</td>
          <td style="font-weight:600">${g.score}%</td>
          <td><span style="font-family:var(--ff-serif);font-size:20px;font-weight:700;color:${gpaColor(g.gpaPoints)}">${g.grade}</span></td>
          <td style="font-weight:600">${g.gpaPoints.toFixed(1)}</td>
          <td>${g.attendance}%</td>
          <td style="width:130px"><div class="prog-bar"><div class="prog-fill" style="width:${g.progress}%;background:${gpaColor(g.gpaPoints)}"></div></div><div style="font-size:10px;color:var(--ink4);margin-top:2px">${g.progress}%</div></td>
        </tr>`).join('')}
        <tr style="background:var(--bg);font-weight:700">
          <td colspan="2">SEMESTER TOTAL</td>
          <td>${totalCredits}</td><td>—</td>
          <td><span style="font-family:var(--ff-serif);font-size:20px;font-weight:700;color:var(--accent)">${cgpa}</span></td>
          <td colspan="3" style="color:var(--ink4);font-size:12px">Cumulative GPA</td>
        </tr>
      </tbody>
    </table></div>
  </div>`;
}

function downloadTranscript() {
  const myGrades = AcademiQDB.getGrades({ studentId: currentUser.id });
  const cgpa = AcademiQDB.calcCGPA(currentUser.id);
  const totalCredits = myGrades.reduce((s,g)=>{
    const c=AcademiQDB.getCourseById(g.courseId); return s+(c?.credits||3);
  },0);
  const lines = [
    'ACADEMIQ PRO — OFFICIAL ACADEMIC TRANSCRIPT', '='.repeat(55), '',
    `Student     : ${currentUser.name}`,
    `ID          : ${currentUser.studentId||'N/A'}`,
    `Email       : ${currentUser.email}`,
    `Department  : ${currentUser.dept}`,
    `Year        : ${currentUser.year||'N/A'}`,
    `Semester    : Fall 2024`,
    '', '─'.repeat(55), 'COURSE GRADES', '─'.repeat(55), '',
  ];
  myGrades.forEach(g => {
    const cr = AcademiQDB.getCourseById(g.courseId)?.credits||3;
    lines.push(`${g.courseId.padEnd(10)} | ${g.courseName.padEnd(35)} | ${cr} cr | ${g.grade.padEnd(3)} | ${g.gpaPoints} | ${g.score}%`);
  });
  lines.push('', '─'.repeat(55), `CGPA: ${cgpa}  |  Total Credits: ${totalCredits}`, '', `Generated: ${new Date().toLocaleString()}`, 'AcademiQ Pro — Academic Management System');
  dlText(lines.join('\n'), `transcript_${currentUser.name.replace(/ /g,'_')}.txt`);
  showToast('✅','Transcript downloaded!');
}

/* ══════════════════════════════════════════════════════════
   STUDENTS (faculty view)
══════════════════════════════════════════════════════════ */
function renderStudents() {
  const mc = document.getElementById('main-content');
  const students = AcademiQDB.getUsers({ role:'student' });
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Student Directory</div><div class="ph-sub">${students.length} students</div></div>
    <div class="ph-actions"><button class="btn btn-ghost btn-sm" onclick="doExport('users')">📤 Export</button></div>
  </div>
  <div class="tbl-wrap"><table>
    <thead><tr><th>Student</th><th>ID</th><th>Email</th><th>Department</th><th>Year</th><th>GPA</th><th>Enrolled</th><th>CGPA</th></tr></thead>
    <tbody>${students.map(s=>`<tr>
      <td><div style="display:flex;align-items:center;gap:9px"><div class="av-circle" style="background:${s.color}">${s.initials}</div><span style="font-weight:600">${s.name}</span></div></td>
      <td class="td-mono">${s.studentId||'—'}</td>
      <td class="td-mono">${s.email}</td>
      <td class="td-dim">${s.dept}</td>
      <td><span class="badge b-dim">${s.year||'—'}</span></td>
      <td><span style="font-weight:700;color:${(s.gpa||0)>=3.7?'var(--green)':(s.gpa||0)>=3.0?'var(--accent)':'var(--amber)'}">${s.gpa||'—'}</span></td>
      <td class="td-dim">${s.joined}</td>
      <td style="font-weight:700;color:var(--accent)">${AcademiQDB.calcCGPA(s.id)}</td>
    </tr>`).join('')}
    </tbody>
  </table></div>`;
}

/* ══════════════════════════════════════════════════════════
   SUBMISSIONS (faculty / admin)
══════════════════════════════════════════════════════════ */
function renderSubmissions() {
  const mc = document.getElementById('main-content');
  const subs = AcademiQDB.getSubmissions();
  const ss = AcademiQDB.getSubmissionStats();
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Submissions</div><div class="ph-sub">${ss.total} total · ${ss.pending} pending</div></div>
    <div class="ph-actions"><button class="btn btn-ghost btn-sm" onclick="doExport('submissions')">📤 Export</button></div>
  </div>
  <div class="grid-4">
    <div class="stat-card" style="--c:#2b5ce6"><div class="stat-label">Total</div><div class="stat-val">${ss.total}</div></div>
    <div class="stat-card" style="--c:#c0392b"><div class="stat-label">Pending</div><div class="stat-val">${ss.pending}</div></div>
    <div class="stat-card" style="--c:#1a7a52"><div class="stat-label">Graded</div><div class="stat-val">${ss.graded}</div></div>
    <div class="stat-card" style="--c:#6a3db8"><div class="stat-label">Avg Score</div><div class="stat-val">${ss.avgScore}%</div></div>
  </div>
  <div class="card">
    <div class="card-hdr"><div class="card-title">All Submissions</div></div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Student</th><th>Assignment</th><th>Course</th><th>Submitted</th><th>Status</th><th>Score</th><th>Actions</th></tr></thead>
      <tbody id="subs-tbody">${renderSubRows(subs)}</tbody>
    </table></div>
  </div>`;
}

function renderSubRows(subs) {
  return subs.map(s => `
    <tr>
      <td><div style="display:flex;align-items:center;gap:8px"><div class="av-circle" style="background:${s.studentColor};width:28px;height:28px;font-size:10px">${s.studentInitials}</div><span style="font-weight:500">${s.studentName}</span></div></td>
      <td style="font-weight:500;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${s.assignmentTitle}</td>
      <td><span class="badge b-dim td-mono">${s.courseId}</span></td>
      <td class="td-mono">${s.submittedAt}</td>
      <td><span class="badge ${s.status==='graded'?'b-green':'b-amber'}">${s.status}</span></td>
      <td>${s.score!==null?`<span style="font-weight:700">${s.score}%</span>`:'<span class="td-dim">—</span>'}</td>
      <td>
        ${s.status==='pending'
          ? `<button class="btn btn-green btn-sm" onclick="openGradeModal(${s.id})">Grade</button>`
          : `<button class="btn btn-ghost btn-sm" onclick="openGradeModal(${s.id})">Edit Grade</button>`}
      </td>
    </tr>`).join('');
}

function openGradeModal(subId) {
  const sub = AcademiQDB.getSubmissions().find(s=>s.id===subId);
  if (!sub) return;
  document.getElementById('modal-root').innerHTML = `
  <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <div class="modal-hdr"><div class="modal-title">Grade Submission</div><button class="modal-close" onclick="closeModal()">✕</button></div>
      <div style="margin-bottom:18px">
        <div style="font-size:14px;font-weight:600;margin-bottom:4px">${sub.assignmentTitle}</div>
        <div style="font-size:12.5px;color:var(--ink4)">Student: ${sub.studentName}</div>
      </div>
      <div class="form-grid">
        <div class="form-field"><label class="form-label">Score (%)</label><input class="form-ctrl" type="number" id="g-score" min="0" max="100" value="${sub.score||''}" placeholder="85"/></div>
        <div class="form-field form-full"><label class="form-label">Feedback</label><textarea class="form-ctrl" id="g-feedback" rows="3" placeholder="Leave detailed feedback for the student…">${sub.feedback||''}</textarea></div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="submitGrade(${subId})">Save Grade</button>
      </div>
    </div>
  </div>`;
}

function submitGrade(subId) {
  const score    = parseInt(document.getElementById('g-score').value);
  const feedback = document.getElementById('g-feedback').value.trim();
  if (isNaN(score)||score<0||score>100) { showToast('❌','Enter a valid score 0–100.'); return; }
  AcademiQDB.gradeSubmission(subId, score, feedback);
  closeModal();
  renderSubmissions();
  showToast('✅','Submission graded!');
}

/* ══════════════════════════════════════════════════════════
   DATABASE EXPLORER
══════════════════════════════════════════════════════════ */
function renderDatabase() {
  const mc = document.getElementById('main-content');
  const tables = AcademiQDB.getTableMeta();
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Database Explorer</div><div class="ph-sub">Live relational data · AcademiQ System</div></div>
    <div class="ph-actions">
      <button class="btn btn-ghost btn-sm" onclick="doExport('all')">📤 Export All</button>
      <button class="btn btn-primary btn-sm" onclick="showToast('🔄','Database refreshed')">🔄 Refresh</button>
    </div>
  </div>
  <div class="grid-4">
    ${tables.map(t=>`
      <div class="stat-card" style="--c:${t.color};cursor:pointer" onclick="dbView('${t.name}')">
        <div class="stat-ico">${t.icon}</div>
        <div class="stat-label" style="font-family:var(--ff-mono)">${t.name}</div>
        <div class="stat-val">${t.count}</div>
        <div class="stat-note">rows · click to explore</div>
      </div>`).join('')}
  </div>
  <div class="card" id="db-viewer">
    <div class="empty-state"><div class="empty-ico">🗄️</div><div class="empty-msg">Click a table card above to view its data</div></div>
  </div>`;
}

function dbView(tableName) {
  const raw = AcademiQDB.getRawTable(tableName);
  if (!raw || !raw.length) return;
  const keys = Object.keys(raw[0]);
  const badgeCols = ['role','status','type','priority'];
  const colorMap  = { admin:'b-red', faculty:'b-blue', student:'b-green', active:'b-green', upcoming:'b-blue', open:'b-green', closed:'b-dim', graded:'b-green', pending:'b-amber', high:'b-red', normal:'b-blue', Project:'b-purple', Lab:'b-teal' };

  document.getElementById('db-viewer').innerHTML = `
    <div class="card-hdr">
      <div>
        <div style="font-family:var(--ff-mono);font-size:13px;background:var(--bg);border:1px solid var(--border);border-radius:8px;padding:8px 14px;margin-bottom:8px;color:var(--ink3)">
          <span style="color:var(--accent);font-weight:600">SELECT</span> * <span style="color:var(--accent);font-weight:600">FROM</span> <span style="color:var(--purple);font-weight:600">${tableName}</span> — <span style="color:var(--green);font-weight:600">${raw.length}</span> rows returned
        </div>
      </div>
      <div style="display:flex;gap:7px">
        <button class="btn btn-ghost btn-sm" onclick="doExport('${tableName}')">📤 Export CSV</button>
        <button class="btn btn-primary btn-sm" onclick="openModal('add-user')">+ INSERT</button>
      </div>
    </div>
    <div class="tbl-wrap"><table>
      <thead><tr>${keys.map(k=>`<th style="font-family:var(--ff-mono)">${k}</th>`).join('')}<th>Act</th></tr></thead>
      <tbody>${raw.map(row=>`<tr>${keys.map(k=>{
        const v = row[k];
        if (v === null || v === undefined) return `<td class="td-dim" style="font-size:12px">NULL</td>`;
        if (badgeCols.includes(k)) return `<td><span class="badge ${colorMap[v]||'b-dim'}" style="font-size:10px">${v}</span></td>`;
        if (typeof v === 'number') return `<td style="font-weight:600;font-family:var(--ff-mono);font-size:12.5px">${v}</td>`;
        const s = String(v);
        return `<td style="font-size:12.5px;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${s}">${s.length>30?s.slice(0,30)+'…':s}</td>`;
      }).join('')}<td><button class="btn btn-danger btn-sm" onclick="showToast('🗑️','Demo only')">Del</button></td></tr>`).join('')}
      </tbody>
    </table></div>`;
}

/* ══════════════════════════════════════════════════════════
   DOWNLOADS
══════════════════════════════════════════════════════════ */
const CAT_ICO = { notes:'📒', textbook:'📘', assignment:'📝', research:'🔬', toolkit:'🛠️', guide:'📖', exam:'📋' };
const CAT_BG  = { notes:'rgba(192,57,43,.07)', textbook:'rgba(43,92,230,.07)', assignment:'rgba(26,122,82,.07)', research:'rgba(106,61,184,.07)', toolkit:'rgba(184,125,26,.07)', guide:'rgba(14,138,122,.07)', exam:'rgba(43,92,230,.07)' };

function renderDownloads() {
  const mc = document.getElementById('main-content');
  const resources = AcademiQDB.getResources();
  const cats = [...new Set(resources.map(r=>r.category))];
  mc.innerHTML = `
  <div class="page-hdr">
    <div><div class="ph-title">Resource Library</div><div class="ph-sub">${resources.length} files available</div></div>
    <div class="ph-actions">
      <select id="dl-cat" style="${selectStyle()}" onchange="refreshDownloads()">
        <option value="">All Categories</option>
        ${cats.map(c=>`<option value="${c}">${c.charAt(0).toUpperCase()+c.slice(1)}</option>`).join('')}
      </select>
      <input type="text" id="dl-q" placeholder="🔍  Search files…" style="${inputStyle(180)}" oninput="refreshDownloads()"/>
      ${currentUser.role!=='student'?`<button class="btn btn-primary btn-sm" onclick="openModal('upload-resource')">+ Upload</button>`:''}
    </div>
  </div>
  <div class="grid-4">
    ${cats.map(cat=>`
      <div class="stat-card" style="--c:${resources.find(r=>r.category===cat)?.color||'#2b5ce6'};cursor:pointer" onclick="document.getElementById('dl-cat').value='${cat}';refreshDownloads()">
        <div style="font-size:20px;margin-bottom:8px">${CAT_ICO[cat]||'📄'}</div>
        <div class="stat-label">${cat}</div>
        <div class="stat-val">${resources.filter(r=>r.category===cat).length}</div>
      </div>`).join('')}
  </div>
  <div class="card">
    <div class="card-hdr"><div class="card-title">Files</div><button class="btn btn-ghost btn-sm" onclick="downloadAllIndex()">⬇ Download Index</button></div>
    <div id="dl-list" style="display:flex;flex-direction:column;gap:8px">${resources.map(r=>dlCard(r)).join('')}</div>
  </div>`;
}

function refreshDownloads() {
  const cat    = document.getElementById('dl-cat')?.value || '';
  const search = document.getElementById('dl-q')?.value   || '';
  const data = AcademiQDB.getResources({ category:cat||undefined, search:search||undefined });
  const list = document.getElementById('dl-list');
  if (list) list.innerHTML = data.length ? data.map(r=>dlCard(r)).join('') : `<div class="empty-state"><div class="empty-ico">🔍</div><div class="empty-msg">No files match your search.</div></div>`;
}

function dlCard(r) {
  return `
    <div class="dl-card" onclick="downloadResource(${r.id})">
      <div class="dl-ico" style="background:${CAT_BG[r.category]||'rgba(43,92,230,.07)'}">${CAT_ICO[r.category]||'📄'}</div>
      <div style="flex:1;min-width:0">
        <div class="dl-name">${r.title}</div>
        <div class="dl-meta">${r.type} · ${r.size} · ${r.courseId} · by ${r.author}</div>
      </div>
      <div class="dl-act">⬇ Download</div>
    </div>`;
}

function downloadResource(id) {
  const r = AcademiQDB.getResources().find(x=>x.id===id);
  if (!r) return;
  const txt = `ACADEMIQ PRO — RESOURCE DOWNLOAD\n\nTitle:  ${r.title}\nType:   ${r.type}\nSize:   ${r.size}\nCourse: ${r.courseId}\nAuthor: ${r.author}\nDate:   ${r.date}\n\nDownloaded by: ${currentUser.name}\nAt: ${new Date().toLocaleString()}\n\n[Demo file — in production the actual asset is served from file storage.]`;
  dlText(txt, r.title.replace(/[^a-z0-9]/gi,'_').toLowerCase().slice(0,40)+'.txt');
  showToast('⬇️', `Downloading: ${r.title.slice(0,35)}…`);
}

function downloadAllIndex() {
  const resources = AcademiQDB.getResources();
  const lines = ['ACADEMIQ PRO — RESOURCE INDEX', '='.repeat(55), `Generated: ${new Date().toLocaleString()}`, `By: ${currentUser.name}`, ''];
  resources.forEach((r,i)=>lines.push(`${String(i+1).padStart(2,'0')}. [${r.type}] ${r.title}\n    Course: ${r.courseId} | Size: ${r.size} | By: ${r.author} | ${r.date}\n`));
  dlText(lines.join('\n'), 'resource_index.txt');
  showToast('✅','Resource index downloaded!');
}

/* ══════════════════════════════════════════════════════════
   AI ASSISTANT
══════════════════════════════════════════════════════════ */
const AI_BANK = {
  citation:  [`<h3>Citation Formats</h3><p><strong>APA 7th — Journal:</strong></p><p><code>Author, A. (Year). Title. <em>Journal, Vol</em>(Issue), pp. https://doi.org/…</code></p><p><strong>APA 7th — Book:</strong></p><p><code>Author, A. (Year). <em>Book Title</em>. Publisher.</code></p><p><strong>MLA 9th:</strong></p><p><code>Last, First. "Article." <em>Journal</em> vol. X, no. Y, Year, pp. Z–Z.</code></p><p>Paste your source details and I'll format it for you!</p>`],
  stats:     [`<h3>Statistics Demystified</h3><ul><li><strong>p-value:</strong> Probability of your result given the null hypothesis is true. p &lt; 0.05 is conventional significance — but always consider effect size too.</li><li><strong>Effect size (Cohen's d):</strong> Small ≥ 0.2, Medium ≥ 0.5, Large ≥ 0.8. Measures practical significance, not just statistical.</li><li><strong>95% Confidence Interval:</strong> If repeated 100× times, ~95 of those intervals would contain the true parameter.</li><li><strong>Type I / II error:</strong> False positive (α, typically 0.05) vs. False negative (β, power = 1−β).</li></ul>`],
  research:  [`<h3>Research Strategy</h3><ul><li><strong>Databases:</strong> PubMed (medical) · JSTOR (humanities) · Scopus / Web of Science (sciences) · Google Scholar (broad).</li><li><strong>Boolean operators:</strong> <code>"machine learning" AND "healthcare" NOT "robotics"</code></li><li><strong>Source quality (CRAAP):</strong> Currency · Relevance · Authority · Accuracy · Purpose.</li><li><strong>Literature review:</strong> Start broad → funnel to your gap → document themes → identify contradictions.</li></ul><p>Share your topic and I'll suggest specific databases and search strings.</p>`],
  writing:   [`<h3>Academic Writing Blueprint</h3><ul><li><strong>Abstract:</strong> Objectives · Methods · Key findings · Implications (150–250 words)</li><li><strong>Introduction:</strong> Hook → Background → Research gap → Thesis</li><li><strong>Body (PEEL):</strong> Point → Evidence → Explanation → Link to thesis</li><li><strong>Conclusion:</strong> Restate thesis → Summarise → Broader implications → Future work</li></ul><p><strong>Watch out for:</strong> passive voice overuse · vague language · unsupported claims · tense inconsistency.</p>`],
  general:   [`<h3>AcademiQ AI Assistant</h3><p>I can help with:</p><ul><li>📚 <strong>Research</strong> — databases, literature reviews, methodology</li><li>✍️ <strong>Writing</strong> — essays, theses, reports, proofreading</li><li>📊 <strong>Statistics</strong> — analysis, interpretation, visualisation advice</li><li>📖 <strong>Citations</strong> — APA, MLA, Chicago, Harvard formatting</li><li>🧠 <strong>Concepts</strong> — any academic topic explained clearly</li><li>🎯 <strong>Study strategies</strong> — exam prep, time management, memory techniques</li></ul><p>What are you working on today?</p>`],
};

function renderAI() {
  const mc = document.getElementById('main-content');
  mc.style.cssText = 'flex:1;overflow:hidden;display:flex;flex-direction:column;padding:0;gap:0;background:var(--bg)';
  mc.innerHTML = `
  <div class="chat-topbar">
    <div><div class="chat-title">✦ AI Academic Assistant</div>
    <div class="chat-sub">Contextual AI · Personalised for ${currentUser.name}</div></div>
    <div style="display:flex;gap:8px">
      <button class="btn btn-ghost btn-sm" onclick="chatHistory=[];renderAI()">Clear</button>
      <button class="btn btn-primary btn-sm" onclick="exportChat()">⬇ Export</button>
    </div>
  </div>
  <div class="chat-scroll" id="cs">
    ${chatHistory.length === 0 ? `
    <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;padding:40px 24px;text-align:center;gap:20px;animation:fadeUp .5s ease both">
      <div style="width:60px;height:60px;border-radius:16px;background:var(--ink);display:flex;align-items:center;justify-content:center;font-size:26px;color:var(--white);box-shadow:var(--shadow-lg)">✦</div>
      <div>
        <div style="font-family:var(--ff-serif);font-size:28px;font-weight:700;color:var(--ink);letter-spacing:-.03em;margin-bottom:8px">How can I help you?</div>
        <div style="font-size:14px;color:var(--ink3);max-width:420px;line-height:1.65">Ask anything — research, writing, citations, statistics, or any academic concept.</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;max-width:540px;width:100%">
        ${[
          {ico:'🔍',t:'Research Methods',q:'Explain qualitative vs quantitative research methods and when to use each'},
          {ico:'✍️',t:'Thesis Writing',q:'Help me write a strong thesis statement about the impact of AI on employment'},
          {ico:'📖',t:'APA Citation',q:'How do I correctly cite a journal article in APA 7th edition?'},
          {ico:'📊',t:'Statistics',q:'Explain p-values and statistical significance with a concrete real-world example'},
        ].map(s=>`
          <div onclick="aiSend(${JSON.stringify(s.q)})" style="background:var(--white);border:1.5px solid var(--border);border-radius:12px;padding:16px;cursor:pointer;text-align:left;transition:all .15s" onmouseover="this.style.borderColor='var(--accent)';this.style.background='var(--accent-bg)'" onmouseout="this.style.borderColor='var(--border)';this.style.background='var(--white)'">
            <div style="font-size:20px;margin-bottom:8px">${s.ico}</div>
            <div style="font-size:13px;font-weight:700;margin-bottom:3px">${s.t}</div>
            <div style="font-size:12px;color:var(--ink3);line-height:1.4">${s.q.slice(0,52)}…</div>
          </div>`).join('')}
      </div>
    </div>` : chatHistory.map(renderChatMsg).join('')}
  </div>
  <div class="chat-inp-area">
    <div class="chat-inp-row">
      <textarea id="ct" class="chat-ta" rows="1" placeholder="Ask me anything academic…" onkeydown="chatKey(event)" oninput="chatResize(this)"></textarea>
      <button class="send-btn" id="csend" onclick="chatSend()">➤</button>
    </div>
    <div style="font-size:11.5px;color:var(--ink4);margin-top:7px;text-align:center">AI guidance is educational — always verify with authoritative sources.</div>
  </div>`;
}

function renderChatMsg(m) {
  return `<div class="msg ${m.r}" style="max-width:76%;${m.r==='u'?'align-self:flex-end':'align-self:flex-start'}">
    <div class="msg-av ${m.r}">${m.r==='a'?'✦':'👤'}</div>
    <div class="bbl ${m.r}">${m.c}</div>
  </div>`;
}

function aiSend(q) {
  const ct = document.getElementById('ct');
  if (ct) { ct.value = q; chatResize(ct); }
  chatSend();
}

function chatResize(el) { el.style.height='auto'; el.style.height=Math.min(el.scrollHeight,120)+'px'; }
function chatKey(e) { if (e.key==='Enter'&&!e.shiftKey) { e.preventDefault(); chatSend(); } }

async function chatSend() {
  if (chatBusy) return;
  const ct  = document.getElementById('ct');
  const txt = ct?.value?.trim();
  if (!txt) return;
  ct.value = ''; chatResize(ct);
  chatBusy = true;
  document.getElementById('csend').disabled = true;

  chatHistory.push({ r:'u', c:`<p>${txt.replace(/</g,'&lt;').replace(/\n/g,'<br>')}</p>` });
  const cs = document.getElementById('cs');
  if (cs) {
    cs.innerHTML = chatHistory.map(renderChatMsg).join('');
    const typo = document.createElement('div');
    typo.className='msg a'; typo.id='typo';
    typo.style.cssText='align-self:flex-start;max-width:76%';
    typo.innerHTML=`<div class="msg-av a">✦</div><div class="bbl a"><div class="dots"><div class="dot"></div><div class="dot"></div><div class="dot"></div></div></div>`;
    cs.appendChild(typo); cs.scrollTop=cs.scrollHeight;
  }

  try {
    const res = await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:txt})});
    const data = await res.json();
    document.getElementById('typo')?.remove();
    chatHistory.push({ r:'a', c:`<p>${data.result||data.error||'No response.'}</p>` });
  } catch {
    await new Promise(r=>setTimeout(r,900+Math.random()*600));
    document.getElementById('typo')?.remove();
    const tl = txt.toLowerCase();
    const cat = ['cite','apa','mla','reference','bibliography'].some(k=>tl.includes(k)) ? 'citation'
      : ['p-value','statistic','regression','correlation','anova','hypothesis'].some(k=>tl.includes(k)) ? 'stats'
      : ['research','methodology','qualitative','quantitative','literature','database','boolean'].some(k=>tl.includes(k)) ? 'research'
      : ['write','essay','thesis','paragraph','abstract','introduction','conclusion'].some(k=>tl.includes(k)) ? 'writing'
      : 'general';
    chatHistory.push({ r:'a', c: AI_BANK[cat][0] });
  }

  chatBusy = false;
  document.getElementById('csend').disabled = false;
  const cs2 = document.getElementById('cs');
  if (cs2) { cs2.innerHTML = chatHistory.map(renderChatMsg).join(''); cs2.scrollTop=cs2.scrollHeight; }
}

function exportChat() {
  if (!chatHistory.length) { showToast('ℹ️','No conversation to export.'); return; }
  const lines = ['ACADEMIQ AI — CHAT EXPORT', '='.repeat(50), `User: ${currentUser.name}`, `Date: ${new Date().toLocaleString()}`, ''];
  chatHistory.forEach(m => {
    const who  = m.r==='u' ? currentUser.name : 'AcademiQ AI';
    const text = m.c.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
    lines.push(`\n[${who}]\n${text}`);
  });
  dlText(lines.join('\n'), `ai_chat_${Date.now()}.txt`);
  showToast('⬇️','Chat exported!');
}

/* ══════════════════════════════════════════════════════════
   MODALS
══════════════════════════════════════════════════════════ */
function openModal(type, id) {
  const titles = {
    'add-user':'Add New User', 'edit-user':'Edit User',
    'add-course':'Add Course', 'edit-course':'Edit Course',
    'add-assignment':'Create Assignment',
    'add-announce':'Post Announcement',
    'upload-resource':'Upload Resource',
  };
  let body = '';

  if (type === 'add-user' || type === 'edit-user') {
    const u = type === 'edit-user' ? AcademiQDB.getUserById(Number(id)) : {};
    body = `<div class="form-grid">
      <div class="form-field form-full"><label class="form-label">Full Name</label><input class="form-ctrl" type="text" id="m-name" placeholder="Dr. First Last" value="${u?.name||''}"/></div>
      <div class="form-field"><label class="form-label">Email</label><input class="form-ctrl" type="email" id="m-email" placeholder="name@academiq.edu" value="${u?.email||''}"/></div>
      <div class="form-field"><label class="form-label">Phone</label><input class="form-ctrl" type="text" id="m-phone" placeholder="+1-555-0100" value="${u?.phone||''}"/></div>
      <div class="form-field"><label class="form-label">Role</label>
        <select class="form-ctrl" id="m-role">
          <option ${u?.role==='student'?'selected':''}>student</option>
          <option ${u?.role==='faculty'?'selected':''}>faculty</option>
          <option ${u?.role==='admin'?'selected':''}>admin</option>
        </select>
      </div>
      <div class="form-field"><label class="form-label">Department</label><input class="form-ctrl" type="text" id="m-dept" placeholder="Computer Science" value="${u?.dept||''}"/></div>
      <div class="form-field"><label class="form-label">Password</label><input class="form-ctrl" type="password" id="m-pass" placeholder="••••••••"/></div>
    </div>`;
  } else if (type === 'add-course' || type === 'edit-course') {
    const c = type === 'edit-course' ? AcademiQDB.getCourseById(id) : {};
    const facList = AcademiQDB.getUsers({ role:'faculty' });
    body = `<div class="form-grid">
      <div class="form-field"><label class="form-label">Course ID</label><input class="form-ctrl" type="text" id="m-cid" placeholder="CS401" value="${c?.id||''}"/></div>
      <div class="form-field"><label class="form-label">Credits</label>
        <select class="form-ctrl" id="m-cred">
          ${[1,2,3,4].map(n=>`<option ${c?.credits===n?'selected':''}>${n}</option>`).join('')}
        </select>
      </div>
      <div class="form-field form-full"><label class="form-label">Course Name</label><input class="form-ctrl" type="text" id="m-cname" placeholder="Machine Learning Fundamentals" value="${c?.name||''}"/></div>
      <div class="form-field"><label class="form-label">Faculty</label>
        <select class="form-ctrl" id="m-cfac">
          ${facList.map(f=>`<option value="${f.id}" ${c?.facId===f.id?'selected':''}>${f.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-field"><label class="form-label">Department</label><input class="form-ctrl" type="text" id="m-cdept" placeholder="Computer Science" value="${c?.dept||''}"/></div>
      <div class="form-field"><label class="form-label">Room</label><input class="form-ctrl" type="text" id="m-croom" placeholder="TECH-301" value="${c?.room||''}"/></div>
      <div class="form-field"><label class="form-label">Capacity</label><input class="form-ctrl" type="number" id="m-ccap" placeholder="50" value="${c?.capacity||''}"/></div>
      <div class="form-field"><label class="form-label">Status</label>
        <select class="form-ctrl" id="m-cstatus">
          <option ${c?.status==='active'?'selected':''}>active</option>
          <option ${c?.status==='upcoming'?'selected':''}>upcoming</option>
        </select>
      </div>
      <div class="form-field form-full"><label class="form-label">Schedule</label><input class="form-ctrl" type="text" id="m-csched" placeholder="Mon/Wed 10:00–11:30" value="${c?.schedule||''}"/></div>
    </div>`;
  } else if (type === 'add-assignment') {
    const facCourses = currentUser.role==='admin'
      ? AcademiQDB.getCourses()
      : AcademiQDB.getCourses({ facId: currentUser.id });
    body = `<div class="form-grid">
      <div class="form-field form-full"><label class="form-label">Title</label><input class="form-ctrl" type="text" id="m-atitle" placeholder="Neural Network Implementation"/></div>
      <div class="form-field"><label class="form-label">Course</label>
        <select class="form-ctrl" id="m-acourse">
          ${facCourses.map(c=>`<option value="${c.id}">${c.id} — ${c.name}</option>`).join('')}
        </select>
      </div>
      <div class="form-field"><label class="form-label">Type</label>
        <select class="form-ctrl" id="m-atype">
          ${['Assignment','Project','Lab','Quiz','Exam','Research Paper'].map(t=>`<option>${t}</option>`).join('')}
        </select>
      </div>
      <div class="form-field"><label class="form-label">Due Date</label><input class="form-ctrl" type="date" id="m-adue"/></div>
      <div class="form-field"><label class="form-label">Weight (%)</label><input class="form-ctrl" type="number" id="m-awt" placeholder="20" min="1" max="100"/></div>
      <div class="form-field form-full"><label class="form-label">Description</label><textarea class="form-ctrl" id="m-adesc" rows="2" placeholder="Assignment details and objectives…"></textarea></div>
    </div>`;
  } else if (type === 'add-announce') {
    body = `<div class="form-grid">
      <div class="form-field form-full"><label class="form-label">Title</label><input class="form-ctrl" type="text" id="m-antitle" placeholder="Announcement title…"/></div>
      <div class="form-field"><label class="form-label">Priority</label>
        <select class="form-ctrl" id="m-anpri"><option value="normal">Normal</option><option value="high">High Priority</option></select>
      </div>
      <div class="form-field"><label class="form-label">Department</label>
        <select class="form-ctrl" id="m-andept">
          ${['All','Computer Science','Mathematics','Physics','Chemistry','Engineering'].map(d=>`<option>${d}</option>`).join('')}
        </select>
      </div>
      <div class="form-field form-full"><label class="form-label">Message</label><textarea class="form-ctrl" id="m-anbody" rows="3" placeholder="Announcement body text…"></textarea></div>
    </div>`;
  } else if (type === 'upload-resource') {
    body = `<div class="form-grid">
      <div class="form-field form-full"><label class="form-label">Resource Title</label><input class="form-ctrl" type="text" id="m-rtitle" placeholder="Lecture Notes — Weeks 1–6"/></div>
      <div class="form-field"><label class="form-label">File Type</label>
        <select class="form-ctrl" id="m-rtype">${['PDF','ZIP','DOCX','XLSX','PPTX'].map(t=>`<option>${t}</option>`).join('')}</select>
      </div>
      <div class="form-field"><label class="form-label">Category</label>
        <select class="form-ctrl" id="m-rcat">${['notes','textbook','assignment','research','toolkit','guide','exam'].map(c=>`<option>${c}</option>`).join('')}</select>
      </div>
      <div class="form-field"><label class="form-label">Course</label>
        <select class="form-ctrl" id="m-rcourse">
          <option value="General">General</option>
          ${AcademiQDB.getCourses().map(c=>`<option value="${c.id}">${c.id}</option>`).join('')}
        </select>
      </div>
      <div class="form-field form-full"><label class="form-label">File (demo — no actual upload)</label><input type="file" class="form-ctrl"/></div>
    </div>`;
  }

  document.getElementById('modal-root').innerHTML = `
  <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
    <div class="modal">
      <div class="modal-hdr">
        <div class="modal-title">${titles[type]||'Dialog'}</div>
        <button class="modal-close" onclick="closeModal()">✕</button>
      </div>
      ${body}
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="submitModal('${type}',${JSON.stringify(id)||'null'})">Save</button>
      </div>
    </div>
  </div>`;
}

function openConfirm(msg, onConfirm) {
  document.getElementById('modal-root').innerHTML = `
  <div class="modal-overlay" onclick="if(event.target===this)closeModal()">
    <div class="modal" style="max-width:400px">
      <div class="modal-hdr"><div class="modal-title">Confirm Action</div><button class="modal-close" onclick="closeModal()">✕</button></div>
      <div style="font-size:14px;color:var(--ink3);line-height:1.6">${msg}</div>
      <div class="modal-footer">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-danger" onclick="(${onConfirm.toString()})();closeModal()">Delete</button>
      </div>
    </div>
  </div>`;
}

function closeModal() { document.getElementById('modal-root').innerHTML = ''; }

function submitModal(type, id) {
  if (type === 'add-user' || type === 'edit-user') {
    const name  = document.getElementById('m-name').value.trim();
    const email = document.getElementById('m-email').value.trim();
    const role  = document.getElementById('m-role').value;
    const dept  = document.getElementById('m-dept').value.trim();
    const phone = document.getElementById('m-phone').value.trim();
    const pass  = document.getElementById('m-pass').value;
    if (!name || !email) { showToast('❌','Name and email are required.'); return; }
    if (type === 'add-user') {
      AcademiQDB.addUser({ name, email, pass: pass||'pass123', role, dept, phone });
    } else {
      const patch = { name, email, role, dept, phone };
      if (pass) patch.pass = pass;
      AcademiQDB.updateUser(Number(id), patch);
    }
    closeModal(); renderUsers(); showToast('✅', type==='add-user'?'User added!':'User updated!');

  } else if (type === 'add-course' || type === 'edit-course') {
    const cid   = document.getElementById('m-cid').value.trim();
    const name  = document.getElementById('m-cname').value.trim();
    if (!cid || !name) { showToast('❌','Course ID and name required.'); return; }
    const facId = parseInt(document.getElementById('m-cfac').value);
    const fac   = AcademiQDB.getUserById(facId);
    const data  = {
      id:cid, name, facId, faculty:fac?.name||'—',
      dept:document.getElementById('m-cdept').value,
      room:document.getElementById('m-croom').value,
      capacity:parseInt(document.getElementById('m-ccap').value)||50,
      credits:parseInt(document.getElementById('m-cred').value)||3,
      status:document.getElementById('m-cstatus').value,
      semester:'Fall 2024',
      schedule:document.getElementById('m-csched').value,
    };
    if (type === 'add-course') AcademiQDB.addCourse(data);
    else AcademiQDB.updateCourse(id, data);
    closeModal(); renderCourses(); showToast('✅','Course saved!');

  } else if (type === 'add-assignment') {
    const title = document.getElementById('m-atitle').value.trim();
    if (!title) { showToast('❌','Title required.'); return; }
    AcademiQDB.addAssignment({
      title, courseId:document.getElementById('m-acourse').value,
      dueDate:document.getElementById('m-adue').value||'TBD',
      weight:parseInt(document.getElementById('m-awt').value)||10,
      type:document.getElementById('m-atype').value,
      description:document.getElementById('m-adesc').value||'See course portal for full details.',
    });
    closeModal(); renderAssignments(); showToast('✅','Assignment created!');

  } else if (type === 'add-announce') {
    const title = document.getElementById('m-antitle').value.trim();
    if (!title) { showToast('❌','Title required.'); return; }
    AcademiQDB.addAnnouncement({
      title, body:document.getElementById('m-anbody').value,
      priority:document.getElementById('m-anpri').value,
      author:currentUser.name, dept:document.getElementById('m-andept').value,
    });
    closeModal(); renderDashboard(); showToast('✅','Announcement posted!');

  } else if (type === 'upload-resource') {
    const title = document.getElementById('m-rtitle').value.trim();
    if (!title) { showToast('❌','Title required.'); return; }
    AcademiQDB.addResource({
      title, type:document.getElementById('m-rtype').value,
      size:'—', courseId:document.getElementById('m-rcourse').value,
      author:currentUser.name, category:document.getElementById('m-rcat').value,
      color:'#2b5ce6',
    });
    closeModal(); renderDownloads(); showToast('✅','Resource uploaded!');
  }
}

function deleteAnnounce(id) {
  AcademiQDB.deleteAnnouncement(id);
  renderDashboard();
  showToast('🗑️','Announcement deleted.');
}

/* ══════════════════════════════════════════════════════════
   EXPORT
══════════════════════════════════════════════════════════ */
function doExport(table) {
  if (table === 'all') {
    ['users','courses','assignments','grades','submissions','resources'].forEach((t,i)=>setTimeout(()=>doExport(t),i*200));
    showToast('📤','Exporting all tables…'); return;
  }
  const csv = AcademiQDB.exportCSV(table);
  if (!csv) { showToast('⚠️',`No data in table "${table}".`); return; }
  dlText(csv, `${table}_export.csv`);
  showToast('📤',`${table}.csv downloaded!`);
}

function dlText(text, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type:'text/plain' }));
  a.download = filename; a.click();
  URL.revokeObjectURL(a.href);
}

/* ══════════════════════════════════════════════════════════
   TOAST
══════════════════════════════════════════════════════════ */
function showToast(ico, msg) {
  const tr = document.getElementById('toast-root');
  const t  = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `<div class="toast-ico">${ico}</div><div class="toast-msg">${msg}</div><div class="toast-bar"></div>`;
  tr.appendChild(t);
  setTimeout(()=>{ t.style.cssText='opacity:0;transform:translateX(20px);transition:all .3s'; setTimeout(()=>t.remove(),300); }, 3000);
}

/* ══════════════════════════════════════════════════════════
   HELPERS
══════════════════════════════════════════════════════════ */
const roleBadge = r => r==='admin'?'b-red':r==='faculty'?'b-blue':'b-green';
const gpaColor  = g => g>=3.7?'var(--green)':g>=3.0?'var(--accent)':'var(--amber)';
const pct       = (a,b) => b ? Math.round(a/b*100) : 0;
const inputStyle = w => `background:var(--bg);border:1.5px solid var(--border);border-radius:8px;padding:7px 12px;font-family:var(--ff);font-size:13px;color:var(--ink);outline:none;width:${w}px;transition:border-color .2s`;
const selectStyle = () => `background:var(--bg);border:1.5px solid var(--border);border-radius:8px;padding:7px 12px;font-family:var(--ff);font-size:13px;color:var(--ink);outline:none`;

/* ══════════════════════════════════════════════════════════
   INIT
══════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => selectRole('student'));