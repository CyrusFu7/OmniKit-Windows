import fs from "node:fs";
const lines = [];
function visit(dir) {
  for (const e of fs.readdirSync("../OmniKit/" + dir, {
    withFileTypes: true,
  })) {
    const f = dir + e.name;
    const dest = '"$INSTDIR\\' + f.replaceAll("/", "\\") + '"';
    if (e.isDirectory()) {
      visit(f + "/");
      lines.push("RMDir " + dest);
    } else lines.push("Delete " + dest);
  }
}
visit("");
fs.writeFileSync("../installed-files.nsh", "\uFEFF" + lines.join("\r\n"));
