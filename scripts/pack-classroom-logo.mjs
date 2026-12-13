import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const ORIGINAL_SHA256 =
  "cbb20d98ec79df60c248da1b6c27fc2e5bc71fc70e7367af20ed479f696df67c";
const HEADER_SIZE = 12;
const CHUNK_HEADER_SIZE = 8;

/** GLB 청크를 4바이트 경계에 맞춘다. */
function padChunk(data, fill = 0) {
  return Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4, fill)]);
}

/** 검증한 교실 원본의 로고만 교체하고 뒤쪽 데이터의 위치를 보정한다. */
async function packClassroomLogo(source, output) {
  const original = await readFile(source);
  if (createHash("sha256").update(original).digest("hex") !== ORIGINAL_SHA256) {
    throw new Error("The source must match the original Classroomscene-draco.glb.");
  }

  const logoPng = await readFile(
    new URL("./assets/GamSoong-2048.png", import.meta.url),
  );
  const jsonStart = HEADER_SIZE + CHUNK_HEADER_SIZE;
  const jsonEnd = jsonStart + original.readUInt32LE(HEADER_SIZE);
  const model = JSON.parse(original.toString("utf8", jsonStart, jsonEnd));
  const binary = original.subarray(jsonEnd + CHUNK_HEADER_SIZE);
  const logo = model.images.find((image) => image.name === "GamSoong");
  const logoView = model.bufferViews[logo.bufferView];
  const logoStart = logoView.byteOffset;
  const logoEnd = logoStart + Math.ceil(logoView.byteLength / 4) * 4;
  const paddedLogo = padChunk(logoPng);
  const sizeChange = paddedLogo.length - (logoEnd - logoStart);

  logoView.byteLength = logoPng.length;
  for (const view of model.bufferViews) {
    const compressed = view.extensions?.EXT_meshopt_compression;
    for (const range of [view, compressed]) {
      if (range?.buffer === 0 && range.byteOffset >= logoEnd) {
        range.byteOffset += sizeChange;
      }
    }
  }

  const newBinary = Buffer.concat([
    binary.subarray(0, logoStart),
    paddedLogo,
    binary.subarray(logoEnd),
  ]);
  model.buffers[0].byteLength = newBinary.length;
  const json = padChunk(Buffer.from(JSON.stringify(model)), 0x20);
  const header = Buffer.from(original.subarray(0, jsonStart));
  const binaryHeader = Buffer.from(
    original.subarray(jsonEnd, jsonEnd + CHUNK_HEADER_SIZE),
  );
  const byteLength = header.length + json.length + binaryHeader.length + newBinary.length;
  header.writeUInt32LE(byteLength, 8);
  header.writeUInt32LE(json.length, HEADER_SIZE);
  binaryHeader.writeUInt32LE(newBinary.length, 0);
  await writeFile(output, Buffer.concat([header, json, binaryHeader, newBinary]), {
    flag: "wx",
  });
}

const [source, output] = process.argv.slice(2);
if (!source || !output) {
  throw new Error("Usage: node scripts/pack-classroom-logo.mjs <original.glb> <output.glb>");
}
await packClassroomLogo(source, output);
