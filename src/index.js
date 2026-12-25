(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ArabicSrtFix = factory();
})(typeof self !== 'undefined' ? self : this, function () {
'use strict';

// Small, dependency-free helpers for Arabic subtitle files (.srt).
// Special characters are built from code points, so the file stays plain ASCII.

const RLM = String.fromCodePoint(0x200f); // right-to-left mark
const TATWEEL = String.fromCodePoint(0x0640);
const AR_COMMA = String.fromCodePoint(0x060c);
const AR_SEMICOLON = String.fromCodePoint(0x061b);
const AR_QUESTION = String.fromCodePoint(0x061f);
const BOM = String.fromCodePoint(0xfeff);

function charClass(ranges) {
  return ranges
    .map(([a, b]) => (b ? String.fromCodePoint(a) + '-' + String.fromCodePoint(b) : String.fromCodePoint(a)))
    .join('');
}

const ARABIC = charClass([[0x0600, 0x06ff], [0x0750, 0x077f], [0x08a0, 0x08ff], [0xfb50, 0xfdff], [0xfe70, 0xfeff]]);
const ARABIC_RE = new RegExp('[' + ARABIC + ']');
const MARKS_RE = new RegExp('[' + charClass([[0x200e, 0x200f], [0x202a, 0x202e], [0x2066, 0x2069]]) + ']', 'g');
const TIME_RE = /^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{1,3})$/;

function hasArabic(text) {
  return ARABIC_RE.test(String(text));
}

function parseTime(value) {
  const m = TIME_RE.exec(String(value).trim());
  if (!m) throw new Error('Bad timestamp: ' + value);
  const ms = Number(m[4].padEnd(3, '0'));
  return ((Number(m[1]) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 + ms;
}

function formatTime(total) {
  const t = Math.max(0, Math.round(total));
  const pad = (n, w) => String(n).padStart(w, '0');
  const h = Math.floor(t / 3600000);
  const m = Math.floor((t % 3600000) / 60000);
  const s = Math.floor((t % 60000) / 1000);
  return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + ',' + pad(t % 1000, 3);
}

function parseSrt(text) {
  // A line that holds only spaces or tabs counts as a blank line, so it still
  // separates two cues instead of merging them.
  const clean = String(text)
    .replace(BOM, '')
    .replace(/\r\n?/g, '\n')
    .replace(/^[ \t]+$/gm, '')
    .trim();
  if (!clean) return [];
  return clean.split(/\n{2,}/).map((block) => {
    const rows = block.split('\n');
    let i = 0;
    let index = null;
    if (/^\d+$/.test(rows[0].trim())) {
      index = Number(rows[0].trim());
      i = 1;
    }
    const parts = (rows[i] || '').split('-->');
    if (parts.length !== 2) throw new Error('Missing timing line in block: ' + block.slice(0, 40));
    return {
      index,
      start: parseTime(parts[0]),
      end: parseTime(parts[1].trim().split(/\s+/)[0]),
      lines: rows.slice(i + 1)
    };
  });
}

function stringifySrt(cues) {
  return (
    cues
      .map((c, n) => [n + 1, formatTime(c.start) + ' --> ' + formatTime(c.end)].concat(c.lines).join('\n'))
      .join('\n\n') + '\n'
  );
}

// Cues that would end at or before 00:00:00 after the shift are dropped,
// since a player would never show them.
function shift(cues, ms) {
  return cues
    .filter((c) => c.end + ms > 0)
    .map((c) => Object.assign({}, c, { start: Math.max(0, c.start + ms), end: c.end + ms }));
}

function stretch(cues, factor) {
  return cues.map((c) => Object.assign({}, c, { start: c.start * factor, end: c.end * factor }));
}

function arabicPunctuation(line) {
  if (!hasArabic(line)) return line;
  return line
    .replace(/\?/g, AR_QUESTION)
    .replace(/;/g, AR_SEMICOLON)
    .replace(/,(?!\d)/g, AR_COMMA);
}

function removeTatweel(line) {
  return line.split(TATWEEL).join('');
}

// Players often show "مرحبا!" as "!مرحبا". A right-to-left mark at both ends
// keeps the punctuation where the reader expects it.
function fixDirection(line) {
  const bare = line.replace(MARKS_RE, '');
  if (!hasArabic(bare)) return bare;
  return RLM + bare + RLM;
}

function fixLine(line, opts) {
  let out = line.replace(/[ \t]+/g, ' ').trim();
  if (opts.tatweel !== false) out = removeTatweel(out);
  if (opts.punctuation !== false) out = arabicPunctuation(out);
  if (opts.direction !== false) out = fixDirection(out);
  return out;
}

function fixSrt(text, options) {
  const opts = options || {};
  let cues = parseSrt(text);
  if (opts.shiftMs) cues = shift(cues, opts.shiftMs);
  if (opts.stretch) cues = stretch(cues, opts.stretch);
  cues = cues
    .map((c) => Object.assign({}, c, { lines: c.lines.map((l) => fixLine(l, opts)).filter((l) => l.replace(MARKS_RE, '') !== '') }))
    .filter((c) => c.lines.length > 0)
    .sort((a, b) => a.start - b.start);
  return stringifySrt(cues);
}

return {
  hasArabic,
  parseTime,
  formatTime,
  parseSrt,
  stringifySrt,
  shift,
  stretch,
  arabicPunctuation,
  removeTatweel,
  fixDirection,
  fixSrt
};
});
