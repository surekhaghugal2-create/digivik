const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const roster = {
  POC: ['Vidhi', 'Trisha', 'Vidhesh'],
  'Graphic Designer': ['Suraj', 'Rushikesh', 'Sakib'],
  'Content Writer': ['Kumkum', 'Vidhesh', 'Trisha', 'Vidhi', 'Shifa'],
  Manager: ['Maurice', 'Aniket', 'Pratiksha'],
  'Ads Manager': ['Tohit', 'Mource'],
  'Video Editor': ['Omkar', 'Kartik']
};

function node() {
  return {
    innerHTML: '', value: '', dataset: {}, style: {},
    classList: {toggle() {}},
    addEventListener(event, handler) { this[event] = handler; },
    querySelector(selector) { return selector === '.modal' ? this : null; },
    querySelectorAll() { return []; },
    append(child) { this.lastChild = child; }, remove() {}, focus() {}, scrollIntoView() {}
  };
}

function load(saved, options = {}) {
  const nodes = new Map();
  const getNode = id => {
    if (!nodes.has(id)) nodes.set(id, node());
    return nodes.get(id);
  };
  const document = {
    body: node(), getElementById: getNode, createElement: node,
    querySelector: selector => nodes.get(selector) || null,
    querySelectorAll: () => []
  };
  const storage = new Map(saved ? [['digivik-v5-data', JSON.stringify(saved)]] : []);
  if (options.logged) storage.set('digivik-v5-session', options.logged);
  const context = vm.createContext({
    document, window: {}, console,
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    FormData: class { constructor(form) { this.values = Object.entries(form.values); } [Symbol.iterator]() { return this.values[Symbol.iterator](); } get(name) { return this.values.find(([key]) => key === name)?.[1] ?? null; } },
    alert: message => { throw new Error(message); }
  });
  if (!options.skipSource) {
    vm.runInContext(fs.readFileSync(path.join(root, 'elix_december_2026.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'bimmantra_december_2026.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(root, 'dummy_december_2026.js'), 'utf8'), context);
  }
  // Expose the closed-over app for tests, replacing only the initial render call.
  const instrumented = source.replace(/render\(\);\s*\}\)\(\);\s*$/, `globalThis.workflow = {
    state, roleUserOpts, roleUsers, userSel, fields, ownerRole, bindRoleOwnerSelect,
    importStaffV10, importDecemberV10, syncTask, filtered, filtersHtml, calendar, details, bindFilters,
    editTask, editEntry, editClient, clientTeamDefaults, openClientCalendar,
    tasks, trackingRows, trackingDate, updateTaskDate, openTrackingSheet, today, addDays, isIncompleteTask,
    requestRework, setProductionStatus, reworkRounds, activeRework, reworkTurnaround, reworkWorkTime, formatDuration, performance,
    employees, editEmployee, editEmployees, createEmployeeAccounts, login, loginReady, alertItems, alerts, canViewWorkItem, workflowNotification,
    salesBoard, salesRows, visibleSalesLeads, saveSalesLead, moveSalesLead, deleteSalesLead, editLead, leads, roleDashboard,
    adsDashboard, visibleAdCampaigns, adRunStatus, setAdRunStatus, editAdCampaign, adsOwner,
    setAdsView(value, date=value+'-01') { adsMonth=value;adsDay=date; },
    setFilters(role='all', person='all', client='all') { staffRoleFilter=role;personFilter=person;clientFilter=client; },
    contentCalendar, parseDelimited, importContentRows, importStoryRows, importCaptionRows,
    setCalendar(value, kind='Calendar') { month=value;page=kind; }
  };})();`);
  assert.notEqual(instrumented, source, 'test instrumentation must find the initial render');
  vm.runInContext(instrumented, context);
  return { app: context.workflow, nodes, getNode, storage, context };
}

test('content calendar imports writer CSV rows with client mapping and extended columns', () => {
  const {app} = load(undefined, {logged: 'admin'});
  const rows = app.parseDelimited('Content ID,Client,Serial Number,Posting Date,Post Type,Objective,Content Concept,Content,Copy,Reference Link,Production Date,Editor,Notes,Approval\nCC-101,BIM Mantra,1,03/12/2026,Carousel,Reach,December launch,Launch creative,Book now,https://example.test/ref,01/12/2026,Riya,Writer note,Approved');
  const result = app.importContentRows(rows, '');
  assert.equal(result.imported, 1);
  assert.equal(result.skipped, 0);
  const entry = app.state.entries.find(item => item.contentId === 'CC-101');
  assert.ok(entry.contentCalendar);
  assert.equal(entry.clientId, 'c2');
  assert.equal(entry.postDate, '2026-12-03');
  assert.equal(entry.deadline, '2026-12-01');
  assert.equal(entry.title, 'December launch');
  assert.equal(entry.objective, 'Reach');
  assert.equal(entry.editorName, 'Riya');
  assert.equal(entry.approval, 'Approved');
});

test('story calendar import maps story sheet columns and updates matching Story IDs', () => {
  const {app} = load(undefined, {logged: 'admin'});
  const csv = 'Story ID,Client,Story Number,Posting Date,Story Title,Story Type,Content,Copy,Reference Link,Drive Link,Posting Time,Approval Status,Posting Status,Notes\nST-001,BIM Mantra,1,10/11/2026,Kitchen Prep,BTS / Shoot,Morning prep at the outlet,See how we start,https://example.test/ref,https://drive.test/file,10:00 am,Approved,Posted,Sample record';
  const first = app.importStoryRows(app.parseDelimited(csv), '');
  assert.equal(first.imported, 1); assert.equal(first.skipped, 0);
  const story = app.state.entries.find(item => item.storyId === 'ST-001' && item.clientId === 'c2');
  assert.equal(story.kind, 'Story'); assert.equal(story.postDate, '2026-11-10'); assert.equal(story.storyNumber, '1');
  assert.equal(story.deadline, '2026-11-02', 'editing date is eight days before posting');
  assert.equal(story.title, 'Kitchen Prep'); assert.equal(story.type, 'BTS / Shoot'); assert.equal(story.postingTime, '10:00 am');
  assert.equal(story.approvalStatus, 'Approved'); assert.equal(story.postingStatus, 'Posted'); assert.equal(story.driveLink, 'https://drive.test/file');
  const updated = app.parseDelimited(csv.replace('Kitchen Prep', 'Updated Kitchen Prep'));
  app.importStoryRows(updated, '');
  assert.equal(app.state.entries.filter(item => item.storyId === 'ST-001' && item.clientId === 'c2').length, 1);
  assert.equal(story.title, 'Updated Kitchen Prep');
});

test('caption scheduling import maps publishing fields and updates matching content calendar rows', () => {
  const {app} = load(undefined, {logged: 'admin'});
  app.state.entries.push({id:'caption-entry', clientId:'c2', contentId:'CC-001', contentCalendar:true, kind:'Feed', title:'Product Launch', postDate:'2026-11-10', status:'Planned'});
  app.state.tasks.push({id:'caption-task', entryId:'caption-entry', clientId:'c2', title:'Product Launch', postDate:'2026-11-10', status:'Planned'});
  const rows = app.parseDelimited('Content ID,Client,Content Title,Content Type,Caption,SEO Keywords,Hashtags,CTA,Scheduled Date,Scheduled Time,Publishing Link,Live Post Link,Publishing Status,Notes,Planned Date (auto),Source Record\nCC-001,BIM Mantra,Product Launch,Reel,Final caption,best food near me,#SampleBrand,Visit us today,10/11/2026,6:00 pm,https://publish.test,https://live.test,Posted,Sample record,10/11/2026,https://source.test');
  const result = app.importCaptionRows(rows, ''); assert.equal(result.imported, 1); assert.equal(result.skipped, 0);
  const schedule = app.state.captionSchedules[0], entry = app.state.entries.find(item=>item.id==='caption-entry'), task=app.state.tasks.find(item=>item.id==='caption-task');
  assert.equal(schedule.caption, 'Final caption'); assert.equal(schedule.scheduledTime, '6:00 pm'); assert.equal(schedule.publishingStatus, 'Posted');
  assert.equal(entry.copy, 'Final caption'); assert.equal(entry.status, 'Posted'); assert.equal(entry.livePostLink, 'https://live.test');
  assert.equal(task.copy, 'Final caption'); assert.equal(task.status, 'Posted');
});

function visibleOptions(html) {
  return Array.from(html.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g))
    .filter(match => !/\bhidden\b/.test(match[1])).map(match => match[2]);
}
function selectOptions(html, name) {
  const match = html.match(new RegExp('<select name="' + name + '"[^>]*>([\\s\\S]*?)</select>'));
  assert.ok(match, `missing ${name} select`);
  return visibleOptions(match[1]);
}
const id = (app, name) => app.state.employees.find(person => person.name === name).id;

function adsFixture() {
  const {app} = load();
  const owner = id(app, 'Tohit'), other = id(app, 'Mource'), date = app.today();
  const account = app.state.employees.find(person => person.id === owner);
  account.email = 'tohit-ads@example.test'; account.password = 'ads-owner-123';
  app.state.clients.find(client => client.id === 'c1').ads = owner;
  app.state.clients.find(client => client.id === 'c2').ads = other;
  const campaign = {kind: 'Ads', type: 'Campaign', postDate: date, deadline: date, runEnd: app.addDays(date, 2), adStatus: 'Running', status: 'Planned'};
  app.state.entries.push(
    {id: 'ad-own', clientId: 'c1', title: 'Own running campaign', adsOwner: owner, assignee: owner, ...campaign},
    {id: 'ad-other', clientId: 'c2', title: 'Other manager campaign', adsOwner: other, assignee: other, ...campaign},
    {id: 'ad-video', clientId: 'c1', title: 'Reel advertising campaign', adsOwner: owner, assignee: id(app, 'Omkar'), ...campaign, type: 'Reel'},
    {id: 'ad-legacy', clientId: 'c1', title: 'Legacy scheduled ad', assignee: owner, ...campaign, adStatus: undefined},
    {id: 'feed-unrelated', clientId: 'c1', title: 'Unrelated feed work', assignee: owner, ...campaign, kind: 'Feed'}
  );
  app.state.tasks.push({id: 'manual-ad-task', kind: 'Standalone', type: 'Ad Creative', title: 'Manual sheet work', assignee: owner, status: 'To Do'});
  return {state: app.state, owner, other, account};
}

test('login password eye toggles password visibility without submitting the form', () => {
  const {app, getNode} = load(undefined, {skipSource: true});
  app.login();
  assert.match(getNode('app').innerHTML, /id="toggleLoginPassword"/);
  assert.match(getNode('app').innerHTML, /aria-label="Show password"/);
  const password = getNode('loginPassword'), toggle = getNode('toggleLoginPassword');
  password.type = 'password';
  toggle.onclick();
  assert.equal(password.type, 'text');
  assert.equal(toggle.ariaLabel, 'Hide password');
  toggle.onclick();
  assert.equal(password.type, 'password');
  assert.equal(toggle.ariaLabel, 'Show password');
});

test('existing demo employee credentials remain usable', () => {
  for (const [id, email, password] of [
    ['admin', 'admin@digivik.local', 'admin123'],
    ['poc', 'poc@digivik.local', 'poc123'],
    ['designer', 'design@digivik.local', 'design123'],
    ['ads', 'ads@digivik.local', 'ads123']
  ]) {
    const session = load(undefined, {skipSource: true});
    session.app.login();
    session.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email, password}}});
    assert.equal(session.storage.get('digivik-v5-session'), id);
  }
});

test('Ads dashboard shows calendar campaigns and running ads without general task-sheet panels', () => {
  const {state} = adsFixture();
  const {app} = load(state, {logged: 'admin'});
  const before = JSON.stringify(app.state), body = node();
  app.roleDashboard(body, 'Ads Manager Dashboard');
  assert.match(body.innerHTML, /Ads running today/); 
  assert.match(body.innerHTML, /Running today<b>3/);
  assert.match(body.innerHTML, /Own running campaign|Reel advertising campaign/);
  assert.match(body.innerHTML, /data-ads-day=/);
  assert.match(body.innerHTML, /Add ad on this date/);
  assert.doesNotMatch(body.innerHTML, /Open Tracking Sheet|Common Tracking Sheet|My overdue tasks|Task queue|Craft beer carousel|Course admissions story|Customer photos|Manual sheet work|Unrelated feed work/);
  assert.equal(JSON.stringify(app.state), before, 'viewing a calendar must not activate plans or change saved work');
  app.setCalendar(app.today().slice(0, 7), 'Ads Calendar'); app.calendar(body);
  assert.match(body.innerHTML, /<h3>Ads Calendar<\/h3>/);
  assert.doesNotMatch(body.innerHTML, /Common Tracking Sheet|Task sheet for this date/);
});

