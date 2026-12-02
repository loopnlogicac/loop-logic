// Project uploads: the browser sends files as base64 in JSON (no multipart parser,
// no dependency). Accepts source and text files, screenshots (PNG, JPEG, WebP),
// Jupyter/Colab notebooks (turned into readable text) and .zip archives (expanded
// here with strict size limits). Nothing is executed and nothing is written to disk.

import { inflateRawSync } from 'node:zlib';
import { AppError } from './service.ts';

export interface UploadIn { name?: unknown; data?: unknown }
export interface UFile {
  /** Path inside the upload, e.g. "src/lexer.py" (sanitised). */
  path: string;
  /** Base name, used to match file patterns. */
  name: string;
  kind: 'text' | 'image';
  /** Bytes as uploaded. */
  size: number;
  text?: string;
  mime?: string;
  /** Base64, images only. */
  data?: string;
}
export interface Skipped { name: string; reason: 'type' | 'binary' | 'too_large' | 'too_many' | 'encrypted' | 'zip_error' | 'empty' }

export const LIMITS = {
  uploads: 20,
  fileBytes: 2 * 1024 * 1024,
  totalBytes: 4 * 1024 * 1024,
  zipEntries: 80,
  unzippedBytes: 4 * 1024 * 1024,
  textBytes: 300 * 1024,
  images: 4,
  imageBytes: 1536 * 1024,
};
/** JSON body limit for the submit route: base64 adds a third. */
export const SUBMIT_MAX_BODY = Math.ceil(LIMITS.totalBytes * 1.4) + 64 * 1024;

const TEXT_EXT = new Set([
  'txt', 'md', 'markdown', 'rst', 'py', 'c', 'h', 'cpp', 'cc', 'hpp', 'java', 'kt', 'js', 'mjs', 'cjs', 'ts', 'jsx', 'tsx', 'html', 'htm', 'css',
  'sql', 'json', 'csv', 'tsv', 'yml', 'yaml', 'xml', 'sh', 'bat', 'ps1', 'cfg', 'conf', 'ini', 'toml', 'log', 'l', 'lex', 'y', 'yacc', 'asm', 's',
  'tac', 'ir', 'out', 'in', 'go', 'rs', 'cs', 'php', 'rb', 'r', 'm', 'gitignore', 'properties', 'gradle', 'mk', 'v', 'vhd',
]);
const TEXT_NAMES = new Set(['makefile', 'readme', 'dockerfile', 'license', 'requirements.txt', 'gemfile', 'procfile']);
const IMAGE_EXT: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp' };
const JUNK = /(^|\/)(__MACOSX|\.git|node_modules|__pycache__|\.idea|\.vscode|\.venv|venv|env|target|\.ipynb_checkpoints|\.DS_Store|Thumbs\.db)(\/|$)/i;

const ext = (name: string) => { const m = /\.([a-z0-9]+)$/i.exec(name); return m ? m[1]!.toLowerCase() : ''; };
export const baseName = (path: string) => path.split('/').pop() ?? path;

