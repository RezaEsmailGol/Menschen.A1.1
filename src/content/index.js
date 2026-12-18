import { LEVELS } from './levels.js';
import { buildCatalog } from './registry.js';

const byLevel = modules => {
  const out = {};
  for (const [path, mod] of Object.entries(modules)) (out[path.split('/')[1]] ||= []).push(mod.default);
  return out;
};
const lessons = byLevel(import.meta.glob('./*/lesson-*.js', { eager: true }));
const kurs = byLevel(import.meta.glob('./*/kurs.js', { eager: true }));

export const catalog = buildCatalog(LEVELS, lessons, Object.fromEntries(Object.entries(kurs).map(([level, [k]]) => [level, k])));
export { KURS_GROUP } from './registry.js';