test('Ads Manager login removes Tasks navigation and scopes campaign access to the logged-in manager', () => {
  const {state, owner, account} = adsFixture();
  const session = load(state);
  session.app.login();
  session.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email: account.email, password: account.password}}});
  assert.equal(session.storage.get('digivik-v5-session'), owner);
  assert.match(session.getNode('body').innerHTML, /Own running campaign/);
  assert.doesNotMatch(session.getNode('body').innerHTML, /Other manager campaign|id="adsPerson"/);
  assert.doesNotMatch(session.getNode('app').innerHTML, /data-page="Tasks"/);
  const visibleIds = Array.from(session.app.visibleAdCampaigns(), entry => entry.id);
  assert.deepEqual(visibleIds.filter(id => id.startsWith('ad-')), ['ad-own', 'ad-video', 'ad-legacy']);
  assert.ok(session.app.visibleAdCampaigns().every(entry => session.app.adsOwner(entry) === owner));
  const before = JSON.stringify(session.app.state);
  assert.ok(session.app.setAdRunStatus('ad-other', 'Paused').error);
  session.app.editAdCampaign('ad-other'); 
  session.app.editEntry('ad-other'); 
  session.app.editTask('manual-ad-task');
  assert.equal(session.context.document.body.lastChild, undefined);
  assert.equal(JSON.stringify(session.app.state), before);
  const body = node(); 
  session.app.tasks(body);
  assert.match(body.innerHTML, /Ads running today/); 
  assert.doesNotMatch(body.innerHTML, /Tracking Sheet|Task queue/);
});

test('ad run status respects saved dates, pause/completion and single-day campaigns', () => {
  const {app} = load();
  const entry = {postDate: '2026-12-04', runEnd: '2026-12-06', adStatus: 'Running'};
  assert.equal(app.adRunStatus(entry, '2026-12-03'), 'Scheduled');
  assert.equal(app.adRunStatus(entry, '2026-12-04'), 'Running');
  assert.equal(app.adRunStatus(entry, '2026-12-06'), 'Running');
  assert.equal(app.adRunStatus(entry, '2026-12-07'), 'Completed');
  assert.equal(app.adRunStatus({...entry, adStatus: 'Paused'}, '2026-12-05'), 'Paused');
  assert.equal(app.adRunStatus({...entry, adStatus: 'Completed'}, '2026-12-05'), 'Completed');
  assert.equal(app.adRunStatus({...entry, adStatus: 'Scheduled'}, '2026-12-05'), 'Scheduled');
  assert.equal(app.adRunStatus({...entry, runEnd: ''}, '2026-12-05'), 'Completed');
  assert.equal(app.adRunStatus({postDate: '2026-12-04', status: 'Running'}, '2026-12-04'), 'Running');
  assert.equal(app.adRunStatus({postDate: '2026-12-04', status: 'Planned'}, '2026-12-04'), 'Scheduled');
});

test('Ads calendar spans month boundaries and keeps client/owner filters separate from general calendars', () => {
  const {state, owner} = adsFixture();
  const {app, getNode} = load(state, {logged: 'admin'});
  app.state.entries.push({id: 'month-span', clientId: 'c1', kind: 'Ads', type: 'Campaign', title: 'Month-spanning ad', postDate: '2026-11-29', runEnd: '2026-12-02', adsOwner: owner, assignee: owner, adStatus: 'Running'});
  app.setAdsView('2026-12', '2026-12-02'); app.setFilters('Graphic Designer', id(app, 'Suraj'), 'c2');
  const body = node(); app.adsDashboard(body);
  for (const date of ['2026-12-01', '2026-12-02', '2026-12-03']) {
    const cell = body.innerHTML.match(new RegExp('data-ads-day="' + date + '"[\\s\\S]*?</button>'))[0];
    if (date.endsWith('03')) assert.doesNotMatch(cell, /Month-spanning ad/);
    else assert.match(cell, /Month-spanning ad/);
  }
  getNode('adsClient').value = 'c2'; getNode('adsClient').onchange(); app.adsDashboard(body);
  assert.doesNotMatch(body.innerHTML, /Month-spanning ad/);
  getNode('adsClient').value = 'all'; getNode('adsClient').onchange(); app.adsDashboard(body);
  getNode('adsPerson').value = owner; getNode('adsPerson').onchange(); app.adsDashboard(body);
  assert.match(body.innerHTML, /Month-spanning ad/); assert.doesNotMatch(body.innerHTML, /Other manager campaign/);
  getNode('nextAdsMonth').onclick(); app.adsDashboard(body); assert.match(body.innerHTML, /January 2027/);
  getNode('previousAdsMonth').onclick(); app.adsDashboard(body); assert.match(body.innerHTML, /December 2026/);
});

test('adding and rescheduling an ad on a selected calendar date preserves one linked task and its run details', () => {
  const {app, getNode, context} = load(undefined, {logged: 'admin'});
  const owner = id(app, 'Tohit'), other = id(app, 'Mource'), before = app.state.tasks.length;
  app.setAdsView('2026-12', '2026-12-05');
  const body = node(), button = node(); button.dataset.adsDay = '2026-12-09';
  body.querySelectorAll = selector => selector === '[data-ads-day]' ? [button] : [];
  app.adsDashboard(body); button.onclick(); getNode('newAdCampaign').onclick();
  assert.match(context.document.body.lastChild.innerHTML, /Add ad campaign/);
  assert.match(context.document.body.lastChild.innerHTML, /name="postDate"[^>]*value="2026-12-09"/);
  assert.match(context.document.body.lastChild.innerHTML, /type="hidden" name="kind" value="Ads"/);
  const form = {clientId: 'c1', kind: 'Ads', type: 'Campaign', title: 'Saved date-wise ad', postDate: '2026-12-09', deadline: '2026-12-08', runEnd: '2026-12-13', adStatus: 'Scheduled', adsOwner: owner, status: 'Planned'};
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form}}});
  const entry = app.state.entries.find(entry => entry.title === form.title), task = app.state.tasks.find(task => task.entryId === entry.id), taskId = task.id;
  assert.equal(app.state.tasks.length, before + 1); assert.equal(task.runEnd, form.runEnd); assert.equal(task.adsOwner, owner);
  app.editAdCampaign(entry.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form, postDate: '2026-12-10', runEnd: '2026-12-15', adStatus: 'Running', adsOwner: other}}});
  assert.equal(task.id, taskId); assert.equal(task.postDate, '2026-12-10'); assert.equal(task.adStatus, 'Running');
  assert.equal(task.adsOwner, other); assert.equal(task.assignee, other); assert.equal(app.state.tasks.length, before + 1);
  const restored = load(app.state, {logged: 'admin'});
  restored.app.editTask(taskId);
  restored.getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form, postDate: '2026-12-10', runEnd: '2026-12-16', adStatus: 'Paused', adsOwner: other}}});
  assert.equal(restored.app.state.entries.find(item => item.id === entry.id).runEnd, '2026-12-16');
  assert.equal(restored.app.state.tasks.find(item => item.id === taskId).adStatus, 'Paused');
  assert.equal(restored.app.state.tasks.length, before + 1);
  const snapshot = JSON.stringify(restored.app.state);
  assert.throws(() => restored.app.updateTaskDate(taskId, 'postDate', '2026-12-20'), /start date must be on or before/);
  assert.equal(JSON.stringify(restored.app.state), snapshot);
});

test('campaign validation rejects invalid ranges and statuses before saving and preserves a separate Reel editor', () => {
  const {app, getNode} = load(undefined, {logged: 'admin'});
  const owner = id(app, 'Tohit'), editor = id(app, 'Omkar');
  app.editAdCampaign(null, '2026-12-09');
  const form = {clientId: 'c1', kind: 'Ads', type: 'Reel', title: 'Reel ad', postDate: '2026-12-09', deadline: '2026-12-08', runEnd: '2026-12-11', adStatus: 'Scheduled', adsOwner: owner, assignee: editor, status: 'Planned'};
  const before = JSON.stringify(app.state);
  for (const patch of [{postDate: '2026-02-30'}, {runEnd: '2026-12-08'}, {runEnd: '2026-02-30'}, {adStatus: 'Unknown'}, {adsOwner: editor}]) {
    assert.throws(() => getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form, ...patch}}}), /valid|status|Scheduled|Ads Manager|end date/);
    assert.equal(JSON.stringify(app.state), before);
  }
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form}}});
  const entry = app.state.entries.at(-1);
  assert.equal(entry.adsOwner, owner); assert.equal(entry.assignee, editor);
  app.setFilters('Ads Manager', owner); assert.equal(app.filtered([entry]).length, 1);
  app.setFilters('Video Editor', editor); assert.equal(app.filtered([entry]).length, 1);
});

test('run status controls update only the assigned ad and keep date-wise task identity across reloads', () => {
  const {state, owner} = adsFixture();
  const {app} = load(state, {logged: owner});
  const body = node(), select = node(); select.dataset.adRunStatus = 'ad-own';
  body.querySelectorAll = selector => selector === '[data-ad-run-status]' ? [select] : [];
  app.adsDashboard(body); select.value = 'Paused'; select.onchange();
  const task = app.state.tasks.find(task => task.entryId === 'ad-own'), taskId = task.id;
  assert.equal(app.state.entries.find(entry => entry.id === 'ad-own').adStatus, 'Paused');
  assert.equal(task.adStatus, 'Paused');
  app.setAdRunStatus('ad-own', 'Running'); 
  app.setAdRunStatus('ad-own', 'Completed');
  assert.equal(app.state.tasks.filter(task => task.entryId === 'ad-own').length, 1);
  const reload = load(app.state, {logged: owner}).app;
  assert.equal(reload.state.tasks.find(task => task.id === taskId).adStatus, 'Completed');
  assert.equal(reload.adRunStatus(reload.state.entries.find(entry => entry.id === 'ad-own')), 'Completed');
});

function salesFixture() {
  const {app} = load(undefined, {logged: 'admin'});
  const result = app.createEmployeeAccounts([
    {name: 'Sales A', email: 'sales-a@example.test', password: 'sales-a-123', role: 'Sales Executive', active: 'true'},
    {name: 'Sales B', email: 'sales-b@example.test', password: 'sales-b-123', role: 'Sales Executive', active: 'true'},
    {name: 'Disabled Sales', email: 'disabled-sales@example.test', password: 'disabled-123', role: 'Sales Executive', active: 'false'}
  ]);
  const [a, b, disabled] = result.created;
  app.state.leads.push(
    {id: 'lead-a', name: 'Alice Contact', company: 'Alice Bakery', owner: a.id, status: 'Cold', email: 'alice@example.test', phone: '1234567890', notes: 'Arrange a tasting', followUp: app.today()},
    {id: 'lead-b', name: 'Bob Contact', company: 'Bob Restaurant', owner: b.id, status: 'Hot', notes: 'Ready for proposal', followUp: app.addDays(app.today(), -1)},
    {id: 'lead-unassigned', name: 'Unassigned Contact', company: 'Unassigned Client', owner: '', status: 'Cold'}
  );
  return {state: app.state, a, b, disabled};
}

test('Sales Manager dashboard renders client cards in four stages and filters by sales employee and search', () => {
  const {state, a} = salesFixture();
  const {app, getNode} = load(state, {logged: 'sales'});
  const body = node(); app.roleDashboard(body, 'Sales Manager Dashboard');
  assert.match(body.innerHTML, /Sales lead pipeline/);
  assert.match(body.innerHTML, /Alice Bakery/); 
  assert.match(body.innerHTML, /Bob Restaurant/);
  assert.match(body.innerHTML, /Sample Restaurant/); 
  assert.match(body.innerHTML, /Arrange a tasting/);
  for (const stage of ['Cold', 'Warm', 'Hot', 'Converted']) 
  assert.match(body.innerHTML, new RegExp('data-sales-stage="' + stage + '"'));
  assert.match(body.innerHTML, /draggable="true"/); 
  assert.match(body.innerHTML, /Sales A/);
  assert.match(body.innerHTML, /Follow-ups due<b>2/);
  assert.doesNotMatch(body.innerHTML, /Task queue|Lead pipeline<\/h3><div class="tablewrap"/);
  getNode('salesOwner').value = a.id; 
  getNode('salesOwner').onchange();
  assert.deepEqual(Array.from(app.salesRows(), lead => lead.id), ['lead-a']);
  app.salesBoard(body); 
  getNode('salesSearch').value = 'restaurant'; 
  getNode('searchSales').onclick();
  assert.equal(app.salesRows().length, 0);
  app.salesBoard(body); getNode('resetSales').onclick();
  assert.equal(app.salesRows().length, 4);
  app.leads(body); getNode('salesOwner').value = ''; 
  getNode('salesOwner').onchange();
  assert.deepEqual(Array.from(app.salesRows(), lead => lead.id), ['lead-unassigned']);
});

test('sales executive login opens an owned-leads board and prevents viewing or changing other employee leads', () => {
  const {state, a, b} = salesFixture();
  const session = load(state);
  session.app.login();
  session.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email: a.email, password: a.password}}});
  assert.equal(session.storage.get('digivik-v5-session'), a.id);
  const html = session.getNode('body').innerHTML;
  assert.match(html, /Alice Bakery/); assert.match(html, /My pipeline/);
  assert.doesNotMatch(html, /Bob Restaurant|Sample Restaurant|Unassigned Client|id="salesOwner"/);
  session.app.leads(node());
  assert.deepEqual(Array.from(session.app.visibleSalesLeads(), lead => lead.id), ['lead-a']);
  const before = JSON.stringify(session.app.state), saved = session.storage.get('digivik-v5-data');
  assert.match(session.app.moveSalesLead('lead-b', 'Converted').error, /only leads assigned/);
  assert.match(session.app.saveSalesLead('lead-b', {...state.leads.find(lead => lead.id === 'lead-b'), status: 'Cold'}).error, /only leads assigned/);
  assert.match(session.app.deleteSalesLead('lead-b').error, /only leads assigned/);
  session.app.editLead('lead-b'); 
  assert.equal(session.context.document.body.lastChild, undefined);  
  assert.match(session.app.saveSalesLead(null, {name: 'Attempt', company: 'Attempt', owner: b.id, status: 'Cold'}).error, /own sales login/);
  assert.equal(JSON.stringify(session.app.state), before); 
  assert.equal(session.storage.get('digivik-v5-data'), saved);
  session.app.editLead('lead-a');
  assert.match(session.context.document.body.lastChild.innerHTML, /name="owner" type="hidden"/); 
  assert.doesNotMatch(session.context.document.body.lastChild.innerHTML, /<select name="owner"/); 
});