/** "../a\\b//c.py" → "a/b/c.py"; at most 160 characters. */
export function cleanPath(raw: string): string {
  const parts = raw.replace(/\\/g, '/').split('/').map((p) => p.replace(/[\u0000-\u001f<>:"|?*]/g, '').trim()).filter((p) => p && p !== '.' && p !== '..');
  return parts.join('/').slice(-160) || 'file';
}

function isImage(buf: Buffer, mime: string): boolean {
  if (mime === 'image/png') return buf.length > 8 && buf.readUInt32BE(0) === 0x89504e47;
  if (mime === 'image/jpeg') return buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  if (mime === 'image/webp') return buf.length > 12 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

/** UTF-8 text, or null for binary data. */
function asText(buf: Buffer): string | null {
  if (buf.includes(0)) return null;
  const s = new TextDecoder('utf-8').decode(buf).replace(/^﻿/, '');
  const bad = (s.match(/�/g) ?? []).length;
  return bad > Math.max(4, s.length * 0.01) ? null : s.replace(/\r\n?/g, '\n');
}

/** A notebook as plain text: markdown and code cells in order, short text outputs, no images. */
export function notebookText(json: string): string | null {
  let nb: any;
  try { nb = JSON.parse(json); } catch { return null; }
  if (!Array.isArray(nb?.cells)) return null;
  const src = (v: unknown) => (Array.isArray(v) ? v.join('') : String(v ?? ''));
  const out: string[] = [];
  nb.cells.forEach((c: any, i: number) => {
    const kind = c?.cell_type === 'markdown' ? 'markdown' : c?.cell_type === 'code' ? 'code' : 'raw';
    out.push(`# ── cell ${i + 1} [${kind}] ──`, src(c?.source).trimEnd());
    if (kind === 'code' && Array.isArray(c.outputs)) {
      for (const o of c.outputs) {
        const text = o?.text ?? o?.data?.['text/plain'] ?? (o?.ename ? `${o.ename}: ${o.evalue}` : null);
        if (text) out.push(`# output:\n${src(text).slice(0, 1500)}`);
        else if (o?.data && Object.keys(o.data).some((k) => k.startsWith('image/'))) out.push('# output: [image]');
      }
    }
  });
  return out.join('\n');
}

interface ZipEntry { path: string; data: Buffer }
/** Reads a .zip (stored or deflated entries). Refuses archives that would expand past the limits. */
export function unzip(buf: Buffer, limits = LIMITS): { entries: ZipEntry[]; skipped: Skipped[] } {
  const skipped: Skipped[] = [];
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new AppError('bad_zip', 400, 'This .zip file could not be read.', undefined, 'এই .zip ফাইলটা পড়া গেল না।');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const entries: ZipEntry[] = [];
  let total = 0;
  for (let n = 0; n < count; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw new AppError('bad_zip', 400, 'This .zip file could not be read.', undefined, 'এই .zip ফাইলটা পড়া গেল না।');
    const flags = buf.readUInt16LE(p + 8), method = buf.readUInt16LE(p + 10);
    const csize = buf.readUInt32LE(p + 20), usize = buf.readUInt32LE(p + 24);
    const nlen = buf.readUInt16LE(p + 28), xlen = buf.readUInt16LE(p + 30), clen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const rawName = buf.toString(flags & 0x800 ? 'utf8' : 'latin1', p + 46, p + 46 + nlen);
    p += 46 + nlen + xlen + clen;
    const path = cleanPath(rawName);
    if (rawName.endsWith('/') || JUNK.test(rawName)) continue;
    if (entries.length >= limits.zipEntries) { skipped.push({ name: path, reason: 'too_many' }); continue; }
    if (flags & 1) { skipped.push({ name: path, reason: 'encrypted' }); continue; }
    if (usize > limits.fileBytes || csize === 0xffffffff || total + usize > limits.unzippedBytes) { skipped.push({ name: path, reason: 'too_large' }); continue; }
    if (local + 30 > buf.length || buf.readUInt32LE(local) !== 0x04034b50) { skipped.push({ name: path, reason: 'zip_error' }); continue; }
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + csize);
    let data: Buffer;
    try {
      if (method === 0) data = Buffer.from(raw);
      else if (method === 8) data = inflateRawSync(raw, { maxOutputLength: Math.max(1, usize) });
      else { skipped.push({ name: path, reason: 'zip_error' }); continue; }
    } catch { skipped.push({ name: path, reason: 'zip_error' }); continue; }
    if (data.length !== usize) { skipped.push({ name: path, reason: 'zip_error' }); continue; }
    total += data.length;
    entries.push({ path, data });
  }
  return { entries, skipped };
}

/** Turns the request's files into text files and screenshots, with the reasons any were left out. */
export function readUploads(input: unknown, limits = LIMITS): { files: UFile[]; skipped: Skipped[] } {
  const list = Array.isArray(input) ? (input as UploadIn[]) : [];
  if (!list.length) throw new AppError('no_files', 400, 'Choose at least one file to upload.', undefined, 'অন্তত একটা ফাইল বেছে নাও।');
  if (list.length > limits.uploads) throw new AppError('too_many_files', 400, `Upload at most ${limits.uploads} files, or put them in one .zip.`, undefined, `সর্বোচ্চ ${limits.uploads}টা ফাইল দাও, অথবা সব একটা .zip-এ ভরে দাও।`);
  const files: UFile[] = [];
  const skipped: Skipped[] = [];
  let total = 0;
  const seen = new Set<string>();
  const add = (path: string, buf: Buffer) => {
    const name = baseName(path);
    const e = ext(name);
    if (!buf.length) return skipped.push({ name: path, reason: 'empty' });
    if (IMAGE_EXT[e]) {
      if (buf.length > limits.imageBytes) return skipped.push({ name: path, reason: 'too_large' });
      if (files.filter((f) => f.kind === 'image').length >= limits.images) return skipped.push({ name: path, reason: 'too_many' });
      if (!isImage(buf, IMAGE_EXT[e]!)) return skipped.push({ name: path, reason: 'binary' });
      return files.push({ path, name, kind: 'image', size: buf.length, mime: IMAGE_EXT[e], data: buf.toString('base64') });
    }
    const textual = TEXT_EXT.has(e) || TEXT_NAMES.has(name.toLowerCase()) || e === 'ipynb';
    if (!textual) return skipped.push({ name: path, reason: 'type' });
    if (buf.length > limits.textBytes && e !== 'ipynb') return skipped.push({ name: path, reason: 'too_large' });
    let text = asText(buf);
    if (text !== null && e === 'ipynb') text = notebookText(text);
    if (text === null) return skipped.push({ name: path, reason: 'binary' });
    if (text.length > limits.textBytes) text = text.slice(0, limits.textBytes);
    files.push({ path, name, kind: 'text', size: buf.length, text });
  };
  for (const f of list) {
    const raw = typeof f?.data === 'string' ? f.data.replace(/^data:[^,]*,/, '') : '';
    const path = cleanPath(String(f?.name ?? 'file'));
    if (!/^[A-Za-z0-9+/=\s]*$/.test(raw)) throw new AppError('bad_upload', 400, 'A file could not be read. Choose it again.', undefined, 'একটা ফাইল পড়া গেল না। আবার বেছে নাও।');
    const buf = Buffer.from(raw, 'base64');
    total += buf.length;
    if (buf.length > limits.fileBytes || total > limits.totalBytes) {
      throw new AppError('payload_too_large', 413, `Files are too large: at most ${Math.round(limits.totalBytes / 1048576)} MB in total.`, undefined, `ফাইলগুলো খুব বড়: মোট সর্বোচ্চ ${Math.round(limits.totalBytes / 1048576)} MB।`);
    }
    if (ext(path) === 'zip') {
      let z: ReturnType<typeof unzip>;
      try { z = unzip(buf, limits); } catch { skipped.push({ name: path, reason: 'zip_error' }); continue; }
      skipped.push(...z.skipped);
      for (const entry of z.entries) {
        const key = entry.path.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        add(entry.path, entry.data);
      }
    } else {
      const key = path.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      add(path, buf);
    }
  }
  if (!files.length) throw new AppError('no_readable_files', 400, 'None of these files can be reviewed. Upload source code, text, notebooks, screenshots or a .zip of them.', { skipped }, 'এই ফাইলগুলোর কোনোটাই রিভিউ করা যায় না। সোর্স কোড, টেক্সট, নোটবুক, স্ক্রিনশট বা এগুলোর একটা .zip দাও।');
  return { files, skipped };
}
