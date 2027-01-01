import { chromium, _electron } from "playwright-core";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { devTools } from "./developer.js";
import { verifyTools } from "./verification.js";
import { execFileSync } from "node:child_process";
const [mode = "web", location, dir] = process.argv.slice(2);
const temp = await mkdtemp(path.join(tmpdir(), "omnitest"));
const desk = mode === "win",
  mobile = mode === "apk";
await mkdir("../scratch", { recursive: true });
const b = desk
  ? await _electron.launch({
      executablePath: location,
      args: [
        ...(process.platform === "linux" ? ["--no-sandbox"] : []),
        "--user-data-dir=" + temp,
        ...(dir ? [path.resolve(dir)] : []),
      ],
      timeout: 18000,
    })
  : await chromium.launch({
      executablePath: "/usr/bin/chromium",
      args: ["--no-sandbox"],
    });
try {
  const p = desk
    ? await b.firstWindow()
    : await b.newPage({
        viewport: { width: mobile ? 360 : 1350, height: mobile ? 800 : 900 },
      });
  p.setDefaultTimeout(7500);
  const events = [],
    errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("pageerror", e.message);
  });
  if (!desk)
    await p.route("**/api/usage", (r) => {
      events.push(r.request().postDataJSON());
      return r.fulfill({ status: 204 });
    });
  if (mobile) {
    await p.addInitScript(() => {
      window.OmniKitDevice = {
        beginSave(name) {
          window.savedName = name;
          window.savedParts = [];
          return true;
        },
        appendBytes(s) {
          savedParts.push(s);
          return true;
        },
        chooseLocation() {
          setTimeout(() => window.omniFinished("saved"), 5);
          return true;
        },
        copyText(s) {
          window.copied = s;
          return true;
        },
      };
    });
    await p.route("https://appassets.androidplatform.net/**", (r) => {
      const file = new URL(r.request().url()).pathname.slice(1) || "index.html";
      const body = execFileSync("unzip", ["-p", location, "assets/" + file], {
        maxBuffer: 4000000,
      });
      return r.fulfill({
        body,
        contentType: {
          html: "text/html; charset=utf-8",
          css: "text/css",
          js: "application/javascript",
          svg: "image/svg+xml",
          png: "image/png",
        }[file.split(".").pop()],
      });
    });
    await p.goto("https://appassets.androidplatform.net/");
  } else if (!desk) await p.goto(location || "http://127.0.0.1:3287");
  await p.waitForSelector(".launch");
  assert.equal(await p.locator(".launch").count(), 41);
  const dialog = p.locator("dialog"),
    click = (t) => dialog.getByText(t, { exact: true }).first().click();
  const launch = (t) => p.locator(".launch").filter({ hasText: t }).click();
  const close = async () => {
    await dialog.getByLabel("关闭", { exact: true }).click();
    await dialog.waitFor({ state: "detached" });
  };
  const size = async () =>
    assert(await dialog.evaluate((s) => s.scrollWidth <= s.clientWidth + 1));
  const shot = (t) =>
    p.screenshot({ path: "../scratch/" + mode + "-" + t + ".png" });
  await shot("v11");
  await p.getByText("打包交接", { exact: true }).click();
  await size();
  await shot("handoff");
  await click("生成交接包");
  await dialog.getByRole("alert").waitFor();
  await click("填入示例");
  if (mobile)
    assert.equal(await p.getByText("选目录", { exact: true }).count(), 0);
  await dialog
    .locator("input[type=file]")
    .last()
    .setInputFiles(
      [".env", "main.js", "ignore.js"].map((name) => ({
        name,
        mimeType: "text/plain",
        buffer: Buffer.from('const apiKey="hidden-123"\n// localValue'),
      })),
    );
  await dialog.getByLabel("筛选文件").fill("ignore");
  await click("排除匹配项");
  await click("生成交接包");
  const result = dialog.getByLabel("可编辑的输出");
  const text = await result.inputValue();
  for (const k of ["main.js", "localValue", "TypeError", "变更概览", "已遮盖"])
    assert(text.includes(k), k);
  assert(!/hidden-123|ignore\.js|\.env/.test(text));
  await size();
  await shot("preview");
  let output;
  if (desk) {
    const target = path.join(temp, "HANDOFF.md");
    await b.evaluate(({ dialog }, filePath) => {
      dialog.showSaveDialog = async () => ({ filePath, canceled: false });
    }, target);
    await click("另存为");
    await p.getByText("已保存到 HANDOFF.md", { exact: true }).waitFor();
    output = await readFile(target, "utf8");
  } else if (mobile) {
    await click("另存为");
    await dialog.getByText("saved").waitFor();
    output = Buffer.from(
      await p.evaluate(() => savedParts.join("")),
      "base64",
    ).toString();
    await click("复制全文");
    assert.equal(await p.evaluate(() => window.copied), text);
  } else {
    const d = p.waitForEvent("download");
    await click("下载");
    const file = await d;
    assert.equal(file.suggestedFilename(), "HANDOFF.md");
    output = await readFile(await file.path(), "utf8");
  }
  assert.equal(output, text);
  await close();
  console.log(mode, "handoff passed");
  await launch("提示词模板库");
  await click("新建");
  await dialog.getByLabel("模板名称").fill("测试用模板");
  await dialog.locator("textarea").first().fill("修复 {{模块}}，复查 {{模块}}");
  await click("保存副本");
  await dialog.getByPlaceholder("填写模块").fill("testprivate");
  let exportText;
  if (!desk && !mobile) {
    const dl = p.waitForEvent("download");
    await click("导出模板");
    exportText = await readFile(await (await dl).path(), "utf8");
    assert(!exportText.includes("testprivate"));
    assert.equal(
      JSON.parse(exportText).templates[0].body,
      "修复 {{模块}}，复查 {{模块}}",
    );
  }
  await click("预览提示词");
  assert.equal(await result.inputValue(), "修复 testprivate，复查 testprivate");
  await close();
  await p.reload();
  await launch("提示词模板库");
  await click("测试用模板");
  assert.equal(await dialog.getByPlaceholder("填写模块").inputValue(), "");
  p.once("dialog", (d) => d.accept());
  await click("删除");
  assert(!(await dialog.getByText("测试用模板").count()));
  await dialog
    .locator("input[type=file]")
    .setInputFiles({
      name: "OmniKit-templates.json",
      mimeType: "application/json",
      buffer: Buffer.from(
        exportText ||
          JSON.stringify({
            format: "omnikit.templates.v1",
            templates: [
              { name: "测试用模板", body: "修复 {{模块}}，复查 {{模块}}" },
            ],
          }),
      ),
    });
  await dialog.getByText("测试用模板", { exact: true }).waitFor();
  await size();
  await close();
  console.log(mode, "template passed");
  await p.getByLabel("深色模式").click();
  for (const [k, t] of Object.entries({ ...devTools, ...verifyTools })) {
    await launch(t.name);
    await click("填入示例");
    await dialog
      .locator("input[type=file]")
      .first()
      .setInputFiles({
        name: "sample.txt",
        mimeType: "text/plain",
        buffer: Buffer.from(t.demo[0]),
      });
    await click("生成结果");
    const v = await result.inputValue();
    assert(v.length > 10);
    if (k === "schema") assert(JSON.parse(v).$schema);
    if (k === "tests") await shot("tests");
    await size();
    await close();
    console.log(mode, k, v.length);
  }
  assert.deepEqual(errors, []);
  assert(
    !JSON.stringify(events).match(/testprivate|localValue|main\.js|hidden-123/),
  );
  if (mobile) assert.equal(events.length, 0);
  console.log(mode, "passed");
} finally {
  await b.close();
}