test('lead stages persist per employee and converting through any save path creates only one linked client', () => {
  const {state, a} = salesFixture();
  const {app, storage} = load(state, {logged: a.id});
  const clientsBefore = app.state.clients.length, entriesBefore = JSON.stringify(app.state.entries), tasksBefore = JSON.stringify(app.state.tasks);
  for (const stage of ['Warm', 'Hot', 'Converted']) {
    const result = app.moveSalesLead('lead-a', stage);
    assert.equal(result.error, undefined); assert.equal(result.lead.status, stage);
    assert.equal(result.lead.updatedBy, a.id);
  }
  const lead = app.state.leads.find(lead => lead.id === 'lead-a'), clientId = lead.clientId;
  assert.equal(app.state.clients.length, clientsBefore + 1);
  const client = app.state.clients.find(client => client.id === clientId);
  assert.equal(client.name, lead.company); 
  assert.equal(client.salesOwner, a.id);
  assert.equal(client.email, lead.email); 
  assert.equal(client.phone, lead.phone);
  assert.equal(client.contactName, lead.name);
  app.moveSalesLead(lead.id, 'Converted'); 
  app.moveSalesLead(lead.id, 'Hot'); 
  app.moveSalesLead(lead.id, 'Converted');
  assert.equal(app.state.clients.length, clientsBefore + 1); 
  assert.equal(lead.clientId, clientId);
  const reload = load(JSON.parse(storage.get('digivik-v5-data')), {logged: a.id}).app;
  assert.equal(reload.salesRows()[0].clientId, clientId);
  assert.equal(reload.moveSalesLead(lead.id, 'Converted').lead.clientId, clientId);
  assert.equal(reload.state.clients.length, clientsBefore + 1);
  assert.equal(JSON.stringify(app.state.entries), entriesBefore); 
  assert.equal(JSON.stringify(app.state.tasks), tasksBefore);
  assert.match(app.deleteSalesLead(lead.id).error, /converted/);
});

test('conversion reuses an existing client and repairs a legacy Converted lead without duplicating its client', () => {
  const {app} = load(undefined, {logged: 'sales'});
  const count = app.state.clients.length;
  app.state.leads[0].company = '  barrels the craft house';
  app.state.leads[0].status = 'Converted';
  const result = app.moveSalesLead('l1', 'Converted');
  assert.equal(result.error, undefined); 
  assert.equal(result.lead.clientId, 'c1'); 
  assert.equal(app.state.clients.length, count);
  assert.equal(app.state.clients.find(client => client.id === 'c1').manager, 'mgr');
});

test('managers can reassign a lead and its converted client to another sales employee', () => {
  const {state, a, b} = salesFixture();
  const {app} = load(state, {logged: 'sales'});
  const lead = app.moveSalesLead('lead-a', 'Converted').lead;
  app.state.clients.find(client => client.id === lead.clientId).designer = 'designer';
  const result = app.saveSalesLead(lead.id, {...lead, owner: b.id, notes: 'Handover completed'});
  assert.equal(result.error, undefined); assert.equal(lead.owner, b.id);
  const client = app.state.clients.find(client => client.id === lead.clientId);
  assert.equal(client.salesOwner, b.id); assert.equal(client.designer, 'designer');
  assert.equal(load(app.state, {logged: a.id}).app.visibleSalesLeads().length, 0);
  assert.ok(load(app.state, {logged: b.id}).app.visibleSalesLeads().some(item => item.id === lead.id));
});

test('lead validation and login permissions block invalid sales mutations without partial changes', () => {
  const {state, a, disabled} = salesFixture();
  const {app, storage} = load(state, {logged: 'sales'});
  const valid = {name: 'New Contact', company: 'New Company', owner: a.id, status: 'Cold', email: 'contact@example.test', followUp: app.today(), value: '1234.50'};
  const before = JSON.stringify(app.state), persisted = storage.get('digivik-v5-data');
  for (const patch of [{name: ''}, {company: ''}, {owner: 'writer'}, {owner: disabled.id}, {status: 'Unknown'},
    {email: 'bad-email'}, {followUp: '2026-02-30'}, {followUp: 'bad-date'}, {value: '-1'}, {value: 'NaN'}]) {
    assert.ok(app.saveSalesLead(null, {...valid, ...patch}).error);
    assert.equal(JSON.stringify(app.state), before); assert.equal(storage.get('digivik-v5-data'), persisted);
  }
  const created = app.saveSalesLead(null, valid).lead;
  assert.equal(created.value, 1234.5); assert.equal(created.createdBy, 'sales');
  for (const logged of ['', 'writer', 'designer', disabled.id]) {
    const session = load(state, {logged});
    const snapshot = JSON.stringify(session.app.state);
    assert.equal(session.app.visibleSalesLeads().length, 0);
    assert.ok(session.app.saveSalesLead(null, valid).error);
    assert.ok(session.app.moveSalesLead('lead-a', 'Converted').error);
    session.app.editLead('lead-a'); assert.equal(session.context.document.body.lastChild, undefined);
    assert.equal(JSON.stringify(session.app.state), snapshot);
  }
});

test('the lead editor saves new Cold cards, keeps invalid input editable, and converts on edit', () => {
  const {state, a} = salesFixture();
  const {app, getNode, context} = load(state, {logged: a.id});
  app.leads(node()); getNode('addLead').onclick();
  assert.match(context.document.body.lastChild.innerHTML, /Add client lead/);
  assert.match(context.document.body.lastChild.innerHTML, /value="Cold" selected/);
  const count = app.state.leads.length;
  const form = {name: 'New buyer', company: 'New brand', owner: a.id, status: 'Cold', phone: '9988776655', notes: 'Call next week', value: '5000'};
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form, company: ''}}});
  assert.equal(app.state.leads.length, count); assert.equal(getNode('salesLeadError').hidden, false);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: form}});
  assert.equal(app.state.leads.length, count + 1);
  const lead = app.state.leads.at(-1), clients = app.state.clients.length;
  app.editLead(lead.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...form, status: 'Converted'}}});
  assert.equal(app.state.clients.length, clients + 1); assert.equal(lead.status, 'Converted');
  assert.ok(lead.clientId); assert.equal(app.state.leads.filter(item => item.id === lead.id).length, 1);
});

test('card dropdowns and drag/drop use the same authorized, duplicate-safe conversion flow', () => {
  const {state, a} = salesFixture();
  const {app} = load(state, {logged: a.id});
  const body = node(), card = node(), stageSelect = node(), target = node(), edit = node(), add = node();
  card.dataset.salesLead = 'lead-a'; stageSelect.dataset.leadStage = 'lead-a';
  edit.dataset.editLead = 'lead-a'; add.dataset.addLeadStage = 'Hot';
  target.dataset.salesStage = 'Converted'; target.classList = {add() {}, remove() {}};
  body.querySelectorAll = selector => ({'[data-sales-lead]': [card], '[data-lead-stage]': [stageSelect], '[data-sales-stage]': [target], '[data-edit-lead]': [edit], '[data-add-lead-stage]': [add]})[selector] || [];
  app.salesBoard(body);
  stageSelect.value = 'Hot'; stageSelect.onchange();
  assert.equal(app.state.leads.find(lead => lead.id === 'lead-a').status, 'Hot');
  const clients = app.state.clients.length;
  card.ondragstart({dataTransfer: {setData(type, value) { assert.equal(type, 'text/plain'); assert.equal(value, 'lead-a'); }}});
  let prevented = false;
  target.ondragover({preventDefault() { prevented = true; }}); assert.equal(prevented, true);
  target.ondrop({preventDefault() {}});
  assert.equal(app.state.leads.find(lead => lead.id === 'lead-a').status, 'Converted');
  assert.equal(app.state.clients.length, clients + 1);
  stageSelect.value = 'Converted'; stageSelect.onchange();
  assert.equal(app.state.clients.length, clients + 1);
});

test('switching sales logins clears the previous employee filter, search and notices', () => {
  const {state, a, b} = salesFixture();
  const session = load(state, {logged: 'sales'});
  session.app.salesBoard(node());
  session.getNode('salesOwner').value = a.id; session.getNode('salesOwner').onchange();
  session.app.salesBoard(node()); session.getNode('salesSearch').value = 'Alice'; session.getNode('searchSales').onclick();
  session.app.editLead('lead-a');
  const lead = state.leads.find(lead => lead.id === 'lead-a');
  session.getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...lead, status: 'Converted'}}});
  session.getNode('logout').onclick();
  session.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email: b.email, password: b.password}}});
  assert.deepEqual(Array.from(session.app.salesRows(), lead => lead.id), ['lead-b']);
  const html = session.getNode('body').innerHTML;
  assert.match(html, /Bob Restaurant/); assert.doesNotMatch(html, /Alice Bakery/);
});

test('Admin can create several accounts together with separate roles, passwords and access', () => {
  const {app, storage, getNode} = load(undefined, {logged: 'admin'});
  const before = app.state.employees.length, entries = JSON.stringify(app.state.entries), tasks = JSON.stringify(app.state.tasks);
  const result = app.createEmployeeAccounts([
    {name: '  New Designer  ', email: ' DESIGNER@Example.test ', role: 'Graphic Designer', password: 'design-pass-123', active: 'true'},
    {name: 'New Editor', email: 'new-editor@example.test', role: 'Video Editor', password: 'edit-pass-456', active: 'false'},
    {name: '', email: '', password: '', role: 'POC', active: 'true'}
  ]);
  assert.equal(result.errors.length, 0); assert.equal(result.created.length, 2);
  assert.equal(app.state.employees.length, before + 2);
  assert.equal(result.created[0].name, 'New Designer'); assert.equal(result.created[0].email, 'designer@example.test');
  assert.equal(result.created[0].active, true); assert.equal(result.created[1].active, false);
  assert.notEqual(result.created[0].id, result.created[1].id);
  assert.equal(JSON.stringify(app.state.entries), entries); assert.equal(JSON.stringify(app.state.tasks), tasks);
  assert.ok(!JSON.stringify(app.state.audit).includes('design-pass-123'));
  const saved = JSON.parse(storage.get('digivik-v5-data'));  
  const reloaded = load(saved);         
  const designer = reloaded.app.state.employees.find(person => person.id === result.created[0].id);
  assert.equal(designer.role, 'Graphic Designer'); assert.equal(designer.password, 'design-pass-123');
  reloaded.app.login();
  reloaded.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email: 'designer@example.test', password: 'design-pass-123'}}});
  assert.equal(reloaded.storage.get('digivik-v5-session'), designer.id);
  assert.match(reloaded.getNode('app').innerHTML, /Graphic Designer Dashboard/);
  app.employees(node());
  assert.equal(typeof getNode('newEmployees').onclick, 'function');
});

test('Admin can configure an imported employee password and that employee can log in after reload', () => {
  const admin = load(undefined, {logged: 'admin', skipSource: true});
  const employee = admin.app.state.employees.find(person => person.name === 'Rushikesh');
  assert.ok(employee); assert.equal(admin.app.loginReady(employee), false);
  const body = node(); admin.app.employees(body);  
  assert.match(body.innerHTML, /Rushikesh[\s\S]*Password not set/);
  assert.match(body.innerHTML, new RegExp('data-employee="' + employee.id + '"[^>]*>Set login password'));

  admin.app.editEmployee(employee.id);
  admin.getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    name: employee.name, email: 'rushikesh@digivik.local', role: 'Graphic Designer', active: 'true', password: 'rushikesh-unique-2026'
  }}});
  assert.equal(admin.app.loginReady(employee), true);
  assert.equal(employee.email, 'rushikesh@digivik.local');
  assert.equal(employee.password, 'rushikesh-unique-2026');
  const updatedBody = node(); admin.app.employees(updatedBody);
  assert.match(updatedBody.innerHTML, /Login ready/);

  const reloaded = load(JSON.parse(admin.storage.get('digivik-v5-data')), {skipSource: true});
  reloaded.app.login();
  reloaded.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {
    email: ' RUSHIKESH@DIGIVIK.LOCAL ', password: 'rushikesh-unique-2026'
  }}});
  assert.equal(reloaded.storage.get('digivik-v5-session'), employee.id);
});

test('employee passwords must be different for each login', () => {
  const admin = load(undefined, {logged: 'admin', skipSource: true});
  const employee = admin.app.state.employees.find(person => person.name === 'Rushikesh');
  admin.app.editEmployee(employee.id);
  assert.throws(() => admin.getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    name: employee.name, email: employee.email, role: employee.role, active: 'true', password: 'admin123'
  }}}), /not used by another employee/);
  assert.equal(employee.password, null);
});

