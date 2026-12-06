import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

// Book audio is not committed (310 MB, copyrighted). By default it is read from the
// folders next to the project (D:\germani\Menschen A1.1 … Audio). Override with
// BOOK_AUDIO_KB / BOOK_AUDIO_AB. COPY_BOOK_AUDIO=1 copies the files into dist/ on build.
const AUDIO_DIRS = {
  kb: process.env.BOOK_AUDIO_KB || path.resolve(__dirname, '..', 'Menschen A1.1 Kursbuch Audio'),
  ab: process.env.BOOK_AUDIO_AB || path.resolve(__dirname, '..', 'Menschen A1.1 Arbeitsbuch Audio'),
};

function bookAudio() {
  return {
    name: 'book-audio',
    configureServer(server) {
      server.middlewares.use('/book-audio', (req, res, next) => {
        const [, book, ...rest] = decodeURIComponent(req.url.split('?')[0]).split('/');
        const dir = AUDIO_DIRS[book];
        const name = rest.join('/');
        if (!dir || !name || name.includes('..') || !name.endsWith('.mp3')) return next();
        const file = path.join(dir, name);
        if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('audio not found'); }
        const { size } = fs.statSync(file);
        const range = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('Accept-Ranges', 'bytes');
        if (range) {
          const start = range[1] ? Number(range[1]) : 0;
          const end = range[2] ? Number(range[2]) : size - 1;
          res.statusCode = 206;
          res.setHeader('Content-Range', `bytes ${start}-${end}/${size}`);
          res.setHeader('Content-Length', end - start + 1);
          return fs.createReadStream(file, { start, end }).pipe(res);
        }
        res.setHeader('Content-Length', size);
        fs.createReadStream(file).pipe(res);
      });
    },
    closeBundle() {
      if (process.env.COPY_BOOK_AUDIO !== '1') return;
      for (const [book, dir] of Object.entries(AUDIO_DIRS)) {
        if (!fs.existsSync(dir)) continue;
        const out = path.resolve(__dirname, 'dist', 'book-audio', book);
        fs.mkdirSync(out, { recursive: true });
        for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mp3'))) fs.copyFileSync(path.join(dir, f), path.join(out, f));
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), bookAudio()],
  server: { host: true },
});
