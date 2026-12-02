// Rebuild the date audit from the same verified data used by the local app.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'elix_december_2026.js'), 'utf8'), context);
const columns = ['sourceRow', 'sourceTable', 'sourceTableRow', 'sourceType', 'originalDay', 'originalDate', 'date', 'day', 'review'];
const quote = value => '"' + String(value ?? '').replace(/"/g, '""') + '"';
const csv = [columns.join(','), ...context.window.DIGIVIK_ELIX_DECEMBER.map(row => columns.map(key => quote(row[key])).join(','))].join('\r\n') + '\r\n';
fs.writeFileSync(path.join(root, 'ELIX_DATE_REVIEW.csv'), csv, 'utf8');
console.log('Date review updated for ' + context.window.DIGIVIK_ELIX_DECEMBER.length + ' source items.');