test('invalid bulk details or duplicate emails reject the entire batch without changing saved accounts', () => {
  const {app, storage} = load(undefined, {logged: 'admin'});
  const valid = {name: 'Valid account', email: 'valid@example.test', role: 'POC', password: 'safe-pass-123', active: 'true'};
  const before = JSON.stringify(app.state), persisted = storage.get('digivik-v5-data');
  for (const invalid of [
    {...valid, name: ''}, {...valid, email: 'bad-email'}, {...valid, password: 'short'}, {...valid, password: '        '},
    {...valid, role: 'Unknown role'}, {...valid, active: 'invalid'}, {...valid, email: ' ADMIN@DIGIVIK.LOCAL '},
    {...valid, email: ' VALID@EXAMPLE.TEST '}
  ]) {
    const result = app.createEmployeeAccounts([valid, {...invalid, rowNumber: 3}]);
    assert.ok(result.errors.length > 0); assert.equal(result.created.length, 0);
    assert.ok(result.errors.some(error => error.startsWith('Employee 3:')));
    assert.equal(JSON.stringify(app.state), before);
    assert.equal(storage.get('digivik-v5-data'), persisted);
  }    
  assert.match(app.createEmployeeAccounts([]).errors[0], /at least one employee/);
  assert.match(app.createEmployeeAccounts([{name: '', email: '', password: '', role: 'POC', active: 'true'}]).errors[0], /at least one employee/);
});

test('bulk account creation requires an active Admin and disabled new accounts cannot sign in', () => {
  const row = {name: 'New account', email: 'new@example.test', password: 'account-pass-123', role: 'POC', active: 'false'};
  for (const logged of ['', 'mgr', 'adminmgr', 'designer']) {
    const {app, context} = load(undefined, {logged});
    const before = JSON.stringify(app.state);
    assert.match(app.createEmployeeAccounts([row]).errors[0], /Only Admin/);
    app.editEmployees(); assert.equal(context.document.body.lastChild, undefined);
    assert.equal(JSON.stringify(app.state), before);
  }
  const {app} = load(undefined, {logged: 'admin'});
  app.createEmployeeAccounts([row]);
  const session = load(app.state);
  session.app.login();
  session.getNode('loginForm').onsubmit({preventDefault() {}, target: {values: {email: row.email, password: row.password}}});
  assert.equal(session.storage.get('digivik-v5-session'), undefined);
  assert.match(session.getNode('loginError').textContent, /Incorrect email or password/);
});

test('the multiple-employee form adds rows, keeps validation errors editable and saves the corrected batch', () => {
  const {app, getNode, context} = load(undefined, {logged: 'admin'});
  app.employees(node()); getNode('newEmployees').onclick();
  assert.match(context.document.body.lastChild.innerHTML, /Add multiple employee accounts/);
  assert.equal(getNode('employeeBatchRows').lastChild.dataset.employeeRow, '1');
  getNode('addEmployeeRow').onclick();
  assert.equal(getNode('employeeBatchRows').lastChild.dataset.employeeRow, '2');
  const before = app.state.employees.length;
  const values = {
    employee_0_name: 'Bulk POC', employee_0_email: 'bulk-poc@example.test', employee_0_role: 'POC', employee_0_password: 'bulk-poc-123', employee_0_active: 'true',
    employee_2_name: 'Bulk Writer', employee_2_email: 'BULK-POC@EXAMPLE.TEST', employee_2_role: 'Content Writer', employee_2_password: 'writer-pass-123', employee_2_active: 'false'
  };
  getNode('editForm').onsubmit({preventDefault() {}, target: {values}});
  assert.equal(app.state.employees.length, before);
  assert.equal(getNode('employeeBatchError').hidden, false);
  assert.match(getNode('employeeBatchError').innerHTML, /Employee 3: this email is already used/);
  values.employee_2_email = 'bulk-writer@example.test';
  getNode('editForm').onsubmit({preventDefault() {}, target: {values}});
  assert.equal(app.state.employees.length, before + 2);
  const body = node(); app.employees(body);
  assert.match(body.innerHTML, /2 employee account\(s\) created/);
  assert.match(body.innerHTML, /bulk-writer@example.test/);
});

test('bulk row controls generate passwords, retain typed passwords and remove only the chosen unsaved row', () => {
  const {app, getNode, context} = load(undefined, {logged: 'admin'});
  // Deterministic bytes exercise the same secure-generator path as the browser.
  context.window.crypto = {getRandomValues(bytes) { bytes.forEach((_, index) => { bytes[index] = index; }); return bytes; }};
  app.editEmployees();
  const container = getNode('employeeBatchRows'), row = container.lastChild;
  const password = node(), typedPassword = node(); typedPassword.value = 'my-typed-password';
  row.querySelector = selector => selector === '[data-bulk-password]' ? password : null;
  const button = {dataset: {employeeAction: 'generate'}, closest: () => row};
  const event = {target: {closest: () => button}};
  container.onclick(event);
  assert.equal(password.value.length, 14);
  assert.match(password.value, /^[A-Za-z0-9!@#$]+$/);
  password.value = '';
  container.querySelectorAll = () => [password, typedPassword];
  getNode('generateEmployeePasswords').onclick();
  assert.equal(password.value.length, 14); assert.equal(typedPassword.value, 'my-typed-password');
  let removed = false; row.remove = () => { removed = true; };
  const before = JSON.stringify(app.state.employees);
  button.dataset.employeeAction = 'remove'; container.onclick(event);
  assert.equal(removed, true); assert.equal(JSON.stringify(app.state.employees), before);
});

test('all six assignment menus contain exactly their requested names in order', () => {
  const { app } = load();
  for (const [role, names] of Object.entries(roster)) {
    assert.deepEqual(visibleOptions(app.roleUserOpts(role, '')), ['Unassigned', ...names]);
  }
  assert.notEqual(id(app, 'Maurice'), id(app, 'Mource'));
  for (const name of ['Vidhi', 'Trisha', 'Vidhesh']) {
    assert.equal(app.state.employees.filter(person => person.name === name).length, 1);
    assert.deepEqual(Array.from(app.state.employees.find(person => person.name === name).assignmentRoles), ['POC', 'Content Writer']);
  }
});

test('staff migration works independently of calendar import and preserves existing accounts/work', () => {
  const original = load().app.state;
  const account = original.employees.find(person => person.name === 'Vidhi');
  account.email = 'vidhi@example.test'; account.password = 'test-password'; account.active = false;
  original.entries[0].title = 'Existing calendar edit';
  original.tasks.push({ id: 'manual-retained', title: 'My pending task' });
  delete original.staffListsV10Imported;
  const { app, storage } = load(original);
  const migrated = app.state.employees.find(person => person.id === account.id);
  assert.equal(migrated.email, account.email); assert.equal(migrated.password, account.password);
  assert.equal(migrated.active, false);
  assert.ok(!visibleOptions(app.roleUserOpts('POC', '')).includes('Vidhi'));
  assert.equal(app.state.entries[0].title, 'Existing calendar edit');
  assert.ok(app.state.tasks.some(task => task.id === 'manual-retained'));
  const counts = [app.state.employees.length, app.state.entries.length, app.state.tasks.length];
  app.importStaffV10(); app.importDecemberV10();
  assert.deepEqual([app.state.employees.length, app.state.entries.length, app.state.tasks.length], counts);
  assert.equal(JSON.parse(storage.get('digivik-v5-data')).staffListsV10Imported, true);
});

test('old assignments remain saved but cannot appear as choices in other role menus', () => {
  const { app } = load();
  const html = app.roleUserOpts('Video Editor', id(app, 'Suraj'));
  assert.deepEqual(visibleOptions(html), ['Unassigned', 'Omkar', 'Kartik']);
  assert.match(html, /value="staff_suraj" selected hidden/);
  assert.doesNotMatch(app.roleUserOpts('Video Editor', id(app, 'Suraj'), false), /Suraj/);
});

test('owner choices follow creative type and retain the saved calendar kind in task editing', () => {
  const { app } = load();
  for (const [record, role] of [
    [{ type: 'Static', kind: 'Feed' }, 'Graphic Designer'],
    [{ type: 'Carousel', kind: 'Story' }, 'Graphic Designer'],
    [{ type: 'Reel', kind: 'Feed' }, 'Video Editor'],
    [{ type: 'Video', kind: 'Ads' }, 'Video Editor'],
    [{ type: 'Static', kind: 'Ads' }, 'Ads Manager'],
    [{ type: 'Ad Creative', kind: 'Standalone' }, 'Ads Manager']
  ]) {
    const html = app.fields(record, false);
    assert.deepEqual(selectOptions(html, 'assignee'), ['Unassigned', ...roster[role]]);
    assert.match(html, new RegExp('type="hidden" name="kind" value="' + record.kind + '"'));
  }
  app.editClient();
  // The modal is appended to the mock body; role mapping is also checked directly.
  assert.deepEqual(selectOptions(app.userSel('editor', 'Reel / video editor', ''), 'editor'), ['Unassigned', 'Omkar', 'Kartik']);
});

test('changing owner role clears the previous employee; Reel to Video keeps the editor', () => {
  const { app, nodes } = load();
  const type = node(), kind = node(), owner = node(), label = node();
  type.value = 'Static'; kind.value = 'Feed'; owner.value = id(app, 'Suraj');
  owner.dataset.assignmentRole = 'Graphic Designer';
  Object.defineProperty(owner, 'innerHTML', { set(html) { this.options = Array.from(html.matchAll(/<option value="([^"]*)"/g), match => ({ value: match[1] })); } });
  for (const [selector, element] of [['[name="type"]', type], ['[name="kind"]', kind], ['[name="assignee"]', owner], ['[data-owner-label]', label]]) nodes.set('#editForm ' + selector, element);
  app.bindRoleOwnerSelect();
  type.value = 'Reel'; type.change();
  assert.equal(owner.value, ''); assert.equal(owner.dataset.assignmentRole, 'Video Editor');
  owner.value = id(app, 'Omkar'); type.value = 'Video'; type.change();
  assert.equal(owner.value, id(app, 'Omkar'));
  type.value = 'Static'; kind.value = 'Ads'; kind.change();
  assert.equal(owner.value, ''); assert.equal(owner.dataset.assignmentRole, 'Ads Manager');
  type.value = 'Carousel'; owner.value = id(app, 'Tohit'); type.change();
  assert.equal(owner.value, id(app, 'Tohit'));
});

test('employee calendars distinguish POC and writer and include the assigned client manager', () => {
  const { app } = load();
  app.state.clients[0].manager = id(app, 'Maurice');
  const item = { clientId: 'c1', poc: id(app, 'Vidhi'), writer: id(app, 'Kumkum'), assignee: id(app, 'Omkar') };
  app.setFilters('POC', id(app, 'Vidhi')); assert.equal(app.filtered([item]).length, 1);
  app.setFilters('Content Writer', id(app, 'Vidhi')); assert.equal(app.filtered([item]).length, 0);
  app.setFilters('Content Writer', id(app, 'Kumkum')); assert.equal(app.filtered([item]).length, 1);
  app.setFilters('Manager', id(app, 'Maurice')); assert.equal(app.filtered([item]).length, 1);
  app.setFilters('Video Editor'); assert.equal(app.filtered([item]).length, 1);
  app.setFilters('Graphic Designer'); assert.equal(app.filtered([item]).length, 0);
  app.setFilters('all', id(app, 'Maurice'), 'c2'); assert.equal(app.filtered([item]).length, 0);
  app.setFilters('Video Editor');
  const employeeFilter = app.filtersHtml().match(/<select id="filterPerson"[^>]*>(.*?)<\/select>/)[1];
  assert.deepEqual(visibleOptions(employeeFilter), ['All employees', 'Omkar', 'Kartik']);
});

test('employee calendar renders only matching entries, owners and month totals', () => {
  const { app, getNode } = load();
  app.state.entries = [
    { id: 'one', kind: 'Feed', postDate: '2026-12-04', title: 'Omkar reel', clientId: 'c1', assignee: id(app, 'Omkar') },
    { id: 'two', kind: 'Feed', postDate: '2026-12-04', title: 'Suraj design', clientId: 'c1', assignee: id(app, 'Suraj') },
    { id: 'three', kind: 'Feed', postDate: '2027-01-04', title: 'Next month', clientId: 'c1', assignee: id(app, 'Omkar') }
  ];
  app.setCalendar('2026-12'); app.setFilters('Video Editor', id(app, 'Omkar'));
  const body = node(); app.calendar(body);
  assert.match(body.innerHTML, /Omkar · Employee calendar · 1 planned item/);
  assert.match(body.innerHTML, /Owner: Omkar/);
  assert.doesNotMatch(body.innerHTML, /Suraj design|Next month/);
  app.setFilters(); app.details('2026-12-04', 'Feed');
  assert.doesNotMatch(getNode('detail').innerHTML, /No items scheduled/);
  app.details('2026-12-05', 'Feed'); assert.match(getNode('detail').innerHTML, /No items scheduled/);
});

test('calendar changes sync the same task and task edits sync back without losing Ads kind', () => {
  const { app, getNode } = load();
  const entry = { id: 'sync-entry', title: 'Ad design', clientId: 'c1', kind: 'Ads', type: 'Static', postDate: '2026-12-05', deadline: '2026-12-04', assignee: id(app, 'Tohit') };
  app.state.entries.push(entry); app.syncTask(entry);       
  const task = app.state.tasks.find(task => task.entryId === entry.id), taskId = task.id;
  entry.assignee = id(app, 'Mource'); entry.deadline = '2026-12-03'; app.syncTask(entry);
  assert.equal(task.id, taskId); assert.equal(task.assignee, id(app, 'Mource'));
  assert.equal(app.state.tasks.filter(task => task.entryId === entry.id).length, 1);
  app.editTask(taskId);
  getNode('editForm').onsubmit({ preventDefault() {}, target: { values: { clientId: 'c1', kind: 'Ads', type: 'Static', title: 'Revised ad', postDate: '2026-12-07', deadline: '2026-12-06', assignee: id(app, 'Tohit') } } });
  assert.equal(entry.title, 'Revised ad'); assert.equal(entry.kind, 'Ads');
  assert.equal(entry.postDate, '2026-12-07'); assert.equal(entry.assignee, id(app, 'Tohit'));
});

test('loading and browsing Elix does not activate additional calendar plans', () => {
  const {app} = load();
  const entries = JSON.stringify(app.state.entries), tasks = JSON.stringify(app.state.tasks);
  const body = node();
  app.openClientCalendar('client_elix_dec_2026'); app.calendar(body);
  app.details('2026-12-03', 'Feed');
  app.openTrackingSheet('2026-12-03', 'client_elix_dec_2026'); app.tasks(body);
  assert.ok(app.trackingRows().length > 0);
  assert.ok(app.trackingRows().every(task => task.plannedEntry));
  app.openTrackingSheet(''); app.tasks(body);
  assert.equal(app.state.tasks.filter(task => task.sourceRevision === 'bimmantra-december-2026-v2').length, 64);
  assert.equal(JSON.stringify(app.state.entries), entries);
  assert.equal(JSON.stringify(app.state.tasks), tasks);
  const reloaded = load(app.state).app;
  assert.equal(JSON.stringify(reloaded.state.tasks), tasks);
  assert.equal(reloaded.state.entries.length, app.state.entries.length);
});

test('saving one calendar entry syncs only that item, and rescheduling preserves its task across reloads', () => {
  const {app, getNode} = load();
  const entry = app.state.entries.find(entry => entry.id === 'elix_doc_dec26_1');
  const beforeEntries = app.state.entries.length, beforeTasks = app.state.tasks.length;
  app.editEntry(entry.id);
  getNode('closeModal').onclick();
  assert.equal(app.state.tasks.length, beforeTasks);
  app.editEntry(entry.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...entry, title: 'Edited December 3 work', postDate: '2026-12-03'}}});
  const task = app.state.tasks.find(task => task.entryId === entry.id), taskId = task.id; 
  assert.equal(app.state.tasks.length, beforeTasks + 1);
  assert.equal(app.state.entries.length, beforeEntries);
  assert.equal(task.title, 'Edited December 3 work');
  const reloaded = load(app.state);
  reloaded.app.editEntry(entry.id);
  reloaded.getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...entry, postDate: '2026-12-09', deadline: '2026-12-08'}}});
  const final = load(reloaded.app.state).app;
  assert.equal(final.state.tasks.length, beforeTasks + 1);
  assert.equal(final.state.tasks.find(task => task.id === taskId).postDate, '2026-12-09');
  final.openTrackingSheet('2026-12-03'); assert.ok(!final.trackingRows().some(task => task.id === taskId));
  final.openTrackingSheet('2026-12-09'); assert.ok(final.trackingRows().some(task => task.id === taskId));
});

