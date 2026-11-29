import * as fs from "node:fs";
import * as path from "node:path";
import * as crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const EXPECTED_EDGE = 1024;
const PNG_HEAD = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const PNG_TAIL = Buffer.from([0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

function fail(message) {
  console.error(`entry.png rejected: ${message}`);
  process.exit(1);
}

function sha256Hex(data) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

function inspectImage(data) {
  if (data.length < PNG_HEAD.length || !data.subarray(0, PNG_HEAD.length).equals(PNG_HEAD)) {
    fail("missing PNG signature — not a PNG file");
  }
  if (data.length < 33) {
    fail("file ends before the IHDR chunk is complete");
  }
  const firstChunk = data.toString("latin1", 12, 16);
  if (firstChunk !== "IHDR") {
    fail(`first chunk is ${firstChunk}, not IHDR`);
  }
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width !== EXPECTED_EDGE || height !== EXPECTED_EDGE) {
    fail(`dimensions are ${width}x${height}, not ${EXPECTED_EDGE}x${EXPECTED_EDGE}`);
  }
  const tail = data.subarray(data.length - PNG_TAIL.length);
  if (!tail.equals(PNG_TAIL)) {
    fail("file is truncated — IEND trailer missing from the end");
  }
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const sourcePath = path.join(scriptDir, "entry.png");
const destDir = "/output";
const destPath = path.join(destDir, "entry.png");

const image = fs.readFileSync(sourcePath);
if (image.length < 1024 || image.length > 5 * 1024 * 1024) {
  fail(`file size is ${image.length} bytes, outside the sane 1 KB - 5 MB range`);
}
inspectImage(image);
fs.mkdirSync(destDir, { recursive: true });
fs.writeFileSync(destPath, image);
const copied = fs.readFileSync(destPath);
if (copied.length !== image.length) {
  fail(`copy is ${copied.length} bytes, source is ${image.length} bytes`);
}
const sourceHash = sha256Hex(image);
if (sha256Hex(copied) !== sourceHash) {
  fail("copy differs from the source file");
}
console.log(`ok: ${destPath} (${copied.length} bytes, sha256 ${sourceHash})`);
