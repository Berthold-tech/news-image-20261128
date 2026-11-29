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

// Validate the source image before copying: the copy check below only
// proves the copy matches the source, so a truncated or wrong-size source
// would pass it silently. A PNG starts with an 8-byte signature and its
// IHDR chunk carries the width and height as big-endian uint32s at offsets
// 16 and 20. This entry must be a 1024x1024 PNG.
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const EXPECTED_WIDTH = 1024;
const EXPECTED_HEIGHT = 1024;
const probe = readFileSync(src);
if (probe.length < 33 || !probe.subarray(0, 8).equals(PNG_SIGNATURE)) {
  console.error(`invalid source: ${src} is not a PNG file`);
  process.exit(1);
}
const pngWidth = probe.readUInt32BE(16);
const pngHeight = probe.readUInt32BE(20);
if (pngWidth !== EXPECTED_WIDTH || pngHeight !== EXPECTED_HEIGHT) {
  console.error(
    `invalid source: ${src} is ${pngWidth}x${pngHeight}, ` +
      `expected ${EXPECTED_WIDTH}x${EXPECTED_HEIGHT}`,
  );
  process.exit(1);
}

// A truncated PNG still has a valid signature and IHDR, so also require the
// 12-byte IEND trailer at the very end of the file.
const IEND_TRAILER = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);
if (!probe.subarray(probe.length - 12).equals(IEND_TRAILER)) {
  console.error(`invalid source: ${src} is truncated (no IEND trailer)`);
  process.exit(1);
}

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
