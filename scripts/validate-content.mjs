// Validates every lesson module: node scripts/validate-content.mjs [level] [lessonNumber]
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { validateLesson } from '../src/content/schema.js';
import { mergeKurs } from '../src/content/registry.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src', 'content');
const [onlyLevel, onlyLesson] = process.argv.slice(2);
let failed = 0, checked = 0;
for (const level of readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name)) {
  if (onlyLevel && level !== onlyLevel) continue;
  const kursFile = path.join(root, level, 'kurs.js');
  const kurs = existsSync(kursFile) ? (await import(pathToFileURL(kursFile).href)).default : {};
  for (const file of readdirSync(path.join(root, level)).filter(f => /^lesson-\d+\.js$/.test(f)).sort()) {
    const n = Number(file.match(/\d+/)[0]);
    if (onlyLesson && n !== Number(onlyLesson)) continue;
    const mod = await import(pathToFileURL(path.join(root, level, file)).href);
    const lesson = mergeKurs(mod.default, kurs[n]);
    const errors = validateLesson(lesson, level);
    if (lesson?.id !== n) errors.push(`${file}: id ${lesson?.id} does not match file name`);
    checked++;
    const items = (lesson.exercises || []).reduce((s, e) => s + e.items.length, 0)
      + (lesson.grammar || []).reduce((s, g) => s + (g.drills?.length || 0), 0);
    if (errors.length) { failed++; console.log(`✗ ${level}/${file}\n  ` + errors.slice(0, 40).join('\n  ') + (errors.length > 40 ? `\n  … ${errors.length - 40} more` : '')); }
    else console.log(`✓ ${level}/${file}: ${lesson.vocab.length} words, ${lesson.grammar.length} grammar points, ${lesson.exercises.length} exercises, ${items} items`);
  }
}
if (!checked) console.log('No lesson files found.');
process.exit(failed ? 1 : 0);
