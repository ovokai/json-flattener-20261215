// Fastest Nested JSON Flattener to Dotted CSV (make.fun).
// Reads the single <id>.in JSON file from the input dir, flattens nested
// plain objects into dotted columns, writes <id>.out CSV.
//
// Measured design (p1-practice, 812 KB, median of interleaved runs):
//   A: per-row Map + Set + regex quoting      ~72.7 ms
//   B: null-prototype row dicts + fill/join   ~47.7 ms
//   C: two passes, direct-to-cells (shipped)  ~44.8 ms
// Pass 1 collects column names into a null-prototype object (so keys like
// __proto__/constructor are ordinary names); names sort with JS default
// string order. Pass 2 flattens each row straight into a sparse cells
// array by column index; holes join as empty cells. Output is written
// in pieces. Arrays stay compact JSON; null/missing are empty cells;
// a field is quoted exactly when it holds a comma, quote, CR or LF.
import { readdirSync, readFileSync, mkdirSync, openSync, writeSync, closeSync, chmodSync } from 'node:fs';
import { join } from 'node:path';

function quote(s) {
  if (
    s.indexOf(',') === -1 &&
    s.indexOf('"') === -1 &&
    s.indexOf('\n') === -1 &&
    s.indexOf('\r') === -1
  ) {
    return s;
  }
  return '"' + s.replaceAll('"', '""') + '"';
}

function collect(obj, prefix, cols) {
  for (const k in obj) {
    const name = prefix === '' ? k : prefix + '.' + k;
    const v = obj[k];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) collect(v, name, cols);
    else cols[name] = 1;
  }
}

function fill(obj, prefix, cells, index) {
  for (const k in obj) {
    const name = prefix === '' ? k : prefix + '.' + k;
    const v = obj[k];
    if (v !== null && typeof v === 'object') {
      if (Array.isArray(v)) cells[index[name]] = quote(JSON.stringify(v));
      else fill(v, name, cells, index);
    } else if (v === null) {
      cells[index[name]] = '';
    } else if (typeof v === 'string') {
      cells[index[name]] = quote(v);
    } else {
      cells[index[name]] = String(v);
    }
  }
}

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const entries = readdirSync(inDir);
const file = entries.find((f) => f.endsWith('.in')) ?? entries[0];
const data = JSON.parse(readFileSync(join(inDir, file), 'utf8'));

const cols = Object.create(null);
for (let i = 0; i < data.length; i++) collect(data[i], '', cols);
const names = Object.keys(cols).sort();
const index = Object.create(null);
for (let j = 0; j < names.length; j++) index[names[j]] = j;
const n = names.length;

mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, file.replace(/\.in$/, '.out'));
const fd = openSync(outPath, 'w');
let chunk = names.map(quote).join(',') + '\n';
for (let i = 0; i < data.length; i++) {
  const cells = new Array(n);
  fill(data[i], '', cells, index);
  chunk += cells.join(',') + '\n';
  if (chunk.length >= 65536) {
    writeSync(fd, chunk);
    chunk = '';
  }
}
if (chunk !== '') writeSync(fd, chunk);
closeSync(fd);
chmodSync(outPath, 0o644);
