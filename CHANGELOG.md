# Changelog

## 0.1.1

- Fix: a line that holds only spaces between two subtitles no longer merges them into one.
- Fix: shifting timings earlier now drops subtitles that would end at 00:00:00, instead of keeping them empty at the start.

## 0.1.0

- First release: parse and write SRT, Arabic punctuation, right-to-left marks, tatweel removal, shift and stretch timings.
- Command-line tool `srt-fix` and a browser page that works offline.
