#!/usr/bin/env node
'use strict';

const fs = require('fs');
const { fixSrt } = require('../src/index.js');

const args = process.argv.slice(2);
const opts = {};
const files = [];

for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === '--shift') opts.shiftMs = Number(args[++i]);
  else if (a === '--stretch') opts.stretch = Number(args[++i]);
  else if (a === '--no-direction') opts.direction = false;
  else if (a === '--no-punctuation') opts.punctuation = false;
  else if (a === '--keep-tatweel') opts.tatweel = false;
  else if (a === '-h' || a === '--help') opts.help = true;
  else files.push(a);
}

if (opts.help || files.length === 0) {
  console.log(
    [
      'Usage: srt-fix input.srt [output.srt] [options]',
      '',
      '  --shift <ms>        move every subtitle by ms (negative = earlier)',
      '  --stretch <factor>  scale timings, e.g. 1.001 for 25 to 23.976 fps drift',
      '  --no-direction      do not add right-to-left marks',
      '  --no-punctuation    keep Latin ? , ; as they are',
      '  --keep-tatweel      keep the elongation character',
      '',
      'Without an output file the result is printed.'
    ].join('\n')
  );
  process.exit(files.length === 0 && !opts.help ? 1 : 0);
}

const out = fixSrt(fs.readFileSync(files[0], 'utf8'), opts);
if (files[1]) fs.writeFileSync(files[1], out, 'utf8');
else process.stdout.write(out);
