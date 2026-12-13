const HEADER_SIZE = 12;
const CHUNK_HEADER_SIZE = 8;

/** GLB 청크를 4바이트 경계에 맞춘다. */
function padChunk(data, fill = 0) {
  return Buffer.concat([data, Buffer.alloc((4 - data.length % 4) % 4, fill)]);
}

/** 원본 GLB에서 모델 설정과 내장 바이너리 청크를 읽는다. */
export function unpackGlb(original) {
  const jsonStart = HEADER_SIZE + CHUNK_HEADER_SIZE;
  const jsonEnd = jsonStart + original.readUInt32LE(HEADER_SIZE);
  return {
    model: JSON.parse(original.toString("utf8", jsonStart, jsonEnd)),
    binary: original.subarray(jsonEnd + CHUNK_HEADER_SIZE),
    header: Buffer.from(original.subarray(0, jsonStart)),
    binaryHeader: Buffer.from(original.subarray(jsonEnd, jsonEnd + CHUNK_HEADER_SIZE)),
  };
}

/** 지정한 이름의 이미지 바이트와 모델 내 위치를 찾는다. */
export function readEmbeddedImage({ model, binary }, name) {
  const image = model.images.find((entry) => entry.name === name);
  const view = model.bufferViews[image?.bufferView];
  if (view?.buffer !== 0) {
    throw new Error(`Image is missing from the GLB binary chunk: ${name}`);
  }
  const start = view.byteOffset ?? 0;
  const end = start + view.byteLength;
  return {
    mimeType: image.mimeType,
    view,
    start,
    end,
    data: binary.subarray(start, end),
  };
}

/** 뒤쪽 이미지부터 교체해 아직 읽지 않은 이미지의 위치를 보존한다. */
export function packGlbImages(glb, replacements) {
  const model = structuredClone(glb.model);
  const header = Buffer.from(glb.header);
  const binaryHeader = Buffer.from(glb.binaryHeader);
  let binary = glb.binary;
  const edits = [...replacements]
    .map(([name, replacement]) => ({
      ...readEmbeddedImage({ model, binary }, name),
      replacement,
    }))
    .sort((a, b) => b.start - a.start);

  for (const { view, start, end, replacement } of edits) {
    const paddedEnd = Math.ceil(end / 4) * 4;
    const paddedImage = padChunk(replacement);
    const sizeChange = paddedImage.length - (paddedEnd - start);
    binary = Buffer.concat([
      binary.subarray(0, start),
      paddedImage,
      binary.subarray(paddedEnd),
    ]);
    view.byteLength = replacement.length;
    for (const bufferView of model.bufferViews) {
      const compressed = bufferView.extensions?.EXT_meshopt_compression;
      for (const range of [bufferView, compressed]) {
        if (range?.buffer === 0 && range.byteOffset >= paddedEnd) {
          range.byteOffset += sizeChange;
        }
      }
    }
  }

  model.buffers[0].byteLength = binary.length;
  const json = padChunk(Buffer.from(JSON.stringify(model)), 0x20);
  const newByteLength = header.length + json.length + binaryHeader.length + binary.length;
  header.writeUInt32LE(newByteLength, 8);
  header.writeUInt32LE(json.length, HEADER_SIZE);
  binaryHeader.writeUInt32LE(binary.length, 0);
  return Buffer.concat([header, json, binaryHeader, binary]);
}
