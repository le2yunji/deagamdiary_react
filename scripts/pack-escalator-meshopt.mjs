import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { MeshoptEncoder, MeshoptDecoder } from "meshoptimizer";
import { packGlb, unpackGlb } from "./lib/glbTextures.mjs";

const ORIGINAL_SHA256 =
  "3cbb326a2f5e15d60e94f54d198cff191af1caf5dab01d980145a9f15eb2eb94";
const EXTENSION = "EXT_meshopt_compression";

/** 압축 가능한 종류와 원소 크기를 지정한다. 공유하거나 일부만 참조하는 구간은 보존한다. */
function getEncoding(view, accessors) {
  if (accessors.length !== 1) return null;

  const [{ count, byteOffset = 0 }] = accessors;
  const stride = view.byteStride ?? view.byteLength / count;
  if (byteOffset !== 0 || stride * count !== view.byteLength || !Number.isInteger(stride)) {
    return null;
  }

  if (view.target === 34963) {
    return stride === 2 || stride === 4 ? { mode: "INDICES", stride, count } : null;
  }
  if (stride < 4 || stride > 256 || stride % 4 !== 0) return null;
  return { mode: "ATTRIBUTES", stride, count };
}

/** 검증한 원본의 모델 데이터만 압축하고, 각 구간의 복원 결과를 원본과 비교한다. */
async function packEscalator(source, output) {
  const original = await readFile(source);
  if (createHash("sha256").update(original).digest("hex") !== ORIGINAL_SHA256) {
    throw new Error("The source must match the original escalator.glb.");
  }
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);

  const glb = unpackGlb(original);
  const { model, binary } = glb;
  const byView = Map.groupBy(model.accessors, (accessor) => accessor.bufferView);
  const parts = [];
  let offset = 0;
  let compressedViews = 0;
  for (const [index, view] of model.bufferViews.entries()) {
    const start = view.byteOffset ?? 0;
    const bytes = binary.subarray(start, start + view.byteLength);
    const encoding = getEncoding(view, byView.get(index) ?? []);
    let data = bytes;
    if (encoding) {
      const { mode, stride, count } = encoding;
      const encoded = MeshoptEncoder.encodeGltfBuffer(bytes, count, stride, mode);
      if (encoded.byteLength + 128 < bytes.length) {
        const decoded = Buffer.alloc(bytes.length);
        MeshoptDecoder.decodeGltfBuffer(decoded, count, stride, encoded, mode);
        if (!decoded.equals(bytes)) {
          throw new Error(`Compression changed buffer view ${index}.`);
        }
        view.buffer = 1;
        view.extensions = {
          [EXTENSION]: {
            buffer: 0,
            byteOffset: offset,
            byteLength: encoded.byteLength,
            byteStride: stride,
            count,
            mode,
          },
        };
        data = encoded;
        compressedViews++;
      }
    }

    if (view.buffer === 0) view.byteOffset = offset;
    const pad = (4 - data.byteLength % 4) % 4;
    parts.push(data, Buffer.alloc(pad));
    offset += data.byteLength + pad;
  }

  const [originalBuffer] = model.buffers;
  model.buffers = [
    { byteLength: offset },
    { byteLength: originalBuffer.byteLength, extensions: { [EXTENSION]: { fallback: true } } },
  ];
  model.extensionsUsed = [EXTENSION];
  model.extensionsRequired = [EXTENSION];
  const packed = packGlb({ ...glb, binary: Buffer.concat(parts, offset) });
  await writeFile(output, packed, { flag: "wx" });
  console.log(`${compressedViews} losslessly compressed buffer views`);
}

const [source, output] = process.argv.slice(2);
if (!source || !output) {
  throw new Error("Usage: node scripts/pack-escalator-meshopt.mjs <original.glb> <output.glb>");
}
await packEscalator(source, output);
