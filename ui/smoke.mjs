import { _electron } from "playwright-core";
import { PDFDocument } from "pdf-lib";
import assert from "node:assert/strict";
import { readFile, mkdtemp } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
const temp = await mkdtemp(path.join(os.tmpdir(), "omnikit-test-"));
const a = await _electron.launch({
  executablePath: process.argv[2],
  args: [
    ...(process.platform === "linux" ? ["--no-sandbox"] : []),
    "--user-data-dir=" + temp,
    ...(process.argv[3] ? [path.resolve(process.argv[3])] : []),
  ],
  timeout: 14000,
});
try {
  const p = await a.firstWindow({ timeout: 8000 });
  p.setDefaultTimeout(4500);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 140));
  });
  await p.waitForSelector(".launch");
  assert.equal(await p.locator(".launch").count(), 41);
  console.log("Home", p.url(), await p.title());
  await p.screenshot({ path: "../scratch/home.png" });
  assert.equal(await p.evaluate(() => typeof window.omni?.save), "function");
  const target = path.join(temp, "桌面保存测试.txt");
  await a.evaluate(({ dialog }) => {
    dialog.showSaveDialog = async () => ({ canceled: true });
  });
  await p.locator(".launch").filter({ hasText: "文本去重" }).click();
  await p.locator("textarea").first().fill("苹果\n苹果\n橘子");
  const click = (t) => p.getByText(t, { exact: true }).last().click();
  await click("开始处理");
  await click("另存为");
  await p.getByText("已取消保存", { exact: true }).waitFor();
  assert.equal(await p.locator("textarea").last().inputValue(), "苹果\n橘子");
  await a.evaluate(({ dialog }, filePath) => {
    dialog.showSaveDialog = async () => ({ filePath, canceled: false });
  }, target);
  await click("另存为");
  await p.getByText("已保存到 桌面保存测试.txt").waitFor();
  assert.equal(await readFile(target, "utf8"), "苹果\n橘子");
  await p.keyboard.press("Escape");
  await p.keyboard.press("Control+k");
  await p.keyboard.type("JSON");
  await p.keyboard.press("Escape");
  await p.locator(".launch").filter({ hasText: "图片转 PDF" }).click();
  await p
    .locator("input[type=file]")
    .setInputFiles(["public/icon.png", "public/icon.png"]);
  await click("开始处理");
  await click("另存为");
  await p.getByText("已保存到 桌面保存测试.txt").waitFor();
  await p.waitForTimeout(350);
  assert.equal(
    (await PDFDocument.load(await readFile(target))).getPageCount(),
    2,
  );
  await p.keyboard.press("Escape");
  await p.locator("nav button").filter({ hasText: "Codex 编程" }).click();
  assert.equal(await p.locator(".launch").count(), 19);
  await p.locator(".launch").filter({ hasText: "代码对比" }).click();
  await click("填入示例");
  await click("对比代码");
  await p.locator(".result textarea").waitFor();
  await p.screenshot({ path: "../scratch/compare.png" });
  await p.keyboard.press("Escape");
  await p.getByLabel("深色模式").click();
  await p.reload();
  await p.waitForSelector("body.dark");
  await p.screenshot({ path: "../scratch/dark.png" });
  assert.equal(await p.evaluate(() => typeof window.require), "undefined");
  assert.deepEqual(errors, []);
  console.log("Desktop checks passed");
} finally {
  await a.close();
}
