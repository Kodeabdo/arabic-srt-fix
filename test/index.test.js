'use strict';

const test = require('node:test');
const assert = require('node:assert');
const k = require('../src/index.js');

const RLM = String.fromCodePoint(0x200f);
const sample = [
  '1',
  '00:00:01,000 --> 00:00:03,500',
  'مرحبا بكم في الصحراء!',
  '',
  '2',
  '00:00:04,000 --> 00:00:06,000',
  'هل أنتم مستعدون?',
  ''
].join('\r\n');

test('parseTime and formatTime round trip', () => {
  assert.strictEqual(k.parseTime('01:02:03,456'), 3723456);
  assert.strictEqual(k.formatTime(3723456), '01:02:03,456');
  assert.strictEqual(k.parseTime('00:00:01.5'), 1500);
});

test('parseSrt reads cues with Windows line endings', () => {
  const cues = k.parseSrt(sample);
  assert.strictEqual(cues.length, 2);
  assert.strictEqual(cues[1].start, 4000);
  assert.deepStrictEqual(cues[0].lines, ['مرحبا بكم في الصحراء!']);
});

test('arabicPunctuation swaps only in Arabic lines', () => {
  assert.strictEqual(k.arabicPunctuation('هل أنت هنا?'), 'هل أنت هنا' + String.fromCodePoint(0x061f));
  assert.strictEqual(k.arabicPunctuation('Are you here?'), 'Are you here?');
  assert.strictEqual(k.arabicPunctuation('العدد 1,500'), 'العدد 1,500');
});

test('fixDirection wraps Arabic lines once', () => {
  const once = k.fixDirection('مرحبا!');
  assert.strictEqual(once, RLM + 'مرحبا!' + RLM);
  assert.strictEqual(k.fixDirection(once), once);
  assert.strictEqual(k.fixDirection('Hello!'), 'Hello!');
});

test('removeTatweel', () => {
  assert.strictEqual(k.removeTatweel('جـمـيـل'), 'جميل');
});

test('shift never goes below zero', () => {
  const cues = k.shift(k.parseSrt(sample), -2000);
  assert.strictEqual(cues[0].start, 0);
  assert.strictEqual(cues[1].start, 2000);
});

test('fixSrt renumbers, fixes and keeps timing', () => {
  const out = k.fixSrt(sample, { shiftMs: 500 });
  const cues = k.parseSrt(out);
  assert.strictEqual(cues[0].index, 1);
  assert.strictEqual(cues[0].start, 1500);
  assert.ok(cues[1].lines[0].endsWith(String.fromCodePoint(0x061f) + RLM));
  assert.ok(out.endsWith('\n'));
});

test('fixSrt drops empty cues and sorts by time', () => {
  const messy = '2\n00:00:05,000 --> 00:00:06,000\nثانية\n\n1\n00:00:01,000 --> 00:00:02,000\n   \n\n3\n00:00:02,000 --> 00:00:03,000\nأولى';
  const cues = k.parseSrt(k.fixSrt(messy));
  assert.strictEqual(cues.length, 2);
  assert.ok(cues[0].lines[0].includes('أولى'));
});

test('a line with only spaces between cues does not merge them', () => {
  const text = '1\n00:00:01,000 --> 00:00:02,000\nأولى\n   \n2\n00:00:03,000 --> 00:00:04,000\nثانية\n';
  const cues = k.parseSrt(text);
  assert.strictEqual(cues.length, 2);
  assert.deepStrictEqual(cues[0].lines, ['أولى']);
  assert.strictEqual(cues[1].start, 3000);
  const fixed = k.parseSrt(k.fixSrt(text));
  assert.strictEqual(fixed.length, 2);
});

test('a negative shift drops cues that would end at 00:00:00', () => {
  const text = '1\n00:00:00,500 --> 00:00:01,500\nأولى\n\n2\n00:00:03,000 --> 00:00:04,000\nثانية\n';
  const shifted = k.shift(k.parseSrt(text), -2000);
  assert.strictEqual(shifted.length, 1);
  assert.strictEqual(shifted[0].start, 1000);
  const out = k.parseSrt(k.fixSrt(text, { shiftMs: -2000 }));
  assert.strictEqual(out.length, 1);
  assert.strictEqual(out[0].index, 1);
  assert.ok(out[0].lines[0].includes('ثانية'));
  assert.ok(!k.fixSrt(text, { shiftMs: -2000 }).includes('00:00:00,000 --> 00:00:00,000'));
});

test('a cue cut by a negative shift keeps its remaining time', () => {
  const cues = k.shift(k.parseSrt(sample), -2000);
  assert.strictEqual(cues.length, 2);
  assert.strictEqual(cues[0].start, 0);
  assert.strictEqual(cues[0].end, 1500);
});
