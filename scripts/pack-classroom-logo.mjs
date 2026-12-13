import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { packGlbImages, unpackGlb } from "./lib/glbTextures.mjs";

const ORIGINAL_SHA256 =
  "cbb20d98ec79df60c248da1b6c27fc2e5bc71fc70e7367af20ed479f696df67c";

/** 검증한 교실 원본에 2048 로고를 넣어 배포 파일을 생성한다. */
async function packClassroomLogo(source, output) {
  const original = await readFile(source);
  if (createHash("sha256").update(original).digest("hex") !== ORIGINAL_SHA256) {
    throw new Error("The source must match the original Classroomscene-draco.glb.");
  }

  const logoPng = await readFile(
    new URL("./assets/GamSoong-2048.png", import.meta.url),
  );
  const data = packGlbImages(unpackGlb(original), new Map([["GamSoong", logoPng]]));
  await writeFile(output, data, { flag: "wx" });
}

const [source, output] = process.argv.slice(2);
if (!source || !output) {
  throw new Error("Usage: node scripts/pack-classroom-logo.mjs <original.glb> <output.glb>");
}
await packClassroomLogo(source, output);
