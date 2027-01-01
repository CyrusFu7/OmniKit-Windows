import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { PDFDocument } from "pdf-lib";
import { readFile } from "node:fs/promises";
import { mkdir } from "node:fs/promises";
await mkdir("../scratch", { recursive: true });
const b = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await b.newPage();
  p.setDefaultTimeout(4000);
  const events = [];
  p.on("pageerror", (e) => console.log(e.message));
  await p.route("**/api/usage", (r) => {
    events.push(r.request().postDataJSON());
    r.fulfill({ status: 204 });
  });
  await p.goto("http://127.0.0.1:3287");
  await p.waitForSelector(".launch");
  assert.equal(await p.locator(".launch").count(), 41);
  for (let k of [390, 1360]) {
    await p.setViewportSize({ width: k, height: 850 });
    assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    await p.screenshot({ path: "../scratch/web" + k + ".png" });
  }
  const click = (t) => p.getByText(t, { exact: true }).last().click();
  const file = async () => {
    let d = p.waitForEvent("download");
    await click("另存为");
    return readFile(await (await d).path());
  };
  for (const k of [
    "图片压缩",
    "图片转 PDF",
    "CSV 合并",
    "PDF 工具",
    "批量重命名",
  ]) {
    await click(k);
    let f = {
      name: "私密图.png",
      mimeType: "image/png",
      buffer: await readFile("../scratch/web390.png"),
    };
    if (k === "CSV 合并")
      f = {
        name: "test.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("A,B\na,b"),
      };
    if (k === "PDF 工具") {
      const pdf = await PDFDocument.create();
      pdf.addPage();
      f = {
        name: "t.pdf",
        mimeType: "application/pdf",
        buffer: Buffer.from(await pdf.save()),
      };
    }
    await p
      .locator("input[type=file]")
      .setInputFiles(k === "图片压缩" ? [f] : [f, f]);
    await click("开始处理");
    const data = await file();
    if (k.includes("PDF"))
      assert.equal((await PDFDocument.load(data)).getPageCount(), 2);
    if (k === "CSV 合并") assert(data.toString().includes("a,b"));
    if (k === "图片压缩") assert.equal(data.subarray(8, 12).toString(), "WEBP");
    await p.keyboard.press("Escape");
  }
  await click("清单比对");
  await p.locator("textarea").first().fill("A\nB");
  await p.locator("textarea").nth(1).fill("A\n私密图");
  await click("开始比对");
  assert.equal(await p.locator("textarea").last().inputValue(), "私密图");
  assert(!JSON.stringify(events).includes("私密图"));
  console.log("OK", events.length);
} finally {
  await b.close();
}
