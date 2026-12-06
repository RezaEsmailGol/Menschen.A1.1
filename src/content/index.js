import { LEVELS } from './levels.js';
import { buildCatalog } from './registry.js';

const modules = import.meta.glob('./*/lesson-*.js', { eager: true });
const lessonsByLevel = {};
for (const [path, mod] of Object.entries(modules)) {
  const level = path.split('/')[1];
  (lessonsByLevel[level] ||= []).push(mod.default);
}

export const catalog = buildCatalog(LEVELS, lessonsByLevel);