test('adding entries in Feed, Story and Ads syncs exactly the newly saved item', () => {
  const {app, getNode} = load();
  for (const kind of ['Feed', 'Story', 'Ads']) {
    const before = app.state.tasks.length;
    app.editEntry(null, kind, '2026-12-05');
    getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
      clientId: 'c1', kind, type: kind === 'Ads' ? 'Campaign' : 'Static', title: 'Saved ' + kind,
      postDate: '2026-12-05', deadline: '2026-12-04', status: 'Planned', priority: 'Medium'
    }}});
    assert.equal(app.state.tasks.length, before + 1);
    const task = app.state.tasks.at(-1);
    assert.equal(task.title, 'Saved ' + kind); assert.equal(task.kind, kind);
    assert.equal(app.state.entries.find(entry => entry.id === task.entryId).postDate, '2026-12-05');
  }
  assert.equal(load(app.state).app.state.tasks.filter(task => task.entryId).length, 67);
});

test('legacy auto-added plans are recoverable while manual, edited and progressed tasks remain active', () => {
  const original = load().app;
  const entryCount = original.state.entries.length;
  original.state.entries.forEach(entry => original.syncTask(entry));
  delete original.state.dateWiseTaskSyncV1;
  const progressed = original.state.entries.find(entry => entry.id === 'elix_doc_dec26_1');
  progressed.status = 'In Progress'; original.syncTask(progressed);
  const edited = original.state.entries.find(entry => entry.id === 'elix_doc_dec26_2');
  original.state.audit.push({action: 'Edited calendar entry', detail: edited.title});
  const different = original.state.tasks.find(task => task.entryId === 'e2');
  different.remarks = 'Retain this saved task note';
  original.state.tasks.push({id: 'manual-kept', title: 'Manual task', status: 'To Do'});
  const archived = original.state.tasks.find(task => task.entryId === 'e1');
  const {app, getNode, storage} = load(original.state);
  assert.equal(app.state.entries.length, entryCount);
  assert.equal(app.state.tasks.length, 6);
  assert.equal(app.state.calendarPlannedTasks.length, entryCount - 3);
  assert.ok(app.state.tasks.some(task => task.entryId === progressed.id));
  assert.ok(app.state.tasks.some(task => task.entryId === edited.id));
  assert.equal(app.state.tasks.find(task => task.id === different.id).remarks, different.remarks);
  assert.ok(app.state.tasks.some(task => task.id === 'manual-kept'));
  assert.equal(JSON.stringify(app.state.calendarPlannedTasks.find(task => task.id === archived.id)), JSON.stringify(archived));
  const persisted = JSON.parse(storage.get('digivik-v5-data'));
  assert.equal(persisted.calendarPlannedTasks.length, entryCount - 3);
  const repeated = load(persisted).app;
  assert.equal(repeated.state.tasks.length, 6); assert.equal(repeated.state.calendarPlannedTasks.length, entryCount - 3);
  app.editEntry('e1');
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...app.state.entries.find(entry => entry.id === 'e1'), title: 'Activated old plan'}}});
  assert.equal(app.state.tasks.find(task => task.entryId === 'e1').id, archived.id);
  assert.equal(app.state.calendarPlannedTasks.length, entryCount - 4);
  assert.equal(app.state.tasks.filter(task => task.entryId === 'e1').length, 1);
  assert.equal(load(app.state).app.state.tasks.find(task => task.id === archived.id).title, 'Activated old plan');
});

test('a legacy source refresh updates tracked work without activating parked plans or overwriting unrelated tasks', () => {
  const original = load().app;
  const entryCount = original.state.entries.length;
  for (const entry of original.state.entries) {
    if (entry.sourceRow) {
      entry.postDate = entry.postDate.replace('2026-12-', '2026-11-');
      entry.deadline = entry.postDate;
    }
    original.syncTask(entry);
  }
  const active = original.state.entries.find(entry => entry.id === 'elix_doc_dec26_1');
  active.status = 'In Progress'; original.syncTask(active);
  const parkedTask = original.state.tasks.find(task => task.entryId === 'elix_doc_dec26_2');
  const unrelated = original.state.tasks.find(task => task.entryId === 'e1');
  unrelated.remarks = 'Unrelated saved task note';
  delete original.state.dateWiseTaskSyncV1;
  delete original.state.elixDecemberV10Revision;
  const {app, getNode} = load(original.state);
  assert.equal(app.state.tasks.length, 4);
  assert.equal(app.state.calendarPlannedTasks.length, entryCount - 2);
  const updated = app.state.tasks.find(task => task.entryId === active.id);
  assert.ok(updated.postDate.startsWith('2026-12-')); assert.equal(updated.status, 'In Progress');
  assert.equal(app.state.tasks.find(task => task.id === unrelated.id).remarks, unrelated.remarks);
  assert.ok(!app.state.tasks.some(task => task.id === parkedTask.id));
  const entry = app.state.entries.find(entry => entry.id === parkedTask.entryId);
  app.editEntry(entry.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {...entry}}});
  const restored = app.state.tasks.find(task => task.entryId === entry.id);
  assert.equal(restored.id, parkedTask.id); assert.equal(restored.postDate, entry.postDate);
  assert.ok(restored.postDate.startsWith('2026-12-'));
});

test('verified Elix source remains calendar-only while BIM Mantra tasks are date-wise', () => {
  const { app, context } = load();
  const rows = context.window.DIGIVIK_ELIX_DECEMBER;
  assert.equal(rows.length, 26);
  assert.equal(rows.filter(row => row.date).length, 24);
  assert.equal(rows.find(row => row.date === '2026-12-01').day, 'Tuesday');
  const entries = app.state.entries.filter(entry => entry.id.startsWith('elix_doc_dec26_'));
  const pending = app.state.tasks.filter(task => task.id.startsWith('elix_doc_dec26_') && !task.entryId);
  assert.equal(entries.length, 24); assert.equal(pending.length, 2);
  assert.equal(app.state.tasks.filter(task => task.entryId && task.sourceRevision !== 'bimmantra-december-2026-v2').length, 0);
  for (const item of [...entries, ...pending]) {
    assert.equal(item.poc, id(app, 'Vidhi')); assert.equal(item.writer, id(app, 'Kumkum'));
    assert.equal(item.designer, id(app, 'Suraj'));
    if (item.type === 'Reel') assert.equal(item.assignee, '');
    else assert.equal(item.assignee, id(app, 'Suraj'));
    const row = rows.find(row => row.sourceRow === item.sourceRow);            
    assert.equal(item.postDate, row.date); assert.equal(item.copy, row.copy);
    assert.equal(item.reference, row.reference);
  }
  assert.ok(entries.every(entry => entry.postDate.startsWith('2026-12-')));
  assert.ok(pending.every(task => !task.postDate && !task.deadline));
  const c = app.state.clients.find(client => client.id === entries[0].clientId);
  assert.equal(c.calendarMonth, '2026-12');
  assert.equal(c.additionalReferences.length, 4);
});

test('BIM Mantra imports production, story and ads workbooks into editing-date tasks', () => {
  const {app, context} = load();
  const rows = context.window.DIGIVIK_BIMMANTRA_DECEMBER;
  const imported = app.state.entries.filter(entry => entry.sourceRevision === 'bimmantra-december-2026-v2');
  assert.equal(rows.length, 64); assert.equal(imported.length, 64);
  assert.deepEqual(Object.fromEntries(['Feed', 'Story', 'Ads'].map(kind => [kind, imported.filter(entry => entry.kind === kind).length])),
    {Feed: 23, Story: 31, Ads: 10});
  const importedTasks = app.state.tasks.filter(task => task.sourceRevision === 'bimmantra-december-2026-v2');
  assert.equal(importedTasks.length, 64);
  assert.ok(importedTasks.every(task => task.deadline === imported.find(entry => entry.id === task.entryId).deadline));
  const client = app.state.clients.find(client => client.id === 'c2');
  assert.equal(client.name, 'BIM Mantra'); assert.equal(client.calendarMonth, '2026-12');
  assert.deepEqual(Array.from(client.calendarSourceFiles), [
    '01_Production_Calendar_Dummy_Data.xlsx', '02_Story_Calendar_Dummy_Data.xlsx', '03_Ads_Calendar_Dummy_Data.xlsx'
  ]);
  const production = imported.find(entry => entry.id === 'bimmantra_dec26_s01');
  assert.equal(production.postDate, '2026-12-01'); assert.equal(production.deadline, '2026-11-28');
  assert.equal(production.designer, id(app, 'Rushikesh')); assert.match(production.remarks, /Approval date: 2026-11-30/);
  const story = imported.find(entry => entry.id === 'bimmantra_dec26_st31');
  assert.equal(story.postDate, '2026-12-31'); assert.equal(story.designer, id(app, 'Suraj'));
  const ad = imported.find(entry => entry.id === 'bimmantra_dec26_ad10');
  assert.equal(ad.postDate, '2026-12-28'); assert.equal(ad.runEnd, '2027-01-01');
  assert.equal(ad.adsOwner, client.ads); assert.equal(ad.adStatus, 'Scheduled');
  assert.match(ad.remarks, /Audience \/ budget: Pune, 21–45 \| ₹650\/day/);
  production.copy = 'User-edited BIM Mantra copy';
  const reloaded = load(app.state).app;
  assert.equal(reloaded.state.entries.find(entry => entry.id === production.id).copy, 'User-edited BIM Mantra copy');
  assert.equal(reloaded.state.entries.filter(entry => entry.sourceRevision === 'bimmantra-december-2026-v2').length, 64);
  assert.equal(reloaded.state.tasks.filter(task => task.sourceRevision === 'bimmantra-december-2026-v2').length, 64);
});

