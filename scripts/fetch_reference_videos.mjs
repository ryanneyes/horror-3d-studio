#!/usr/bin/env node
/**
 * fetch_reference_videos.mjs
 * Downloads the 10 horror reference videos from the shared Google Drive folder
 * into ./reference_videos/ref_01.mp4 ... ref_10.mp4 using the public folder HTML.
 *
 * The Arena Google Drive connector cannot stream video/mp4 bytes to the sandbox,
 * so this script uses the same public "view" endpoint a browser would use.
 * Run it from a machine with normal internet access (it is blocked by the
 * sandbox egress allowlist, which only permits npm / pypi / github).
 */
import { createWriteStream } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const FOLDER = process.env.DRIVE_FOLDER_ID ?? '1lzhoDdm3WO4pORTI_SxvRlYNCIu5qWKq';
const OUT = new URL('../reference_videos/', import.meta.url);

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';

const get = (url, headers = {}) =>
  fetch(url, { headers: { 'user-agent': UA, ...headers }, redirect: 'follow' });

/** Scrape file ids from the public folder listing (3 different Drive layouts). */
const listFolder = async () => {
  const res = await get(`https://drive.google.com/drive/folders/${FOLDER}`);
  const html = await res.text();
  const ids = new Set();
  const patterns = [
    /data-id="([A-Za-z0-9_-]{25,})"/g,
    /\[\\"([A-Za-z0-9_-]{28,})\\",\[\\"([^\\"]+\.mp4)/g,
    /"([A-Za-z0-9_-]{33})"/g,
  ];
  for (const re of patterns) {
    for (const m of html.matchAll(re)) ids.add(m[1]);
  }
  return [...ids];
};

/** Resolve the direct stream url for one file id. */
const resolveDownload = async (id) => {
  for (const url of [
    `https://drive.google.com/uc?id=${id}&export=download&confirm=t`,
    `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`,
  ]) {
    const res = await get(url, { range: 'bytes=0-' });
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('video')) return res;
  }
  return null;
};

const main = async () => {
  await mkdir(OUT, { recursive: true });
  const ids = await listFolder();
  console.log(`[drive] folder ${FOLDER}: ${ids.length} candidate ids`);
  let n = 0;
  const manifest = [];
  for (const id of ids) {
    if (n >= 10) break;
    try {
      const res = await resolveDownload(id);
      if (!res) continue;
      n += 1;
      const name = `ref_${String(n).padStart(2, '0')}.mp4`;
      await pipeline(Readable.fromWeb(res.body), createWriteStream(new URL(name, OUT)));
      manifest.push({ file: name, driveId: id });
      console.log(`[drive] ${name} <- ${id}`);
    } catch (err) {
      console.log(`[drive] skip ${id}: ${err.message}`);
    }
  }
  await writeFile(
    new URL('manifest.json', OUT),
    JSON.stringify({ folder: FOLDER, fetchedAt: new Date().toISOString(), files: manifest }, null, 2),
  );
  console.log(`[drive] done, ${n} videos`);
};

main().catch((e) => {
  console.error('[drive] failed:', e.message);
  process.exit(1);
});
