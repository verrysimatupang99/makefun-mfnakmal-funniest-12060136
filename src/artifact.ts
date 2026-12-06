import { readFileSync, statSync } from 'node:fs';

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_MAGIC = Buffer.from([0xff, 0xd8]);

export type ImageFormat = 'png' | 'jpeg';

export interface ImageInspection {
  format: ImageFormat;
  width: number;
  height: number;
  bytes: number;
}

function pngSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.length < 24) throw new Error('truncated PNG header');
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function jpegSize(bytes: Buffer): { width: number; height: number } {
  let cursor = 2;
  while (cursor + 9 < bytes.length) {
    while (bytes[cursor] === 0xff) cursor += 1;
    const marker = bytes[cursor];
    cursor += 1;
    if ((marker >= 0xd0 && marker <= 0xd9) || marker === 0x01) continue;
    if (cursor + 2 > bytes.length) break;
    const segmentLength = bytes.readUInt16BE(cursor);
    if (segmentLength < 2 || cursor + segmentLength > bytes.length) break;
    const isFrame = marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc;
    if (isFrame) {
      return { height: bytes.readUInt16BE(cursor + 3), width: bytes.readUInt16BE(cursor + 5) };
    }
    cursor += segmentLength;
  }
  throw new Error('no JPEG frame header found');
}

export function inspectImage(path: string): ImageInspection {
  const bytes = readFileSync(path);
  const stat = statSync(path);
  if (!stat.isFile() || stat.size === 0) throw new Error('image is empty or missing');
  if (bytes.subarray(0, 8).equals(PNG_MAGIC)) {
    return { format: 'png', ...pngSize(bytes), bytes: stat.size };
  }
  if (bytes.subarray(0, 2).equals(JPEG_MAGIC)) {
    return { format: 'jpeg', ...jpegSize(bytes), bytes: stat.size };
  }
  throw new Error('image is neither PNG nor JPEG');
}

export function requireEntryImage(path: string): ImageInspection {
  const image = inspectImage(path);
  if (image.width !== 1024 || image.height !== 1024) {
    throw new Error(`image is ${image.width}×${image.height}, expected 1024×1024`);
  }
  if (image.bytes > 1_048_576) {
    throw new Error(`image is ${image.bytes} bytes, over the 1,048,576-byte cap`);
  }
  return image;
}
