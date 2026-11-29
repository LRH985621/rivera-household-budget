/* Rivera Household Budget — the entry program (Node 22, standard library only).
   It hands the site in: copies this repo's app/ and screenshots/ into the
   output directory and writes output/dossier.json with the vendored make.fun
   library, which is the summary the judge reads (screenshots, first-load
   files and bytes, and the site's source). vendor/makefun-frontend.ts stays
   exactly as the kit shipped it: the scorer rebuilds the dossier with its
   own copy and the two must match byte for byte.
   Run locally with:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
   Serve the site locally with:  node serve.ts  (then open http://localhost:8080) */

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';
import {
  APP_PATH_MAX_BYTES,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

/* The scorer's own caps: only text_max_bytes shapes the dossier text; the
   rest refuse an entry the scorer would refuse outright (more than 4
   screenshots or one over 256 KiB; app/ past 993 entries or 16 MiB — app/
   shares /output's 1000-entry cap with screenshots/ and dossier.json). */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  /* buildDossier stops at its first refusal. List every refusal we can find
     on our own, so a local run shows the whole picture before submitting. */
  console.error(listRefusals(outputDir, caps, err));
  process.exitCode = 1;
}

/* Walk a directory the way buildDossier walks it and collect every refusal
   we can spot: a cap with the path over it and the measured value, or a rule
   a file breaks. Reads directory listings and each screenshot's first 8 bytes
   only. Returns one line per refusal. */
function listRefusals(dir: string, caps: DossierCaps): string {
  const problems: string[] = [];
  const pretty = (v: number): string => v.toLocaleString('en-US');

  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const readDir = (path: string, label: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${label} cannot be read`);
      return [];
    }
  };

  const appDir = join(dir, 'app');
  const maxEntries = caps.app_max_files ?? Infinity;
  const maxAppBytes = caps.app_max_bytes ?? Infinity;
  const maxPath = caps.app_path_max_bytes ?? APP_PATH_MAX_BYTES;
  if (!isDir(appDir)) {
    problems.push('dossier: app/ is missing or not a directory (the site is a directory of static files, its index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    let entries = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const base = rel === '' ? appDir : join(appDir, rel);
      for (const entry of readDir(base, rel === '' ? 'app/' : `app/${rel}/`)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > maxPath) {
          problems.push(`dossier cap: app/${path} is a path of ${pretty(Buffer.byteLength(path))} bytes (max ${pretty(maxPath)})`);
        }
        entries += 1;
        const info = lstatSync(join(appDir, path));
        if (info.isDirectory()) pending.push(path);
        else if (info.isFile()) files.push({ path, bytes: info.size });
        else problems.push(`dossier: app/${path} is a symbolic link or special file (app/ holds plain files and directories only)`);
      }
    }
    if (entries > maxEntries) {
      problems.push(`dossier cap: app/ has ${pretty(entries)} files and directories (max ${pretty(maxEntries)})`);
    }
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > maxAppBytes) {
      const biggest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `app/${f.path} (${pretty(f.bytes)} bytes)`);
      problems.push(`dossier cap: app/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(maxAppBytes)}); the largest: ${biggest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) {
      problems.push("dossier: app/index.html is missing (the page a browser opens, at app/'s root)");
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: app/index.html is ${pretty(index.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${pretty(shots.length)} files (max ${pretty(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const shotPath = join(shotsDir, name);
      if (lstatSync(shotPath).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${pretty(lstatSync(shotPath).size)} bytes (max ${pretty(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }

  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${problems.length === 1 ? '1 reason' : `${problems.length} reasons`}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
