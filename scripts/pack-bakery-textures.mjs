import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { packGlbImages, readEmbeddedImage, unpackGlb } from "./lib/glbTextures.mjs";

const ORIGINAL_SHA256 =
  "32085bd3fb601b5b8ec6f72ca97a1f0956ecdb88f1b51467963808c13add2432";
const TEXTURE_NAMES = [
  "bread_Normal",
  "bread_Diffuse",
  "bread_Roughness",
  "bamboo_normal",
  "bamboo_albedo",
  "bamboo_roughness",
  "beech wood_albedo",
];

/** 검증한 빵집 모델의 표면 텍스처 일곱 장을 macOS sips로 줄인다. */
async function packBakeryTextures(source, output) {
  const original = await readFile(source);
  if (createHash("sha256").update(original).digest("hex") !== ORIGINAL_SHA256) {
    throw new Error("The source must match the original Bakery.glb.");
  }

  const glb = unpackGlb(original);
  const directory = await mkdtemp(join(tmpdir(), "bakery-textures-"));
  try {
    const replacements = new Map();
    for (const name of TEXTURE_NAMES) {
      const { mimeType, data } = readEmbeddedImage(glb, name);
      const extension = mimeType === "image/jpeg" ? "jpg" : "png";
      const input = join(directory, `original.${extension}`);
      const resized = join(directory, `resized.${extension}`);
      const options = extension === "jpg" ? ["-s", "formatOptions", "85"] : [];

      await writeFile(input, data);
      execFileSync("sips", ["-z", "1024", "1024", ...options, input, "--out", resized]);
      replacements.set(name, await readFile(resized));
    }
    await writeFile(output, packGlbImages(glb, replacements), { flag: "wx" });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

const [source, output] = process.argv.slice(2);
if (!source || !output) {
  throw new Error("Usage: node scripts/pack-bakery-textures.mjs <original.glb> <output.glb>");
}
await packBakeryTextures(source, output);
