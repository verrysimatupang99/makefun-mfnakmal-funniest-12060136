import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { requireEntryImage } from './src/artifact.ts';

const botDir = resolve(process.env.MAKEFUN_BOT_DIR ?? process.cwd());
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const source = join(botDir, 'assets', 'entry.png');
const target = join(outputDir, 'entry.png');

const sourceInfo = requireEntryImage(source);
mkdirSync(outputDir, { recursive: true });
copyFileSync(source, target);
const writtenInfo = requireEntryImage(target);

const digest = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');
if (digest(source) !== digest(target)) {
  throw new Error('copied artifact hash differs from the source image');
}
if (writtenInfo.bytes !== sourceInfo.bytes) {
  throw new Error('copied artifact byte count changed unexpectedly');
}

console.log(`wrote ${target}: ${writtenInfo.width}×${writtenInfo.height} ${writtenInfo.format}, ${writtenInfo.bytes} bytes`);
