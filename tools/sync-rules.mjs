// Copies rules.json into src/ui.html as BUILTIN_RULES, the rates the app has without the internet.
//
//   node tools/sync-rules.mjs --write   rewrites the BUILTIN_RULES line of src/ui.html
//   node tools/sync-rules.mjs           prints the line ui.html should have (the tests compare)
//
// rules.json is edited by hand from the official tables (see docs/PLAN.md): bump "updated" with
// every change, or the apps that have a copy already won't take it.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const uiFile = path.join(root, 'src', 'ui.html');
const LINE = 'const BUILTIN_RULES = ';

const rules = JSON.parse(fs.readFileSync(path.join(root, 'rules.json'), 'utf8'));
const line = LINE + JSON.stringify(rules) + ';';
if (process.argv[2] === '--write') {
  const html = fs.readFileSync(uiFile, 'utf8');
  const nl = html.includes('\r\n') ? '\r\n' : '\n';
  const lines = html.split(nl);
  const i = lines.findIndex(l => l.startsWith(LINE));
  if (i < 0) throw new Error('src/ui.html has no BUILTIN_RULES line');
  lines[i] = line;
  fs.writeFileSync(uiFile, lines.join(nl));
  console.log('src/ui.html: BUILTIN_RULES rewritten');
} else {
  console.log(line);
}
