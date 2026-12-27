const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const names = fs.readdirSync(inputDir).filter((n) => n.endsWith(".in")).sort();
if (names.length === 0) process.exit(0);
const inName = names[0];
const id = inName.slice(0, -3);
const data = fs.readFileSync(path.join(inputDir, inName));

// Output is never longer than the input plus one LF (for a final line
// without one), so a single preallocated buffer holds every passing line.
const outBuf = Buffer.allocUnsafe(data.length + 1);
let outPos = 0;
let start = 0;
while (start < data.length) {
  const nl = data.indexOf(10, start);
  const end = nl === -1 ? data.length : nl;
  // A passing line's first non-JSON-whitespace byte is "{" and its last
  // is "}". Skipping other lines here avoids decoding or parsing them.
  let i = start;
  while (i < end && (data[i] === 32 || data[i] === 9 || data[i] === 13)) i++;
  if (i < end && data[i] === 123) {
    let j = end - 1;
    while (j > i && (data[j] === 32 || data[j] === 9 || data[j] === 13)) j--;
    if (data[j] === 125) {
      const line = data.subarray(start, end);
      try {
        const v = JSON.parse(line.toString("utf8"));
        if (v !== null && typeof v === "object" && !Array.isArray(v)) {
          outBuf.set(line, outPos);
          outPos += line.length;
          outBuf[outPos++] = 10;
        }
      } catch (_) {
        // Malformed JSON: the line is dropped.
      }
    }
  }
  if (nl === -1) break;
  start = nl + 1;
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), outBuf.subarray(0, outPos));
