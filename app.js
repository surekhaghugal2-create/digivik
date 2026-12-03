(() => {
  'use strict';
  const KEY = 'digivik-v5-data', SESSION = 'digivik-v5-session'; // Retains V5-V8 local demo data
  const roles = ['Admin', 'Admin Manager', 'CEO Manager', 'Sales Manager', 'Sales Executive', 'Social Media Manager', 'POC', 'Content Strategist', 'Content Writer', 'Graphic Designer', 'Video Editor', 'Ads Manager'];
  const permissions = { Admin: ['Overview', 'Leads', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Ads Calendar', 'Tasks', 'Designer Workspace', 'Performance', 'Responsibility', 'Alerts', 'Employees', 'Workflow Settings'], 'Sales Manager': ['Overview', 'Leads', 'Clients', 'Tasks', 'Alerts'], 'Sales Executive': ['Overview', 'Leads', 'Tasks'], 'Social Media Manager': ['Overview', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Tasks', 'Responsibility', 'Alerts'], 'POC': ['Overview', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Tasks', 'Responsibility', 'Alerts', 'Performance'], 'Content Writer': ['Overview', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Tasks', 'Alerts', 'Performance'], 'Graphic Designer': ['Overview', 'Designer Workspace', 'Tasks', 'Performance'], 'Video Editor': ['Overview', 'Tasks'], 'Ads Manager': ['Overview', 'Ads Calendar', 'Alerts'] };
  const dashboardPages = ['Manager Dashboard', 'POC Dashboard', 'Content Strategy Dashboard', 'Sales Manager Dashboard', 'Ads Manager Dashboard', 'CEO Manager Dashboard', 'Admin Manager Dashboard', 'Graphic Designer Dashboard'];
  const dashboardRoles = { 'Manager Dashboard': ['Social Media Manager'], 'POC Dashboard': ['POC'], 'Content Strategy Dashboard': ['Content Strategist', 'Content Writer'], 'Sales Manager Dashboard': ['Sales Manager', 'Sales Executive'], 'Ads Manager Dashboard': ['Ads Manager'], 'CEO Manager Dashboard': ['CEO Manager'], 'Admin Manager Dashboard': ['Admin Manager', 'Admin'], 'Graphic Designer Dashboard': ['Graphic Designer', 'Video Editor'] };
  permissions['Admin Manager'] = ['Overview', 'Leads', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Ads Calendar', 'Tasks', 'Designer Workspace', 'Performance', 'Responsibility', 'Alerts', 'Employees', 'Workflow Settings'];
  permissions['CEO Manager'] = ['Overview', 'Leads', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Ads Calendar', 'Tasks', 'Designer Workspace', 'Performance', 'Responsibility', 'Alerts', 'Employees'];
  permissions['Content Strategist'] = ['Overview', 'Clients', 'Content Calendar', 'Caption & Scheduling', 'Calendar', 'Story Calendar', 'Tasks', 'Performance', 'Responsibility', 'Alerts'];
  for (const r of roles) { permissions[r] ||= []; for (const [p, allowed] of Object.entries(dashboardRoles)) { if (allowed.includes(r) || r === 'Admin') permissions[r].push(p) } }
  const productionStatuses = ['Not Received', 'Pending', 'In Progress', 'Changes Required', 'Done'];
  const isDoneTask = task => ['Done','Published','Approved','Completed'].includes(task.status);
  const statusClass = status => ({'Not Received':'status-new','Pending':'status-pending','In Progress':'status-progress','Changes Required':'status-changes','Done':'status-done'}[status] || 'status-pending');
  const reworkRounds = task => Array.isArray(task?.reworks) ? task.reworks : [];
  const activeRework = task => [...reworkRounds(task)].reverse().find(round => !round.completedAt);
  const elapsedMs = (from, to = new Date().toISOString()) => from && to ? Math.max(0, new Date(to) - new Date(from)) : 0;
  const formatDuration = milliseconds => {
    if (!Number.isFinite(milliseconds) || milliseconds < 60000) return '< 1 min';
    const minutes = Math.round(milliseconds / 60000), days = Math.floor(minutes / 1440), hours = Math.floor(minutes % 1440 / 60), mins = minutes % 60;
    return [days ? days + 'd' : '', hours ? hours + 'h' : '', mins || (!days && !hours) ? mins + 'm' : ''].filter(Boolean).join(' ');
  };
  const reworkTurnaround = round => elapsedMs(round?.requestedAt, round?.completedAt);
  const reworkWorkTime = round => elapsedMs(round?.startedAt || round?.requestedAt, round?.completedAt);
  const localTimestampDate = timestamp => timestamp ? new Date(timestamp).toLocaleDateString('en-CA', {timeZone: 'Asia/Kolkata'}) : '';
  const reworkSummary = task => {
    const rounds = reworkRounds(task), active = activeRework(task), latest = rounds.at(-1);
    if (!rounds.length) return 'No rework';
    if (active) return `Round ${rounds.length} active · ${formatDuration(elapsedMs(active.requestedAt))}`;
    return `${rounds.length} round${rounds.length === 1 ? '' : 's'} · last ${formatDuration(reworkTurnaround(latest))}`;
  };
  // Old V10 entries retain their existing status until changed by a team member.
  let calendarViewMode = 'month', contentCalendarView = 'table', contentImportMessage = '', storyImportMessage = '', captionImportMessage = '', reportDate = '';
  const canManageDesignerTask = task => !!me() && (isExecutive(me()) || me().role === 'Graphic Designer' && [task.designer,task.assignee].includes(logged) || canViewWorkItem(task));
  const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); const addDays = (d, n) => { let x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10) }; const uid = () => Math.random().toString(36).slice(2, 10); const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const seed = () => ({ employees: [{ id: 'admin', name: 'DIGIVIK Admin', email: 'admin@digivik.local', password: 'admin123', role: 'Admin', active: true }, { id: 'mgr', name: 'Agency Manager', email: 'manager@digivik.local', password: 'manager123', role: 'Social Media Manager', active: true }, { id: 'sales', name: 'Sales Manager', email: 'sales@digivik.local', password: 'sales123', role: 'Sales Manager', active: true }, { id: 'poc', name: 'Content POC', email: 'poc@digivik.local', password: 'poc123', role: 'POC', active: true }, { id: 'writer', name: 'Content Writer', email: 'writer@digivik.local', password: 'writer123', role: 'Content Writer', active: true }, { id: 'designer', name: 'Graphic Designer', email: 'design@digivik.local', password: 'design123', role: 'Graphic Designer', active: true }, { id: 'ads', name: 'Ads Manager', email: 'ads@digivik.local', password: 'ads123', role: 'Ads Manager', active: true }, { id: 'ceo', name: 'CEO Manager', email: 'ceo@digivik.local', password: 'ceo123', role: 'CEO Manager', active: true }, { id: 'adminmgr', name: 'Admin Manager', email: 'adminmanager@digivik.local', password: 'adminmanager123', role: 'Admin Manager', active: true }, { id: 'strategy', name: 'Content Strategist', email: 'strategy@digivik.local', password: 'strategy123', role: 'Content Strategist', active: true }], clients: [{ id: 'c1', name: 'Barrels The Craft House', manager: 'mgr', poc: 'poc', writer: 'writer', designer: 'designer', ads: 'ads', active: true }, { id: 'c2', name: 'BIM Mantra', manager: 'mgr', poc: 'poc', writer: 'writer', designer: 'designer', ads: 'ads', active: true }], leads: [{ id: 'l1', name: 'New Restaurant Enquiry', company: 'Sample Restaurant', owner: 'sales', status: 'Warm' }], entries: [{ id: 'e1', clientId: 'c1', kind: 'Feed', title: 'Craft beer carousel', postDate: addDays(today(), 4), deadline: addDays(today(), 2), poc: 'poc', writer: 'writer', assignee: 'designer', type: 'Carousel', priority: 'High', status: 'Planned', reference: '', copy: 'Feature seven craft beer brands', remarks: '' }, { id: 'e2', clientId: 'c2', kind: 'Story', title: 'Course admissions story', postDate: addDays(today(), 3), deadline: addDays(today(), 1), poc: 'poc', writer: 'writer', assignee: 'designer', type: 'Story', priority: 'Medium', status: 'Planned', reference: '', copy: '', remarks: '' }], tasks: [], workflow: ['Planned', 'To Do', 'In Progress', 'Internal Review', 'Client Approval', 'Revisions', 'Approved', 'Published'], audit: [] });
  let state; try { state = JSON.parse(localStorage.getItem(KEY)) || seed() } catch { state = seed() } if (!Array.isArray(state.tasks)) state.tasks = []; if (!Array.isArray(state.audit)) state.audit = []; if (!Array.isArray(state.workflow)) state.workflow = seed().workflow; if (!Array.isArray(state.notifications)) state.notifications = []; let logged = localStorage.getItem(SESSION) || '', page = 'Overview', clientFilter = 'all', personFilter = 'all', month = today().slice(0, 7), modal = null, selectedDay = '', taskDateFilter = '', taskStatusFilter = 'all';
  // Assignment lists are separate from login roles. A person can belong to several lists.
  const DIGIVIK_STAFF = {
    'POC': ['Vidhi', 'Trisha', 'Vidhesh'],
    'Graphic Designer': ['Suraj', 'Rushikesh', 'Sakib'],
    'Content Writer': ['Kumkum', 'Vidhesh', 'Trisha', 'Vidhi', 'Shifa'],
    'Manager': ['Maurice', 'Aniket', 'Pratiksha'],
    'Ads Manager': ['Tohit', 'Mource'],
    'Video Editor': ['Omkar', 'Kartik']
  };
  function importStaffV10() {
    if (state.staffListsV10Imported) return;
    state.employees = Array.isArray(state.employees) ? state.employees : [];
    const mainRole = { 'POC': 'POC', 'Graphic Designer': 'Graphic Designer', 'Content Writer': 'Content Writer', 'Manager': 'Social Media Manager', 'Ads Manager': 'Ads Manager', 'Video Editor': 'Video Editor' };
    const employeeId = (name) => state.employees.find(e => e.name.trim().toLowerCase() === name.toLowerCase())?.id;
    for (const [role, names] of Object.entries(DIGIVIK_STAFF)) for (const name of names) {
      if (!employeeId(name)) state.employees.push({ id: 'staff_' + name.toLowerCase().replace(/[^a-z]/g, ''), name, email: name.toLowerCase().replace(/[^a-z]/g, '') + '@staff.digivik.invalid', password: null, role: mainRole[role], active: true, assignmentRoles: [role] });
      else { const e = state.employees.find(x => x.id === employeeId(name)); e.assignmentRoles = [...new Set([...(e.assignmentRoles || []), role])]; }
    }
    state.staffListsV10Imported = true;
  }
  importStaffV10();
  function migrateDateWiseTaskSync() {
    state.calendarPlannedTasks = Array.isArray(state.calendarPlannedTasks) ? state.calendarPlannedTasks : [];
    if (state.dateWiseTaskSyncV1) return;
    const editedActions = ['Created calendar entry', 'Edited calendar entry', 'Created task', 'Updated task', 'Rescheduled task'];
    const fields = ['clientId', 'title', 'type', 'kind', 'postDate', 'deadline', 'poc', 'writer', 'designer', 'assignee', 'priority', 'reference', 'copy', 'remarks', 'status'];
    state.tasks = state.tasks.filter(task => {
      const entry = task.entryId && state.entries?.find(entry => entry.id === task.entryId);
      if (!entry) return true;
      const edited = state.audit.some(change => editedActions.includes(change.action)
        && (change.detail === task.title || (task.title && change.detail?.startsWith(task.title + ' · '))));
      // Earlier versions copied every plan into Tasks. Keep untouched copies recoverable
      // without treating the entire calendar as assigned work. Preserve uncertain work.
      const importedCalendarPlan = task.sourceRevision === window.DIGIVIK_FILLED_DUMMY_DECEMBER_META?.revision;
      const untouched = (task.status === 'Planned' && entry.status === 'Planned' || importedCalendarPlan)
        && fields.every(field => (task[field] ?? '') === (entry[field] ?? ''));
      if (edited || !untouched) return true;
      state.calendarPlannedTasks.push(task);
      return false;
    });
    state.dateWiseTaskSyncV1 = true;
  }
  migrateDateWiseTaskSync();
  function importDecemberV10() {
    const rows = window.DIGIVIK_ELIX_DECEMBER, meta = window.DIGIVIK_ELIX_DECEMBER_META;
    if (!Array.isArray(rows) || !rows.length || !meta?.revision) return;
    if (state.elixDecemberV10Revision === meta.revision) return;
    // The requested team is independent of the staff and earlier calendar import flags.
    const teamRoles = { poc: 'POC', writer: 'Content Writer', designer: 'Graphic Designer' };
    const team = {};
    for (const [field, role] of Object.entries(teamRoles)) {
      const name = meta.team[field];
      let person = state.employees.find(e => e.name.trim().toLowerCase() === name.toLowerCase());
      if (!person) {
        person = { id: 'staff_' + name.toLowerCase(), name, email: name.toLowerCase() + '@staff.digivik.invalid', password: null, role, active: true, assignmentRoles: [role] };
        state.employees.push(person);
      }
      team[field] = person.id;
    }
    state.clients = Array.isArray(state.clients) ? state.clients : [];
    let c = state.clients.find(x => x.id === 'client_elix_dec_2026') || state.clients.find(x => /^elix/i.test(x.name.trim()));
    if (!c) {
      c = { id: 'client_elix_dec_2026', name: "Elix'r", active: true, manager: '', ads: '' };
      state.clients.push(c);
    }
    Object.assign(c, team, { calendarMonth: meta.month, sourceUrl: meta.sourceUrl, brief: meta.brief, additionalReferences: meta.additionalReferences });
    state.entries = Array.isArray(state.entries) ? state.entries : [];
    state.tasks = Array.isArray(state.tasks) ? state.tasks : [];
    for (const row of rows) {
      const id = 'elix_doc_dec26_' + row.sourceRow;
      let entry = state.entries.find(e => e.id === id);
      const pending = state.tasks.find(t => t.id === id && !t.entryId);
      const previous = entry || pending;
      if (previous) previous.previousCalendarImport = {
        postDate: previous.postDate, deadline: previous.deadline, title: previous.title,
        copy: previous.copy, remarks: previous.remarks, poc: previous.poc,
        writer: previous.writer, designer: previous.designer, assignee: previous.assignee
      };
      const type = /^reel/i.test(row.sourceType) ? 'Reel' : /static|customer/i.test(row.sourceType) ? 'Static' : 'Other';
      const oldOwner = state.employees.find(person => person.id === previous?.assignee);
      const editor = oldOwner && DIGIVIK_STAFF['Video Editor'].some(name => name.toLowerCase() === oldOwner.name.trim().toLowerCase()) ? oldOwner.id : '';
      const remarks = [
        row.kpa ? 'KPA: ' + row.kpa : '',
        row.objective ? 'Objective: ' + row.objective : '',
        row.data ? 'Data: ' + row.data : '',
        row.review ? 'DATE REVIEW: ' + row.review : '',
        'Source calendar: ' + meta.sourceUrl,
        'Original day/date: ' + row.originalDay + ' / ' + row.originalDate
      ].filter(Boolean).join('\n');
      const content = {
        clientId: c.id, kind: 'Feed', title: row.sourceType.trim() || 'Unspecified content', type,
        postDate: row.date, deadline: row.date || '', ...team,
        assignee: type === 'Reel' ? editor : team.designer,
        reference: row.reference, copy: row.copy, remarks,
        sourceDocument: meta.sourceUrl, sourceRow: row.sourceRow, sourceRevision: meta.revision
      };
      if (row.date) {
        if (entry) Object.assign(entry, content);
        else {
          entry = { id, priority: previous?.priority || 'Medium', status: previous?.status || 'Planned', ...content };
          state.entries.push(entry);
          // Promote an undated task in place if a future source revision gives it a date.
          if (pending) pending.entryId = id;
        }
      } else if (entry) {
        // Keep dates that the user has already supplied for a previously undated item.
        const { postDate, deadline, ...undatedContent } = content;
        Object.assign(entry, undatedContent);
      } else if (pending) {
        const { postDate, deadline, ...undatedContent } = content;
        Object.assign(pending, undatedContent, { kind: 'Standalone' });
      } else {
        state.tasks.push({ id, entryId: null, ...content, kind: 'Standalone', priority: 'Medium', status: 'To Do' });
      }
    }
    state.elixDecemberV10Imported = true;
    state.elixDecemberV10Revision = meta.revision;
  }
  function importBimmantraDecember() {
    const rows = window.DIGIVIK_BIMMANTRA_DECEMBER, meta = window.DIGIVIK_BIMMANTRA_DECEMBER_META;
    if (!Array.isArray(rows) || !rows.length || !meta?.revision) return;
    if (state.bimmantraDecemberRevision === meta.revision) return;
    state.clients = Array.isArray(state.clients) ? state.clients : [];
    state.entries = Array.isArray(state.entries) ? state.entries : [];
    const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    let c = state.clients.find(client => client.id === 'c2')
      || state.clients.find(client => normalize(client.name) === 'bimmantra');
    if (!c) {
      c = {id: 'client_bimmantra', name: 'BIM Mantra', manager: '', poc: '', writer: '', designer: '', editor: '', ads: '', active: true};
      state.clients.push(c);
    }
    c.calendarMonth = meta.month;
    c.calendarSourceFiles = meta.sourceFiles;
    const employeeBySourceName = value => {
      const name = String(value || '').replace(/\s*\(Demo\)\s*$/i, '').trim().toLowerCase();
      return state.employees.find(person => person.name.trim().toLowerCase() === name)?.id || '';
    };
    for (const row of rows) {
      const id = 'bimmantra_dec26_' + row.sourceId.toLowerCase();
      let entry = state.entries.find(item => item.id === id);
      if (entry) entry.previousCalendarImport = {
        postDate: entry.postDate, deadline: entry.deadline, runEnd: entry.runEnd,
        title: entry.title, copy: entry.copy, remarks: entry.remarks,
        designer: entry.designer, assignee: entry.assignee, adsOwner: entry.adsOwner
      };
      const sourceOwner = employeeBySourceName(row.owner);
      const remarks = [
        'Source ID: ' + row.sourceId,
        row.day ? 'Source day: ' + row.day : '',
        row.format ? 'Format: ' + row.format : '',
        row.creativeType ? 'Creative type: ' + row.creativeType : '',
        row.platform ? 'Platform: ' + row.platform : '',
        row.audienceBudget ? 'Audience / budget: ' + row.audienceBudget : '',
        row.approvalDate ? 'Approval date: ' + row.approvalDate : '',
        row.referenceTitle ? 'Reference title: ' + row.referenceTitle : '',
        row.dataLink ? 'Data link: ' + row.dataLink : '',
        row.assetsLink ? 'Assets folder: ' + row.assetsLink : '',
        row.notes ? 'Notes: ' + row.notes : ''
      ].filter(Boolean).join('\n');
      const content = {
        clientId: c.id, kind: row.kind, type: row.type, title: row.title,
        postDate: row.postDate, deadline: row.deadline, poc: c.poc || '', writer: c.writer || '',
        designer: row.kind === 'Story' || (row.kind === 'Feed' && row.type !== 'Reel') ? sourceOwner || c.designer || '' : c.designer || '',
        assignee: row.kind === 'Ads' ? c.ads || '' : sourceOwner || (row.type === 'Reel' ? c.editor : c.designer) || '',
        priority: entry?.priority || 'Medium', status: entry?.status || row.status || 'Planned',
        reference: row.reference, copy: row.copy, remarks,
        sourceWorkbookId: row.sourceId, sourceRevision: meta.revision
      };
      if (row.kind === 'Ads') Object.assign(content, {
        adsOwner: c.ads || '', runEnd: row.runEnd || '', adStatus: entry?.adStatus || 'Scheduled'
      });
      if (entry) Object.assign(entry, content);
      else state.entries.push({id, ...content});
    }
    state.bimmantraDecemberRevision = meta.revision;
  }
  function importFilledDummyDecember() {
    const rows = window.DIGIVIK_FILLED_DUMMY_DECEMBER, meta = window.DIGIVIK_FILLED_DUMMY_DECEMBER_META;
    if (!Array.isArray(rows) || !rows.length || !meta?.revision || !Array.isArray(meta.clients)) return;
    if (state.filledDummyDecemberRevision === meta.revision) return;
    state.clients = Array.isArray(state.clients) ? state.clients : [];
    state.entries = Array.isArray(state.entries) ? state.entries : [];
    const normalize = value => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const employeeByName = value => state.employees.find(person => normalize(person.name) === normalize(value))?.id || '';
    const importedClients = new Map();
    for (const sourceClient of meta.clients) {
      let c = state.clients.find(client => client.id === sourceClient.id)
        || state.clients.find(client => normalize(client.name) === normalize(sourceClient.name));
      if (!c) {
        c = {id: sourceClient.id, name: sourceClient.name, manager: '', poc: '', writer: '', designer: '', editor: '', ads: '', active: true};
        state.clients.push(c);
      }
      Object.assign(c, {
        name: sourceClient.name, active: true, calendarMonth: meta.month,
        poc: employeeByName(sourceClient.poc), writer: employeeByName(sourceClient.writer),
        designer: employeeByName(sourceClient.designer), editor: employeeByName(sourceClient.editor), ads: employeeByName(sourceClient.ads),
        calendarSourceArchive: meta.sourceArchive, calendarSourceFiles: meta.sourceFiles.filter(file => normalize(file).startsWith(normalize(sourceClient.name)))
      });
      importedClients.set(sourceClient.name, c);
    }
    for (const row of rows) {
      const c = importedClients.get(row.client);
      if (!c) continue;
      const id = 'filled_dummy_dec26_' + normalize(row.sourceId);
      let entry = state.entries.find(item => item.id === id);
      if (entry) entry.previousCalendarImport = {
        postDate: entry.postDate, deadline: entry.deadline, title: entry.title, copy: entry.copy,
        remarks: entry.remarks, poc: entry.poc, writer: entry.writer, designer: entry.designer,
        assignee: entry.assignee, adsOwner: entry.adsOwner
      };
      const sourceOwner = employeeByName(row.owner);
      const remarks = [
        'Source task ID: ' + row.sourceId,
        row.day ? 'Source day: ' + row.day : '',
        row.brief ? 'Creative brief: ' + row.brief : '',
        row.referenceId ? 'Reference ID: ' + row.referenceId : '',
        row.referenceAsset ? 'Reference asset placeholder: ' + row.referenceAsset : '',
        'Dummy calendar: review and replace sample content before publishing.'
      ].filter(Boolean).join('\n');
      const content = {
        clientId: c.id, kind: row.kind, type: row.type, title: row.title,
        postDate: row.postDate, deadline: row.deadline, poc: employeeByName(row.poc) || c.poc,
        writer: employeeByName(row.writer) || c.writer, designer: row.kind === 'Story' || (row.kind === 'Feed' && row.type !== 'Reel') ? sourceOwner || c.designer : c.designer,
        assignee: sourceOwner || (row.type === 'Reel' ? c.editor : row.kind === 'Ads' ? c.ads : c.designer),
        priority: entry?.priority || 'Medium', status: entry?.status || row.status || 'Pending',
        reference: entry?.reference || '', copy: row.copy, remarks,
        sourceTrackerId: row.sourceId, sourceFile: row.sourceFile, sourceRevision: meta.revision
      };
      if (row.kind === 'Ads') Object.assign(content, {adsOwner: sourceOwner || c.ads, runEnd: entry?.runEnd || '', adStatus: entry?.adStatus || 'Scheduled'});
      if (entry) Object.assign(entry, content);
      else state.entries.push({id, ...content});
    }
    state.filledDummyDecemberRevision = meta.revision;
  }
  const previousDecemberRevision = state.elixDecemberV10Revision;
  const previousBimmantraRevision = state.bimmantraDecemberRevision;
  const previousFilledDummyRevision = state.filledDummyDecemberRevision;
  importDecemberV10();
  importBimmantraDecember();
  importFilledDummyDecember();
  function migrateBimmantraNamedTeam() {
    if (state.bimmantraNamedTeamV1) return;
    const client = state.clients.find(item => item.id === 'c2' || item.name.trim().toLowerCase() === 'bim mantra');
    const vidhi = state.employees.find(person => person.name.trim().toLowerCase() === 'vidhi')?.id;
    const kumkum = state.employees.find(person => person.name.trim().toLowerCase() === 'kumkum')?.id;
    if (client) {
      const oldPoc = client.poc, oldWriter = client.writer;
      if (vidhi && (!client.poc || client.poc === 'poc')) client.poc = vidhi;
      if (kumkum && (!client.writer || client.writer === 'writer')) client.writer = kumkum;
      for (const item of [...state.entries, ...state.tasks].filter(item => item.clientId === client.id)) {
        if (client.poc && (!item.poc || item.poc === oldPoc || item.poc === 'poc')) item.poc = client.poc;
        if (client.writer && (!item.writer || item.writer === oldWriter || item.writer === 'writer')) item.writer = client.writer;
      }
    }
    state.bimmantraNamedTeamV1 = true;
  }
  migrateBimmantraNamedTeam();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state)); const me = () => state.employees.find(x => x.id === logged && x.active); const employee = id => state.employees.find(x => x.id === id)?.name || 'Unassigned'; const client = id => state.clients.find(x => x.id === id)?.name || 'Unknown'; const rights = () => permissions[me()?.role] || []; const can = x => me()?.role === 'Admin' || rights().includes(x); const options = (arr, selected) => arr.map(x => `<option value="${esc(x.value)}" ${String(x.value) === String(selected) ? 'selected' : ''}>${esc(x.label)}</option>`).join(''); const userOpts = (selected, all = false) => options([...(all ? [{ value: '', label: 'Unassigned' }] : []), ...state.employees.filter(x => x.active).map(x => ({ value: x.id, label: x.name + ' · ' + x.role }))], selected); const clientOpts = (selected, all = false) => options([...(all ? [{ value: '', label: 'Choose client' }] : []), ...state.clients.filter(x => x.active).map(x => ({ value: x.id, label: x.name }))], selected); const log = (action, detail) => { state.audit.unshift({ at: new Date().toLocaleString(), who: employee(logged), action, detail }); state.audit = state.audit.slice(0, 100) };
  // Legacy demo accounts may have shorter passwords; imported staff use null until Admin sets one.
  const hasEmployeePassword = person => typeof person?.password === 'string' && person.password.length > 0;
  const loginReady = person => !!(person?.active && hasEmployeePassword(person));
  const inStaffRole = (person, role) => (person.assignmentRoles || []).includes(role) || person.role === role || (DIGIVIK_STAFF[role]
    ? DIGIVIK_STAFF[role].some(name => name.toLowerCase() === person.name.trim().toLowerCase())
    : role === 'Sales Manager' && ['Sales Manager', 'Sales Executive'].includes(person.role));
  const roleUsers = role => DIGIVIK_STAFF[role]
    ? DIGIVIK_STAFF[role].flatMap(name => state.employees.filter(person => person.active && person.name.trim().toLowerCase() === name.toLowerCase()))
    : state.employees.filter(person => person.active && inStaffRole(person, role));
  function roleUserOpts(role, selected, preserveCurrent = true) {
    const users = roleUsers(role), current = state.employees.find(person => person.id === selected);
    // Preserve saved assignments without offering an employee from another role in the menu.
    const saved = preserveCurrent && selected && !users.some(person => person.id === selected)
      ? `<option value="${esc(selected)}" selected hidden>${esc(current?.name || 'Saved assignment')} · current assignment</option>` : '';
    return options([{ value: '', label: 'Unassigned' }, ...users.map(person => ({ value: person.id, label: person.name }))], selected) + saved;
  }
  const ownerRole = record => /^(Reel|Video)$/.test(record.type) ? 'Video Editor'
    : record.kind === 'Ads' || /^(Campaign|Ad Creative)$/.test(record.type) ? 'Ads Manager' : 'Graphic Designer';
  const activeTasks = () => state.tasks.filter(t => !isDoneTask(t)); const isOverdue = t => t.deadline && t.deadline < today() && !['Published', 'Done', 'Approved'].includes(t.status);
  const executiveRoles = ['Admin', 'Admin Manager', 'CEO Manager'];
  const isExecutive = person => executiveRoles.includes(person?.role);
  const clientAlertRecipients = c => [...new Set([c.manager, c.poc, c.writer].filter(Boolean))];
  const clientWorkflowRecipients = c => [...new Set([c.manager, c.poc, c.writer, c.designer, c.editor].filter(Boolean))];
  const managedClients = managerId => state.clients.filter(c => c.manager === managerId);
  const managedEmployeeIds = managerId => [...new Set(managedClients(managerId)
    .flatMap(c => [c.poc, c.writer, c.designer, c.editor]).filter(Boolean))];
  function canViewWorkItem(item) {
    const current = me();
    if (!current || isExecutive(current)) return true;
    if (current.role === 'Social Media Manager') return state.clients.some(c => c.id === item.clientId && c.manager === current.id);
    if (['POC', 'Content Writer', 'Graphic Designer', 'Video Editor'].includes(current.role))
      return assignedPeople(item).includes(current.id);
    return true;
  }
  function workflowNotification(item, previousStatus) {
    const status = String(item?.status || '').trim();
    if (!item || !status || status === previousStatus) return;
    const c = state.clients.find(client => client.id === item.clientId) || {};
    const recipients = [...new Set([...assignedPeople(item), ...clientWorkflowRecipients(c)].filter(Boolean))];
    state.notifications.unshift({
      id: uid(), at: new Date().toISOString(), kind: previousStatus ? 'Workflow update' : 'Workflow started',
      clientId: item.clientId, title: item.title, status, previousStatus: previousStatus || '',
      who: logged, recipients
    });
    state.notifications = state.notifications.slice(0, 100);
  }
  function canRequestRework(task) {
    const current = me();
    return !!(task && current && (isExecutive(current) || current.role === 'POC' && task.poc === logged));
  }
  function requestRework(taskId, reason, requestedAt = new Date().toISOString()) {
    const task = state.tasks.find(item => item.id === taskId);
    if (!task || !canRequestRework(task)) return {error: 'Only the assigned POC can request rework for this design.'};
    if (activeRework(task)) return {error: 'This task already has an active rework round.'};
    const note = String(reason || '').trim();
    if (!note) return {error: 'Add the rework instructions for the graphic designer.'};
    task.reworks = reworkRounds(task);
    task.reworks.push({id: uid(), requestedAt, requestedBy: logged, reason: note, startedAt: '', completedAt: ''});
    const previousStatus = task.status;
    task.status = 'Changes Required';
    task.changesRequestedAt = requestedAt;
    task.remarks = [task.remarks, 'Rework: ' + note].filter(Boolean).join('\n');
    const entry = task.entryId && state.entries.find(item => item.id === task.entryId);
    if (entry) Object.assign(entry, {status: task.status, remarks: task.remarks});
    workflowNotification(task, previousStatus);
    log('Requested design rework', task.title + ' · ' + note);
    save();
    return {task, round: task.reworks.at(-1)};
  }
  function updateReworkTiming(task, newStatus, changedAt = new Date().toISOString()) {
    const round = activeRework(task);
    if (!round) return;
    if (newStatus === 'In Progress' && !round.startedAt) round.startedAt = changedAt;
    if (newStatus === 'Done') {
      if (!round.startedAt) round.startedAt = changedAt;
      round.completedAt = changedAt;
      round.completedBy = logged;
    }
  }
  const alertItems = () => {
    const alerts = state.notifications.map(notification => ({
      key: notification.id, kind: notification.kind, client: client(notification.clientId),
      who: employee(notification.who), recipients: notification.recipients,
      detail: `${notification.title} — ${notification.previousStatus ? notification.previousStatus + ' → ' : ''}${notification.status}`
    }));
    alerts.push(...activeTasks().filter(isOverdue).map(t => {
      const c = state.clients.find(client => client.id === t.clientId) || {};
      const recipients = [...new Set([t.assignee, t.designer, t.poc, t.writer, ...clientAlertRecipients(c)].filter(Boolean))];
      return {key: t.id, kind: 'Task overdue', client: client(t.clientId), who: employee(t.assignee), recipients, detail: `${t.title} — deadline ${t.deadline}`};
    }));
    for (const c of state.clients.filter(x => x.active)) {
      const missing = [];
      for (let i = 1; i <= 15; i++) {
        const date = addDays(today(), i);
        if (!state.entries.some(e => e.clientId === c.id && e.kind === 'Feed' && e.postDate === date)) missing.push(date);
      }
      if (missing.length) {
        const coverage = 15 - missing.length, recipients = clientAlertRecipients(c);
        alerts.push({
          kind: coverage === 14 ? '15-day calendar warning' : '15-day calendar gap', client: c.name,
          who: recipients.map(employee).join(', ') || 'Unassigned', recipients,
          detail: coverage === 14
            ? `14/15 upcoming days covered; add the missing calendar day ${missing[0]}.`
            : `${coverage}/15 upcoming days covered; ${missing.length} day(s) missing. First: ${missing.slice(0, 4).join(', ')}`
        });
      }
    }
    const current = me();
    if (!current || isExecutive(current)) return alerts;
    return alerts.filter(alert => alert.recipients?.includes(current.id));
  };
  function syncTask(e) {
    let task = state.tasks.find(task => task.entryId === e.id);
    if (!task) {
      task = state.calendarPlannedTasks.find(task => task.entryId === e.id) || {id: uid(), createdAt: new Date().toISOString()};
      state.calendarPlannedTasks = state.calendarPlannedTasks.filter(item => item !== task);
      state.tasks.push(task);
    }
    Object.assign(task, {entryId: e.id, clientId: e.clientId, title: e.title, type: e.type, kind: e.kind,
      postDate: e.postDate, deadline: e.deadline, poc: e.poc, writer: e.writer, designer: e.designer,
      assignee: e.assignee, priority: e.priority, reference: e.reference, copy: e.copy, remarks: e.remarks, status: e.status,
      sourceRevision: e.sourceRevision, sourceWorkbookId: e.sourceWorkbookId});
    if (e.kind === 'Ads') Object.assign(task, {adsOwner: e.adsOwner, runEnd: e.runEnd, adStatus: e.adStatus});
    return task;
  }
  // Refresh existing tracked work after a source revision, without activating other plans.
  if (previousDecemberRevision !== state.elixDecemberV10Revision) {
    for (const task of state.tasks.filter(task => task.entryId)) {
      const entry = state.entries.find(entry => entry.id === task.entryId);
      if (entry?.sourceRevision === state.elixDecemberV10Revision) syncTask(entry);
    }
  }
  if (previousBimmantraRevision !== state.bimmantraDecemberRevision) {
    for (const entry of state.entries.filter(entry => entry.sourceRevision === state.bimmantraDecemberRevision)) syncTask(entry);
  }
  if (previousFilledDummyRevision !== state.filledDummyDecemberRevision) {
    for (const task of state.tasks.filter(task => task.entryId)) {
      const entry = state.entries.find(entry => entry.id === task.entryId);
      if (entry?.sourceRevision === state.filledDummyDecemberRevision) syncTask(entry);
    }
  }
  save();
  const app = document.getElementById('app');
  function login() {
    app.innerHTML = `<div class="login"><h1>DIGIVIK_WorkFlow</h1><p class="muted">Agency operations • Local demonstration login</p><form id="loginForm"><label>Email<input name="email" type="email" value="admin@digivik.local" autocomplete="username" required></label><br><label>Password<span class="login-password-wrap"><input id="loginPassword" name="password" type="password" value="admin123" autocomplete="current-password" required><button id="toggleLoginPassword" class="password-eye" type="button" aria-label="Show password" aria-pressed="false" title="Show password"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg></button></span></label><br><button class="btn" style="width:100%">Sign in</button><div id="loginError" class="notice" style="display:none"></div></form><p class="muted">Demo accounts: admin@digivik.local / admin123, poc@digivik.local / poc123, ads@digivik.local / ads123. Admin can add more accounts.</p><p class="muted"><b>Local demo only:</b> credentials and permissions are stored in this browser. Do not use real passwords or sensitive client data.</p></div>`;
    const passwordField = document.getElementById('loginPassword'), passwordToggle = document.getElementById('toggleLoginPassword');
    passwordToggle.onclick = () => {
      const visible = passwordField.type === 'password';
      passwordField.type = visible ? 'text' : 'password';
      passwordToggle.classList.toggle('visible', visible);
      passwordToggle.ariaLabel = passwordToggle.title = visible ? 'Hide password' : 'Show password';
      passwordToggle.ariaPressed = String(visible);
      passwordField.focus();
    };
    document.getElementById('loginForm').onsubmit = e => { e.preventDefault(); const f = new FormData(e.target), email = String(f.get('email') || '').trim().toLowerCase(), password = String(f.get('password') || ''); const u = state.employees.find(person => person.email.trim().toLowerCase() === email && person.password === password && loginReady(person)); if (!u) { document.getElementById('loginError').textContent = 'Incorrect email or password, disabled account, or password not configured'; document.getElementById('loginError').style.display = 'block'; return } logged = u.id; resetSalesView(); resetAdsView(); localStorage.setItem(SESSION, logged); page = u.role === 'Graphic Designer' ? 'Designer Workspace' : Object.entries(dashboardRoles).find(([, rr]) => rr.includes(u.role))?.[0] || 'Overview'; render() };
  }
  function shell() { if (!me()) { logged = ''; localStorage.removeItem(SESSION); return login() } if (!can(page)) page = 'Overview'; const links = rights(); app.innerHTML = `<div class="layout"><aside class="sidebar"><div class="brand">DIGIVIK<span style="color:#8fb2ff">_WorkFlow</span></div>${links.map(p => `<button class="nav ${page === p ? 'active' : ''}" data-page="${esc(p)}">${esc(p)}${p === 'Alerts' ? ' (' + alertItems().length + ')' : ''}</button>`).join('')}</aside><main class="content"><header class="top"><h2>${esc(page)}</h2><div class="controls"><span class="muted">${esc(me().name)} · ${esc(me().role)}</span><button class="btn alt" id="logout">Log out</button></div></header><section class="page" id="body"></section></main></div>`; document.querySelectorAll('[data-page]').forEach(el => el.onclick = () => { if (el.dataset.page === 'Tasks') openTrackingSheet(selectedDay || undefined, clientFilter); else { page = el.dataset.page; render(); } }); document.getElementById('logout').onclick = () => { logged = ''; resetSalesView(); resetAdsView(); localStorage.removeItem(SESSION); login() }; let b = document.getElementById('body'); if (page === 'Overview') overview(b); else if (page === 'Leads') leads(b); else if (page === 'Clients') clients(b); else if (page === 'Content Calendar') contentCalendar(b); else if (['Calendar', 'Story Calendar', 'Ads Calendar'].includes(page)) calendar(b); else if (page === 'Tasks') tasks(b); else if (page === 'Designer Workspace') designerWorkspace(b); else if (page === 'Performance') performance(b); else if (page === 'Responsibility') responsibility(b); else if (page === 'Alerts') alerts(b); else if (page === 'Employees') employees(b); else if (page === 'Workflow Settings') workflow(b); else if (dashboardPages.includes(page)) roleDashboard(b, page) }
  function overview(b) { let a = alertItems(); b.innerHTML = `<p class="muted">One workflow from lead conversion → client onboarding → content planning → task assignment → review → publication.</p><div class="stats"><div class="card">Clients<b>${state.clients.length}</b></div><div class="card">Active tasks<b>${activeTasks().length}</b></div><div class="card">Overdue tasks<b>${activeTasks().filter(isOverdue).length}</b></div><div class="card">My alerts<b>${a.length}</b></div></div><div class="panel"><h3>Current alerts</h3>${a.slice(0, 10).map(x => `<div class="notice"><b>${esc(x.kind)} · ${esc(x.client)}</b><br>${esc(x.detail)}<br><small>Responsible: ${esc(x.who)}</small></div>`).join('') || 'No active alerts'}</div><div class="panel"><h3>Work ownership</h3><p class="intro">Admin sees every module. Employees see only their permitted panels. BIM Mantra imports are added to the Tracking Sheet by editing date; saving other calendar entries creates or updates their linked task.</p></div>` }
  let staffRoleFilter = 'all';
  function assignedPeople(item, role = 'all') {
    const manager = item.manager || state.clients.find(c => c.id === item.clientId)?.manager;
    if (role === 'POC') return [item.poc];
    if (role === 'Content Writer') return [item.writer];
    if (role === 'Graphic Designer') return [item.designer, item.assignee].filter(id => state.employees.some(person => person.id === id && inStaffRole(person, role)));
    if (role === 'Manager') return [manager];
    if (role === 'Ads Manager') return [item.adsOwner, item.assignee].filter(id => state.employees.some(person => person.id === id && person.role === 'Ads Manager'));
    if (role !== 'all') return [item.assignee];
    return [item.assignee, item.designer, item.poc, item.writer, item.adsOwner, manager];
  }
  function filtered(items, {client: selectedClient = clientFilter, role: selectedRole = staffRoleFilter, person: selectedPerson = personFilter} = {}) {
    return items.filter(item => {
      if (!canViewWorkItem(item)) return false;
      if (selectedClient !== 'all' && item.clientId !== selectedClient) return false;
      const people = assignedPeople(item, selectedRole).filter(Boolean);
      if (selectedPerson !== 'all') return people.includes(selectedPerson);
      return selectedRole === 'all' || people.some(id => state.employees.some(person => person.id === id && inStaffRole(person, selectedRole)));
    });
  }
  function filtersHtml() {
    const allowed = me()?.role === 'Social Media Manager' ? new Set(managedEmployeeIds(logged)) : null;
    const people = (staffRoleFilter === 'all' ? state.employees.filter(person => person.active) : roleUsers(staffRoleFilter))
      .filter(person => !allowed || allowed.has(person.id));
    return `<div class="controls"><select id="filterClient" aria-label="Filter by client"><option value="all">All clients</option>${clientOpts(clientFilter)}</select><select id="filterStaffRole" aria-label="Filter by employee role"><option value="all">All employee roles</option>${options(Object.keys(DIGIVIK_STAFF).map(role => ({ value: role, label: role })), staffRoleFilter)}</select><select id="filterPerson" aria-label="Filter by employee"><option value="all">All employees</option>${options(people.map(person => ({ value: person.id, label: person.name })), personFilter)}</select></div>`;
  }
  function calendarPlanNotice(kind) {
    if (clientFilter === 'all') return '';
    const otherEntries = filtered(state.entries.filter(entry => entry.kind === kind && entry.postDate && !entry.postDate.startsWith(month)));
    if (!otherEntries.length) return '';
    const c = state.clients.find(client => client.id === clientFilter);
    const plannedMonths = [...new Set(otherEntries.map(entry => entry.postDate.slice(0, 7)))].sort();
    const targetMonth = plannedMonths.includes(c?.calendarMonth) ? c.calendarMonth : plannedMonths[0];
    const [year, mon] = targetMonth.split('-').map(Number);
    const label = new Date(year, mon - 1, 1).toLocaleString('en-IN', {month: 'long', year: 'numeric'});
    const count = otherEntries.filter(entry => entry.postDate.startsWith(targetMonth)).length;
    return `<div class="notice">${esc(c?.name)} has ${count} planned item(s) in ${esc(label)}. <button class="linkbtn" id="openPlannedMonth" data-month="${esc(targetMonth)}">Open ${esc(label)}</button></div>`;
  }
  function bindFilters() {
    const c = document.getElementById('filterClient'), r = document.getElementById('filterStaffRole'), p = document.getElementById('filterPerson');
    if (c) { c.value = clientFilter; c.onchange = () => {
      clientFilter = c.value;
      if (['Calendar', 'Story Calendar', 'Ads Calendar'].includes(page)) {
        const preferredMonth = state.clients.find(client => client.id === clientFilter)?.calendarMonth;
        if (/^\d{4}-(0[1-9]|1[0-2])$/.test(preferredMonth || '')) month = preferredMonth;
        selectedDay = '';
      }
      render();
    } }
    if (r) { r.value = staffRoleFilter; r.onchange = () => { staffRoleFilter = r.value; personFilter = 'all'; render() } }
    if (p) { p.value = personFilter; p.onchange = () => { personFilter = p.value; render() } }
  }
  let taskClientFilter = 'all', taskRoleFilter = 'all', taskPersonFilter = 'all', taskKindFilter = 'all';
  let taskMonthFilter = '', taskDateBasis = 'deadline', taskIncludeIncomplete = true;
  taskDateFilter = today();
  const defaultTrackingDate = () => taskDateFilter || (taskMonthFilter ? taskMonthFilter + '-01' : today());
  const trackingDate = task => taskDateBasis === 'postDate' ? task.postDate || '' : task.deadline || task.postDate || '';
  const isIncompleteTask = task => !['approved', 'published', 'done', 'completed'].includes(String(task.status || '').trim().toLowerCase());
  const carriedTask = task => !!(taskDateFilter && taskIncludeIncomplete && isIncompleteTask(task) && (!trackingDate(task) || trackingDate(task) < taskDateFilter));
  const dateLabel = date => date ? new Date(date + 'T12:00:00').toLocaleDateString('en-IN', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}) : 'Unscheduled / Pending';
  function trackingRows() {
    const linkedEntryIds = new Set(state.tasks.map(task => task.entryId).filter(Boolean));
    const plannedEntries = filtered(state.entries.filter(entry => !linkedEntryIds.has(entry.id)), {
      client: taskClientFilter, role: taskRoleFilter, person: taskPersonFilter
    }).map(entry => ({...entry, id: entry.id, plannedEntry: true}));
    return [...filtered(state.tasks, {client: taskClientFilter, role: taskRoleFilter, person: taskPersonFilter}), ...plannedEntries].filter(task => canViewWorkItem(task))
      .filter(task => (!taskDateFilter || trackingDate(task) === taskDateFilter || carriedTask(task))
        && (!taskMonthFilter || trackingDate(task).startsWith(taskMonthFilter))
        && (taskKindFilter === 'all' || task.kind === taskKindFilter)
        && (taskStatusFilter === 'all' || (taskStatusFilter === 'Pending' ? isIncompleteTask(task) : task.status === taskStatusFilter)))
      .sort((a, b) => Number(carriedTask(a)) - Number(carriedTask(b)) || (trackingDate(a) || '9999').localeCompare(trackingDate(b) || '9999') || (a.title || '').localeCompare(b.title || ''));
  }
  function resetTrackingFilters() {
    taskClientFilter = taskRoleFilter = taskPersonFilter = taskKindFilter = taskStatusFilter = 'all';
    taskDateFilter = taskMonthFilter = '';
    taskIncludeIncomplete = false;
  }
  function openTrackingSheet(date, clientId = 'all') {
    resetTrackingFilters(); taskDateFilter = date === undefined ? today() : date; taskClientFilter = clientId;
    taskIncludeIncomplete = date === undefined; taskDateBasis = date ? 'postDate' : 'deadline';
    page = 'Tasks'; render();
  }
  function focusTrackingTask(task) {
    const date = trackingDate(task);
    if (taskDateFilter && taskIncludeIncomplete) return;
    if (taskDateFilter) taskDateFilter = date;
    if (taskMonthFilter && date && !date.startsWith(taskMonthFilter)) taskMonthFilter = date.slice(0, 7);
  }
  function updateTaskDate(id, field, value) {
    if (me()?.role === 'Ads Manager') return;
    const task = state.tasks.find(task => task.id === id);
    if (!task || !canViewWorkItem(task) || !['deadline', 'postDate'].includes(field)) return;
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value + 'T12:00:00Z')) || new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) !== value)) {
      alert('Choose a valid date'); render(); return;
    }
    if (field === 'postDate' && task.entryId && !value) {
      alert('A calendar entry needs a posting date'); render(); return;
    }
    if (task.kind === 'Ads' && field === 'postDate' && task.runEnd && value > task.runEnd) {
      alert('The ad start date must be on or before its end date'); render(); return;
    }
    task[field] = value;
    const entry = task.entryId && state.entries.find(entry => entry.id === task.entryId);
    if (entry) entry[field] = value;
    focusTrackingTask(task); log('Rescheduled task', task.title + ' · ' + field + ': ' + (value || 'Unscheduled'));
    save(); render();
  }
  function updatePlannedEntryDate(id, field, value) {
    const entry = state.entries.find(item => item.id === id);
    if (!entry || !canViewWorkItem(entry) || !['deadline', 'postDate'].includes(field)) return;
    if (value && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value + 'T12:00:00Z')) || new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) !== value)) {
      alert('Choose a valid date'); render(); return;
    }
    if (field === 'postDate' && !value) { alert('A calendar entry needs a posting date'); render(); return; }
    entry[field] = value;
    log('Rescheduled calendar entry', entry.title + ' · ' + field + ': ' + value);
    save(); render();
  }
  function modernTaskRow(task) {
    const code = task.taskCode || ('T-' + String(task.id || '').replace(/[^a-z0-9]/gi,'').slice(-4).toUpperCase());
    const assigned = task.assignedDate || task.createdAt?.slice(0,10) || task.deadline || task.postDate || '';
    const latestRework = reworkRounds(task).at(-1);
    const check = (field,label) => `<label class="sheet-check" title="${label}"><input type="checkbox" data-task-check="${esc(task.id)}" data-check-field="${field}" ${task[field] ? 'checked' : ''}><span></span></label>`;
    return `<tr data-tracking-task="${esc(task.id)}"><td class="task-id-cell"><button class="linkbtn" ${task.plannedEntry ? `data-entry="${esc(task.id)}"` : `data-task="${esc(task.id)}"`}>${esc(code)}</button></td><td>${esc(assigned ? dateLabel(assigned) : '—')}</td><td>${esc(client(task.clientId))}</td><td>${esc(task.type || task.kind || 'Manual')}</td><td>${esc(employee(task.poc))}</td><td>${esc(employee(task.writer))}</td><td class="tracking-task-title"><b>${esc(task.title)}</b>${carriedTask(task) ? '<br><span class="chip warn">Carried forward · incomplete</span>' : ''}${isOverdue(task) ? '<br><span class="chip red">Overdue</span>' : ''}</td><td>${esc(employee(task.designer || task.assignee))}</td><td>${task.reference ? `<a href="${esc(task.reference)}" target="_blank" rel="noopener">Open data</a>` : '—'}</td><td><span class="priority-cell priority-${esc(String(task.priority || 'Medium').toLowerCase().replace(/\W/g,''))}">${esc(task.priority || 'Medium')}</span></td><td><input class="tracking-date-input" type="date" aria-label="Final deadline for ${esc(task.title)}" data-task-date="${esc(task.id)}" data-date-field="deadline" value="${esc(task.deadline || '')}"></td><td><input class="sheet-text-input" data-task-text="${esc(task.id)}" data-text-field="editorRemarks" value="${esc(task.editorRemarks || task.remarks || '')}" aria-label="Editor remarks">${latestRework?.reason ? `<div class="rework-detail"><strong>${activeRework(task) ? 'Current instructions' : 'Latest instructions'}:</strong> ${esc(latestRework.reason)}<br><small>Requested by ${esc(employee(latestRework.requestedBy))}</small></div>` : ''}${canRequestRework(task) && !activeRework(task) ? `<button class="linkbtn" data-request-rework="${esc(task.id)}">+ Rework</button>` : ''}</td><td class="sheet-check-cell">${check('changeC1','Change C1')}</td><td class="sheet-check-cell">${check('changeC2','Change C2')}</td><td class="sheet-check-cell">${check('changeC3','Change C3')}</td><td class="sheet-check-cell">${check('reviewFirstDraft','First draft review')}</td><td class="sheet-check-cell">${check('reviewInternal','Internal review')}</td><td class="sheet-check-cell">${check('reviewClient','Client approval')}</td><td class="sheet-check-cell">${check('reviewFinal','Final approval')}</td><td><span class="chip ${isOverdue(task) ? 'red' : ''}">${esc(task.status || 'To Do')}</span></td><td><input class="sheet-text-input" data-task-text="${esc(task.id)}" data-text-field="delayReason" value="${esc(task.delayReason || '')}" aria-label="Delay reason"></td><td><input class="sheet-text-input" data-task-text="${esc(task.id)}" data-text-field="sheetNotes" value="${esc(task.sheetNotes || '')}" aria-label="Task notes"></td><td>${task.createdAt ? esc(new Date(task.createdAt).toLocaleString('en-IN')) : '—'}</td></tr>`;
  }
  function tasks(b) {
    if (me()?.role === 'Ads Manager') { adsDashboard(b); return; }
    const rows = trackingRows(), groups = new Map();
    for (const task of rows) {
      const date = trackingDate(task);
      if (!groups.has(date)) groups.set(date, []);
      groups.get(date).push(task);
    }
    const allowed = me()?.role === 'Social Media Manager' ? new Set(managedEmployeeIds(logged)) : null;
    const people = (taskRoleFilter === 'all' ? state.employees.filter(person => person.active) : roleUsers(taskRoleFilter))
      .filter(person => !allowed || allowed.has(person.id));
    const kindOptions = [{value: 'all', label: 'All calendars + manual'}, {value: 'Feed', label: 'Feed calendar'}, {value: 'Story', label: 'Story calendar'}, {value: 'Ads', label: 'Ads calendar'}, {value: 'Standalone', label: 'Manual / pending tasks'}];
    const taskRow = modernTaskRow; const legacyTaskRow = task => {
      const latestRework = reworkRounds(task).at(-1);
      return `<tr data-tracking-task="${esc(task.id)}">
      <td><input class="tracking-date-input" type="date" title="Changes the production deadline only; does not schedule a calendar post" aria-label="Production date for ${esc(task.title)}" data-task-date="${esc(task.id)}" data-date-field="deadline" value="${esc(task.deadline || '')}"></td>
      <td><input class="tracking-date-input" type="date" title="Posting date controls the calendar schedule" aria-label="Posting date for ${esc(task.title)}" data-task-date="${esc(task.id)}" data-date-field="postDate" value="${esc(task.postDate || '')}"></td>
      <td>${esc(client(task.clientId))}</td>
      <td><span class="chip">${esc(task.kind === 'Standalone' || (!task.entryId && !task.plannedEntry) ? 'Manual' : task.kind)}</span></td>
      <td class="tracking-task-title"><b>${esc(task.title)}</b><br><small class="muted">${esc(task.type || task.kind)} · ${esc(task.priority || 'Medium')}</small>${carriedTask(task) ? '<br><span class="chip warn">Carried forward · incomplete</span>' : ''}${isOverdue(task) ? '<br><span class="chip red">Overdue</span>' : ''}</td>
      <td>${esc(employee(task.poc))}</td><td>${esc(employee(task.writer))}</td>
      <td>${esc(employee(task.designer || (ownerRole(task) === 'Graphic Designer' ? task.assignee : '')))}</td>
      <td>${ownerRole(task) === 'Graphic Designer' ? '—' : esc(employee(task.assignee))}</td>
      <td><span class="chip ${isOverdue(task) ? 'red' : ''}">${esc(task.status)}</span></td>
      <td class="tracking-rework"><span class="chip ${activeRework(task) ? 'red' : ''}">${esc(reworkSummary(task))}</span>${canRequestRework(task) && !activeRework(task) ? `<br><button class="linkbtn" data-request-rework="${esc(task.id)}">+ Rework</button>` : ''}${latestRework?.reason ? `<div class="rework-detail"><strong>${activeRework(task) ? 'Current instructions' : 'Latest instructions'}:</strong> ${esc(latestRework.reason)}<br><small>Requested by ${esc(employee(latestRework.requestedBy))}</small></div>` : ''}</td>
      <td class="tracking-actions"><button class="linkbtn" ${task.plannedEntry ? `data-entry="${esc(task.id)}"` : `data-task="${esc(task.id)}"`}>Edit</button></td></tr>`;
    };
    b.innerHTML = `<div class="toolbar"><div><h3>Common Date-wise Tracking Sheet</h3><p class="muted">Calendar entries appear here by date, alongside manual tasks. Production date changes only the deadline; posting date controls the calendar schedule.</p></div><div class="controls"><button class="btn" id="newTask">+ Add task / calendar item</button><button class="btn alt" id="newIncompleteTask">+ Add incomplete task</button><button class="btn alt" id="exportTasks">Export CSV</button></div></div>
      <div class="toolbar"><div class="controls">
        <select id="trackingClient" aria-label="Tracking client"><option value="all">All clients</option>${clientOpts(taskClientFilter)}</select>
        <select id="trackingRole" aria-label="Tracking employee role"><option value="all">All employee roles</option>${options(Object.keys(DIGIVIK_STAFF).map(role => ({value: role, label: role})), taskRoleFilter)}</select>
        <select id="trackingPerson" aria-label="Tracking employee"><option value="all">All employees</option>${options(people.map(person => ({value: person.id, label: person.name})), taskPersonFilter)}</select>
        <select id="trackingKind" aria-label="Tracking calendar">${options(kindOptions, taskKindFilter)}</select>
        <select id="taskStatus" aria-label="Tracking status"><option value="all">All statuses</option><option value="Pending">Pending only</option>${options(statusOpts(), taskStatusFilter)}</select>
      </div><button class="btn alt" id="showAllWork">Show all work</button></div>
      <div class="toolbar"><div class="controls">
        <label>Track by<select id="trackingDateBasis"><option value="deadline">Production / due date</option><option value="postDate">Posting date</option></select></label>
        <label>Month<input id="trackingMonth" type="month" value="${esc(taskMonthFilter)}"></label>
        <label>Date<input id="taskDay" type="date" value="${esc(taskDateFilter)}"></label>
        <button class="btn alt" id="previousTaskDay">← Previous day</button><button class="btn alt" id="todayTaskDay">Today + incomplete</button><button class="btn alt" id="nextTaskDay">Next day →</button>
        <button class="btn alt" id="clearTaskFilters">All dates</button>
      </div>${taskDateFilter ? `<button class="btn" id="addSelectedTaskDay">+ Add on ${esc(taskDateFilter)}</button>` : ''}</div>
      <label class="tracking-checkbox"><input id="includeIncomplete" type="checkbox" ${taskIncludeIncomplete ? 'checked' : ''} ${taskDateFilter ? '' : 'disabled'}>Include earlier incomplete and undated tasks for the selected date</label>
      <p class="muted" aria-live="polite">${rows.length} task(s) · ${taskDateFilter ? esc(dateLabel(taskDateFilter)) : taskMonthFilter ? esc(taskMonthFilter) : 'All dates'}${taskDateFilter && taskIncludeIncomplete ? ' + earlier incomplete work' : ''} · ${taskDateBasis === 'postDate' ? 'Grouped by posting date' : 'Grouped by production date; posting date used when no deadline is set'}</p>
      <div class="stats"><div class="card">Visible tasks<b>${rows.length}</b></div><div class="card">Incomplete<b>${rows.filter(isIncompleteTask).length}</b></div><div class="card">Carried forward<b>${rows.filter(carriedTask).length}</b></div><div class="card">Calendar linked<b>${rows.filter(task => task.entryId || task.plannedEntry).length}</b></div></div>
      <div class="panel tablewrap task-sheet-panel"><table class="table tracking-table task-sheet-template"><thead><tr>${['Task ID', 'Date Assigned', 'Client', 'Type', 'POC', 'Content Lead', 'Tasks', 'Editor', 'Data in', 'Priority', 'Final Deadline', 'Remarks by Editors / Rework', 'C1', 'C2', 'C3', 'First Draft', 'Internal', 'Client', 'Final Approval', 'Task Status', 'Delay Reason', 'Notes', 'Task Added On (auto)'].map(label => `<th>${label}</th>`).join('')}</tr></thead><tbody>
      ${Array.from(groups, ([date, items]) => `<tr class="tracking-date-heading"><td colspan="23"><div class="toolbar"><strong>${items.some(carriedTask) ? 'Earlier incomplete · ' : date === today() ? 'Today · ' : ''}${esc(dateLabel(date))} · ${items.length} task(s)</strong><button class="linkbtn" data-add-task-date="${esc(date)}">${date ? '+ Add on this date' : '+ Add pending task'}</button></div></td></tr>${items.map(taskRow).join('')}`).join('') || '<tr><td colspan="23">No tasks match these filters. Choose All dates or Show all work, or add a task on the selected date.</td></tr>'}
      </tbody></table></div>`;
    const bindSelect = (id, value, change) => {
      const field = document.getElementById(id); field.value = value;
      field.onchange = () => { change(field.value); render(); };
    };
    bindSelect('trackingClient', taskClientFilter, value => { taskClientFilter = value; });
    bindSelect('trackingRole', taskRoleFilter, value => { taskRoleFilter = value; taskPersonFilter = 'all'; });
    bindSelect('trackingPerson', taskPersonFilter, value => { taskPersonFilter = value; });
    bindSelect('trackingKind', taskKindFilter, value => { taskKindFilter = value; });
    bindSelect('taskStatus', taskStatusFilter, value => { taskStatusFilter = value; });
    bindSelect('trackingDateBasis', taskDateBasis, value => { taskDateBasis = value; });
    bindSelect('trackingMonth', taskMonthFilter, value => { taskMonthFilter = value; taskDateFilter = ''; taskIncludeIncomplete = false; });
    bindSelect('taskDay', taskDateFilter, value => { taskDateFilter = value; taskMonthFilter = ''; taskIncludeIncomplete = false; });
    const incompleteToggle = document.getElementById('includeIncomplete'); incompleteToggle.checked = taskIncludeIncomplete;
    incompleteToggle.onchange = () => { taskIncludeIncomplete = incompleteToggle.checked; render(); };
    const moveDay = offset => { taskDateFilter = addDays(taskDateFilter || today(), offset); taskMonthFilter = ''; taskIncludeIncomplete = false; render(); };
    document.getElementById('previousTaskDay').onclick = () => moveDay(-1);
    document.getElementById('nextTaskDay').onclick = () => moveDay(1);
    document.getElementById('todayTaskDay').onclick = () => { taskDateFilter = today(); taskMonthFilter = ''; taskDateBasis = 'deadline'; taskIncludeIncomplete = true; render(); };
    document.getElementById('clearTaskFilters').onclick = () => { taskDateFilter = taskMonthFilter = ''; taskIncludeIncomplete = false; render(); };
    document.getElementById('showAllWork').onclick = () => { resetTrackingFilters(); render(); };
    document.getElementById('newTask').onclick = () => editTask(null, defaultTrackingDate());
    document.getElementById('newIncompleteTask').onclick = () => editTask(null, defaultTrackingDate(), {pending: true});
    const addSelected = document.getElementById('addSelectedTaskDay');
    if (addSelected) addSelected.onclick = () => editTask(null, taskDateFilter);
    b.querySelectorAll('[data-task]').forEach(button => { button.onclick = () => editTask(button.dataset.task); });
    b.querySelectorAll('[data-entry]').forEach(button => { button.onclick = () => editEntry(button.dataset.entry); });
    b.querySelectorAll('[data-request-rework]').forEach(button => { button.onclick = () => {
      const reason = prompt('What needs to be reworked on this design?');
      if (reason === null) return;
      const result = requestRework(button.dataset.requestRework, reason);
      if (result.error) alert(result.error); else render();
    }; });
    b.querySelectorAll('[data-add-task-date]').forEach(button => { button.onclick = () => editTask(null, button.dataset.addTaskDate); });
    b.querySelectorAll('[data-task-date]').forEach(field => { field.onchange = () => rows.some(task => task.plannedEntry && task.id === field.dataset.taskDate)
      ? updatePlannedEntryDate(field.dataset.taskDate, field.dataset.dateField, field.value)
      : updateTaskDate(field.dataset.taskDate, field.dataset.dateField, field.value); });
    const sheetRecord = id => state.tasks.find(item => item.id === id) || state.entries.find(item => item.id === id);
    b.querySelectorAll('[data-task-check]').forEach(field => field.onchange = () => { const record=sheetRecord(field.dataset.taskCheck); if(!record)return; record[field.dataset.checkField]=field.checked; const linked=record.entryId&&state.entries.find(item=>item.id===record.entryId); if(linked)linked[field.dataset.checkField]=field.checked; save(); });
    b.querySelectorAll('[data-task-text]').forEach(field => field.onchange = () => { const record=sheetRecord(field.dataset.taskText); if(!record)return; record[field.dataset.textField]=field.value; const linked=record.entryId&&state.entries.find(item=>item.id===record.entryId); if(linked)linked[field.dataset.textField]=field.value; save(); });
    document.getElementById('exportTasks').onclick = () => exportCsv(rows);
  }
  function exportCsv(rows) { const columns = ['deadline', 'postDate', 'clientId', 'kind', 'type', 'poc', 'title', 'writer', 'designer', 'assignee', 'reference', 'copy', 'priority', 'remarks', 'status', 'reworkCount', 'reworkTime', 'entryId']; const csv = [columns.join(','), ...rows.map(t => columns.map(c => { let v = c === 'clientId' ? client(t[c]) : ['poc', 'writer', 'designer', 'assignee'].includes(c) ? employee(t[c]) : c === 'reworkCount' ? reworkRounds(t).length : c === 'reworkTime' ? reworkSummary(t) : t[c] || ''; return '"' + String(v).replace(/"/g, '""') + '"' }).join(','))].join('\r\n'); let url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); let a = document.createElement('a'); a.href = url; a.download = 'DIGIVIK_Track_Sheet.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000) }
  // Client-wise date editor: the same calendar-filling workflow for BIM Mantra and every client.
  // Existing calendar entry IDs remain stable and their linked tasks are updated, not duplicated.
  function editCalendarDateInline(id, field, value) {
    const entry = state.entries.find(item => item.id === id);
    if (!entry || !canViewWorkItem(entry) || !['postDate', 'deadline'].includes(field)) return;
    const date = String(value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || new Date(date + 'T12:00:00Z').toISOString().slice(0,10) !== date) {
      alert('Select a valid date'); render(); return;
    }
    if (entry.kind === 'Ads' && field === 'postDate' && entry.runEnd && date > entry.runEnd) {
      alert('Ad start date cannot be later than its end date'); render(); return;
    }
    entry[field] = date;
    syncTask(entry); // Reuse existing entryId, never create a second task for the same post.
    log('Edited client calendar date', entry.title + ' · ' + field + ': ' + date);
    if (field === 'postDate') { month = date.slice(0, 7); selectedDay = date; }
    save(); render();
  }
  function datewiseClientEditor(kind, entries) {
    if (clientFilter === 'all') return '';
    const selected = state.clients.find(item => item.id === clientFilter);
    if (!selected) return '';
    const rows = entries.filter(entry => entry.clientId === selected.id).slice().sort((a,b) => a.postDate.localeCompare(b.postDate) || a.title.localeCompare(b.title));
    return `<div class="panel calendar-datewise-panel"><div class="toolbar"><div><h3>Date-wise calendar filling · ${esc(selected.name)}</h3><p class="muted">Choose any day above to add content. Edit posting and production dates below, or open full details. Saving syncs the existing Tracking Sheet task automatically.</p></div><button class="btn" id="datewiseAdd">+ Add content on ${esc(selectedDay.startsWith(month) ? selectedDay : month + '-01')}</button></div><div class="tablewrap"><table class="table calendar-datewise-table"><thead><tr><th>Post date</th><th>Production deadline</th><th>Content / task</th><th>Type</th><th>Assigned designer</th><th>Status</th><th>Actions</th></tr></thead><tbody>${rows.map(entry => `<tr><td><input type="date" aria-label="Posting date for ${esc(entry.title)}" data-client-entry-date="${esc(entry.id)}" data-field="postDate" value="${esc(entry.postDate)}"></td><td><input type="date" aria-label="Production deadline for ${esc(entry.title)}" data-client-entry-date="${esc(entry.id)}" data-field="deadline" value="${esc(entry.deadline || entry.postDate)}"></td><td><strong>${esc(entry.title)}</strong><br><small>${esc(selected.name)}</small></td><td>${esc(entry.type || entry.kind)}</td><td>${esc(employee(entry.designer || entry.assignee))}</td><td>${esc(entry.status || 'Planned')}</td><td><button class="linkbtn" data-client-entry-edit="${esc(entry.id)}">Edit details</button> <button class="linkbtn" data-client-entry-sheet="${esc(entry.postDate)}">Task Sheet</button></td></tr>`).join('') || '<tr><td colspan="7">No posts scheduled this month. Click a date above or Add content to fill this calendar.</td></tr>'}</tbody></table></div></div>`;
  }
  function bindDatewiseClientEditor(kind) {
    const add = document.getElementById('datewiseAdd');
    if (add) add.onclick = () => editEntry(null, kind, selectedDay.startsWith(month) ? selectedDay : month + '-01');
    document.querySelectorAll('[data-client-entry-date]').forEach(input => input.onchange = () => editCalendarDateInline(input.dataset.clientEntryDate, input.dataset.field, input.value));
    document.querySelectorAll('[data-client-entry-edit]').forEach(button => button.onclick = () => editEntry(button.dataset.clientEntryEdit));
    document.querySelectorAll('[data-client-entry-sheet]').forEach(button => button.onclick = () => openTrackingSheet(button.dataset.clientEntrySheet, clientFilter));
  }
  function calendar(b) { if (calendarViewMode !== 'month' && page !== 'Ads Calendar') return alternateCalendar(b); if (page === 'Ads Calendar') { adsDashboard(b, false); return; } let kind = page === 'Calendar' ? 'Feed' : page === 'Story Calendar' ? 'Story' : 'Ads'; let [year, mon] = month.split('-').map(Number), start = new Date(year, mon - 1, 1).getDay(), days = new Date(year, mon, 0).getDate(); let items = filtered(state.entries.filter(e => e.kind === kind && e.postDate.startsWith(month))); let cells = Array(start).fill('<div class="day empty"></div>'); for (let n = 1; n <= days; n++) { let d = month + '-' + String(n).padStart(2, '0'), on = items.filter(x => x.postDate === d); cells.push(`<button class="day ${selectedDay === d ? 'selected' : ''}" data-day="${d}" aria-label="View or add content for ${d}"><span class="date-head">${n}</span>${on.map(e => `<span class="entry" title="${esc(e.title)}">${esc(client(e.clientId))}: ${esc(e.title)}<small class="entry-owner">${e.designer ? 'Designer: ' + esc(employee(e.designer)) + (e.assignee && e.assignee !== e.designer ? ' · Owner: ' + esc(employee(e.assignee)) : '') : 'Owner: ' + esc(employee(e.assignee))}</small></span>`).join('')}</button>`) } b.innerHTML = `<div class="toolbar"><div class="controls"><button class="btn alt" id="prev">← Previous</button><b>${new Date(year, mon - 1, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</b><button class="btn alt" id="next">Next →</button></div><div class="controls"><button class="btn alt" id="commonTracking">Common Tracking Sheet</button><button class="btn" id="add">+ Add ${kind} entry</button></div></div><div class="toolbar">${filtersHtml()}<label>Calendar view<select id="calendarMode"><option value="month" ${calendarViewMode === 'month' ? 'selected' : ''}>Month</option><option value="week">Week</option><option value="day">Day</option></select></label></div><p class="muted" aria-live="polite">${personFilter === 'all' ? 'Employee calendar' : esc(employee(personFilter)) + ' · Employee calendar'} · ${items.length} planned item(s) this month</p>${items.length ? '' : calendarPlanNotice(kind)}<div class="panel calendar-panel"><div class="calendar">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(s => `<b class="muted" style="text-align:center">${s}</b>`).join('')}${cells.join('')}</div></div>${datewiseClientEditor(kind, items)}<div id="detail"></div>`; bindFilters(); bindDatewiseClientEditor(kind); document.getElementById('calendarMode').onchange = e => {calendarViewMode=e.target.value; render()}; document.getElementById('commonTracking').onclick = () => openTrackingSheet(); const plannedMonthButton = document.getElementById('openPlannedMonth'); if (plannedMonthButton) plannedMonthButton.onclick = () => { month = plannedMonthButton.dataset.month; selectedDay = ''; render(); }; document.getElementById('prev').onclick = () => shift(-1); document.getElementById('next').onclick = () => shift(1); document.getElementById('add').onclick = () => editEntry(null, kind, selectedDay.startsWith(month) ? selectedDay : today().startsWith(month) ? today() : month + '-01'); b.querySelectorAll('[data-day]').forEach(x => x.onclick = () => { selectedDay = x.dataset.day; details(selectedDay, kind); b.querySelectorAll('[data-day]').forEach(d => d.classList.toggle('selected', d.dataset.day === selectedDay)); document.getElementById('detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }); if (selectedDay.startsWith(month)) details(selectedDay, kind) } function shift(n) { let [y, m] = month.split('-').map(Number), d = new Date(y, m - 1 + n, 1); month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); selectedDay = ''; render() } function details(date, kind) { const box = document.getElementById('detail'); if (!box) return; let es = filtered(state.entries.filter(e => e.kind === kind && e.postDate === date)); box.innerHTML = `<div class="panel"><div class="toolbar"><h3>${esc(date)} · ${es.length} planned item(s)</h3><div class="controls"><button class="btn alt" id="trackCalendarDay">Task sheet for this date</button><button class="btn" id="addHere">+ Add on this date</button></div></div><p class="muted">Add or edit an entry on this date, then save to update its task sheet row.</p>${es.map(e => `<div class="notice"><b>${esc(client(e.clientId))} · ${esc(e.title)}</b><div class="muted">Posting: ${esc(e.postDate)} | Deadline: ${esc(e.deadline)} | POC: ${esc(employee(e.poc))} | Writer: ${esc(employee(e.writer))} | Designer: ${esc(employee(e.designer || (ownerRole(e) === 'Graphic Designer' ? e.assignee : '')))} | Owner: ${esc(employee(e.assignee))} | Manager: ${esc(employee(assignedPeople(e, 'Manager')[0]))} | ${esc(e.status)}</div><button class="linkbtn" data-entry="${e.id}">Edit / Reschedule</button></div>`).join('') || '<p class="muted">No items scheduled.</p>'}</div>`; document.getElementById('trackCalendarDay').onclick = () => openTrackingSheet(date, clientFilter); document.getElementById('addHere').onclick = () => editEntry(null, kind, date); box.querySelectorAll('[data-entry]').forEach(x => x.onclick = () => editEntry(x.dataset.entry)) }
  const input = (name, label, value, type = 'text') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${['title', 'postDate', 'deadline'].includes(name) ? 'required' : ''}></label>`; const sel = (name, label, values, value) => `<label>${label}<select name="${name}">${options(values, value)}</select></label>`;
  const userSel = (name, label, value, explicitRole) => {
    const role = explicitRole || { poc: 'POC', writer: 'Content Writer', designer: 'Graphic Designer', editor: 'Video Editor', ads: 'Ads Manager', manager: 'Manager', owner: 'Sales Manager' }[name];
    return `<label${name === 'assignee' ? ' data-owner-field' : ''}><span${name === 'assignee' ? ' data-owner-label' : ''}>${esc(label)}</span><select name="${name}"${role ? ` data-assignment-role="${esc(role)}"` : ''}>${role ? roleUserOpts(role, value) : userOpts(value, true)}</select></label>`;
  }; const clientSel = (v) => `<label>Client<select name="clientId" required>${clientOpts(v, true)}</select></label>`;
  function showModal(title, html, onSubmit, onDelete) { modal = document.createElement('div'); modal.className = 'modalouter'; modal.innerHTML = `<div class="modal"><div class="toolbar"><h2>${esc(title)}</h2><button class="btn alt" id="closeModal">✕ Close</button></div><form id="editForm"><div class="formgrid">${html}</div><div class="buttons">${onDelete ? '<button type="button" class="btn danger" id="deleteItem">Delete</button>' : ''}<button class="btn" type="submit">Save changes</button></div></form></div>`; document.body.append(modal); document.body.style.overflow = 'hidden'; modal.scrollTop = 0; modal.querySelector('.modal').scrollTop = 0; if (modal.querySelector('[name="assignee"]')) bindRoleOwnerSelect(); document.getElementById('closeModal').onclick = closeModal; modal.onclick = e => { if (e.target === modal) closeModal() }; document.getElementById('editForm').onsubmit = e => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.target)); delete data.referenceUpload; onSubmit(data); }; if (onDelete) document.getElementById('deleteItem').onclick = () => { if (confirm('Delete this record?')) onDelete() } } function closeModal() { modal?.remove(); modal = null; document.body.style.overflow = '' } const typeOpts = ['Static', 'Carousel', 'Reel', 'Video', 'Story', 'Ad Creative', 'Campaign', 'Changes', 'Menu', 'Other'].map(v => ({ value: v, label: v })); const priorityOpts = ['Low', 'Medium', 'High', 'Urgent'].map(v => ({ value: v, label: v })); const statusOpts = () => [...new Set([...productionStatuses, ...state.workflow])].map(v => ({ value: v, label: v }));
  function fields(x, calendarMode) {
    const role = ownerRole(x), designer = x.designer || (role === 'Graphic Designer' ? x.assignee : '');
    const calendarRequired = calendarMode === true || calendarMode === 'tracking-linked' || calendarMode === 'ads', createTracking = calendarMode === 'tracking';
    return `${clientSel(x.clientId)}${calendarMode === true ? sel('kind', 'Calendar', [{ value: 'Feed', label: 'Content / Feed' }, { value: 'Story', label: 'Story' }, { value: 'Ads', label: 'Ads' }], x.kind) : createTracking ? '<label>Calendar / source<select name="kind" data-task-source="true">' + options([{value: 'Standalone', label: 'Manual / pending task'}, {value: 'Feed', label: 'Feed calendar'}, {value: 'Story', label: 'Story calendar'}, {value: 'Ads', label: 'Ads calendar'}], x.kind) + '</select></label>' : '<input type="hidden" name="kind" value="' + esc(x.kind || 'Standalone') + '">' }
      ${input('title', 'Title / task description', x.title)}${sel('type', 'Creative type', typeOpts, x.type)}
      ${calendarRequired ? input('postDate', 'Publishing / posting date', x.postDate || '', 'date') : input('postDate', createTracking ? 'Posting date (required for calendar items)' : 'Publishing / posting date (optional)', x.postDate || '', 'date').replace('required', '')}
      ${calendarRequired ? input('deadline', 'Production deadline', x.deadline || today(), 'date') : input('deadline', 'Production deadline (optional)', x.deadline || '', 'date').replace('required', '')}
      ${userSel('poc', 'POC', x.poc)}${userSel('writer', 'Content responsible', x.writer)}
      ${userSel('designer', 'Graphic designer', designer)}
      ${userSel('assignee', role === 'Video Editor' ? 'Reel / video editor' : role, x.assignee, role)}
      <fieldset class="full ads-form-fields" data-ads-fields ${x.kind === 'Ads' ? '' : 'hidden disabled'}><legend>Ad campaign run</legend>
        <label>Ads manager<select name="adsOwner">${adsOwnerOptions(adsOwner(x))}</select></label>
        ${input('runEnd', 'Ad end date (optional; blank means start date only)', x.runEnd || '', 'date')}
        ${sel('adStatus', 'Ad run status', adsRunStatuses.map(status => ({value: status, label: status})), savedAdStatus(x))}
        <p class="muted">Posting date is the ad start date. Run status follows the dates and status you save.</p></fieldset>
      ${sel('priority', 'Priority', priorityOpts, x.priority)}${sel('status', 'Status', statusOpts(), x.status)}
      ${input('reference', 'Reference URL', x.reference || '')}<label>Reference image (optional, local browser only)<input type="file" name="referenceUpload" accept="image/*,application/pdf"></label>
      <label class="full">Copy<textarea name="copy">${esc(x.copy || '')}</textarea></label>
      <label class="full">Remarks / changes<textarea name="remarks">${esc(x.remarks || '')}</textarea></label>`;
  }
  function clientTeamDefaults(clientId, kind, type) {
    const c = state.clients.find(client => client.id === clientId) || {}, role = ownerRole({kind, type});
    return { poc: c.poc || '', writer: c.writer || '', designer: c.designer || '', assignee: (role === 'Graphic Designer' ? c.designer : role === 'Video Editor' ? c.editor : c.ads) || '' };
  }
  function bindRoleOwnerSelect() {
    const type = document.querySelector('#editForm [name="type"]'), kind = document.querySelector('#editForm [name="kind"]'), owner = document.querySelector('#editForm [name="assignee"]');
    const designer = document.querySelector('#editForm [name="designer"]'), clientSelect = document.querySelector('#editForm [name="clientId"]');
    const campaignFields = document.querySelector('#editForm [data-ads-fields]'), campaignOwner = document.querySelector('#editForm [name="adsOwner"]');
    if (!type || !owner) return;
    const showOwner = role => {
      const field = document.querySelector('#editForm [data-owner-field]');
      if (field) field.style.display = role === 'Graphic Designer' || (role === 'Ads Manager' && campaignFields && kind?.value === 'Ads') ? 'none' : '';
      const label = document.querySelector('#editForm [data-owner-label]');
      if (label) label.textContent = role === 'Video Editor' ? 'Reel / video editor' : role;
    };
    const update = () => {
      const role = ownerRole({ type: type.value, kind: kind?.value }), previous = owner.value;
      const sameRole = owner.dataset.assignmentRole === role;
      owner.innerHTML = roleUserOpts(role, previous, sameRole);
      const chosen = role === 'Graphic Designer' && designer ? designer.value : previous;
      owner.value = Array.from(owner.options).some(option => option.value === chosen) ? chosen : '';
      owner.dataset.assignmentRole = role;
      showOwner(role);
    };
    type.addEventListener('change', update); kind?.addEventListener('change', update);
    designer?.addEventListener('change', () => { if (ownerRole({type: type.value, kind: kind?.value}) === 'Graphic Designer') update(); });
    clientSelect?.addEventListener('change', () => {
      const defaults = clientTeamDefaults(clientSelect.value, kind?.value, type.value);
      for (const [name, role] of [['poc', 'POC'], ['writer', 'Content Writer'], ['designer', 'Graphic Designer']]) {
        const field = document.querySelector('#editForm [name="' + name + '"]');
        if (field) { field.innerHTML = roleUserOpts(role, defaults[name]); field.value = defaults[name]; }
      }
      const role = ownerRole({type: type.value, kind: kind?.value});
      owner.innerHTML = roleUserOpts(role, defaults.assignee);
      owner.value = defaults.assignee; owner.dataset.assignmentRole = role;
      if (campaignOwner) {
        const selected = me()?.role === 'Ads Manager' ? logged : state.clients.find(client => client.id === clientSelect.value)?.ads || '';
        campaignOwner.innerHTML = adsOwnerOptions(selected); campaignOwner.value = selected;
      }
      showOwner(role);
    });
    const postingDate = document.querySelector('#editForm [name="postDate"]');
    if (kind?.dataset.taskSource && postingDate) {
      const updatePostingRequirement = () => {
        postingDate.required = kind.value !== 'Standalone';
        if (postingDate.required && !postingDate.value) postingDate.value = document.querySelector('#editForm [name="deadline"]')?.value || '';
      };
      kind.addEventListener('change', updatePostingRequirement); updatePostingRequirement();
    }
    if (campaignFields) {
      const updateCampaignFields = () => { campaignFields.hidden = campaignFields.disabled = kind?.value !== 'Ads'; showOwner(owner.dataset.assignmentRole); };
      kind?.addEventListener('change', updateCampaignFields); updateCampaignFields();
    }
    showOwner(owner.dataset.assignmentRole);
  }
  function editEntry(id, kind = 'Feed', date = today(), preset = {}) {
    const entry = state.entries.find(item => item.id === id);
    if (entry && !canViewWorkItem(entry)) return;
    if (me()?.role === 'Ads Manager' && (entry ? !canEditAd(entry) : kind !== 'Ads')) return;
    const type = kind === 'Ads' ? 'Campaign' : kind === 'Story' ? 'Story' : 'Static';
    const clientId = clientFilter === 'all' ? '' : clientFilter;
    const value = entry || {clientId, kind, title: '', type, postDate: date, deadline: date,
      ...clientTeamDefaults(clientId, kind, type), priority: 'Medium', status: 'Planned', ...preset};
    showModal(value.kind === 'Ads' ? entry ? 'Edit ad campaign' : 'Add ad campaign' : entry ? 'Edit / Reschedule Calendar Entry' : 'Add Calendar Entry', fields(value, value.kind === 'Ads' ? 'ads' : true), form => {
      if (!form.clientId) { alert('Select a client'); return; }
      if (!form.postDate) { alert('Choose a posting date for this calendar item'); return; }
      if (form.kind === 'Story') form.deadline = addDays(form.postDate, -8);
      if (me()?.role === 'Ads Manager' && (form.kind !== 'Ads' || (entry && !canEditAd(entry)))) { alert('Your login can update only your Ads Calendar campaigns'); return; }
      const adError = prepareAdCampaign(form, entry);
      if (adError) { alert(adError); return; }
      if (ownerRole(form) === 'Graphic Designer') form.assignee = form.designer;
      const previousStatus = entry?.status || '';
      if (entry) Object.assign(entry, form);
      else { form.id = uid(); state.entries.push(form); }
      const savedTask = syncTask(entry || form);
      const referenceFile = modal?.querySelector('[name=referenceUpload]')?.files?.[0]; if (referenceFile) storeCreative('ref:'+savedTask.id,referenceFile).catch(err=>alert('Reference image was not saved: '+err.message));
      workflowNotification(savedTask, previousStatus);
      log(entry ? 'Edited calendar entry' : 'Created calendar entry', form.title);
      if (form.kind === 'Ads') { adsMonth = form.postDate.slice(0, 7); adsDay = form.postDate; }
      save(); closeModal(); month = form.postDate.slice(0, 7); selectedDay = form.postDate; render();
    }, entry ? () => {
      state.entries = state.entries.filter(item => item.id !== id);
      state.tasks = state.tasks.filter(task => task.entryId !== id);
      state.calendarPlannedTasks = state.calendarPlannedTasks.filter(task => task.entryId !== id);
      log('Deleted calendar entry', entry.title); save(); closeModal(); render();
    } : null);
  }
  function editTask(id, date = defaultTrackingDate(), creation = {}) {
    if (me()?.role === 'Ads Manager') return;
    const task = state.tasks.find(task => task.id === id);
    if (task && !canViewWorkItem(task)) return;
    const kind = creation.pending || taskKindFilter === 'all' ? 'Standalone' : taskKindFilter;
    const selectedPerson = state.employees.find(person => person.id === taskPersonFilter);
    const selectedRole = taskRoleFilter !== 'all' ? taskRoleFilter : selectedPerson ? ['Video Editor', 'Ads Manager', 'POC', 'Content Writer', 'Graphic Designer'].find(role => inStaffRole(selectedPerson, role)) || '' : '';
    const type = selectedRole === 'Video Editor' ? 'Reel' : kind === 'Ads' ? 'Campaign' : selectedRole === 'Ads Manager' ? 'Ad Creative' : kind === 'Story' ? 'Story' : 'Static';
    const clientId = taskClientFilter === 'all' ? '' : taskClientFilter;
    const defaults = clientTeamDefaults(clientId, kind, type);
    if (selectedPerson) {
      if (selectedRole === 'POC') defaults.poc = selectedPerson.id;
      else if (selectedRole === 'Content Writer') defaults.writer = selectedPerson.id;
      else if (inStaffRole(selectedPerson, 'Graphic Designer')) {
        defaults.designer = selectedPerson.id;
        if (ownerRole({kind, type}) === 'Graphic Designer') defaults.assignee = selectedPerson.id;
      } else if (['Video Editor', 'Ads Manager'].includes(selectedRole)) defaults.assignee = selectedPerson.id;
    }
    const value = task || {clientId, kind, title: '', type, postDate: kind !== 'Standalone' || taskDateBasis === 'postDate' ? date : '', deadline: date, ...defaults, priority: 'Medium', status: creation.pending ? 'To Do' : 'Not Received'};
    showModal(task ? 'Edit Tracking Task' : 'Add Task / Calendar Item', fields(value, task ? task.entryId ? 'tracking-linked' : false : 'tracking'), form => {
      if (!form.clientId) { alert('Select a client'); return; }
      if (form.kind !== 'Standalone' && !form.postDate) { alert('Choose a posting date for this calendar item'); return; }
      if (form.kind === 'Story') form.deadline = addDays(form.postDate, -8);
      const adError = prepareAdCampaign(form, task);
      if (adError) { alert(adError); return; }
      if (ownerRole(form) === 'Graphic Designer') form.assignee = form.designer;
      let savedTask, previousStatus = task?.status || '';
      if (task) {
        Object.assign(task, form);
        const entry = task.entryId && state.entries.find(entry => entry.id === task.entryId);
        if (entry) Object.assign(entry, form);
        savedTask = task;
      } else if (form.kind !== 'Standalone') {
        const entry = {id: uid(), createdAt: new Date().toISOString(), ...form}; state.entries.push(entry); syncTask(entry);
        savedTask = state.tasks.find(task => task.entryId === entry.id);
      } else {
        savedTask = {id: uid(), createdAt: new Date().toISOString(), ...form}; state.tasks.push(savedTask);
      }
      const referenceFile = modal?.querySelector('[name=referenceUpload]')?.files?.[0]; if (referenceFile) storeCreative('ref:'+savedTask.id,referenceFile).catch(err=>alert('Reference image was not saved: '+err.message));
      if (creation.pending) { taskKindFilter = 'all'; taskStatusFilter = 'Pending'; }
      workflowNotification(savedTask, previousStatus);
      focusTrackingTask(savedTask);
      log(task ? 'Updated task' : 'Created task', form.title);
      save(); closeModal(); render();
    }, task ? () => {
      if (task.entryId) { alert('Linked task: delete from calendar to remove both records.'); return; }
      state.tasks = state.tasks.filter(item => item.id !== id); save(); closeModal(); render();
    } : null);
  }
  function propagateClientTeamChange(clientId, previous, next) {
    for (const item of [...state.entries, ...state.tasks].filter(item => item.clientId === clientId)) {
      for (const field of ['poc', 'writer', 'designer']) {
        if (next[field] !== previous[field] && (!item[field] || item[field] === previous[field])) item[field] = next[field] || '';
      }
      const role = ownerRole(item), ownerField = role === 'Graphic Designer' ? 'designer' : role === 'Video Editor' ? 'editor' : 'ads';
      if (next[ownerField] !== previous[ownerField] && (!item.assignee || item.assignee === previous[ownerField])) item.assignee = next[ownerField] || '';
      if (role === 'Ads Manager' && next.ads !== previous.ads && (!item.adsOwner || item.adsOwner === previous.ads)) item.adsOwner = next.ads || '';
    }
  }
  function clients(b) {
    b.innerHTML = `<div class="toolbar"><p class="muted">Assign who handles each client; Admin can edit every client.</p><button class="btn" id="newClient">+ Add client</button></div><div class="panel tablewrap"><table class="table"><tr><th>Client</th><th>Manager</th><th>POC</th><th>Writer</th><th>Designer</th><th>Reel / video editor</th><th>Ads</th><th>Action</th></tr>${state.clients.map(client => `<tr><td>${esc(client.name)}${client.sourceUrl ? `<br><a href="${esc(client.sourceUrl)}" target="_blank" rel="noopener">Source calendar</a>` : ''}</td>${['manager', 'poc', 'writer', 'designer', 'editor', 'ads'].map(field => `<td>${esc(employee(client[field]))}</td>`).join('')}<td><button class="linkbtn" data-client="${client.id}">Edit team</button> <button class="linkbtn" data-client-calendar="${client.id}">Open calendar</button></td></tr>`).join('')}</table></div>`;
    document.getElementById('newClient').onclick = () => editClient();
    b.querySelectorAll('[data-client]').forEach(button => button.onclick = () => editClient(button.dataset.client));
    b.querySelectorAll('[data-client-calendar]').forEach(button => button.onclick = () => openClientCalendar(button.dataset.clientCalendar));
  }
  function editClient(id) {
    const existing = state.clients.find(client => client.id === id);
    const value = existing || {name: '', manager: '', poc: '', writer: '', designer: '', editor: '', ads: '', active: true};
    showModal(existing ? 'Edit client and assigned team' : 'Add client', `${input('name', 'Client name', value.name)}${userSel('manager', 'Manager', value.manager)}${userSel('poc', 'POC', value.poc)}${userSel('writer', 'Content writer', value.writer)}${userSel('designer', 'Graphic designer', value.designer)}${userSel('editor', 'Reel / video editor', value.editor)}${userSel('ads', 'Ads manager', value.ads)}`, form => {
      if (!form.name.trim()) { alert('Enter a client name'); return; }
      if (existing) { const previous = {...existing}; propagateClientTeamChange(existing.id, previous, form); Object.assign(existing, form); }
      else state.clients.push({id: uid(), active: true, ...form});
      log('Updated client team', form.name); save(); closeModal(); render();
    }, existing ? () => {
      if (state.entries.some(entry => entry.clientId === id)) { alert('Client has calendar entries: remove or reassign those before deleting.'); return; }
      state.clients = state.clients.filter(client => client.id !== id); save(); closeModal(); render();
    } : null);
  }
  const adsRunStatuses = ['Scheduled', 'Running', 'Paused', 'Completed'];
  let adsMonth = today().slice(0, 7), adsDay = today(), adsClientFilter = 'all', adsPersonFilter = 'all';
  function resetAdsView() { adsMonth = today().slice(0, 7); adsDay = today(); adsClientFilter = adsPersonFilter = 'all'; }
  function adsOwner(entry) {
    if (entry.adsOwner !== undefined) return entry.adsOwner;
    const assignee = state.employees.find(person => person.id === entry.assignee);
    if (assignee?.role === 'Ads Manager') return assignee.id;
    return state.clients.find(client => client.id === entry.clientId)?.ads || '';
  }
  function adsOwnerOptions(selected) {
    const people = [...roleUsers('Ads Manager')];
    for (const person of state.employees.filter(person => person.active && person.role === 'Ads Manager')) {
      if (!people.some(item => item.id === person.id)) people.push(person);
    }
    const current = selected && selected !== 'all' && !people.some(person => person.id === selected)
      ? `<option value="${esc(selected)}" selected hidden>${esc(employee(selected))} · current assignment</option>` : '';
    return options([{value: '', label: 'Unassigned'}, ...people.map(person => ({value: person.id, label: person.name}))], selected) + current;
  }
  const canEditAd = entry => !!(can('Ads Calendar') && entry?.kind === 'Ads' && (me()?.role !== 'Ads Manager' || adsOwner(entry) === logged));
  const visibleAdCampaigns = () => state.entries.filter(canEditAd);
  const savedAdStatus = entry => entry.adStatus || (adsRunStatuses.includes(entry.status) ? entry.status : 'Scheduled');
  function adRunStatus(entry, date = today()) {
    const status = savedAdStatus(entry);
    if (status === 'Paused' || status === 'Completed') return status;
    if (!entry.postDate || date < entry.postDate) return 'Scheduled';
    if (date > (entry.runEnd || entry.postDate)) return 'Completed';
    return status === 'Running' ? 'Running' : 'Scheduled';
  }
  function prepareAdCampaign(form, original) {
    if (form.kind !== 'Ads') return '';
    const validDate = date => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date + 'T12:00:00Z'))
      && new Date(date + 'T12:00:00Z').toISOString().slice(0, 10) === date;
    if (!validDate(form.postDate)) return 'Choose a valid ad start date';
    const end = form.runEnd ?? original?.runEnd ?? '';
    if (end && (!validDate(end) || end < form.postDate)) return 'Ad end date must be a valid date on or after the start date';
    const status = form.adStatus ?? savedAdStatus(original || {});
    if (!adsRunStatuses.includes(status)) return 'Choose Scheduled, Running, Paused or Completed';
    const assigned = form.adsOwner ?? (ownerRole(form) === 'Ads Manager' && form.assignee !== undefined ? form.assignee : adsOwner({...original, ...form}));
    if (me()?.role === 'Ads Manager' && assigned !== logged) return 'Your login can manage only campaigns assigned to you';
    const person = state.employees.find(person => person.id === assigned);
    if (assigned && !(person?.active && person.role === 'Ads Manager') && assigned !== adsOwner(original || {})) return 'Select an active Ads Manager';
    Object.assign(form, {adsOwner: assigned, runEnd: end, adStatus: status});
    if (ownerRole(form) === 'Ads Manager') form.assignee = assigned;
    return '';
  }
  function setAdRunStatus(id, status) {
    const entry = state.entries.find(entry => entry.id === id);
    if (!canEditAd(entry)) return {error: 'You can update only your assigned ad campaigns.'};
    const form = {...entry, adStatus: status}, error = prepareAdCampaign(form, entry);
    if (error) return {error};
    Object.assign(entry, form); syncTask(entry);
    log('Updated ad run status', entry.title + ' · ' + status); save();
    return {entry};
  }
  function editAdCampaign(id, date = adsDay) {
    const entry = id && state.entries.find(entry => entry.id === id);
    if (!can('Ads Calendar') || (id && !canEditAd(entry))) return;
    const clientId = adsClientFilter === 'all' ? '' : adsClientFilter;
    const owner = me()?.role === 'Ads Manager' ? logged : adsPersonFilter !== 'all' ? adsPersonFilter : state.clients.find(client => client.id === clientId)?.ads || '';
    editEntry(id, 'Ads', date, {clientId, ...clientTeamDefaults(clientId, 'Ads', 'Campaign'), assignee: owner, adsOwner: owner, adStatus: 'Scheduled', runEnd: ''});
  }
  function adsDashboard(b, dashboard = true) {
    if (!can('Ads Calendar')) { b.innerHTML = '<p class="muted">Your login cannot access ad campaigns.</p>'; return; }
    const [year, mon] = adsMonth.split('-').map(Number), days = new Date(year, mon, 0).getDate();
    const first = adsMonth + '-01', last = adsMonth + '-' + String(days).padStart(2, '0');
    if (!adsDay.startsWith(adsMonth)) adsDay = first;
    const all = visibleAdCampaigns().filter(entry => (adsClientFilter === 'all' || entry.clientId === adsClientFilter)
      && (me()?.role === 'Ads Manager' || adsPersonFilter === 'all' || adsOwner(entry) === adsPersonFilter));
    const items = all.filter(entry => entry.postDate && entry.postDate <= last && (entry.runEnd || entry.postDate) >= first);
    const onDate = date => items.filter(entry => entry.postDate <= date && (entry.runEnd || entry.postDate) >= date);
    const running = all.filter(entry => adRunStatus(entry) === 'Running');
    const badge = (entry, date) => { const status = adRunStatus(entry, date); return `<span class="chip ads-status-${status.toLowerCase()}">${status}</span>`; };
    const card = (entry, date) => `<article class="ads-campaign-card"><div class="toolbar"><div><h4>${esc(client(entry.clientId))} · ${esc(entry.title)}</h4><p class="muted">Ads manager: ${esc(employee(adsOwner(entry)))} · ${esc(entry.postDate)}${entry.runEnd ? ' to ' + esc(entry.runEnd) : ''}</p></div>${badge(entry, date)}</div>
      ${entry.copy ? `<p class="ads-campaign-copy">${esc(entry.copy)}</p>` : ''}<div class="controls"><button class="linkbtn" data-edit-ad="${esc(entry.id)}">Edit campaign</button>
      <label>Run status<select data-ad-run-status="${esc(entry.id)}" aria-label="Ad run status for ${esc(entry.title)}">${options(adsRunStatuses.map(status => ({value: status, label: status})), savedAdStatus(entry))}</select></label></div></article>`;
    const cells = Array(new Date(year, mon - 1, 1).getDay()).fill('<div class="day empty"></div>');
    for (let number = 1; number <= days; number++) {
      const date = adsMonth + '-' + String(number).padStart(2, '0');
      cells.push(`<button class="day ${adsDay === date ? 'selected' : ''}" data-ads-day="${date}" aria-label="View ads for ${date}"><span class="date-head">${number}</span>${onDate(date).map(entry => `<span class="entry">${esc(client(entry.clientId))}: ${esc(entry.title)}<small class="entry-owner">${esc(employee(adsOwner(entry)))} · ${adRunStatus(entry, date)}</small></span>`).join('')}</button>`);
    }
    b.innerHTML = `<div class="toolbar"><div><h3>${dashboard ? 'Ads Manager Dashboard' : 'Ads Calendar'}</h3><p class="muted">Date-wise ad campaigns and run status. Status reflects the dates and status you save.</p></div><div class="controls">${dashboard ? '<button class="btn alt" id="openAdsCalendar">Ads Calendar</button>' : ''}<button class="btn" id="newAdCampaign">+ Add ad on ${esc(adsDay)}</button></div></div>
      <div class="toolbar"><div class="controls"><button class="btn alt" id="previousAdsMonth">← Previous</button><label>Campaign month<input id="adsMonth" type="month" value="${adsMonth}"></label><button class="btn alt" id="nextAdsMonth">Next →</button><button class="btn alt" id="adsToday">Today</button>
      <label>Client<select id="adsClient"><option value="all">All clients</option>${clientOpts(adsClientFilter)}</select></label>${me()?.role !== 'Ads Manager' ? `<label>Ads manager<select id="adsPerson"><option value="all">All ads managers</option>${adsOwnerOptions(adsPersonFilter)}</select></label>` : ''}</div></div>
      <div class="stats"><div class="card">Campaigns this month<b>${items.length}</b></div><div class="card">Running today<b>${running.length}</b></div><div class="card">Scheduled this month<b>${items.filter(entry => adRunStatus(entry) === 'Scheduled').length}</b></div><div class="card">Paused this month<b>${items.filter(entry => adRunStatus(entry) === 'Paused').length}</b></div></div>
      <div class="panel"><h3>Ads running today · ${esc(today())}</h3><div class="ads-campaign-list">${running.map(entry => card(entry, today())).join('') || '<p class="muted">No ads marked Running for today.</p>'}</div></div>
      <div class="panel calendar-panel"><h3>${new Date(year, mon - 1, 1).toLocaleString('en-IN', {month: 'long', year: 'numeric'})}</h3><div class="calendar">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => `<b class="muted" style="text-align:center">${day}</b>`).join('')}${cells.join('')}</div></div>
      <div class="panel" id="adsDayDetails"><div class="toolbar"><h3>${esc(dateLabel(adsDay))} · ${onDate(adsDay).length} ad(s)</h3><button class="btn" id="addAdOnDate">+ Add ad on this date</button></div><div class="ads-campaign-list">${onDate(adsDay).map(entry => card(entry, adsDay)).join('') || '<p class="muted">No ads scheduled on this date.</p>'}</div></div>`;
    const moveMonth = amount => { const date = new Date(year, mon - 1 + amount, 1); adsMonth = date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0'); adsDay = adsMonth + '-01'; render(); };
    document.getElementById('previousAdsMonth').onclick = () => moveMonth(-1);
    document.getElementById('nextAdsMonth').onclick = () => moveMonth(1);
    document.getElementById('adsMonth').onchange = event => { if (/^\d{4}-\d{2}$/.test(event.target.value)) { adsMonth = event.target.value; adsDay = adsMonth + '-01'; render(); } };
    document.getElementById('adsToday').onclick = () => { adsMonth = today().slice(0, 7); adsDay = today(); render(); };
    const clientSelect = document.getElementById('adsClient'); clientSelect.value = adsClientFilter;
    clientSelect.onchange = () => {
      adsClientFilter = clientSelect.value;
      const preferredMonth = state.clients.find(client => client.id === adsClientFilter)?.calendarMonth;
      if (/^\d{4}-(0[1-9]|1[0-2])$/.test(preferredMonth || '')) {
        adsMonth = preferredMonth; adsDay = preferredMonth + '-01';
      }
      render();
    };
    if (me()?.role !== 'Ads Manager') { const person = document.getElementById('adsPerson'); person.value = adsPersonFilter; person.onchange = () => { adsPersonFilter = person.value; render(); }; }
    if (dashboard) document.getElementById('openAdsCalendar').onclick = () => { page = 'Ads Calendar'; render(); };
    document.getElementById('newAdCampaign').onclick = document.getElementById('addAdOnDate').onclick = () => editAdCampaign(null, adsDay);
    b.querySelectorAll('[data-ads-day]').forEach(button => { button.onclick = () => { adsDay = button.dataset.adsDay; render(); document.getElementById('adsDayDetails')?.scrollIntoView({block: 'nearest', behavior: 'smooth'}); }; });
    b.querySelectorAll('[data-edit-ad]').forEach(button => { button.onclick = () => editAdCampaign(button.dataset.editAd); });
    b.querySelectorAll('[data-ad-run-status]').forEach(select => { select.onchange = () => { const result = setAdRunStatus(select.dataset.adRunStatus, select.value); if (result.error) alert(result.error); render(); }; });
  }
  const salesStages = ['Cold', 'Warm', 'Hot', 'Converted'];
  let salesOwnerFilter = 'all', salesSearch = '', salesNotice = '', draggingLead = '';
  function resetSalesView() { salesOwnerFilter = 'all'; salesSearch = salesNotice = draggingLead = ''; }
  const manageSalesTeam = () => ['Admin', 'Admin Manager', 'CEO Manager', 'Sales Manager'].includes(me()?.role);
  const canEditLead = lead => !!(can('Leads') && lead && (manageSalesTeam() || lead.owner === logged));
  const visibleSalesLeads = () => can('Leads') ? state.leads.filter(canEditLead) : [];
  function salesRows() {
    const query = salesSearch.trim().toLowerCase();
    return visibleSalesLeads().filter(lead => (!manageSalesTeam() || salesOwnerFilter === 'all' || (lead.owner || '') === salesOwnerFilter)
      && (!query || [lead.company, lead.name, lead.email, lead.phone, lead.notes, employee(lead.owner)].some(value => String(value || '').toLowerCase().includes(query))))
      .sort((a, b) => (a.followUp || '9999').localeCompare(b.followUp || '9999') || (a.company || a.name || '').localeCompare(b.company || b.name || ''));
  }
  function linkSalesClient(lead) {
    const company = (lead.company || lead.name).trim().toLowerCase();
    let account = state.clients.find(client => client.id === lead.clientId)
      || state.clients.find(client => client.name.trim().toLowerCase() === company);
    if (!account) {
      account = {id: uid(), name: lead.company || lead.name, active: true, manager: '', poc: '', writer: '', designer: '', editor: '', ads: '',
        salesOwner: lead.owner, salesLeadId: lead.id, contactName: lead.name, email: lead.email || '', phone: lead.phone || ''};
      state.clients.push(account);
    }
    lead.clientId = account.id;
    if (account.salesLeadId === lead.id) Object.assign(account, {name: lead.company || lead.name,
      salesOwner: lead.owner, contactName: lead.name, email: lead.email || '', phone: lead.phone || ''});
    lead.convertedAt ||= new Date().toISOString();
    return account;
  }
  function saveSalesLead(id, form) {
    if (!can('Leads')) return {error: 'Your login cannot manage sales leads.'};
    const existing = id ? state.leads.find(lead => lead.id === id) : null;
    if (id && !canEditLead(existing)) return {error: 'You can update only leads assigned to your sales login.'};
    const owner = form.owner ?? existing?.owner ?? logged;
    if (!manageSalesTeam() && owner !== logged) return {error: 'You can assign leads only to your own sales login.'};
    const currentOwner = state.employees.find(person => person.id === owner);
    if (owner && !(currentOwner?.active && ['Sales Manager', 'Sales Executive'].includes(currentOwner.role)) && owner !== existing?.owner)
      return {error: 'Select an active Sales Manager or Sales Executive as owner.'};
    const details = {name: String(form.name || '').trim(), company: String(form.company || '').trim(), owner,
      status: form.status, email: String(form.email || '').trim().toLowerCase(), phone: String(form.phone || '').trim(),
      followUp: String(form.followUp || ''), notes: String(form.notes || '').trim()};
    if (!details.name || !details.company) return {error: 'Enter the lead/contact name and company/client name.'};
    if (!salesStages.includes(details.status)) return {error: 'Choose Cold, Warm, Hot or Converted.'};
    if (details.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(details.email)) return {error: 'Enter a valid contact email.'};
    if (details.followUp && (!/^\d{4}-\d{2}-\d{2}$/.test(details.followUp) || Number.isNaN(Date.parse(details.followUp + 'T12:00:00Z'))
      || new Date(details.followUp + 'T12:00:00Z').toISOString().slice(0, 10) !== details.followUp)) return {error: 'Choose a valid follow-up date.'};
    const amount = String(form.value ?? '').trim();
    if (amount && (!Number.isFinite(Number(amount)) || Number(amount) < 0)) return {error: 'Deal value must be zero or a positive amount.'};
    details.value = amount ? Number(amount) : '';
    const lead = existing || {id: uid(), createdAt: new Date().toISOString(), createdBy: logged};
    const previousStatus = existing?.status;
    Object.assign(lead, details, {updatedAt: new Date().toISOString(), updatedBy: logged});
    if (!existing) state.leads.push(lead);
    if (lead.status === 'Converted') linkSalesClient(lead);
    log(!existing ? 'Created sales lead' : previousStatus !== lead.status ? 'Changed sales stage' : 'Updated sales lead', lead.company + ' · ' + lead.status + ' · ' + employee(lead.owner));
    save();
    return {lead};
  }
  function moveSalesLead(id, status) {
    const lead = state.leads.find(lead => lead.id === id);
    if (!canEditLead(lead)) return {error: 'You can update only leads assigned to your sales login.'};
    return saveSalesLead(id, {...lead, status});
  }
  function deleteSalesLead(id) {
    const lead = state.leads.find(lead => lead.id === id);
    if (!canEditLead(lead)) return {error: 'You can update only leads assigned to your sales login.'};
    if (lead.clientId || lead.status === 'Converted') return {error: 'This lead has been converted. Keep its sales history and manage the client from Clients.'};
    state.leads = state.leads.filter(item => item.id !== id);
    log('Deleted sales lead', lead.company || lead.name); save();
    return {};
  }
  function editLead(id, stage = 'Cold') {
    if (!can('Leads')) return;
    const lead = id ? state.leads.find(item => item.id === id) : null;
    if (id && !canEditLead(lead)) { salesNotice = 'You can update only leads assigned to your sales login.'; return; }
    const defaultOwner = !manageSalesTeam() || ['Sales Manager', 'Sales Executive'].includes(me()?.role) ? logged : '';
    const selectedOwner = manageSalesTeam() && salesOwnerFilter !== 'all' ? salesOwnerFilter : defaultOwner;
    const value = lead || {name: '', company: '', owner: selectedOwner, status: salesStages.includes(stage) ? stage : 'Cold'};
    const ownerField = manageSalesTeam() ? userSel('owner', 'Sales employee', value.owner)
      : `<input name="owner" type="hidden" value="${esc(logged)}"><label>Sales employee<input value="${esc(employee(logged))}" readonly></label>`;
    showModal(lead ? 'Update client lead' : 'Add client lead', `<div id="salesLeadError" class="full notice" role="alert" hidden></div>
      ${input('company', 'Company / client name', value.company).replace('<input', '<input required')}${input('name', 'Lead / contact name', value.name).replace('<input', '<input required')}
      ${ownerField}${sel('status', 'Sales stage', salesStages.map(status => ({value: status, label: status})), value.status)}
      ${input('phone', 'Contact phone (optional)', value.phone || '', 'tel')}${input('email', 'Contact email (optional)', value.email || '', 'email')}
      ${input('followUp', 'Next follow-up (optional)', value.followUp || '', 'date')}
      <label>Deal value in INR (optional)<input name="value" type="number" min="0" step="0.01" value="${esc(value.value ?? '')}"></label>
      <label class="full">Sales notes / next action<textarea name="notes">${esc(value.notes || '')}</textarea></label>
      ${value.clientId ? `<p class="full muted">Linked client: ${esc(client(value.clientId))}</p>` : ''}
      ${value.updatedAt ? `<p class="full muted">Last updated by ${esc(employee(value.updatedBy))}</p>` : ''}`, form => {
      const result = saveSalesLead(id, form);
      if (result.error) { const error = document.getElementById('salesLeadError'); error.textContent = result.error; error.hidden = false; error.scrollIntoView({block: 'nearest'}); return; }
      salesNotice = result.lead.status === 'Converted' ? 'Lead converted and linked to ' + client(result.lead.clientId) + '.' : 'Lead saved in ' + result.lead.status + '.';
      closeModal(); render();
    }, lead && !lead.clientId && lead.status !== 'Converted' ? () => {
      const result = deleteSalesLead(id);
      if (result.error) { salesNotice = result.error; return; }
      salesNotice = 'Lead removed.'; closeModal(); render();
    } : null);
  }
  function leads(b) { salesBoard(b); }
  function salesBoard(b, dashboard = false) {
    if (!can('Leads')) { b.innerHTML = '<p class="muted">Your login cannot access sales leads.</p>'; return; }
    const rows = salesRows(), due = lead => lead.status !== 'Converted' && lead.followUp && lead.followUp <= today();
    const card = lead => `<article class="sales-card" draggable="true" data-sales-lead="${esc(lead.id)}" aria-label="${esc(lead.company || lead.name)} lead">
      <div class="sales-card-heading"><h4>${esc(lead.company || lead.name)}</h4><span class="sales-drag-handle" aria-hidden="true">⋮⋮</span></div>
      <p class="sales-contact">${esc(lead.name)}</p>${lead.phone || lead.email ? `<p class="muted sales-contact">${[lead.phone, lead.email].filter(Boolean).map(esc).join('<br>')}</p>` : ''}
      <span class="chip">${esc(employee(lead.owner))}</span>${lead.value !== '' && lead.value != null ? `<span class="sales-value">${esc(Number(lead.value).toLocaleString('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 2}))}</span>` : ''}
      ${lead.followUp ? `<p class="sales-followup ${due(lead) ? 'sales-followup-due' : ''}">Follow-up: ${esc(lead.followUp)}${due(lead) ? ' · Due' : ''}</p>` : ''}
      ${lead.notes ? `<p class="sales-notes">${esc(lead.notes)}</p>` : ''}${lead.clientId ? `<p class="sales-linked">Client: ${esc(client(lead.clientId))}</p>` : ''}
      ${lead.updatedBy ? `<p class="muted">Updated by ${esc(employee(lead.updatedBy))}</p>` : ''}
      <div class="sales-card-actions"><button class="linkbtn" data-edit-lead="${esc(lead.id)}">Edit details</button>
      <label>Move to<select data-lead-stage="${esc(lead.id)}" aria-label="Sales stage for ${esc(lead.company || lead.name)}">${options(salesStages.map(status => ({value: status, label: status})), lead.status)}</select></label></div></article>`;
    const knownOwners = [...new Set(visibleSalesLeads().map(lead => lead.owner).filter(Boolean))];
    const owners = [...roleUsers('Sales Manager'), ...knownOwners.filter(id => !roleUsers('Sales Manager').some(person => person.id === id)).map(id => ({id, name: employee(id)}))];
    b.innerHTML = `<div class="toolbar"><div><h3>${dashboard ? 'Sales Manager Dashboard' : 'Client lead board'}</h3><p class="muted">${manageSalesTeam() ? 'Team pipeline · assign leads and track each sales employee.' : 'My pipeline · update leads assigned to your login.'} Drag cards between stages or use Move to.</p></div><button class="btn" id="addLead">+ Add client lead</button></div>
      ${salesNotice ? `<div class="notice" role="status">${esc(salesNotice)}</div>` : ''}
      <div class="toolbar"><div class="controls">${manageSalesTeam() ? `<label>Sales employee<select id="salesOwner"><option value="all">All sales employees</option><option value="">Unassigned</option>${options(owners.map(person => ({value: person.id, label: person.name})), salesOwnerFilter)}</select></label>` : ''}
      <label>Search leads<input id="salesSearch" type="search" placeholder="Client, contact or notes" value="${esc(salesSearch)}"></label><button class="btn alt" id="searchSales">Search</button><button class="btn alt" id="resetSales">Clear filters</button></div></div>
      <div class="stats"><div class="card">Visible leads<b>${rows.length}</b></div><div class="card">Hot leads<b>${rows.filter(lead => lead.status === 'Hot').length}</b></div><div class="card">Follow-ups due<b>${rows.filter(due).length}</b></div><div class="card">Converted<b>${rows.filter(lead => lead.status === 'Converted').length}</b></div></div>
      <div class="sales-board" aria-label="Sales lead pipeline">${salesStages.map(stage => { const items = rows.filter(lead => (salesStages.includes(lead.status) ? lead.status : 'Cold') === stage); return `<section class="sales-column sales-${stage.toLowerCase()}" data-sales-stage="${stage}" aria-label="${stage} leads"><div class="sales-column-heading"><h3>${stage}</h3><span class="chip">${items.length}</span></div><div class="sales-card-list">${items.map(card).join('') || '<p class="muted sales-empty">No leads in this stage.</p>'}</div>${stage !== 'Converted' ? `<button class="linkbtn sales-add" data-add-lead-stage="${stage}">+ Add lead</button>` : ''}</section>`; }).join('')}</div>`;
    document.getElementById('addLead').onclick = () => editLead();
    const owner = manageSalesTeam() && document.getElementById('salesOwner');
    if (owner) { owner.value = salesOwnerFilter; owner.onchange = () => { salesOwnerFilter = owner.value; salesNotice = ''; render(); }; }
    const search = document.getElementById('salesSearch');
    const applySearch = () => { salesSearch = search.value; salesNotice = ''; render(); };
    document.getElementById('searchSales').onclick = applySearch;
    search.onkeydown = event => { if (event.key === 'Enter') { event.preventDefault(); applySearch(); } };
    document.getElementById('resetSales').onclick = () => { resetSalesView(); render(); };
    const move = (id, status) => { const result = moveSalesLead(id, status); salesNotice = result.error || (status === 'Converted' ? 'Lead converted and linked to ' + client(result.lead.clientId) + '.' : 'Lead moved to ' + status + '.'); render(); };
    b.querySelectorAll('[data-edit-lead]').forEach(button => { button.onclick = () => editLead(button.dataset.editLead); });
    b.querySelectorAll('[data-add-lead-stage]').forEach(button => { button.onclick = () => editLead(null, button.dataset.addLeadStage); });
    b.querySelectorAll('[data-lead-stage]').forEach(select => { select.onchange = () => move(select.dataset.leadStage, select.value); });
    b.querySelectorAll('[data-sales-lead]').forEach(item => {
      item.ondragstart = event => { draggingLead = item.dataset.salesLead; event.dataTransfer.setData('text/plain', draggingLead); event.dataTransfer.effectAllowed = 'move'; };
      item.ondragend = () => { draggingLead = ''; b.querySelectorAll('[data-sales-stage]').forEach(column => column.classList.remove('sales-drop-target')); };
    });
    b.querySelectorAll('[data-sales-stage]').forEach(column => {
      column.ondragover = event => { if (!draggingLead) return; event.preventDefault(); column.classList.add('sales-drop-target'); };
      column.ondragleave = () => column.classList.remove('sales-drop-target');
      column.ondrop = event => { event.preventDefault(); column.classList.remove('sales-drop-target'); const id = draggingLead; draggingLead = ''; if (id) move(id, column.dataset.salesStage); };
    });
  }
  function openClientCalendar(clientId) {
    const c = state.clients.find(client => client.id === clientId);
    clientFilter = clientId; personFilter = 'all'; staffRoleFilter = 'all';
    month = c?.calendarMonth || today().slice(0, 7); selectedDay = ''; page = 'Calendar'; render();
  }
  function responsibility(b) { b.innerHTML = `<div class="panel"><h3>Client-wise responsibilities and progress</h3><div class="tablewrap"><table class="table"><tr>${['Client', 'Manager', 'POC', 'Writer', 'Designer', 'Reel / video editor', 'Ads Manager', 'Pending', 'Overdue', '15-day feed coverage'].map(h => `<th>${h}</th>`).join('')}</tr>${state.clients.map(c => { let ct = state.tasks.filter(t => t.clientId === c.id), coverage = Array.from({ length: 15 }, (_, i) => addDays(today(), i + 1)).filter(d => state.entries.some(e => e.clientId === c.id && e.kind === 'Feed' && e.postDate === d)).length; return `<tr><td><b>${esc(c.name)}</b></td>${['manager', 'poc', 'writer', 'designer', 'editor', 'ads'].map(k => `<td>${esc(employee(c[k]))}</td>`).join('')}<td>${ct.filter(t => !['Published', 'Done'].includes(t.status)).length}</td><td>${ct.filter(isOverdue).length}</td><td><span class="chip ${coverage < 15 ? 'warn' : 'green'}">${coverage}/15 days</span></td></tr>` }).join('')}</table></div></div>` }
  function alerts(b) { let a = alertItems(); b.innerHTML = `<div class="panel"><h3>Client workflow, calendar and deadline notifications</h3><p class="muted">Workflow changes are shown to the assigned manager, POC, content writer, designer/editor, and company-wide to CEO/Admin accounts. These are in-app notices, not email, push or background notifications.</p><div class="tablewrap"><table class="table"><tr><th>Type</th><th>Client</th><th>Changed / responsible</th><th>Issue</th></tr>${a.map(x => `<tr><td><span class="chip ${x.kind === 'Task overdue' ? 'red' : x.kind.startsWith('Workflow') ? 'green' : 'warn'}">${esc(x.kind)}</span></td><td>${esc(x.client)}</td><td>${esc(x.who)}</td><td>${esc(x.detail)}</td></tr>`).join('')}</table></div></div>` }
  function generateDemoPassword() { const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$'; const bytes = new Uint32Array(14); if (window.crypto?.getRandomValues) { window.crypto.getRandomValues(bytes) } else { throw new Error('Secure random generator unavailable') } return Array.from(bytes, n => alphabet[n % alphabet.length]).join('') }
  let employeeNotice = '';
  function createEmployeeAccounts(rows) {
    if (me()?.role !== 'Admin') return {errors: ['Only Admin can create employee accounts.'], created: []};
    const errors = [], accounts = [], emails = new Set(state.employees.map(person => person.email.trim().toLowerCase()));
    const passwords = new Set(state.employees.filter(hasEmployeePassword).map(person => person.password));
    for (const [index, row] of rows.entries()) {
      const name = String(row.name || '').trim(), email = String(row.email || '').trim().toLowerCase();
      const password = String(row.password || '');
      if (!name && !email && !password) continue;
      const label = 'Employee ' + (row.rowNumber || index + 1) + ': ';
      if (!name) errors.push(label + 'enter a full name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push(label + 'enter a valid email address.');
      if (!password.trim() || password.length < 8) errors.push(label + 'use a password of at least 8 characters.');
      if (password && password !== password.trim()) errors.push(label + 'remove spaces from the beginning or end of the password.');
      if (password && passwords.has(password)) errors.push(label + 'choose a password not used by another employee.');
      if (!roles.includes(row.role)) errors.push(label + 'select a valid role.');
      if (!['true', 'false'].includes(String(row.active))) errors.push(label + 'select Active or Disabled access.');
      if (email && emails.has(email)) errors.push(label + 'this email is already used by an existing account or another row.');
      if (email) emails.add(email);
      if (password) passwords.add(password);
      accounts.push({name, email, password, role: row.role, active: String(row.active) === 'true'});
    }
    if (!accounts.length) errors.push('Enter at least one employee account.');
    if (errors.length) return {errors, created: []};
    const created = accounts.map(account => ({id: uid(), ...account}));
    state.employees.push(...created);
    log('Created employee accounts', created.length + ' accounts');
    save();
    return {errors: [], created};
  }
  function editEmployees() {
    if (me()?.role !== 'Admin') return;
    let nextRow = 0;
    showModal('Add multiple employee accounts', `<p class="full muted">Add one employee per row. Completely blank rows are ignored. Set a password of at least 8 characters or generate one.</p>
      <div id="employeeBatchError" class="full notice" role="alert" hidden></div>
      <div class="full controls"><button class="btn alt" type="button" id="addEmployeeRow">+ Add another employee</button><button class="btn alt" type="button" id="generateEmployeePasswords">Generate empty passwords</button></div>
      <div id="employeeBatchRows" class="full employee-batch-rows"></div>`, form => {
      const rows = new Map();
      for (const [key, value] of Object.entries(form)) {
        const match = /^employee_(\d+)_(name|email|role|password|active)$/.exec(key);
        if (!match) continue;
        if (!rows.has(match[1])) rows.set(match[1], {rowNumber: Number(match[1]) + 1});
        rows.get(match[1])[match[2]] = value;
      }
      const result = createEmployeeAccounts([...rows.values()]);
      if (result.errors.length) {
        const errorBox = document.getElementById('employeeBatchError');
        errorBox.innerHTML = `<b>Check these details before saving:</b><ul>${result.errors.map(error => `<li>${esc(error)}</li>`).join('')}</ul>`;
        errorBox.hidden = false; errorBox.scrollIntoView({block: 'nearest'});
        return;
      }
      employeeNotice = result.created.length + ' employee account(s) created. They can sign in with their email and password when access is Active.';
      closeModal(); render();
    });
    const container = document.getElementById('employeeBatchRows');
    const addRow = () => {
      const index = nextRow++, prefix = 'employee_' + index + '_';
      const row = document.createElement('fieldset');
      row.className = 'employee-batch-row'; row.dataset.employeeRow = String(index);
      row.innerHTML = `<legend>Employee ${index + 1}</legend><div class="employee-batch-fields">
        <label>Full name<input name="${prefix}name" type="text" autocomplete="off"></label>
        <label>Login email<input name="${prefix}email" type="email" autocomplete="off"></label>
        ${sel(prefix + 'role', 'Dashboard / role', roles.map(role => ({value: role, label: role})), 'POC')}
        ${sel(prefix + 'active', 'Login access', [{value: 'true', label: 'Active'}, {value: 'false', label: 'Disabled'}], 'true')}
        <label class="full">Password<input name="${prefix}password" data-bulk-password type="text" autocomplete="new-password" minlength="8" placeholder="At least 8 characters"></label>
        </div><div class="controls"><button class="linkbtn" type="button" data-employee-action="generate">Generate password</button><button class="linkbtn" type="button" data-employee-action="remove">Remove employee</button></div>`;
      container.append(row);
    };
    container.onclick = event => {
      const button = event.target.closest('[data-employee-action]');
      if (!button) return;
      const row = button.closest('[data-employee-row]');
      if (!row) return;
      if (button.dataset.employeeAction === 'remove') row.remove();
      else {
        try { row.querySelector('[data-bulk-password]').value = generateDemoPassword(); }
        catch (error) { alert(error.message); }
      }
    };
    document.getElementById('addEmployeeRow').onclick = addRow;
    document.getElementById('generateEmployeePasswords').onclick = () => {
      try { container.querySelectorAll('[data-bulk-password]').forEach(field => { if (!field.value) field.value = generateDemoPassword(); }); }
      catch (error) { alert(error.message); }
    };
    addRow(); addRow();
  }
  function employees(b) {
    const editable = me()?.role === 'Admin';
    const status = person => !person.active
      ? '<span class="chip red">Disabled</span>'
      : hasEmployeePassword(person)
        ? '<span class="chip green">Login ready</span>'
        : '<span class="chip warn">Password not set</span>';
    b.innerHTML = `<div class="toolbar"><div><h3>${editable ? 'Employee Login Management' : 'All Employee Access'}</h3><p class="muted">${editable ? 'Every employee needs a unique email and an individually set password before login.' : 'CEO has read-only visibility of every employee, role and login status.'} Accounts work only in this browser demo.</p></div>${editable ? '<div class="controls"><button class="btn alt" id="newEmployees">+ Add multiple employees</button><button class="btn" id="newEmployee">+ Create Employee Login</button></div>' : ''}</div>${employeeNotice ? `<div class="notice" role="status">${esc(employeeNotice)}</div>` : ''}<div class="panel tablewrap"><table class="table"><tr><th>Employee</th><th>Login email</th><th>Dashboard / Role</th><th>Login status</th>${editable ? '<th>Actions</th>' : ''}</tr>${state.employees.map(person => `<tr><td>${esc(person.name)}</td><td>${esc(person.email)}</td><td>${esc(person.role)}</td><td>${status(person)}</td>${editable ? `<td><button class="linkbtn" data-employee="${person.id}">${hasEmployeePassword(person) ? 'Edit / Reset password' : 'Set login password'}</button></td>` : ''}</tr>`).join('')}</table></div><div class="notice"><b>Local browser accounts:</b> each employee signs in with the unique email shown above and the password set by Admin. “Password not set” accounts cannot sign in yet.</div>`;
    if (!editable) return;
    document.getElementById('newEmployee').onclick = () => { employeeNotice = ''; editEmployee(); };
    document.getElementById('newEmployees').onclick = () => { employeeNotice = ''; editEmployees(); };
    b.querySelectorAll('[data-employee]').forEach(button => button.onclick = () => editEmployee(button.dataset.employee));
  }
  function editEmployee(id) {
    if (me()?.role !== 'Admin') return;
    const user = state.employees.find(person => person.id === id);
    const value = user || {name: '', email: '', role: 'POC', active: true};
    const passwordRequired = !hasEmployeePassword(user);
    const passwordLabel = passwordRequired ? 'Set login password (required)' : 'New password (leave blank to keep current)';
    const passwordHtml = `<label class="full">${passwordLabel}<div class="controls"><input id="employeePassword" name="password" type="text" autocomplete="new-password" minlength="8" placeholder="At least 8 characters; unique for this employee" value="" style="flex:1;min-width:200px"><button type="button" class="btn alt" id="generatePassword">Generate password</button><button type="button" class="btn alt" id="copyPassword">Copy</button></div><small class="muted">Passwords are case-sensitive. Do not add spaces before or after the password.</small></label>`;
    showModal(user ? (passwordRequired ? 'Set Employee Login Password' : 'Edit Employee Login / Reset Password') : 'Create Employee Login', `${input('name', 'Employee full name', value.name)}${input('email', 'Unique login email', value.email, 'email')}${sel('role', 'Employee dashboard / role', roles.map(role => ({value: role, label: role})), value.role)}${sel('active', 'Login access', [{value: 'true', label: 'Active'}, {value: 'false', label: 'Disabled'}], String(value.active))}${passwordHtml}`, form => {
      form.name = form.name.trim(); form.email = form.email.trim().toLowerCase();
      const password = String(form.password || '');
      if (!form.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) { alert('Enter the employee name and a valid unique login email'); return; }
      if (passwordRequired && !password) { alert('Set a password before activating this employee login'); return; }
      if (password && password.length < 8) { alert('Use a password of at least 8 characters'); return; }
      if (password && password !== password.trim()) { alert('Remove spaces from the beginning or end of the password'); return; }
      if (state.employees.some(person => person.id !== id && person.email.trim().toLowerCase() === form.email)) { alert('This login email is already used by another employee'); return; }
      if (password && state.employees.some(person => person.id !== id && person.password === password)) { alert('Choose a password not used by another employee'); return; }
      if (user?.id === logged && (form.active === 'false' || form.role !== 'Admin')) { alert('You cannot remove your own Admin access'); return; }
      form.active = form.active === 'true';
      if (user) { if (!password) delete form.password; Object.assign(user, form); }
      else state.employees.push({id: uid(), ...form});
      const saved = user || state.employees.at(-1);
      employeeNotice = `Login saved for ${saved.name}: ${saved.email}. ${password ? 'The individual password was set successfully.' : 'The existing password was kept.'}`;
      log(user ? 'Edited employee login' : 'Created employee login', form.name + ' · ' + form.role);
      save(); closeModal(); render();
    }, user && user.id !== logged ? () => {
      if (state.clients.some(client => Object.values(client).includes(id)) || state.tasks.some(task => [task.poc, task.writer, task.assignee].includes(id))) { alert('Reassign this employee’s client and task work first, or disable the login.'); return; }
      state.employees = state.employees.filter(person => person.id !== id); log('Deleted employee login', user.name); save(); closeModal(); render();
    } : null);
    document.getElementById('generatePassword').onclick = () => { try { const field = document.getElementById('employeePassword'); field.value = generateDemoPassword(); field.focus(); field.select(); } catch (error) { alert(error.message); } };
    document.getElementById('copyPassword').onclick = async () => { const password = document.getElementById('employeePassword').value; if (!password) return alert('Enter or generate a password first'); try { await navigator.clipboard.writeText(password); alert('Password copied'); } catch { const field = document.getElementById('employeePassword'); field.select(); alert('Copy the selected password using Ctrl+C'); } };
  }
  function workflow(b) { b.innerHTML = `<div class="panel"><h3>Workflow status settings</h3><p class="muted">Admin can add, rename or delete stages. Stages used in tasks cannot be deleted until those tasks are reassigned.</p><div id="stages">${state.workflow.map((x, i) => `<div class="toolbar" style="border-bottom:1px solid #edf0f7;padding:6px"><span>${i + 1}. <b>${esc(x)}</b></span><div class="controls"><button class="btn alt" data-rename="${i}">Rename</button><button class="btn danger" data-remove="${i}">Remove</button></div></div>`).join('')}</div><button class="btn" id="addStage">+ Add stage</button></div><div class="panel"><h3>Recent changes</h3>${state.audit.slice(0, 20).map(x => `<p class="muted">${esc(x.at)} — ${esc(x.who)} — ${esc(x.action)}: ${esc(x.detail)}</p>`).join('No changes yet')}</div>`; document.getElementById('addStage').onclick = () => { let s = prompt('New workflow stage name'); if (s && s.trim() && !state.workflow.includes(s.trim())) { state.workflow.push(s.trim()); save(); render() } }; b.querySelectorAll('[data-rename]').forEach(x => x.onclick = () => { let i = +x.dataset.rename, old = state.workflow[i], n = prompt('Rename stage', old); if (!n || !n.trim() || n !== old && state.workflow.includes(n.trim())) return; state.workflow[i] = n.trim(); state.tasks.forEach(t => { if (t.status === old) t.status = n.trim() }); state.entries.forEach(e => { if (e.status === old) e.status = n.trim() }); save(); render() }); b.querySelectorAll('[data-remove]').forEach(x => x.onclick = () => { let i = +x.dataset.remove, s = state.workflow[i]; if (state.tasks.some(t => t.status === s)) { alert('Stage is used by tasks. Reassign them first.'); return } if (state.workflow.length <= 2) return; state.workflow.splice(i, 1); save(); render() }) }
  function roleDashboard(b, which) {
    if (which === 'Sales Manager Dashboard') { salesBoard(b, true); return; }
    if (which === 'Ads Manager Dashboard') { adsDashboard(b); return; }
    const role = me()?.role || '', user = logged;
    const own = state.tasks.filter(t => [t.assignee, t.designer, t.poc, t.writer].includes(user));
    const mine = isExecutive(me()) ? state.tasks : role === 'Social Media Manager' ? state.tasks.filter(canViewWorkItem) : own;
    const plannedDesignEntries = which === 'Graphic Designer Dashboard'
      ? state.entries.filter(entry => canViewWorkItem(entry) && assignedPeople(entry, 'Graphic Designer').includes(user)
        && !state.tasks.some(task => task.entryId === entry.id))
        .map(entry => ({...entry, id: entry.id, dashboardPlannedEntry: true}))
      : [];
    const dashboardItems = [...mine, ...plannedDesignEntries];
    const queueItems = which === 'POC Dashboard'
      ? dashboardItems.filter(item => (item.deadline || item.postDate || '') === today())
      : dashboardItems;
    const leads = role === 'Sales Manager' || role === 'Sales Executive' ? state.leads.filter(x => role === 'Sales Manager' || x.owner === user) : state.leads;
    const pending = mine.filter(t => !['Published', 'Done', 'Approved'].includes(t.status));
    const late = pending.filter(isOverdue);
    const assigned = state.clients.filter(c => isExecutive(me()) || c.manager === user || Object.values(c).includes(user));
    const pageDesc = {
      'Manager Dashboard': 'POC, content writer, designer and video editor workflow for your assigned clients',
      'POC Dashboard': 'Today’s production tasks, client coordination and content approvals',
      'Content Strategy Dashboard': 'Content writing, feed plans, briefs and deadlines',
      'Sales Manager Dashboard': 'Sales pipeline, lead status and client conversions',
      'Ads Manager Dashboard': 'Paid campaign calendar and assigned ad tasks',
      'CEO Manager Dashboard': 'Company-wide employees, performance, workflow notifications and operational risks',
      'Admin Manager Dashboard': 'Employees, clients, deadlines and all workflows',
      'Graphic Designer Dashboard': 'Assigned design production, revisions and deadlines'
    };
    const callouts = late.map(t => `<div class="notice"><b>${esc(client(t.clientId))} · ${esc(t.title)}</b><br><small>Overdue ${esc(t.deadline)} · ${esc(employee(t.assignee))}</small></div>`).join('');
    const teamAlerts = ['Manager Dashboard', 'CEO Manager Dashboard', 'Admin Manager Dashboard'].includes(which);
    const shortRows = items => items.slice(0, 20).map(t => `<tr>
      <td><input class="tracking-date-input" type="date" aria-label="Production date for ${esc(t.title)}" data-task-date="${esc(t.id)}" data-date-field="deadline" value="${esc(t.deadline || '')}"></td>
      <td><input class="tracking-date-input" type="date" aria-label="Calendar posting date for ${esc(t.title)}" data-task-date="${esc(t.id)}" data-date-field="postDate" value="${esc(t.postDate || '')}"></td>
      <td>${esc(client(t.clientId))}</td><td><span class="chip">${esc(t.kind === 'Standalone' || (!t.entryId && !t.dashboardPlannedEntry) ? 'Manual' : t.kind)}</span></td>
      <td>${esc(t.title)}</td><td class="dashboard-reference">${t.reference ? (/^https?:\/\//i.test(t.reference) ? `<a href="${esc(t.reference)}" target="_blank" rel="noopener">Open reference</a>` : esc(t.reference)) : '—'}</td>
      <td class="dashboard-copy">${esc(t.copy || '—')}</td><td>${esc(employee(t.assignee))}</td>
      <td><span class="chip ${isOverdue(t) ? 'red' : ''}">${esc(t.status)}</span></td><td><button class="linkbtn" ${t.dashboardPlannedEntry ? `data-entry="${esc(t.id)}"` : `data-task="${esc(t.id)}"`}>Edit</button></td></tr>`).join('');
    b.innerHTML = `<div class="toolbar"><div><h3>${esc(which)}</h3><p class="muted">${esc(pageDesc[which])}</p></div><div class="controls"><button class="btn alt" id="goSheet">Open Tracking Sheet</button><button class="btn" id="goCalendar">Open Calendar</button></div></div>
      <div class="stats"><div class="card">Clients<b>${assigned.length}</b></div><div class="card">${which === 'POC Dashboard' ? 'Today’s tasks' : 'Tasks assigned'}<b>${queueItems.length}</b></div><div class="card">Pending<b>${pending.length + plannedDesignEntries.filter(isIncompleteTask).length}</b></div><div class="card">Overdue<b>${late.length + plannedDesignEntries.filter(isOverdue).length}</b></div></div>
      <div class="panel"><h3>${teamAlerts ? (which === 'Manager Dashboard' ? 'Team workflow notifications' : 'Agency alerts') : 'My overdue tasks'}</h3>${(teamAlerts ? alertItems().slice(0, 8).map(a => `<div class="notice"><b>${esc(a.kind)} · ${esc(a.client)}</b><br>${esc(a.detail)}</div>`).join('') : callouts) || '<p class="muted">No workflow notifications or overdue items.</p>'}</div>
      <div class="panel"><h3>${which === 'Graphic Designer Dashboard' ? 'My production queue' : which === 'POC Dashboard' ? 'Today’s task queue' : 'Task queue'}</h3><p class="muted">${which === 'POC Dashboard' ? 'Only tasks whose production date is today are shown here. Earlier unfinished work remains visible in My overdue tasks.' : `Production and calendar posting dates can be changed directly in this table. Linked calendar items stay synchronized.${which === 'Graphic Designer Dashboard' ? ' Assigned calendar plans appear here automatically.' : ''}`}</p><div class="tablewrap"><table class="table dashboard-task-table"><tr><th>Production date</th><th>Calendar / posting date</th><th>Client</th><th>Calendar</th><th>Task</th><th>Reference</th><th>Copy data</th><th>Owner</th><th>Status</th><th>Edit</th></tr>${shortRows(queueItems.sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'))) || `<tr><td colspan="10">No tasks scheduled for today (${esc(dateLabel(today()))}).</td></tr>`}</table></div></div>
      <div class="panel"><h3>Client responsibility</h3><div class="tablewrap"><table class="table"><tr><th>Client</th><th>Manager</th><th>POC</th><th>Writer</th><th>Designer</th><th>Video editor</th></tr>${assigned.map(c => `<tr><td>${esc(c.name)}</td><td>${esc(employee(c.manager))}</td><td>${esc(employee(c.poc))}</td><td>${esc(employee(c.writer))}</td><td>${esc(employee(c.designer))}</td><td>${esc(employee(c.editor))}</td></tr>`).join('')}</table></div></div>`;
    b.querySelectorAll('[data-task]').forEach(x => x.onclick = () => editTask(x.dataset.task));
    b.querySelectorAll('[data-entry]').forEach(x => x.onclick = () => editEntry(x.dataset.entry));
    b.querySelectorAll('[data-task-date]').forEach(field => { field.onchange = () => plannedDesignEntries.some(entry => entry.id === field.dataset.taskDate)
      ? updatePlannedEntryDate(field.dataset.taskDate, field.dataset.dateField, field.value)
      : updateTaskDate(field.dataset.taskDate, field.dataset.dateField, field.value); });
    document.getElementById('goSheet').onclick = () => openTrackingSheet();
    document.getElementById('goCalendar').onclick = () => { page = 'Calendar'; render(); };
  }
  // V11 designer-only workspace. Creative files are kept in the browser's IndexedDB, not in the source archive.
  function openCreativeDB() {
    return new Promise((resolve,reject) => { const request=indexedDB.open('digivik-creative-assets-v1',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('creatives');
      request.onsuccess=()=>resolve(request.result); request.onerror=()=>reject(request.error); });
  }
  async function storeCreative(taskId,file) {
    if (!file || !/^image\//.test(file.type) && !/application\/pdf/.test(file.type)) throw new Error('Choose an image or PDF creative.');
    if (file.size>15*1024*1024) throw new Error('Maximum file size is 15 MB.');
    const db=await openCreativeDB();
    await new Promise((resolve,reject) => {const tx=db.transaction('creatives','readwrite'); tx.objectStore('creatives').put({blob:file,name:file.name,type:file.type,updatedAt:new Date().toISOString()},taskId); tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error);}); db.close();
  }
  async function readCreative(taskId) {
    const db=await openCreativeDB(); const value=await new Promise((resolve,reject)=>{const tx=db.transaction('creatives','readonly');const rq=tx.objectStore('creatives').get(taskId); rq.onsuccess=()=>resolve(rq.result);rq.onerror=()=>reject(rq.error)}); db.close();return value;
  }
  function setProductionStatus(taskId, newStatus, changedAt = new Date().toISOString()) {
    if (!productionStatuses.includes(newStatus)) return;
    let task=state.tasks.find(t=>t.id===taskId);
    if (!task) {const entry=state.entries.find(e=>e.id===taskId);if(entry && canViewWorkItem(entry)) task=syncTask(entry)}
    if (!task||!canManageDesignerTask(task)) return;
    const prev=task.status;
    if (prev === newStatus) return;
    updateReworkTiming(task,newStatus,changedAt);
    task.status=newStatus;
    if (newStatus==='Changes Required') task.changesRequestedAt=new Date().toISOString();
    task.statusHistory=Array.isArray(task.statusHistory)?task.statusHistory:[];
    task.statusHistory.push({date:changedAt,by:logged,from:prev,to:newStatus});
    const entry=task.entryId && state.entries.find(e=>e.id===task.entryId);
    if(entry) entry.status=newStatus;
    workflowNotification(task,prev);log('Updated designer task status',task.title+' · '+newStatus);save();render();
  }
  function designerWorkspace(b) {
    const admin=isExecutive(me()); const filterOwner=admin?designerWorkspace.owner||'all':logged;
    const visible=state.tasks.filter(t=> admin?(filterOwner==='all'||[t.designer,t.assignee].includes(filterOwner)):[t.designer,t.assignee].includes(logged));
    const pendingEntries=state.entries.filter(e=>!state.tasks.some(t=>t.entryId===e.id) && (admin?(filterOwner==='all'||[e.designer,e.assignee].includes(filterOwner)):[e.designer,e.assignee].includes(logged)));
    const allItems=[...visible,...pendingEntries.map(e=>({...e,id:e.id,untracked:true}))]; const designerClient=designerWorkspace.client||'all';const items=allItems.filter(t=>designerClient==='all'||t.clientId===designerClient).sort((a,b)=>(a.deadline||'9999').localeCompare(b.deadline||'9999'));
    const statusOptions=status=>productionStatuses.map(v=>`<option value="${v}" ${v===status?'selected':''}>${v}</option>`).join('');
    const card=t=>`<article class="designer-card" data-creative-task="${esc(t.id)}"><div class="toolbar"><div><h3>${esc(t.title)}</h3><p class="muted">${esc(client(t.clientId))} · ${esc(t.type||t.kind||'Post')} · ${esc(t.kind||'Manual')}</p></div><span class="chip ${statusClass(t.status)}">${esc(t.status||'Not Received')}</span></div>
      <div class="designer-dates"><span><strong>Production deadline:</strong> ${esc(t.deadline||'Not set')}</span><span><strong>Post date:</strong> ${esc(t.postDate||'Not set')}</span><span><strong>Assigned:</strong> ${esc(employee(t.designer||t.assignee))}</span></div>
      <div class="designer-copy"><strong>Content / Caption</strong><p>${esc(t.copy||'No caption added')}</p><strong>Creative brief / Remarks</strong><p>${esc(t.remarks||'No brief added')}</p></div>
      ${activeRework(t) ? `<div class="notice rework-notice"><strong>Rework round ${reworkRounds(t).length}</strong><p>${esc(activeRework(t).reason)}</p><small>Requested by ${esc(employee(activeRework(t).requestedBy))} · ${esc(new Date(activeRework(t).requestedAt).toLocaleString('en-IN'))} · elapsed ${esc(formatDuration(elapsedMs(activeRework(t).requestedAt)))}</small></div>` : reworkRounds(t).length ? `<div class="notice rework-notice"><strong>${esc(reworkSummary(t))}</strong><p>${esc(reworkRounds(t).at(-1).reason || 'No instructions recorded')}</p><small>Last requested by ${esc(employee(reworkRounds(t).at(-1).requestedBy))}</small></div>` : ''}
      ${t.reference?`<p><a href="${esc(t.reference)}" target="_blank" rel="noopener noreferrer">Open reference image / link</a></p>`:''}
      <div class="creative-preview muted" data-reference-preview="${esc(t.id)}"></div><div class="creative-preview muted" data-preview="${esc(t.id)}">No completed creative uploaded</div>
      <div class="designer-controls"><label>Task status<select data-designer-status="${esc(t.id)}">${statusOptions(productionStatuses.includes(t.status)?t.status:'Not Received')}</select></label><label>Upload completed creative (image or PDF)<input type="file" accept="image/*,application/pdf" data-designer-upload="${esc(t.id)}"></label><button class="btn alt" data-designer-edit="${esc(t.id)}">Edit task details</button></div>
      <p class="muted">${(t.statusHistory||[]).slice(-3).map(h=>esc(new Date(h.date).toLocaleString('en-IN')+' · '+employee(h.by)+' → '+h.to)).join(' / ')||'No updates yet'}</p></article>`;
    b.innerHTML=`<div class="toolbar"><div><h3>Designer Workspace</h3><p class="muted">A single-column task queue. Each designer sees only their own assignments. Changes Required tasks remain in the queue.</p></div>${admin?`<label>Designer<select id="designerOwner"><option value="all">All designers</option>${options(roleUsers('Graphic Designer').map(u=>({value:u.id,label:u.name})),filterOwner)}</select></label>`:''}<label>Client<select id="designerClient"><option value="all">All clients</option>${options(state.clients.filter(c=>c.active).map(c=>({value:c.id,label:c.name})),designerClient)}</select></label><label>Search<input id="designerSearch" placeholder="Search tasks"></label></div>
      <div class="stats"><div class="card">Assigned<b>${items.length}</b></div><div class="card">Done<b>${items.filter(isDoneTask).length}</b></div><div class="card">Pending<b>${items.filter(t=>!isDoneTask(t)).length}</b></div><div class="card">Changes required<b>${items.filter(t=>t.status==='Changes Required').length}</b></div></div><div class="designer-list">${items.map(card).join('')||'<div class="panel">No tasks assigned to this designer.</div>'}</div>`;
    const clientSelect=b.querySelector('#designerClient');if(clientSelect)clientSelect.onchange=()=>{designerWorkspace.client=clientSelect.value;render()};const search=b.querySelector('#designerSearch'); if(search) search.oninput=()=>b.querySelectorAll('.designer-card').forEach(el=>{el.hidden=!el.innerText.toLowerCase().includes(search.value.toLowerCase())});
    const sel=b.querySelector('#designerOwner');if(sel)sel.onchange=()=>{designerWorkspace.owner=sel.value;render()};
    b.querySelectorAll('[data-designer-status]').forEach(el=>el.onchange=()=>setProductionStatus(el.dataset.designerStatus,el.value));
    b.querySelectorAll('[data-designer-edit]').forEach(el=>el.onclick=()=>{const id=el.dataset.designerEdit;const entry=state.entries.find(e=>e.id===id);entry?editEntry(id):editTask(id)});
    b.querySelectorAll('[data-designer-upload]').forEach(el=>el.onchange=async()=>{const file=el.files?.[0];if(!file)return;try{await storeCreative(el.dataset.designerUpload,file);const task=state.tasks.find(t=>t.id===el.dataset.designerUpload);if(task){task.creativeName=file.name;task.creativeUploadedAt=new Date().toISOString();save();} el.value=''; render();}catch(err){alert('Could not store creative: '+err.message)}});
    b.querySelectorAll('[data-reference-preview]').forEach(async el=>{try{const creative=await readCreative('ref:'+el.dataset.referencePreview);if(!creative||!el.isConnected){el.remove();return;}const u=URL.createObjectURL(creative.blob);el.innerHTML=creative.type.startsWith('image/')?`<p><strong>Reference image</strong></p><img src="${u}" alt="Reference image" loading="lazy">`:`<a href="${u}" target="_blank" rel="noopener">View reference PDF</a>`;}catch{el.remove()}});
    b.querySelectorAll('[data-preview]').forEach(async el=>{try{const creative=await readCreative(el.dataset.preview);if(!creative||!el.isConnected)return;const objectUrl=URL.createObjectURL(creative.blob);el.innerHTML=creative.type.startsWith('image/')?`<img alt="Uploaded creative" src="${objectUrl}" loading="lazy"><p>${esc(creative.name)}</p>`:`<a href="${objectUrl}" target="_blank" rel="noopener">View uploaded PDF: ${esc(creative.name)}</a>`;}catch{el.textContent='Creative preview unavailable in this browser.'}});
  }
  function performance(b) {
    const basis=reportDate||today().slice(0,7);const isMonth=basis.length===7;
    const visible=state.tasks.filter(canViewWorkItem).filter(t=>(t.deadline||t.postDate||'').startsWith(basis));
    const clients=[...new Set(visible.map(t=>t.clientId))];
    const reworkRows=state.tasks.filter(canViewWorkItem).flatMap(task=>reworkRounds(task).map((round,index)=>({task,round,index})))
      .filter(item=>localTimestampDate(item.round.requestedAt).startsWith(basis));
    const completedReworks=reworkRows.filter(item=>item.round.completedAt);
    const averageRework=completedReworks.length?completedReworks.reduce((total,item)=>total+reworkTurnaround(item.round),0)/completedReworks.length:0;
    b.innerHTML=`<div class="toolbar"><h3>Daily & Monthly Performance</h3><div class="controls"><label>Monthly report<input type="month" id="performanceMonth" value="${esc(basis.slice(0,7))}"></label><label>Daily report<input type="date" id="performanceDay" value="${isMonth?'':esc(basis)}"></label></div></div>
    <div class="stats"><div class="card">Total tasks<b>${visible.length}</b></div><div class="card">Completed<b>${visible.filter(isDoneTask).length}</b></div><div class="card">Rework rounds<b>${reworkRows.length}</b></div><div class="card">Avg. rework time<b>${completedReworks.length?esc(formatDuration(averageRework)):'—'}</b></div></div>
    <div class="panel tablewrap"><table class="table"><tr><th>Client</th><th>Total</th><th>Completed</th><th>Pending</th><th>Changes required</th></tr>${clients.map(cid=>{const rows=visible.filter(t=>t.clientId===cid);return `<tr><td>${esc(client(cid))}</td><td>${rows.length}</td><td>${rows.filter(isDoneTask).length}</td><td>${rows.filter(t=>!isDoneTask(t)).length}</td><td>${rows.filter(t=>t.status==='Changes Required').length}</td></tr>`}).join('')||'<tr><td colspan="5">No tasks for this period.</td></tr>'}</table></div>`;
    b.innerHTML+=`<div class="panel tablewrap"><h3>Rework time analysis</h3><p class="muted">Turnaround runs from the POC request until the designer marks the task Done. Work time runs from In Progress until Done.</p><table class="table rework-analysis-table"><tr><th>Task</th><th>Designer</th><th>Round</th><th>Requested</th><th>Started</th><th>Completed</th><th>Work time</th><th>Total turnaround</th></tr>${reworkRows.map(({task,round,index})=>`<tr><td>${esc(client(task.clientId))}<br><strong>${esc(task.title)}</strong></td><td>${esc(employee(task.designer||task.assignee))}</td><td>${index+1}</td><td>${esc(new Date(round.requestedAt).toLocaleString('en-IN'))}</td><td>${round.startedAt?esc(new Date(round.startedAt).toLocaleString('en-IN')):'Waiting'}</td><td>${round.completedAt?esc(new Date(round.completedAt).toLocaleString('en-IN')):'Active'}</td><td>${round.completedAt?esc(formatDuration(reworkWorkTime(round))):round.startedAt?esc(formatDuration(elapsedMs(round.startedAt))):'—'}</td><td>${esc(formatDuration(round.completedAt?reworkTurnaround(round):elapsedMs(round.requestedAt)))}</td></tr>`).join('')||'<tr><td colspan="8">No rework requested in this period.</td></tr>'}</table></div>`;
    b.querySelector('#performanceMonth').onchange=e=>{reportDate=e.target.value;render()}; b.querySelector('#performanceDay').onchange=e=>{reportDate=e.target.value||today().slice(0,7);render()};
  }
  const contentColumns = [
    ['contentId','Content ID'], ['serialNumber','Serial Number'], ['postDate','Posting Date'], ['type','Post Type'],
    ['objective','Objective'], ['title','Content Concept'], ['content','Content'], ['copy','Copy'], ['reference','Reference Link'],
    ['gridData','Grid Data'], ['deadline','Production Date'], ['assetReference','Data / Asset Reference'],
    ['explanation','Explanation'], ['editorName','Editor'], ['remarks','Notes'], ['approval','Approval'], ['others','Others']
  ];
  const normalizedHeader = value => String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '');
  const contentAliases = {
    contentId:['contentid','id'], serialNumber:['serialnumber','serialno','srno','srnumber'], postDate:['postingdate','postdate','date'],
    type:['posttype','type','format'], objective:['objective'], title:['contentconcept','concept','title'], content:['content','creativebrief'],
    copy:['copy','caption'], reference:['referencelink','reference','referencelinks'], gridData:['griddata'],
    deadline:['productiondate','deadline','editingdate','duedate'], assetReference:['dataassetreference','assetreference','datalink','assetslink'],
    explanation:['explanation'], editorName:['editor','owner'], remarks:['notes','remarks'], approval:['approval','status'], others:['others'], client:['client','clientname']
  };
  function parseDelimited(text) {
    const rows = []; let row = [], cell = '', quoted = false;
    for (let i = 0; i <= text.length; i++) { const ch = text[i] || '\n';
      if (quoted && ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = !quoted;
      else if (!quoted && (ch === ',' || ch === '\n' || ch === '\r')) { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell.trim()); cell = ''; if (ch !== ',') { if (row.some(Boolean)) rows.push(row); row = []; } }
      else cell += ch;
    } return rows;
  }
  function xmlText(xml) { return new DOMParser().parseFromString(xml, 'application/xml'); }
  async function unzipXlsx(buffer) {
    const bytes = new Uint8Array(buffer), view = new DataView(buffer); let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('This is not a valid .xlsx file.');
    const count = view.getUint16(eocd + 10, true), decoder = new TextDecoder(), files = {}; let offset = view.getUint32(eocd + 16, true);
    for (let i = 0; i < count; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const method = view.getUint16(offset + 10, true), size = view.getUint32(offset + 20, true), nameLen = view.getUint16(offset + 28, true), extraLen = view.getUint16(offset + 30, true), commentLen = view.getUint16(offset + 32, true), local = view.getUint32(offset + 42, true);
      const name = decoder.decode(bytes.slice(offset + 46, offset + 46 + nameLen)); const localName = view.getUint16(local + 26, true), localExtra = view.getUint16(local + 28, true), start = local + 30 + localName + localExtra; let data = bytes.slice(start, start + size);
      if (method === 8) { const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')); data = new Uint8Array(await new Response(stream).arrayBuffer()); }
      if (method === 0 || method === 8) files[name] = decoder.decode(data);
      offset += 46 + nameLen + extraLen + commentLen;
    } return files;
  }
  function xlsxCellValue(cell, shared, styles) {
    const type = cell.getAttribute('t'), style = Number(cell.getAttribute('s') || 0), raw = cell.querySelector('v')?.textContent ?? '', inline = cell.querySelector('is t')?.textContent ?? '';
    if (type === 's') return shared[Number(raw)] || ''; if (type === 'inlineStr') return inline; if (type === 'b') return raw === '1' ? 'Yes' : 'No';
    if (raw && styles.dateStyles.has(style) && Number.isFinite(Number(raw))) { const d = new Date(Date.UTC(1899, 11, 30) + Number(raw) * 86400000); return d.toISOString().slice(0, 10); }
    return raw;
  }
  async function parseXlsx(file) {
    const files = await unzipXlsx(await file.arrayBuffer()), sharedDoc = files['xl/sharedStrings.xml'] ? xmlText(files['xl/sharedStrings.xml']) : null;
    const shared = sharedDoc ? [...sharedDoc.querySelectorAll('si')].map(si => [...si.querySelectorAll('t')].map(t => t.textContent).join('')) : [];
    const dateStyles = new Set(), styleDoc = files['xl/styles.xml'] ? xmlText(files['xl/styles.xml']) : null;
    if (styleDoc) [...styleDoc.querySelectorAll('cellXfs xf')].forEach((xf, i) => { const id = Number(xf.getAttribute('numFmtId')); if ([14,15,16,17,22,27,30,36,45,46,47,50,57].includes(id) || id >= 164) dateStyles.add(i); });
    const sheetName = Object.keys(files).filter(name => /^xl\/worksheets\/sheet\d+\.xml$/.test(name)).sort()[0]; if (!sheetName) throw new Error('No worksheet was found.');
    const doc = xmlText(files[sheetName]), rows = [];
    for (const row of doc.querySelectorAll('sheetData row')) { const values = []; for (const cell of row.querySelectorAll('c')) { const ref = cell.getAttribute('r') || 'A1'; let col = 0; for (const ch of ref.match(/[A-Z]+/i)[0].toUpperCase()) col = col * 26 + ch.charCodeAt(0) - 64; values[col - 1] = xlsxCellValue(cell, shared, {dateStyles}); } rows.push(values.map(v => v ?? '')); }
    return rows;
  }
  const storyAliases = {
    storyId:['storyid','id'], storyNumber:['storynumber','storyno','number'], postDate:['postingdate','postdate','date'],
    title:['storytitle','title'], type:['storytype','type'], content:['content','creativebrief'], copy:['copy','caption'],
    reference:['referencelink','reference'], driveLink:['drivelink','driveurl','assetlink'], postingTime:['postingtime','posttime','time'],
    approval:['approvalstatus','approval'], postingStatus:['postingstatus','status'], remarks:['notes','remarks'], client:['client','clientname']
  };
  function importStoryRows(rows, fallbackClientId) {
    const headerIndex = rows.findIndex(row => row.some(value => ['storyid','storytitle','postingdate'].includes(normalizedHeader(value))));
    if (headerIndex < 0) throw new Error('Could not find the Story ID, Posting Date, or Story Title header row.');
    const headers = rows[headerIndex].map(normalizedHeader), index = {};
    for (const [field, aliases] of Object.entries(storyAliases)) index[field] = headers.findIndex(header => aliases.includes(header));
    let imported = 0, skipped = 0, firstDate = '';
    for (const row of rows.slice(headerIndex + 1)) {
      const get = field => index[field] >= 0 ? String(row[index[field]] ?? '').trim() : '';
      const postDate = normalizeImportDate(get('postDate')); if (!postDate) { if (row.some(Boolean)) skipped++; continue; }
      const clientName = get('client'); let account = clientName && state.clients.find(c => c.name.trim().toLowerCase() === clientName.toLowerCase());
      if (!account && clientName) { account = {id:uid(), name:clientName, active:true, manager:'', poc:'', writer:'', designer:'', editor:'', ads:''}; state.clients.push(account); }
      const clientId = account?.id || fallbackClientId; if (!clientId) { skipped++; continue; }
      const c = state.clients.find(item => item.id === clientId), storyId = get('storyId') || `ST-${String(state.entries.filter(e => e.storyImport).length + imported + 1).padStart(3,'0')}`;
      const existing = state.entries.find(e => e.kind === 'Story' && e.clientId === clientId && e.storyId === storyId);
      const approval = get('approval'), postingStatus = get('postingStatus');
      const entry = {clientId, kind:'Story', storyImport:true, storyId, storyNumber:get('storyNumber'), postDate, deadline:addDays(postDate, -8), title:get('title') || get('content') || storyId, type:get('type') || 'Story', content:get('content'), copy:get('copy'), reference:get('reference'), driveLink:get('driveLink'), postingTime:get('postingTime'), approvalStatus:approval, postingStatus, remarks:get('remarks'), status:postingStatus || approval || 'Planned', priority:'Medium', poc:c?.poc || '', writer:c?.writer || '', designer:c?.designer || '', assignee:c?.designer || ''};
      if (existing) Object.assign(existing, entry); else state.entries.push({id:uid(), ...entry}); imported++; if (!firstDate) firstDate = postDate;
    }
    save(); return {imported, skipped, firstDate};
  }
  function storyImportPanel() {
    return `<section class="panel story-import-panel" data-story-import-panel><div class="toolbar"><div><h3>Import Story Calendar</h3><p class="muted">Upload the writer's .xlsx or .csv sheet. Story IDs are used to update matching rows without duplicates.</p></div></div>${storyImportMessage ? `<div class="notice" role="status">${esc(storyImportMessage)}</div>` : ''}<div class="story-import-controls"><label>Client<select id="storyImportClient"><option value="">Choose client</option>${clientOpts(clientFilter === 'all' ? '' : clientFilter)}</select></label><label>Story Excel / CSV<input id="storyImportFile" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><button class="btn" id="storyImportButton">Import story sheet</button></div></section>`;
  }
  function storySheetTable() {
    const rows = filtered(state.entries.filter(e => e.kind === 'Story' && e.postDate?.startsWith(month)), {role:'all', person:'all'})
      .sort((a,b) => a.postDate.localeCompare(b.postDate) || String(a.storyNumber || '').localeCompare(String(b.storyNumber || ''), undefined, {numeric:true}));
    const link = (value, label='Open link') => /^https?:/i.test(value || '') ? `<a href="${esc(value)}" target="_blank" rel="noopener">${label}</a>` : esc(value || '—');
    return `<section class="panel story-sheet-panel" data-story-sheet><div class="toolbar"><div><h3>Story Calendar Sheet</h3><p class="muted">${rows.length} story row(s). Editing Date is automatically 8 days before Posting Date.</p></div><div class="controls"><label>Client<select id="storySheetClient"><option value="all">All clients</option>${clientOpts(clientFilter)}</select></label><label>Month<input id="storySheetMonth" type="month" value="${esc(month)}"></label></div></div><div class="tablewrap story-sheet-wrap"><table class="table story-sheet"><thead><tr>${['Story ID','Row Link','Editing Date','Posting Date','Story Number','Story Title','Story Type','Content','Copy','Reference Link','Drive Link','Posting Time','Approval Status','Posting Status','Notes','Action'].map(name => `<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.map((e,index) => `<tr><td>${esc(e.storyId || `ST-${String(index + 1).padStart(3,'0')}`)}</td><td><button class="linkbtn" data-story-row="${esc(e.id)}">Open row ${index + 1}</button></td><td><b>${esc(addDays(e.postDate, -8))}</b></td><td>${esc(e.postDate)}</td><td>${esc(e.storyNumber || '—')}</td><td><b>${esc(e.title)}</b></td><td>${esc(e.type || 'Story')}</td><td>${esc(e.content || '—')}</td><td>${esc(e.copy || '—')}</td><td>${link(e.reference)}</td><td>${link(e.driveLink, 'Open Drive')}</td><td>${esc(e.postingTime || '—')}</td><td><span class="chip ${String(e.approvalStatus).toLowerCase() === 'approved' ? 'green' : 'warn'}">${esc(e.approvalStatus || 'Pending')}</span></td><td><span class="chip">${esc(e.postingStatus || e.status || 'Not Started')}</span></td><td>${esc(e.remarks || '—')}</td><td><button class="linkbtn" data-story-row="${esc(e.id)}">Edit</button></td></tr>`).join('') || '<tr><td colspan="16">No stories found for this client and month. Import a sheet to begin.</td></tr>'}</tbody></table></div></section>`;
  }
  function mountStoryImport(b) {
    if (!b || b.querySelector('[data-story-import-panel]')) return;
    b.innerHTML = storyImportPanel() + storySheetTable();
    b.querySelectorAll('[data-story-row]').forEach(button => button.onclick = () => editEntry(button.dataset.storyRow));
    b.querySelector('#storySheetClient').onchange = event => { clientFilter = event.target.value; render(); };
    b.querySelector('#storySheetMonth').onchange = event => { month = event.target.value; render(); };
    b.querySelector('#storyImportButton').onclick = async () => {
      const file = b.querySelector('#storyImportFile').files[0], fallback = b.querySelector('#storyImportClient').value;
      if (!file) return alert('Choose a Story Calendar Excel or CSV file.');
      try { const rows = file.name.toLowerCase().endsWith('.csv') ? parseDelimited(await file.text()) : await parseXlsx(file); const result = importStoryRows(rows, fallback); if (result.firstDate) month = result.firstDate.slice(0,7); storyImportMessage = `Imported ${result.imported} story row(s) from ${file.name}${result.skipped ? `; skipped ${result.skipped} row(s) without a valid date or client` : ''}.`; render(); }
      catch (error) { storyImportMessage = 'Story import failed: ' + error.message; render(); }
    };
  }
  const captionAliases = {
    contentId:['contentid','id'], title:['contenttitle','title','contentconcept'], type:['contenttype','posttype','type'], caption:['caption','copy'],
    seoKeywords:['seokeywords','seo'], hashtags:['hashtags','hashtag'], cta:['cta','calltoaction'], scheduledDate:['scheduleddate','postingdate','postdate'],
    scheduledTime:['scheduledtime','postingtime','time'], publishingLink:['publishinglink','schedulelink'], livePostLink:['livepostlink','postlink'],
    publishingStatus:['publishingstatus','postingstatus','status'], notes:['notes','remarks'], plannedDate:['planneddateauto','planneddate'],
    sourceRecord:['sourcerecord','source'], client:['client','clientname']
  };
  function importCaptionRows(rows, fallbackClientId) {
    state.captionSchedules = Array.isArray(state.captionSchedules) ? state.captionSchedules : [];
    const headerIndex = rows.findIndex(row => row.some(value => ['contentid','caption','scheduleddate'].includes(normalizedHeader(value))));
    if (headerIndex < 0) throw new Error('Could not find the Content ID, Caption, or Scheduled Date header row.');
    const headers = rows[headerIndex].map(normalizedHeader), index = {}; for (const [field, aliases] of Object.entries(captionAliases)) index[field] = headers.findIndex(header => aliases.includes(header));
    let imported = 0, skipped = 0, firstDate = '';
    for (const row of rows.slice(headerIndex + 1)) {
      const get = field => index[field] >= 0 ? String(row[index[field]] ?? '').trim() : '';
      const contentId = get('contentId'), scheduledDate = normalizeImportDate(get('scheduledDate')), plannedDate = normalizeImportDate(get('plannedDate'));
      if (!contentId && !scheduledDate && !get('title')) { if (row.some(Boolean)) skipped++; continue; }
      const clientName = get('client'); let account = clientName && state.clients.find(c => c.name.trim().toLowerCase() === clientName.toLowerCase());
      if (!account && clientName) { account = {id:uid(), name:clientName, active:true, manager:'', poc:'', writer:'', designer:'', editor:'', ads:''}; state.clients.push(account); }
      const clientId = account?.id || fallbackClientId; if (!clientId) { skipped++; continue; }
      const key = [clientId, contentId, scheduledDate, get('scheduledTime')].join('|'); let record = state.captionSchedules.find(item => item.scheduleKey === key);
      const data = {scheduleKey:key, clientId, contentId, title:get('title') || contentId || 'Untitled content', type:get('type') || 'Static', caption:get('caption'), seoKeywords:get('seoKeywords'), hashtags:get('hashtags'), cta:get('cta'), scheduledDate, scheduledTime:get('scheduledTime'), publishingLink:get('publishingLink'), livePostLink:get('livePostLink'), publishingStatus:get('publishingStatus') || 'Not Started', notes:get('notes'), plannedDate, sourceRecord:get('sourceRecord')};
      if (record) Object.assign(record, data); else { record = {id:uid(), ...data}; state.captionSchedules.push(record); }
      const entry = state.entries.find(item => item.clientId === clientId && item.contentId === contentId);
      if (entry) { Object.assign(entry, {copy:data.caption, seoKeywords:data.seoKeywords, hashtags:data.hashtags, cta:data.cta, publishingLink:data.publishingLink, livePostLink:data.livePostLink, publishingStatus:data.publishingStatus, scheduledTime:data.scheduledTime}); if (scheduledDate) entry.postDate = scheduledDate; if (data.publishingStatus) entry.status = data.publishingStatus; const task = state.tasks.find(item => item.entryId === entry.id); if (task) Object.assign(task, {copy:entry.copy, postDate:entry.postDate, status:entry.status}); }
      imported++; if (!firstDate) firstDate = scheduledDate || plannedDate;
    }
    save(); return {imported, skipped, firstDate};
  }
  function captionScheduling(b) {
    state.captionSchedules = Array.isArray(state.captionSchedules) ? state.captionSchedules : [];
    const rows = state.captionSchedules.filter(item => canViewWorkItem(item) && (clientFilter === 'all' || item.clientId === clientFilter) && ((item.scheduledDate || item.plannedDate || '').startsWith(month)))
      .sort((a,c) => (a.scheduledDate || a.plannedDate || '9999').localeCompare(c.scheduledDate || c.plannedDate || '9999'));
    const link = (value,label) => /^https?:/i.test(value || '') ? `<a href="${esc(value)}" target="_blank" rel="noopener">${label}</a>` : esc(value || '—');
    b.innerHTML = `<section class="panel caption-import-panel"><div><h3>Import Caption & Scheduling Sheet</h3><p class="muted">Upload .xlsx or .csv. Matching Content IDs update the Content Calendar and linked tracker.</p></div>${captionImportMessage ? `<div class="notice" role="status">${esc(captionImportMessage)}</div>` : ''}<div class="caption-import-controls"><label>Client<select id="captionImportClient"><option value="">Choose client</option>${clientOpts(clientFilter === 'all' ? '' : clientFilter)}</select></label><label>Excel / CSV<input id="captionImportFile" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><button class="btn" id="captionImportButton">Import scheduling sheet</button></div></section><section class="panel caption-sheet-panel"><div class="toolbar"><div><h3>Caption & Scheduling</h3><p class="muted">${rows.length} scheduling row(s) for the selected client and month.</p></div><div class="controls"><label>Client<select id="captionClient"><option value="all">All clients</option>${clientOpts(clientFilter)}</select></label><label>Month<input id="captionMonth" type="month" value="${esc(month)}"></label></div></div><div class="tablewrap caption-sheet-wrap"><table class="table caption-sheet"><thead><tr>${['Content ID','Content Title','Content Type','Caption','SEO Keywords','Hashtags','CTA','Scheduled Date','Scheduled Time','Publishing Link','Live Post Link','Publishing Status','Notes','Planned Date (auto)','Row Link','Source Record'].map(name => `<th>${name}</th>`).join('')}</tr></thead><tbody>${rows.map((item,index) => `<tr><td><b>${esc(item.contentId || '—')}</b></td><td>${esc(item.title)}</td><td>${esc(item.type)}</td><td>${esc(item.caption || '—')}</td><td>${esc(item.seoKeywords || '—')}</td><td>${esc(item.hashtags || '—')}</td><td>${esc(item.cta || '—')}</td><td>${esc(item.scheduledDate || '—')}</td><td>${esc(item.scheduledTime || '—')}</td><td>${link(item.publishingLink,'Open publishing')}</td><td>${link(item.livePostLink,'Open live post')}</td><td><span class="chip">${esc(item.publishingStatus)}</span></td><td>${esc(item.notes || '—')}</td><td>${esc(item.plannedDate || '—')}</td><td>${item.contentId ? `<button class="linkbtn" data-caption-content="${esc(item.contentId)}" data-caption-client="${esc(item.clientId)}">Open row ${index + 1}</button>` : '—'}</td><td>${link(item.sourceRecord,'Open source')}</td></tr>`).join('') || '<tr><td colspan="16">No caption or scheduling rows found. Import a sheet to begin.</td></tr>'}</tbody></table></div></section>`;
    b.querySelector('#captionClient').onchange = event => {clientFilter=event.target.value;render()}; b.querySelector('#captionMonth').onchange = event => {month=event.target.value;render()};
    b.querySelectorAll('[data-caption-content]').forEach(button => button.onclick=()=>{const entry=state.entries.find(item=>item.clientId===button.dataset.captionClient&&item.contentId===button.dataset.captionContent); if(entry) editEntry(entry.id); else alert('The matching Content Calendar row was not found.');});
    b.querySelector('#captionImportButton').onclick = async () => { const file=b.querySelector('#captionImportFile').files[0], fallback=b.querySelector('#captionImportClient').value; if(!file) return alert('Choose a Caption & Scheduling Excel or CSV file.'); try {const data=file.name.toLowerCase().endsWith('.csv')?parseDelimited(await file.text()):await parseXlsx(file);const result=importCaptionRows(data,fallback);if(result.firstDate)month=result.firstDate.slice(0,7);captionImportMessage=`Imported ${result.imported} scheduling row(s) from ${file.name}${result.skipped?`; skipped ${result.skipped} row(s) without a client`:''}.`;render();}catch(error){captionImportMessage='Import failed: '+error.message;render();} };
  }
  const normalizeImportDate = value => { const raw = String(value || '').trim(); if (!raw) return ''; if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw; const match = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{2,4})$/); if (!match) return ''; let [,d,m,y] = match; if (y.length === 2) y = '20' + y; const iso = `${y}-${m.padStart(2,'0')}-${d.padStart(2,'0')}`; return Number.isNaN(Date.parse(iso + 'T12:00:00Z')) ? '' : iso; };
  function importContentRows(rows, fallbackClientId) {
    const headerIndex = rows.findIndex(row => row.some(value => ['postingdate','contentconcept','contentid'].includes(normalizedHeader(value)))); if (headerIndex < 0) throw new Error('Could not find a header row. Include Posting Date and Content Concept columns.');
    const headers = rows[headerIndex].map(normalizedHeader), index = {}; for (const [field, aliases] of Object.entries(contentAliases)) index[field] = headers.findIndex(header => aliases.includes(header));
    let imported = 0, skipped = 0; for (const row of rows.slice(headerIndex + 1)) {
      const get = field => index[field] >= 0 ? String(row[index[field]] ?? '').trim() : ''; const postDate = normalizeImportDate(get('postDate')); if (!postDate) { if (row.some(Boolean)) skipped++; continue; }
      const clientName = get('client'); let account = clientName && state.clients.find(c => c.name.trim().toLowerCase() === clientName.toLowerCase()); if (!account && clientName) { account = {id:uid(), name:clientName, active:true, manager:'', poc:'', writer:'', designer:'', editor:'', ads:''}; state.clients.push(account); }
      const clientId = account?.id || fallbackClientId; if (!clientId) { skipped++; continue; } const c = state.clients.find(item => item.id === clientId);
      const data = {}; for (const [field] of contentColumns) data[field] = get(field); const contentId = data.contentId || `CC-${String(state.entries.filter(e => e.contentCalendar).length + imported + 1).padStart(3,'0')}`;
      const existing = state.entries.find(e => e.contentCalendar && e.clientId === clientId && e.contentId === contentId); const entry = {clientId, kind:'Feed', contentCalendar:true, contentId, serialNumber:data.serialNumber, postDate, deadline:normalizeImportDate(data.deadline), type:data.type || 'Static', objective:data.objective, title:data.title || data.content || contentId, content:data.content, copy:data.copy, reference:data.reference, gridData:data.gridData, assetReference:data.assetReference, explanation:data.explanation, editorName:data.editorName, remarks:data.remarks, approval:data.approval || 'Pending', others:data.others, status:data.approval || 'Planned', priority:'Medium', poc:c?.poc || '', writer:c?.writer || '', designer:c?.designer || '', assignee:c?.designer || ''};
      if (existing) Object.assign(existing, entry); else state.entries.push({id:uid(), ...entry}); imported++;
    } save(); return {imported, skipped};
  }
  function contentCalendar(b) {
    const visible = filtered(state.entries.filter(e => e.contentCalendar && e.postDate?.startsWith(month)), {role:'all', person:'all'}).sort((a,c) => a.postDate.localeCompare(c.postDate) || String(a.serialNumber).localeCompare(String(c.serialNumber), undefined, {numeric:true}));
    const [year, mon] = month.split('-').map(Number), label = new Date(year, mon - 1, 1).toLocaleString('en-IN', {month:'long',year:'numeric'});
    let display = ''; if (contentCalendarView === 'table') display = `<div class="panel tablewrap content-sheet-wrap"><table class="table content-sheet"><thead><tr><th>Client</th>${contentColumns.map(([,name]) => `<th>${esc(name)}</th>`).join('')}<th>Action</th></tr></thead><tbody>${visible.map(e => `<tr><td><b>${esc(client(e.clientId))}</b></td>${contentColumns.map(([field]) => `<td>${field === 'reference' && /^https?:/i.test(e[field] || '') ? `<a href="${esc(e[field])}" target="_blank" rel="noopener">Open link</a>` : esc(e[field] || '—')}</td>`).join('')}<td><button class="linkbtn" data-content-edit="${esc(e.id)}">Edit</button></td></tr>`).join('') || `<tr><td colspan="19">No content found for this client and month.</td></tr>`}</tbody></table></div>`;
    else { const start = new Date(year, mon - 1, 1).getDay(), days = new Date(year, mon, 0).getDate(), cells = Array(start).fill('<div class="day empty"></div>'); for (let day=1;day<=days;day++) { const date = `${month}-${String(day).padStart(2,'0')}`, items = visible.filter(e => e.postDate === date); cells.push(`<div class="day"><span class="date-head">${day}</span>${items.map(e => `<button class="entry content-entry" data-content-edit="${esc(e.id)}">${esc(client(e.clientId))}: ${esc(e.title)}<small>${esc(e.type)} · ${esc(e.approval || 'Pending')}</small></button>`).join('')}</div>`); } display = `<div class="panel calendar-panel"><div class="calendar">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => `<b class="muted calendar-weekday">${d}</b>`).join('')}${cells.join('')}</div></div>`; }
    b.innerHTML = `<div class="toolbar"><div><h3>Client Content Calendar</h3><p class="muted">Import the writer's Excel sheet, then review content client-wise in a sheet or monthly calendar.</p></div><div class="controls"><button class="btn alt" id="contentPrev">← Previous</button><b>${esc(label)}</b><button class="btn alt" id="contentNext">Next →</button></div></div>${contentImportMessage ? `<div class="notice" role="status">${esc(contentImportMessage)}</div>` : ''}<div class="panel content-import"><div><h3>Import Excel sheet</h3><p class="muted">Supports .xlsx and .csv. Select a fallback client when the sheet has no Client column.</p></div><label>Client<select id="contentImportClient"><option value="">Choose client</option>${clientOpts(clientFilter === 'all' ? '' : clientFilter)}</select></label><label class="content-file">Excel / CSV file<input id="contentImportFile" type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"></label><button class="btn" id="contentImportButton">Import sheet</button></div><div class="toolbar"><div class="controls"><label>Client<select id="contentClient"><option value="all">All clients</option>${clientOpts(clientFilter)}</select></label><label>Month<input type="month" id="contentMonth" value="${esc(month)}"></label></div><div class="view-switch"><button class="btn ${contentCalendarView === 'table' ? '' : 'alt'}" data-content-view="table">Sheet view</button><button class="btn ${contentCalendarView === 'calendar' ? '' : 'alt'}" data-content-view="calendar">Month calendar</button></div></div><p class="muted">${visible.length} content item(s) in ${esc(label)}</p>${display}`;
    b.querySelector('#contentClient').onchange = e => {clientFilter=e.target.value;render()}; b.querySelector('#contentMonth').onchange = e => {month=e.target.value;render()}; b.querySelector('#contentPrev').onclick=()=>{shift(-1)}; b.querySelector('#contentNext').onclick=()=>{shift(1)}; b.querySelectorAll('[data-content-view]').forEach(el=>el.onclick=()=>{contentCalendarView=el.dataset.contentView;render()}); b.querySelectorAll('[data-content-edit]').forEach(el=>el.onclick=()=>editEntry(el.dataset.contentEdit));
    b.querySelector('#contentImportButton').onclick = async () => { const file=b.querySelector('#contentImportFile').files[0], fallback=b.querySelector('#contentImportClient').value; if (!file) return alert('Choose an Excel or CSV file.'); try { const rows=file.name.toLowerCase().endsWith('.csv') ? parseDelimited(await file.text()) : await parseXlsx(file); const result=importContentRows(rows,fallback); contentImportMessage=`Imported ${result.imported} row(s) from ${file.name}${result.skipped ? `; skipped ${result.skipped} row(s) without a valid date or client` : ''}.`; render(); } catch(error) { contentImportMessage='Import failed: '+error.message; render(); } };
  }
  function alternateCalendar(b) {
    const kind=page==='Story Calendar'?'Story':'Feed';
    const anchor=selectedDay||today(); const base=new Date(anchor+'T12:00:00'); const weekDay=base.getDay();
    const dates=calendarViewMode==='day'?[anchor]:Array.from({length:7},(_,i)=>addDays(anchor,i-weekDay));
    const entries=filtered(state.entries.filter(e=>e.kind===kind&&dates.includes(e.postDate)));
    b.innerHTML=`<div class="toolbar"><div class="controls"><button class="btn alt" id="calendarPrevious">← Previous</button><strong>${esc(dates[0])}${dates.length>1?' – '+esc(dates[6]):''}</strong><button class="btn alt" id="calendarNext">Next →</button></div><label>Calendar view<select id="calendarMode"><option value="month">Month</option><option value="week" ${calendarViewMode==='week'?'selected':''}>Week</option><option value="day" ${calendarViewMode==='day'?'selected':''}>Day</option></select></label></div><div class="toolbar">${filtersHtml()}</div><div class="alternate-calendar">${dates.map(date=>`<section class="panel"><div class="toolbar"><h3>${esc(dateLabel(date))}</h3><button class="btn" data-add-calendar="${date}">+ Add task</button></div>${entries.filter(e=>e.postDate===date).map(e=>`<div class="notice"><b>${esc(client(e.clientId))} · ${esc(e.title)}</b><br><small>${esc(e.type)} · ${esc(employee(e.designer||e.assignee))} · ${esc(e.status)}</small><br><button class="linkbtn" data-edit-calendar="${esc(e.id)}">Edit / reschedule</button></div>`).join('')||'<p class="muted">No planned posts.</p>'}</section>`).join('')}</div>`;
    bindFilters();b.querySelector('#calendarMode').onchange=e=>{calendarViewMode=e.target.value;render()};
    b.querySelector('#calendarPrevious').onclick=()=>{selectedDay=addDays(anchor,calendarViewMode==='week'?-7:-1);render()};
    b.querySelector('#calendarNext').onclick=()=>{selectedDay=addDays(anchor,calendarViewMode==='week'?7:1);render()};
    b.querySelectorAll('[data-add-calendar]').forEach(el=>el.onclick=()=>editEntry(null,kind,el.dataset.addCalendar));
    b.querySelectorAll('[data-edit-calendar]').forEach(el=>el.onclick=()=>editEntry(el.dataset.editCalendar));
  }
  function render() { if (modal) closeModal(); shell(); if (page === 'Story Calendar') mountStoryImport(document.getElementById('body')); if (page === 'Caption & Scheduling') captionScheduling(document.getElementById('body')) } render();
})();
