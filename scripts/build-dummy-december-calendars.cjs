const fs = require('node:fs');
const path = require('node:path');

const inputDirectory = process.argv[2];
const outputFile = process.argv[3] || path.resolve(__dirname, '..', 'dummy_december_2026.js');
if (!inputDirectory) throw new Error('Usage: node scripts/build-dummy-december-calendars.cjs <extracted-calendar-directory> [output-file]');

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  text = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"' && text[index + 1] === '"') { field += '"'; index++; }
      else if (character === '"') quoted = false;
      else field += character;
    } else if (character === '"') quoted = true;
    else if (character === ',') { row.push(field); field = ''; }
    else if (character === '\n') { row.push(field.replace(/\r$/, '')); rows.push(row); row = []; field = ''; }
    else field += character;
  }
  if (field || row.length) { row.push(field.replace(/\r$/, '')); rows.push(row); }
  const headers = rows.shift();
  return rows.filter(values => values.some(Boolean)).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] || ''])));
}

const files = fs.readdirSync(inputDirectory).filter(name => /_December_2026_Tracker\.csv$/i.test(name)).sort();
if (files.length !== 4) throw new Error(`Expected four tracker CSV files, found ${files.length}`);

const sourceRows = files.flatMap(file => parseCsv(fs.readFileSync(path.join(inputDirectory, file), 'utf8')).map(row => ({file, row})));
const kindFor = value => value === 'Instagram Story' ? 'Story' : value;
const typeFor = value => value === 'Paid Social' ? 'Campaign' : value;
const titleFor = value => String(value).split(/\.\s+Sample\b|:\s+(?:sample|create)\b/i)[0].trim().replace(/[.:]$/, '');
const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]/g, '');

const rows = sourceRows.map(({file, row}) => ({
  sourceFile: file,
  sourceId: row['Task ID'],
  client: row.Client,
  kind: kindFor(row.Calendar),
  type: typeFor(row['Post Type']),
  title: titleFor(row['Content / Creative Brief']),
  deadline: row['Edit Deadline'],
  postDate: row['Posting Date'],
  day: row.Day,
  brief: row['Content / Creative Brief'],
  copy: row.Caption,
  poc: row.POC,
  writer: row['Content Writer'],
  owner: row['Assigned Designer / Owner'],
  status: row.Status,
  referenceId: row['Reference ID'],
  referenceAsset: row['Reference Asset Placeholder']
}));

const clients = [...new Set(rows.map(row => row.client))].map(name => {
  const clientRows = rows.filter(row => row.client === name);
  const owner = (kind, type) => clientRows.find(row => row.kind === kind && (!type || row.type === type))?.owner || '';
  return {
    id: 'client_' + normalize(name), name, poc: clientRows[0].poc, writer: clientRows[0].writer,
    designer: owner('Feed', 'Static') || owner('Story'), editor: owner('Feed', 'Reel'), ads: owner('Ads')
  };
});

const counts = rows.reduce((result, row) => ({...result, [row.kind]: (result[row.kind] || 0) + 1}), {});
const meta = {
  revision: 'filled-dummy-december-2026-v1', month: '2026-12', sourceArchive: 'DIGIVIK_December_2026_Filled_Dummy_Calendars.zip',
  sourceFiles: files, counts, clients
};

const banner = '/* Generated from the user-supplied December 2026 dummy tracker CSV files. */\n';
const output = banner
  + 'window.DIGIVIK_FILLED_DUMMY_DECEMBER_META=' + JSON.stringify(meta, null, 2) + ';\n'
  + 'window.DIGIVIK_FILLED_DUMMY_DECEMBER=' + JSON.stringify(rows, null, 2) + ';\n';
fs.writeFileSync(outputFile, output, 'utf8');
console.log(`Wrote ${rows.length} rows for ${clients.length} clients to ${outputFile}`);
