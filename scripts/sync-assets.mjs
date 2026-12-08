import { copyFile, mkdir, readFile, readdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const project = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const workspace = resolve(project, "..");
const publicAssets = resolve(project, "public", "assets");

const hasWorkspaceSources = await Promise.all([
  access(resolve(workspace, "content/portfolio.json"), constants.R_OK),
  access(resolve(workspace, "admin_info"), constants.R_OK),
]).then(() => true, () => false);

if (!hasWorkspaceSources) {
  const hasCommittedAssets = await Promise.all([
    access(resolve(project, "src/data/portfolio.json"), constants.R_OK),
    access(resolve(project, "src/data/media.json"), constants.R_OK),
  ]).then(() => true, () => false);
  if (hasCommittedAssets) {
    console.log("Using committed assets in public/assets and src/data.");
    process.exit(0);
  }
}

await mkdir(publicAssets, { recursive: true });
await mkdir(resolve(project, "src", "data"), { recursive: true });

const copies = [
  ["content/portfolio.json", resolve(project, "src/data/portfolio.json")],
  ["admin_info/Professional Portrait on White Background.png", resolve(publicAssets, "portrait.png")],
  ["output/ai-mascot/portfolio-ai-dark-v1.png", resolve(publicAssets, "ai-dark.png")],
  ["output/ai-mascot/portfolio-ai-light-v1.png", resolve(publicAssets, "ai-light.png")],
  ["output/character-concepts/light-character-formal-shoes-v2.png", resolve(publicAssets, "character-light.png")],
  ["output/character-concepts/dark-character-only-v2.png", resolve(publicAssets, "character-dark.png")],
];
for (const [source, target] of copies) await copyFile(resolve(workspace, source), target);

// A named manifest takes precedence. Dropping a light-named video into admin_info
// also works without a code change; restart dev or run npm run assets afterwards.
let config = {};
try { config = JSON.parse(await readFile(resolve(workspace, "admin_info/media.json"), "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const entries = await readdir(resolve(workspace, "admin_info"));
const videos = entries.filter(name => /\.(mp4|webm)$/i.test(name)).sort();
const darkName = config.darkVideo ?? videos.find(name => /dark/i.test(name)) ?? videos.find(name => !/light/i.test(name));
const lightName = config.lightVideo ?? videos.find(name => /light/i.test(name));
let optimized = {};
try { optimized = JSON.parse(await readFile(resolve(workspace, "output/optimized-media/manifest.json"), "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const media = { dark: null, light: null, darkPoster: null, lightPoster: null };
for (const [theme, filename] of [["dark", darkName], ["light", lightName]]) {
  if (!filename) continue;
  const source = resolve(workspace, "admin_info", filename);
  if (dirname(source) !== resolve(workspace, "admin_info")) throw new Error("Media paths must stay in admin_info.");
  await access(source, constants.R_OK);
  const digest = createHash("sha256").update(await readFile(source)).digest("hex");
  const cached = optimized[theme];
  let useOptimized = cached?.sha256 === digest && cached?.source === filename;
  if (useOptimized) {
    try { await access(resolve(workspace, "output/optimized-media", cached.file), constants.R_OK); }
    catch { useOptimized = false; }
  }
  const extension = useOptimized ? "mp4" : filename.toLowerCase().endsWith(".webm") ? "webm" : "mp4";
  const destination = `entrance-${theme}.${extension}`;
  await copyFile(useOptimized ? resolve(workspace, "output/optimized-media", cached.file) : source, resolve(publicAssets, destination));
  if (useOptimized && cached.poster) {
    const posterName = "entrance-" + theme + "-poster.jpg";
    await copyFile(resolve(workspace, "output/optimized-media", cached.poster), resolve(publicAssets, posterName));
    media[theme + "Poster"] = "/assets/" + posterName;
  }
  media[theme] = `/assets/${destination}`;
}
await import("node:fs/promises").then(({ writeFile }) => writeFile(resolve(project, "src/data/media.json"), JSON.stringify(media, null, 2) + "\n"));
console.log(`Assets ready. Dark video: ${media.dark ?? "not added"}; light video: ${media.light ?? "not added"}.`);
