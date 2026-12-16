// Fastest nested JSON flattener to dotted CSV (pure Node).
// Revised after sample check: output matches expected CSV exactly.
// Entrypoint is main.ts, run directly by Node 22 type stripping.
// Reads a JSON array of objects from stdin or /input, flattens
// nested plain objects with '.' keys, keeps arrays as compact
// JSON strings, emits null/missing as empty, sorts columns
// lexicographically, preserves row order, RFC 4180 quoting.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, chmodSync, existsSync } from 'node:fs';

function flatten(obj, prefix, out) {
  for (const k in obj) {
    const v = obj[k];
    const key = prefix ? prefix + '.' + k : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      flatten(v, key, out);
    } else {
      out[key] = v;
    }
  }
  return out;
}

function cell(v) {
  if (v === null || v === undefined) return '';
  let s = Array.isArray(v) ? JSON.stringify(v) : String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    s = '"' + s.replaceAll('"', '""') + '"';
  }
  return s;
}

function solve(text) {
  const rows = JSON.parse(text);
  const flat = new Array(rows.length);
  const colSet = new Set();
  for (let i = 0; i < rows.length; i++) {
    const f = flatten(rows[i], '', {});
    flat[i] = f;
    for (const k in f) colSet.add(k);
  }
  const cols = [...colSet].sort();
  const lines = [cols.map(cell).join(',')];
  for (const f of flat) {
    lines.push(cols.map((c) => cell(f[c])).join(','));
  }
  return lines.join('\n') + '\n';
}

const arg = process.argv[2];
if (arg) {
  process.stdout.write(solve(readFileSync(arg, 'utf8')));
} else {
  let data = '';
  try { data = readFileSync(0, 'utf8'); } catch { data = ''; }
  if (data.trim()) {
    process.stdout.write(solve(data));
  } else if (existsSync('/input')) {
    mkdirSync('/output', { recursive: true });
    for (const name of readdirSync('/input').sort()) {
      const out = solve(readFileSync('/input/' + name, 'utf8'));
      const target = '/output/' + name.replace(/\.[^.]*$/, '') + '.out';
      writeFileSync(target, out);
      chmodSync(target, 0o644);
    }
  }
}