test('BIM Mantra uses named POC and writer accounts instead of generic demo accounts', () => {
  const {app} = load();
  const client = app.state.clients.find(item => item.id === 'c2');
  const vidhi = id(app, 'Vidhi'), kumkum = id(app, 'Kumkum');
  assert.equal(client.poc, vidhi); assert.equal(client.writer, kumkum);
  const rows = app.state.tasks.filter(task => task.clientId === client.id && task.sourceRevision === 'bimmantra-december-2026-v2');
  assert.ok(rows.length > 0);
  assert.ok(rows.every(task => task.poc === vidhi));
  assert.ok(rows.every(task => task.writer === kumkum));
});

test('filled dummy archive adds four clients and 108 December calendar plans without duplicate tasks', () => {
  const {app, context} = load();
  const revision = 'filled-dummy-december-2026-v1';
  const rows = context.window.DIGIVIK_FILLED_DUMMY_DECEMBER;
  const imported = app.state.entries.filter(entry => entry.sourceRevision === revision);
  assert.equal(rows.length, 108); assert.equal(imported.length, 108);
  assert.deepEqual(Object.fromEntries(['Feed', 'Story', 'Ads'].map(kind => [kind, imported.filter(entry => entry.kind === kind).length])),
    {Feed: 48, Story: 40, Ads: 20});
  assert.equal(app.state.tasks.filter(task => task.sourceRevision === revision).length, 0);

  const expectedTeams = {
    '2KB': ['Trisha', 'Shifa', 'Rushikesh', 'Kartik', 'Mource'],
    '7A': ['Vidhi', 'Kumkum', 'Suraj', 'Omkar', 'Tohit'],
    'Chimbori': ['Vidhi', 'Kumkum', 'Sakib', 'Omkar', 'Tohit'],
    'Firefly': ['Vidhesh', 'Trisha', 'Suraj', 'Kartik', 'Mource']
  };
  for (const [name, team] of Object.entries(expectedTeams)) {
    const client = app.state.clients.find(client => client.name === name);
    assert.ok(client, `missing ${name} client`); assert.equal(client.calendarMonth, '2026-12');
    assert.deepEqual([client.poc, client.writer, client.designer, client.editor, client.ads].map(employeeId => app.state.employees.find(person => person.id === employeeId)?.name), team);
    assert.equal(imported.filter(entry => entry.clientId === client.id).length, 27);
  }

  const feed = imported.find(entry => entry.sourceTrackerId === '2KB-F01');
  assert.equal(feed.postDate, '2026-12-02'); assert.equal(feed.deadline, '2026-11-30');
  assert.equal(feed.status, 'Done'); assert.equal(feed.designer, id(app, 'Rushikesh'));
  assert.match(feed.copy, /SAMPLE CAPTION/); assert.match(feed.remarks, /Reference ID: REF-2KB-F01/);
  const reel = imported.find(entry => entry.sourceTrackerId === '7A-F03');
  assert.equal(reel.type, 'Reel'); assert.equal(reel.assignee, id(app, 'Omkar'));
  const ad = imported.find(entry => entry.sourceTrackerId === 'FIR-A01');
  assert.equal(ad.kind, 'Ads'); assert.equal(ad.type, 'Campaign'); assert.equal(ad.adsOwner, id(app, 'Mource'));
  assert.equal(ad.adStatus, 'Scheduled');

  feed.copy = 'User-edited dummy calendar copy';
  const reloaded = load(app.state).app;
  assert.equal(reloaded.state.entries.find(entry => entry.id === feed.id).copy, 'User-edited dummy calendar copy');
  assert.equal(reloaded.state.entries.filter(entry => entry.sourceRevision === revision).length, 108);
  assert.equal(new Set(reloaded.state.clients.map(client => client.id)).size, reloaded.state.clients.length);
});

test('changing a client POC updates tasks that still use the previous client POC', () => {
  const {app, getNode} = load(undefined, {logged: 'admin', skipSource: true});
  const client = app.state.clients.find(item => item.id === 'c1'), previousPoc = client.poc, vidhi = id(app, 'Vidhi');
  app.state.tasks = [{id: 'client-team-task', clientId: client.id, title: 'Team task', kind: 'Feed', type: 'Static', poc: previousPoc, writer: client.writer, designer: client.designer, assignee: client.designer}];
  app.editClient(client.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    name: client.name, manager: client.manager, poc: vidhi, writer: client.writer, designer: client.designer, editor: client.editor || '', ads: client.ads
  }}});
  assert.equal(client.poc, vidhi);
  assert.equal(app.state.tasks[0].poc, vidhi);
});

test('earlier imports refresh November dates and team once, preserving workflow and unrelated work', () => {
  const original = load().app.state;
  delete original.elixDecemberV10Revision;
  const imported = original.entries.filter(entry => entry.id.startsWith('elix_doc_dec26_'));
  const reel = imported.find(entry => entry.type === 'Reel');
  const otherReel = imported.find(entry => entry.type === 'Reel' && entry.id !== reel.id);
  for (const entry of imported) {
    entry.postDate = entry.postDate.replace('2026-12-', '2026-11-');
    entry.deadline = entry.postDate; entry.poc = 'poc'; entry.writer = 'writer';
    entry.designer = ''; entry.assignee = id({state: original}, 'Suraj');
  }
  otherReel.assignee = id({state: original}, 'Omkar');
  reel.status = 'In Progress'; reel.priority = 'High'; reel.remarks = 'Existing production note';
  const previousDate = reel.postDate;
  original.tasks.push({id: 'manual-task', title: 'Unrelated task'});
  original.entries.push({id: 'manual-entry', clientId: 'c2', title: 'Unrelated calendar', kind: 'Feed', postDate: '2026-11-25'});
  const { app } = load(original);
  const migrated = app.state.entries.find(entry => entry.id === reel.id);
  assert.ok(migrated.postDate.startsWith('2026-12-'));
  assert.equal(migrated.status, 'In Progress'); assert.equal(migrated.priority, 'High');
  assert.equal(migrated.assignee, ''); assert.equal(migrated.designer, id(app, 'Suraj'));
  assert.equal(migrated.previousCalendarImport.postDate, previousDate);
  assert.equal(migrated.previousCalendarImport.remarks, 'Existing production note');
  assert.equal(app.state.entries.find(entry => entry.id === otherReel.id).assignee, id(app, 'Omkar'));
  assert.ok(app.state.tasks.some(task => task.id === 'manual-task'));
  assert.equal(app.state.entries.find(entry => entry.id === 'manual-entry').postDate, '2026-11-25');
  assert.equal(app.state.entries.filter(entry => entry.id.startsWith('elix_doc_dec26_')).length, 24);
  migrated.copy = 'Manual copy edit after import';
  const reloaded = load(app.state).app;
  assert.equal(reloaded.state.entries.find(entry => entry.id === reel.id).copy, 'Manual copy edit after import');
  assert.equal(reloaded.state.entries.length, app.state.entries.length);
  assert.equal(reloaded.state.tasks.length, app.state.tasks.length);
});

test('missing source data can be retried and unscheduled work remains editable without dates', () => {
  const { app } = load(undefined, {skipSource: true});
  assert.equal(app.state.elixDecemberV10Imported, undefined);
  assert.equal(app.state.elixDecemberV10Revision, undefined);
  const populated = load(app.state).app;
  assert.equal(populated.state.entries.filter(entry => entry.id.startsWith('elix_doc_dec26_')).length, 24);
  const pending = populated.state.tasks.find(task => task.id === 'elix_doc_dec26_8');
  const html = populated.fields(pending, false);
  for (const name of ['postDate', 'deadline']) {
    const input = html.match(new RegExp('<input name="' + name + '"[^>]*>'))[0];
    assert.doesNotMatch(input, /required/); assert.match(input, /value=""/);
  }
});

test('Suraj can be filtered for Reel design while a separate editor owns video production', () => {
  const { app } = load();
  const reel = app.state.entries.find(entry => entry.type === 'Reel' && entry.id.startsWith('elix_doc_dec26_'));
  reel.assignee = id(app, 'Omkar'); app.syncTask(reel);
  app.setFilters('Graphic Designer', id(app, 'Suraj'));
  assert.equal(app.filtered([reel]).length, 1);
  app.setFilters('Video Editor', id(app, 'Omkar'));
  assert.equal(app.filtered([reel]).length, 1);
  const html = app.fields(reel, true);
  assert.deepEqual(selectOptions(html, 'designer'), ['Unassigned', 'Suraj', 'Rushikesh', 'Sakib']);
  assert.deepEqual(selectOptions(html, 'assignee'), ['Unassigned', 'Omkar', 'Kartik']);
  const defaults = app.clientTeamDefaults(reel.clientId, 'Feed', 'Reel');
  assert.equal(defaults.poc, id(app, 'Vidhi')); assert.equal(defaults.writer, id(app, 'Kumkum'));
  assert.equal(defaults.designer, id(app, 'Suraj')); assert.equal(defaults.assignee, '');
});

test('selecting Elix fills its team and keeps the designer when changing to Reel', () => {
  const { app, nodes } = load();
  const type = node(), kind = node(), client = node(), poc = node(), writer = node(), designer = node(), owner = node(), ownerField = node();
  type.value = 'Static'; kind.value = 'Feed'; owner.dataset.assignmentRole = 'Graphic Designer';
  Object.defineProperty(owner, 'innerHTML', { set(html) { this.options = Array.from(html.matchAll(/<option value="([^"]*)"/g), match => ({value: match[1]})); } });
  for (const [selector, element] of [['[name="type"]', type], ['[name="kind"]', kind], ['[name="clientId"]', client], ['[name="poc"]', poc], ['[name="writer"]', writer], ['[name="designer"]', designer], ['[name="assignee"]', owner], ['[data-owner-field]', ownerField]]) nodes.set('#editForm ' + selector, element);
  app.bindRoleOwnerSelect();
  client.value = 'client_elix_dec_2026'; client.change();
  assert.equal(poc.value, id(app, 'Vidhi')); assert.equal(writer.value, id(app, 'Kumkum'));
  assert.equal(designer.value, id(app, 'Suraj')); assert.equal(owner.value, id(app, 'Suraj'));
  assert.equal(ownerField.style.display, 'none');
  type.value = 'Reel'; type.change();        
  assert.equal(designer.value, id(app, 'Suraj')); assert.equal(owner.value, '');
  assert.equal(ownerField.style.display, '');
  owner.value = id(app, 'Omkar'); type.value = 'Video'; type.change();
  assert.equal(owner.value, id(app, 'Omkar'));
  type.value = 'Static'; type.change();
  assert.equal(owner.value, id(app, 'Suraj')); assert.equal(ownerField.style.display, 'none');
});

test('client calendar action opens the December plan and pending tasks save without invented dates', () => {
  const { app, getNode } = load();
  app.openClientCalendar('client_elix_dec_2026');
  const body = node(); app.calendar(body);
  assert.match(body.innerHTML, /December 2026/);
  assert.match(body.innerHTML, /24 planned item/);
  assert.match(body.innerHTML, /Designer: Suraj/);
  assert.equal(getNode('filterClient').value, 'client_elix_dec_2026');
  const task = app.state.tasks.find(task => task.id === 'elix_doc_dec26_8');
  app.editTask(task.id);
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    clientId: task.clientId, title: task.title, type: task.type, kind: 'Standalone',
    postDate: '', deadline: '', poc: id(app, 'Vidhi'), writer: id(app, 'Kumkum'), designer: id(app, 'Suraj')
  }}});
  assert.equal(task.postDate, ''); assert.equal(task.deadline, '');
  assert.equal(task.assignee, id(app, 'Suraj'));
});

test('selecting Elix in the November calendar opens its December plan', () => {
  const {app, getNode} = load();
  const body = node();
  app.setCalendar('2026-11'); app.calendar(body);
  assert.match(body.innerHTML, /November 2026/);
  getNode('filterClient').value = 'client_elix_dec_2026';
  getNode('filterClient').onchange(); app.calendar(body);
  assert.match(body.innerHTML, /December 2026/);
  assert.match(body.innerHTML, /24 planned item\(s\) this month/);
  assert.match(body.innerHTML, /Static 1/);             
});

test('manual month navigation stays available and empty November points to the December plan', () => {
  const {app, getNode} = load();
  const body = node();
  app.openClientCalendar('client_elix_dec_2026'); app.calendar(body);
  getNode('prev').onclick(); app.calendar(body);
  assert.match(body.innerHTML, /November 2026/);
  assert.match(body.innerHTML, /has 24 planned item\(s\) in December 2026/);
  assert.match(body.innerHTML, /id="openPlannedMonth" data-month="2026-12"/);
  getNode('filterStaffRole').value = 'Graphic Designer';
  getNode('filterStaffRole').onchange(); app.calendar(body);
  assert.match(body.innerHTML, /November 2026/);
  getNode('openPlannedMonth').dataset.month = '2026-12';
  getNode('openPlannedMonth').onclick(); app.calendar(body);
  assert.match(body.innerHTML, /December 2026/);
  assert.match(body.innerHTML, /24 planned item\(s\) this month/);
  assert.doesNotMatch(body.innerHTML, /id="openPlannedMonth"/);
});

