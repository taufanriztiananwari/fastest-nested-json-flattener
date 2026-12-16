// Fastest Nested JSON Flattener to Dotted CSV — make.fun bounty entry.
// Reads the single /input/<id>.in (JSON array of objects), writes /output/<id>.out:
// nested plain objects flattened with '.' keys, arrays as compact JSON strings,
// null/missing as empty cells, columns sorted by JS default string order,
// RFC 4180 quoting only where needed, LF line ends (also after the last line).
// Falls back to stdin -> stdout when /input is absent (the listing's sample check).
import { readdirSync, readFileSync, writeSync, openSync, closeSync } from 'node:fs';

const NEEDS_QUOTE = /[",\n\r]/;
const QUOTE = /"/g;

function esc(s) {
  return NEEDS_QUOTE.test(s) ? '"' + s.replace(QUOTE, '""') + '"' : s;
}

let inputPath = null;
let outputPath = null;
try {
  const name = readdirSync('/input')[0];
  if (name !== undefined) {
    inputPath = '/input/' + name;
    outputPath = '/output/' + (name.endsWith('.in') ? name.slice(0, -3) : name) + '.out';
  }
} catch {}

const rows = JSON.parse(readFileSync(inputPath === null ? 0 : inputPath, 'utf8'));

// Column registry: name -> first-seen index (null-prototype so __proto__ /
// constructor / toString are ordinary keys).
const colIndex = Object.create(null);
const colNames = [];
// Per row: parallel arrays of column indexes and finished CSV cell text.
const rowIdx = new Array(rows.length);
const rowCells = new Array(rows.length);

function walk(obj, prefix, idxs, cells) {
  for (const key in obj) {
    const name = prefix === '' ? key : prefix + '.' + key;
    const v = obj[key];
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      walk(v, name, idxs, cells);
    } else {
      let idx = colIndex[name];
      if (idx === undefined) {
        idx = colNames.length;
        colIndex[name] = idx;
        colNames.push(name);
      }
      idxs.push(idx);
      cells.push(
        v === null ? '' :
        typeof v === 'string' ? esc(v) :
        typeof v === 'object' ? esc(JSON.stringify(v)) :
        '' + v
      );
    }
  }
}

for (let r = 0; r < rows.length; r++) {
  const idxs = [];
  const cells = [];
  walk(rows[r], '', idxs, cells);
  rowIdx[r] = idxs;
  rowCells[r] = cells;
}

const sorted = colNames.slice().sort();
const ncols = sorted.length;
// pos[first-seen index] = position in sorted header order.
const pos = new Int32Array(ncols);
for (let i = 0; i < ncols; i++) pos[colIndex[sorted[i]]] = i;

const fd = outputPath === null ? 1 : openSync(outputPath, 'w');
let chunk = sorted.map(esc).join(',') + '\n';
for (let r = 0; r < rows.length; r++) {
  const idxs = rowIdx[r];
  const cells = rowCells[r];
  const k = idxs.length;
  if (ncols > 512 && k * 8 < ncols) {
    // Very wide, sparse table: build the line from its few filled cells
    // instead of joining a mostly-empty array of ncols entries.
    if (k === 0) {
      chunk += ','.repeat(ncols - 1) + '\n';
    } else {
      const order = new Array(k);
      for (let i = 0; i < k; i++) order[i] = i;
      order.sort((a, b) => pos[idxs[a]] - pos[idxs[b]]);
      let line = '';
      let prev = 0;
      for (let i = 0; i < k; i++) {
        const p = pos[idxs[order[i]]];
        line += ','.repeat(p - prev + (i > 0 ? 1 : 0)) + cells[order[i]];
        prev = p + 1;
      }
      chunk += line + ','.repeat(ncols - prev) + '\n';
    }
  } else {
    const line = new Array(ncols); // holes join as empty cells
    for (let i = 0; i < k; i++) line[pos[idxs[i]]] = cells[i];
    chunk += line.join(',') + '\n';
  }
  if (chunk.length >= 65536) {
    writeSync(fd, chunk);
    chunk = '';
  }
}
if (chunk !== '') writeSync(fd, chunk);
if (outputPath !== null) closeSync(fd);
