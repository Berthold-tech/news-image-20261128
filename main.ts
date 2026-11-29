// news-image-20261128 — sum up Saturday 28 November 2026's world news in one image.
//
// The image is built ahead of time and committed as entry.png: a newspaper
// front page (42 stories across 10 regions and 23 fields, 13 scene
// illustrations drawn in code, a giant serif date masthead, a PLACE · FIELD
// label + status pill + named sources on every pictured story, a numbers
// side panel, a UTC timeline, a map with numbered pins, a date check and an
// editor's check). This program copies entry.png to /output/entry.png byte-for-byte, then verifies
// the copy (byte length and sha256) so a truncated or corrupted write is
// caught instead of silently submitted. No network, standard library only.
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "entry.png");
const outDir = "/output";
const dst = join(outDir, "entry.png");

const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

mkdirSync(outDir, { recursive: true });
copyFileSync(src, dst);

// Verify the copy byte-for-byte: a partial or corrupted write must fail
// loudly instead of producing a bad entry.
const srcBuf = readFileSync(src);
const dstBuf = readFileSync(dst);
const srcHash = sha256(srcBuf);
const dstHash = sha256(dstBuf);
if (srcBuf.length !== dstBuf.length || srcHash !== dstHash) {
  console.error(
    `verification failed: ${dst} does not match ${src} ` +
      `(source ${srcBuf.length} bytes sha256 ${srcHash}, ` +
      `output ${dstBuf.length} bytes sha256 ${dstHash})`,
  );
  process.exit(1);
}
console.log(
  `wrote ${dst} (${dstBuf.length} bytes, sha256 ${dstHash}) — verified identical to ${src}`,
);
