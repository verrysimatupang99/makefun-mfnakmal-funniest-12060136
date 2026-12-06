import { existsSync, mkdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');
const target = resolve(repo, 'assets', 'entry.png');
const page = `file://${resolve(here, 'index.html')}`;

const chrome = [
  process.env.CHROME,
  '/root/.cache/ms-playwright/chromium-1200/chrome-linux64/chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean).find((candidate) => existsSync(candidate));

if (!chrome) throw new Error('Chromium executable not found');

mkdirSync(dirname(target), { recursive: true });
const result = spawnSync(chrome, [
  '--headless',
  '--no-sandbox',
  '--disable-gpu',
  '--allow-file-access-from-files',
  '--force-device-scale-factor=1',
  '--hide-scrollbars',
  '--run-all-compositor-stages-before-draw',
  '--virtual-time-budget=1200',
  '--window-size=1024,1024',
  `--screenshot=${target}`,
  page,
], { encoding: 'utf8' });

if (result.status !== 0) {
  process.stderr.write(result.stderr);
  throw new Error(`Chromium exited with status ${result.status}`);
}

const bytes = statSync(target).size;
console.log(`rendered ${target} (${bytes} bytes)`);
