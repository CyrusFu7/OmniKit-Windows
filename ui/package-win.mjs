import * as PE from "pe-library";
import * as R from "resedit";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
const archive = process.argv[2] || "../electron.zip";
const dest = "../OmniKit";
const hash = createHash("sha256")
  .update(fs.readFileSync(archive))
  .digest("hex");
if (hash !== "ecd177071a451c969516cc945187ea1c9dcd5c95804c852081e8d36a994c7600")
  throw Error("Expected Electron v45.8.3 win32-x64");
fs.mkdirSync(dest, { recursive: true });
if (process.platform === "win32")
  execFileSync("tar.exe", ["-xf", archive, "-C", dest]);
else execFileSync("unzip", ["-oq", archive, "-d", dest]);
const base = dest + "/electron.exe";
const exe = PE.NtExecutable.from(fs.readFileSync(base), { ignoreCert: true });
const res = PE.NtExecutableResource.from(exe);
const ico = R.Data.IconFile.from(fs.readFileSync("../icon.ico"));
R.Resource.IconGroupEntry.replaceIconsForResource(
  res.entries,
  1,
  1033,
  ico.icons.map((i) => i.data),
);
const ver = R.Resource.VersionInfo.fromEntries(res.entries)[0];
ver.setFileVersion(1, 1, 0, 0, 1033);
ver.setProductVersion(1, 1, 0, 0, 1033);
ver.setStringValues(
  { lang: 1033, codepage: 1200 },
  {
    FileDescription: "OmniKit Desktop",
    InternalName: "OmniKit",
    OriginalFilename: "OmniKit.exe",
    ProductName: "OmniKit",
    CompanyName: "CyrusFu",
    LegalCopyright:
      "OmniKit by CyrusFu. Electron and third-party licenses included.",
  },
);
ver.outputToResourceEntries(res.entries);
res.outputResource(exe);
fs.writeFileSync(dest + "/OmniKit.exe", Buffer.from(exe.generate()));
fs.unlinkSync(base);
fs.unlinkSync(dest + "/resources/default_app.asar");
const app = dest + "/resources/app";
fs.mkdirSync(app, { recursive: true });
for (const f of ["main.cjs", "preload.cjs", "package.json"])
  fs.copyFileSync("../src/" + f, app + "/" + f);
fs.cpSync("dist", app + "/dist", { recursive: true });
const licenses = [];
for (const [dir, pkg] of Object.entries(
  JSON.parse(fs.readFileSync("package-lock.json")).packages,
)) {
  if (!dir || pkg.dev || !fs.existsSync(dir)) continue;
  const names = fs
    .readdirSync(dir)
    .filter(
      (x) =>
        /^(licen[cs]e|copying|notice)([._-]|$)/i.test(x) &&
        fs.statSync(path.join(dir, x)).isFile(),
    );
  licenses.push(
    dir.split("node_modules/").pop() + " " + pkg.version + " " + pkg.license,
    ...names.map((n) => fs.readFileSync(path.join(dir, n), "utf8")),
  );
}
fs.writeFileSync(dest + "/ThirdPartyNotices.txt", licenses.join("\n\n"));
fs.copyFileSync("../使用说明.txt", dest + "/使用说明.txt");
