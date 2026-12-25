import { cp, mkdir, rm, stat, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const root = process.cwd();
const output = resolve(root, "dist");
const required = [
  "index.html",
  "manifest.webmanifest",
  "service-worker.js",
  "src",
  "styles",
  "assets"
];

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });

for (const entry of required) {
  const source = resolve(root, entry);
  await stat(source);
  await cp(source, resolve(output, entry), { recursive: true });
}

await writeFile(resolve(output, "BUILD-INFO.txt"), [
  "AD ENVELOPE — paquet de distribution PWA",
  "Généré automatiquement par npm run build.",
  "Ce paquet n'est pas un APK Android natif.",
  "Aucun service Cell Broadcast opérateur n'est connecté.",
  ""
].join("\n"), "utf8");

console.log("Build terminé : dist/");