test('client filters in Tasks and clients without a preferred month keep the viewed month', () => {
  const {app, getNode} = load();
  const body = node();
  app.setCalendar('2026-11', 'Tasks'); app.bindFilters();
  getNode('filterClient').value = 'client_elix_dec_2026';
  getNode('filterClient').onchange(); app.calendar(body);
  assert.match(body.innerHTML, /<b>November 2026<\/b>/);
  app.setCalendar('2027-01'); app.bindFilters();
  getNode('filterClient').value = 'c1';
  getNode('filterClient').onchange(); app.calendar(body);
  assert.match(body.innerHTML, /<b>January 2027<\/b>/);
  assert.equal(getNode('filterClient').value, 'c1');
});

test('common Tracking Sheet includes saved calendar tasks and pending work without inheriting calendar filters', () => {
  const {app, getNode} = load();
  app.syncTask(app.state.entries.find(entry => entry.id === 'e1'));
  app.syncTask(app.state.entries.find(entry => entry.id === 'e2'));
  app.state.entries.push({id: 'sheet-ad', clientId: 'c2', kind: 'Ads', type: 'Campaign', title: 'Ad campaign', postDate: '2026-12-10', deadline: '2026-12-08', assignee: id(app, 'Tohit'), status: 'To Do'});
  app.syncTask(app.state.entries.at(-1));
  app.setFilters('Video Editor', id(app, 'Omkar'), 'c1');
  const body = node(); app.openTrackingSheet(''); app.tasks(body);
  const rows = app.trackingRows();
  assert.equal(new Set(rows.map(row => row.id)).size, rows.length);
  assert.ok(rows.length >= app.state.tasks.length);
  assert.deepEqual([...new Set(rows.map(task => task.kind))].sort(), ['Ads', 'Feed', 'Standalone', 'Story']);
  assert.match(body.innerHTML, /Common Date-wise Tracking Sheet/);
  assert.match(body.innerHTML, /Unscheduled \/ Pending/);
  assert.match(body.innerHTML, /Ad campaign/);
  assert.match(body.innerHTML, /Suraj/);
  assert.equal(getNode('trackingClient').value, 'all');
  assert.equal(getNode('trackingRole').value, 'all');
  assert.equal(getNode('trackingKind').value, 'all');
  getNode('trackingKind').value = 'Ads'; getNode('trackingKind').onchange();
  assert.ok(app.trackingRows().length >= app.state.tasks.filter(task => task.kind === 'Ads').length);
  assert.ok(app.trackingRows().every(task => task.kind === 'Ads'));
  app.tasks(body); getNode('showAllWork').onclick();
  assert.ok(app.trackingRows().length >= app.state.tasks.length);
  assert.equal(new Set(app.trackingRows().map(task => task.id)).size, app.trackingRows().length);
});

test('sheet filters by production date, posting date, month and employee independently', () => {
  const {app, getNode} = load();
  const entry = app.state.entries.find(entry => entry.id === 'elix_doc_dec26_1');
  entry.deadline = '2026-12-10'; entry.postDate = '2026-12-12'; app.syncTask(entry);
  const body = node(); app.tasks(body);
  getNode('taskDay').value = '2026-12-10'; getNode('taskDay').onchange();
  assert.ok(app.trackingRows().some(task => task.entryId === entry.id));
  assert.ok(app.trackingRows().every(task => app.trackingDate(task) === '2026-12-10'));
  app.tasks(body); getNode('trackingDateBasis').value = 'postDate'; getNode('trackingDateBasis').onchange();
  assert.ok(!app.trackingRows().some(task => task.entryId === entry.id));
  app.tasks(body); getNode('taskDay').value = '2026-12-12'; getNode('taskDay').onchange();
  assert.ok(app.trackingRows().some(task => task.entryId === entry.id));
  app.tasks(body); getNode('trackingMonth').value = '2026-12'; getNode('trackingMonth').onchange();
  assert.ok(app.trackingRows().some(task => task.entryId === entry.id));
  assert.ok(app.trackingRows().every(task => app.trackingDate(task).startsWith('2026-12')));
  app.tasks(body); getNode('trackingRole').value = 'Graphic Designer'; getNode('trackingRole').onchange();
  app.tasks(body); getNode('trackingPerson').value = id(app, 'Suraj'); getNode('trackingPerson').onchange();
  assert.ok(app.trackingRows().some(task => task.entryId === entry.id));
  assert.ok(app.trackingRows().every(task => [task.designer, task.assignee].includes(id(app, 'Suraj'))));
});

test('social media managers see the POC, writer and editor workflow only for their assigned clients', () => {
  const {app} = load(undefined, {logged: 'mgr', skipSource: true});
  const otherManager = {id: 'other-manager', name: 'Other Manager', email: 'other-manager@example.test', password: 'manager-pass', role: 'Social Media Manager', active: true};
  app.state.employees.push(otherManager);
  app.state.clients.find(client => client.id === 'c2').manager = otherManager.id;
  const managedTask = {id: 'managed-task', clientId: 'c1', title: 'Managed team reel', kind: 'Feed', type: 'Reel', deadline: '2026-12-01', status: 'In Progress', poc: 'poc', writer: 'writer', assignee: 'designer'};
  const hiddenTask = {...managedTask, id: 'hidden-task', clientId: 'c2', title: 'Other manager work'};
  app.state.tasks = [managedTask, hiddenTask];

  assert.deepEqual(Array.from(app.filtered(app.state.tasks), task => task.id), ['managed-task']);
  const body = node(); app.roleDashboard(body, 'Manager Dashboard');
  assert.match(body.innerHTML, /Managed team reel|Managed team reel/);
  assert.doesNotMatch(body.innerHTML, /Other manager work/);
  assert.match(body.innerHTML, /POC, content writer, designer and video editor workflow/);
});

test('POC dashboard task queue shows only today production tasks', () => {
  const {app} = load(undefined, {logged: 'poc', skipSource: true});
  const make = (id, title, deadline, status = 'To Do') => ({
    id, title, deadline, postDate: deadline, clientId: 'c1', kind: 'Feed', type: 'Static',
    poc: 'poc', designer: 'designer', assignee: 'designer', status
  });
  app.state.tasks = [
    make('poc-today', 'POC today task', app.today()),
    make('poc-next', 'POC next-day task', app.addDays(app.today(), 1)),
    make('poc-old-done', 'POC old completed task', app.addDays(app.today(), -1), 'Done')
  ];
  const body = node(); app.roleDashboard(body, 'POC Dashboard');
  assert.match(body.innerHTML, /Today’s task queue/);
  assert.match(body.innerHTML, /POC today task/);
  assert.doesNotMatch(body.innerHTML, /POC next-day task/);
  assert.doesNotMatch(body.innerHTML, /POC old completed task/);
});

test('role task queues show calendar context, reference, copy and editable production dates', () => {
  const {app} = load(undefined, {logged: 'designer', skipSource: true});
  const entry = {
    id: 'dashboard-context-entry', clientId: 'c1', title: 'Dashboard context task', kind: 'Feed', type: 'Carousel',
    postDate: '2026-12-10', deadline: '2026-12-08', assignee: 'designer', designer: 'designer', status: 'To Do',
    reference: 'https://example.test/reference', copy: 'Copy visible in the production queue'
  };
  app.state.entries.push(entry); app.syncTask(entry);
  const task = app.state.tasks.find(item => item.entryId === entry.id);
  const body = node(); app.roleDashboard(body, 'Graphic Designer Dashboard');

  for (const heading of ['Production date', 'Calendar / posting date', 'Calendar', 'Reference', 'Copy data']) {
    assert.match(body.innerHTML, new RegExp(heading));
  }
  assert.match(body.innerHTML, /data-date-field="deadline"[^>]*value="2026-12-08"/);
  assert.match(body.innerHTML, /data-date-field="postDate"[^>]*value="2026-12-10"/);
  assert.match(body.innerHTML, /Open reference/);
  assert.match(body.innerHTML, /Copy visible in the production queue/);

  app.updateTaskDate(task.id, 'deadline', '2026-12-09');
  assert.equal(task.deadline, '2026-12-09');
  assert.equal(entry.deadline, '2026-12-09');
});

test('CEO sees every employee and all workflow notifications while manager and team receive their own update', () => {
  const managerSession = load(undefined, {logged: 'mgr', skipSource: true}).app;
  const task = {id: 'workflow-update', clientId: 'c1', title: 'Approval reel', kind: 'Feed', type: 'Reel', status: 'Internal Review', poc: 'poc', writer: 'writer', assignee: 'designer'};
  managerSession.state.tasks.push(task);
  managerSession.workflowNotification(task, 'In Progress');
  assert.ok(managerSession.alertItems().some(alert => alert.kind === 'Workflow update' && /In Progress → Internal Review/.test(alert.detail)));
  assert.ok(load(managerSession.state, {logged: 'writer', skipSource: true}).app.alertItems().some(alert => alert.kind === 'Workflow update'));

  const ceoSession = load(managerSession.state, {logged: 'ceo', skipSource: true});
  assert.equal(ceoSession.app.filtered(managerSession.state.tasks).length, managerSession.state.tasks.length);
  assert.ok(ceoSession.app.alertItems().some(alert => alert.kind === 'Workflow update'));
  const body = node(); ceoSession.app.employees(body);
  assert.match(body.innerHTML, /All Employee Access/);
  assert.match(body.innerHTML, /CEO has read-only visibility of every employee/);
  assert.doesNotMatch(body.innerHTML, /Create Employee Login|Edit \/ Reset password/);
});

test('15-day coverage warns at 14 days for the client manager, POC, writer and admins', () => {
  const base = load().app;
  const c = base.state.clients.find(client => client.id === 'c1');
  base.state.entries = base.state.entries.filter(entry => entry.clientId !== c.id || entry.kind !== 'Feed');
  for (let day = 1; day <= 14; day++) base.state.entries.push({
    id: 'coverage-' + day, clientId: c.id, kind: 'Feed', type: 'Static', title: 'Coverage ' + day,
    postDate: base.addDays(base.today(), day), deadline: base.addDays(base.today(), day - 1),
    manager: c.manager, poc: c.poc, writer: c.writer, designer: c.designer, assignee: c.designer, status: 'Planned'
  });
  for (const person of [c.manager, c.poc, c.writer, 'admin']) {
    const session = load(base.state, {logged: person}).app;
    const warning = session.alertItems().find(alert => alert.client === c.name && alert.kind === '15-day calendar warning');
    assert.ok(warning, `${person} should see the client warning`);
    assert.match(warning.detail, /14\/15 upcoming days covered/);
  }
  assert.ok(!load(base.state, {logged: c.designer}).app.alertItems().some(alert => alert.client === c.name && alert.kind === '15-day calendar warning'));
});

test('inline sheet date edits update the same linked record in Feed, Story and Ads', () => {
  const {app} = load();
  for (const [index, kind] of ['Feed', 'Story', 'Ads'].entries()) {
    const entry = {id: 'date-sync-' + kind, clientId: 'c1', kind, type: kind === 'Ads' ? 'Campaign' : 'Static', title: kind + ' date test', postDate: '2026-12-10', deadline: '2026-12-08', status: 'To Do'};
    app.state.entries.push(entry); app.syncTask(entry);
    const task = app.state.tasks.find(task => task.entryId === entry.id), taskId = task.id;
    app.updateTaskDate(taskId, 'deadline', '2026-12-' + (11 + index));
    app.updateTaskDate(taskId, 'postDate', '2026-12-' + (20 + index));
    assert.equal(entry.deadline, task.deadline); assert.equal(entry.postDate, task.postDate);
    assert.equal(task.kind, kind); assert.equal(task.id, taskId);
    assert.equal(app.state.tasks.filter(task => task.entryId === entry.id).length, 1);
  }
  const linked = app.state.tasks.find(task => task.entryId);
  const oldDate = linked.postDate;
  assert.throws(() => app.updateTaskDate(linked.id, 'postDate', ''), /needs a posting date/);
  assert.equal(linked.postDate, oldDate);
  assert.throws(() => app.updateTaskDate(linked.id, 'deadline', '2026-02-30'), /valid date/);
});

test('tasks and calendar items can be added on the selected date in the common sheet', () => {
  const {app, getNode} = load();
  app.openTrackingSheet('2026-12-09', 'client_elix_dec_2026');
  for (const kind of ['Standalone', 'Feed', 'Story', 'Ads']) {
    const before = app.state.entries.length;
    app.editTask(null, '2026-12-09');
    const title = kind + ' created from tracking';
    getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
      clientId: 'client_elix_dec_2026', kind, title, type: kind === 'Ads' ? 'Campaign' : 'Reel',
      postDate: '2026-12-09', deadline: '2026-12-09', poc: id(app, 'Vidhi'), writer: id(app, 'Kumkum'),
      designer: id(app, 'Suraj'), assignee: kind === 'Ads' ? id(app, 'Tohit') : id(app, 'Omkar'), status: 'To Do', priority: 'Medium'
    }}});
    const task = app.state.tasks.find(task => task.title === title);
    assert.ok(task); assert.equal(task.postDate, '2026-12-09'); 
    assert.equal(task.deadline, kind === 'Story' ? '2026-12-01' : '2026-12-09');
    assert.equal(task.designer, id(app, 'Suraj'));
    assert.equal(app.state.entries.length, before + (kind === 'Standalone' ? 0 : 1));
    if (kind === 'Standalone') assert.equal(task.entryId, undefined);
    else assert.equal(app.state.entries.find(entry => entry.id === task.entryId).kind, kind);
    assert.ok(app.trackingRows().some(item => item.id === task.id));
  }
  const html = app.fields({kind: 'Standalone', type: 'Static'}, 'tracking');
  assert.deepEqual(selectOptions(html, 'kind'), ['Manual / pending task', 'Feed calendar', 'Story calendar', 'Ads calendar']);
});

