# arabic-srt-fix

Fix Arabic subtitle files (`.srt`) in one step, in the browser or from the command line. No dependencies.

**Try it:** https://kodeabdo.github.io/arabic-srt-fix/docs/ (runs in your browser, no upload)

## What it fixes

- Punctuation that jumps to the wrong side in players (`!مرحبا` instead of `مرحبا!`), using right-to-left marks
- Latin `?` `,` `;` in Arabic lines become `؟` `،` `؛` (numbers like `1,500` stay as they are)
- Tatweel (elongation) removed: `جـمـيـل` becomes `جميل`
- Timing: shift every subtitle earlier or later, or stretch for frame-rate drift
- Messy files: Windows line endings, BOM, empty cues, wrong numbering, cues out of order

## Command line

```bash
npx github:Kodeabdo/arabic-srt-fix input.srt output.srt --shift -500
```

| Option | What it does |
| --- | --- |
| `--shift <ms>` | Move every subtitle by ms (negative = earlier) |
| `--stretch <factor>` | Scale timings, e.g. `1.001` |
| `--no-direction` | Do not add right-to-left marks |
| `--no-punctuation` | Keep Latin punctuation |
| `--keep-tatweel` | Keep the elongation character |

## In code

```js
const { fixSrt } = require('arabic-srt-fix');
const fixed = fixSrt(text, { shiftMs: 250 });
```

Also exported: `parseSrt`, `stringifySrt`, `shift`, `stretch`, `parseTime`, `formatTime`, `arabicPunctuation`, `removeTatweel`, `fixDirection`, `hasArabic`.

## Tests

```bash
npm test
```

---

## بالعربي

أداة مجانية تصلح ملفات الترجمة العربية: علامات الترقيم اللي تطلع في الجهة الغلط، وعلامة الاستفهام والفاصلة اللاتينية، والتطويل، وتوقيت الترجمة. تشتغل في المتصفح بدون ما ترفع الملف لأي مكان، أو من سطر الأوامر.

Related: [arabic-text-kit](https://github.com/Kodeabdo/arabic-text-kit)

MIT License