test('calendar date opens the posting-day sheet and day navigation does not duplicate work', () => {
  const {app, getNode} = load();
  app.syncTask(app.state.entries.find(entry => entry.clientId === 'client_elix_dec_2026' && entry.postDate === '2026-12-03'));
  const total = app.state.tasks.length, body = node();
  app.openTrackingSheet('2026-12-03', 'client_elix_dec_2026'); app.tasks(body);
  assert.ok(app.trackingRows().length > 0);
  assert.ok(app.trackingRows().every(task => task.postDate === '2026-12-03'));
  getNode('nextTaskDay').onclick(); app.tasks(body);
  assert.equal(getNode('taskDay').value, '2026-12-04');
  getNode('previousTaskDay').onclick(); app.tasks(body);
  assert.equal(getNode('taskDay').value, '2026-12-03');
  getNode('clearTaskFilters').onclick();
  assert.equal(app.trackingRows().length, app.state.entries.filter(entry => entry.clientId === 'client_elix_dec_2026').length + 2);
  assert.equal(new Set(app.trackingRows().map(item => item.id)).size, app.trackingRows().length);
  assert.equal(app.state.tasks.length, total);    
});

test('Add task uses the selected month and employee when there is no exact day', () => {
  const {app, getNode, context} = load();
  const body = node(); app.tasks(body);
  getNode('trackingMonth').value = '2026-12'; getNode('trackingMonth').onchange(); app.tasks(body);
  getNode('trackingRole').value = 'Video Editor'; getNode('trackingRole').onchange(); app.tasks(body);
  getNode('trackingPerson').value = id(app, 'Omkar'); getNode('trackingPerson').onchange(); app.tasks(body);
  getNode('newTask').onclick();
  const html = context.document.body.lastChild.innerHTML;
  assert.match(html, /name="deadline"[^>]*value="2026-12-01"/);
  assert.match(html, /value="Reel" selected/);
  assert.match(html, /value="staff_omkar" selected/);
});

test('a posting-date edit follows the moved row and an invalid new calendar item adds nothing', () => {
  const {app, getNode} = load();
  const entry = app.state.entries.find(entry => entry.clientId === 'client_elix_dec_2026' && entry.postDate === '2026-12-03');
  app.syncTask(entry);
  app.openTrackingSheet('2026-12-03', 'client_elix_dec_2026');
  const task = app.state.tasks.find(task => task.entryId === entry.id);
  app.updateTaskDate(task.id, 'postDate', '2026-12-11');
  assert.ok(app.trackingRows().some(item => item.id === task.id));
  const body = node(); app.tasks(body);
  assert.equal(getNode('taskDay').value, '2026-12-11');
  const counts = [app.state.entries.length, app.state.tasks.length];
  app.editTask(null, '2026-12-11');
  assert.throws(() => getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    clientId: 'client_elix_dec_2026', kind: 'Feed', type: 'Static', title: 'Needs date', postDate: '', deadline: '2026-12-11'
  }}}), /Choose a posting date/);
  assert.deepEqual([app.state.entries.length, app.state.tasks.length], counts);
});

test('today is the default, followed by older incomplete and undated work without changing dates', () => {
  const {app, getNode} = load();
  app.state.entries = [];
  const date = app.today(), yesterday = app.addDays(date, -1), tomorrow = app.addDays(date, 1);
  const make = (id, deadline, status) => ({id, title: id, clientId: 'c1', kind: 'Standalone', deadline, postDate: '', status, type: 'Static'});
  app.state.tasks = [make('today-open', date, 'To Do'), make('today-completed', date, 'Approved'),
    make('old-open', yesterday, 'In Progress'), make('undated-open', '', 'To Do'), make('future-open', tomorrow, 'To Do'),
    ...['Approved', 'Published', 'Done', 'Completed'].map(status => make('old-' + status, yesterday, status)), make('undated-done', '', 'Done')];
  const before = JSON.stringify(app.state.tasks), body = node(); app.tasks(body);
  assert.equal(getNode('taskDay').value, date);
  assert.equal(getNode('includeIncomplete').checked, true);
  const rows = app.trackingRows();
  assert.deepEqual(Array.from(rows, task => task.id), ['today-completed', 'today-open', 'old-open', 'undated-open']);
  assert.match(body.innerHTML, /Today · /); assert.match(body.innerHTML, /Carried forward · incomplete/);
  assert.equal(JSON.stringify(app.state.tasks), before);
  assert.equal(new Set(rows.map(task => task.id)).size, rows.length);
  getNode('includeIncomplete').checked = false; getNode('includeIncomplete').onchange();
  assert.equal(app.trackingRows().length, 2);
  app.tasks(body); getNode('includeIncomplete').checked = true; 
  getNode('includeIncomplete').onchange();
  assert.equal(app.trackingRows().length, 4);
});

test('finishing an earlier task removes its carry-forward row while keeping the sheet on today', () => {
  const {app, getNode} = load();
  const date = app.today(), earlier = app.addDays(date, -2);
  app.state.tasks.push({id: 'finish-earlier', title: 'Earlier incomplete', clientId: 'c1', kind: 'Standalone', type: 'Static', deadline: earlier, postDate: '', status: 'To Do'});
  assert.ok(app.trackingRows().some(task => task.id === 'finish-earlier'));
  app.editTask('finish-earlier');
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    clientId: 'c1', kind: 'Standalone', title: 'Earlier incomplete', type: 'Static', deadline: earlier, postDate: '', status: 'Approved', designer: id(app, 'Suraj')
  }}});
  const task = app.state.tasks.find(task => task.id === 'finish-earlier');
  assert.equal(task.deadline, earlier); assert.equal(task.status, 'Approved');
  assert.ok(!app.trackingRows().some(item => item.id === task.id));                                         
  const body = node(); app.tasks(body); 
  assert.equal(getNode('taskDay').value, date);
  getNode('showAllWork').onclick();
  assert.ok(app.trackingRows().some(item => item.id === 'finish-earlier'));
});

test('Add incomplete task starts a To Do manual task and displays it despite an old source/status filter', () => {
  const {app, getNode, context} = load();
  const body = node(); app.tasks(body);
  getNode('trackingKind').value = 'Ads'; 
  getNode('trackingKind').onchange(); app.tasks(body);
  getNode('taskStatus').value = 'Published'; 
  getNode('taskStatus').onchange(); app.tasks(body);
  getNode('newIncompleteTask').onclick();
  const html = context.document.body.lastChild.innerHTML;
  assert.match(html, /value="Standalone" selected/); 
            assert.match(html, /value="To Do" selected/);
  assert.match(html, new RegExp('name="deadline"[^>]*value="' + app.today() + '"'));
  getNode('editForm').onsubmit({preventDefault() {}, target: {values: {
    clientId: 'c1', kind: 'Standalone', title: 'New incomplete work', type: 'Static', postDate: '', deadline: app.today(), status: 'To Do', designer: id(app, 'Suraj')
  }}});
  const task = app.state.tasks.find(task => task.title === 'New incomplete work');
  assert.ok(task); assert.equal(task.entryId, undefined);
  assert.ok(app.trackingRows().some(item => item.id === task.id));
  app.tasks(body); assert.equal(getNode('trackingKind').value, 'all'); 
  assert.equal(getNode('taskStatus').value, 'Pending');
});

test('Today + incomplete restores the present date after month or all-date browsing', () => {
  const {app, getNode} = load(); const body = node();                   
  app.state.entries = [];
  app.tasks(body); getNode('showAllWork').onclick();
  assert.equal(app.trackingRows().length, app.state.tasks.length); 
  app.tasks(body); getNode('trackingMonth').value = '2026-12'; 
  getNode('trackingMonth').onchange();
  app.tasks(body); getNode('todayTaskDay').onclick(); app.tasks(body);
  assert.equal(getNode('taskDay').value, app.today()); 
  assert.equal(getNode('trackingMonth').value, '');
  assert.equal(getNode('includeIncomplete').checked, true);
  assert.ok(app.trackingRows().every(task => app.trackingDate(task) === app.today() || (app.isIncompleteTask(task) && (!app.trackingDate(task) || app.trackingDate(task) < app.today()))));
});

test('assigned POC requests design rework and designer timing preserves the complete round', () => {
  const pocSession = load(null, {logged: 'poc'});
  pocSession.app.state.tasks.push({
    id: 'rework-task', clientId: 'c1', title: 'Campaign design', kind: 'Feed', type: 'Static',
    deadline: '2026-11-28', status: 'Internal Review', poc: 'poc', designer: 'designer', assignee: 'designer'
  });
  const request = pocSession.app.requestRework('rework-task', 'Move the logo and update the CTA', '2026-11-28T04:00:00.000Z');
  assert.equal(request.error, undefined);
  assert.equal(request.task.status, 'Changes Required');
  assert.equal(request.round.requestedBy, 'poc');
  assert.equal(pocSession.app.requestRework('rework-task', 'Duplicate request').error, 'This task already has an active rework round.');

  const designerSession = load(pocSession.app.state, {logged: 'designer'});
  designerSession.app.setProductionStatus('rework-task', 'In Progress', '2026-11-28T05:00:00.000Z');
  designerSession.app.setProductionStatus('rework-task', 'Done', '2026-11-28T07:30:00.000Z');
  const task = designerSession.app.state.tasks.find(item => item.id === 'rework-task');
  const round = designerSession.app.reworkRounds(task)[0];
  assert.equal(round.startedAt, '2026-11-28T05:00:00.000Z');
  assert.equal(round.completedAt, '2026-11-28T07:30:00.000Z');
  assert.equal(round.completedBy, 'designer');
  assert.equal(designerSession.app.reworkWorkTime(round), 2.5 * 60 * 60 * 1000);
  assert.equal(designerSession.app.reworkTurnaround(round), 3.5 * 60 * 60 * 1000);
  assert.equal(designerSession.app.formatDuration(designerSession.app.reworkTurnaround(round)), '3h 30m');
  assert.equal(designerSession.app.activeRework(task), undefined);
});

test('Tasks sheet shows editor remarks and rework controls only to the assigned POC', () => {
  const {app} = load(null, {logged: 'poc'});
  app.state.tasks = [{id: 'poc-design', clientId: 'c1', title: 'POC design', kind: 'Standalone', type: 'Static', deadline: app.today(), status: 'Done', poc: 'poc', designer: 'designer', assignee: 'designer'}];
  const body = node(); app.tasks(body);
  assert.match(body.innerHTML, /<th>Remarks by Editors \/ Rework<\/th>/);
  assert.match(body.innerHTML, /data-request-rework="poc-design"/);

  const otherPoc = load(app.state, {logged: 'staff_vidhi'});
  const otherBody = node(); otherPoc.app.tasks(otherBody);
  assert.doesNotMatch(otherBody.innerHTML, /data-request-rework="poc-design"/);
});

test('designer can see latest rework instructions and requesting POC after completion', () => {
  const {app} = load(undefined, {logged: 'designer', skipSource: true});
  const vidhi = id(app, 'Vidhi');
  app.state.tasks = [{
    id: 'completed-rework', clientId: 'c1', title: 'Completed rework design', kind: 'Standalone', type: 'Static',
    deadline: app.today(), status: 'Done', poc: vidhi, designer: 'designer', assignee: 'designer',
    reworks: [{id: 'round-1', requestedAt: '2026-11-28T04:00:00.000Z', requestedBy: vidhi, reason: 'Use the updated logo and increase CTA size', startedAt: '2026-11-28T05:00:00.000Z', completedAt: '2026-11-28T06:00:00.000Z'}]
  }];
  const body = node(); app.tasks(body);
  assert.match(body.innerHTML, /Latest instructions/);
  assert.match(body.innerHTML, /Use the updated logo and increase CTA size/);
  assert.match(body.innerHTML, /Requested by Vidhi/);
  assert.match(body.innerHTML, /<td>Vidhi<\/td>/);
});

test('Performance renders per-round rework work time and total turnaround analysis', () => {
  const {app} = load(null, {logged: 'poc'});
  const currentDate = app.today();
  app.state.tasks = [{
    id: 'analysis-design', clientId: 'c1', title: 'Analysis design', kind: 'Feed', type: 'Static',
    deadline: app.today(), status: 'Done', poc: 'poc', designer: 'designer', assignee: 'designer',
    reworks: [{id: 'round-1', requestedAt: currentDate + 'T04:00:00.000Z', requestedBy: 'poc', reason: 'CTA', startedAt: currentDate + 'T05:00:00.000Z', completedAt: currentDate + 'T07:30:00.000Z', completedBy: 'designer'}]
  }];
  const month = node(), day = node(), body = node();
  body.querySelector = selector => selector === '#performanceMonth' ? month : selector === '#performanceDay' ? day : null;
  app.performance(body);
  assert.match(body.innerHTML, /Rework time analysis/);
  assert.match(body.innerHTML, /Analysis design/);
  assert.match(body.innerHTML, />2h 30m<\/td><td>3h 30m<\/td>/);
});
