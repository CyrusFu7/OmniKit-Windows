import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { names } from "./coding.js";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 820 } });
  p.setDefaultTimeout(4000);
  const errors = [],
    events = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/api/usage", (r) => {
    events.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:3287");
  await p.getByLabel("展开菜单").click();
  await p.locator("nav button").filter({ hasText: "Codex 编程" }).click();
  assert.equal(await p.locator(".launch").count(), 19);
  await p.getByLabel("深色模式").click();
  for (const [id, name] of Object.entries(names)) {
    await p.locator(".launch").filter({ hasText: name }).click();
    const d = p.locator("dialog");
    if (["context", "tree"].includes(id)) {
      await d
        .locator("input[type=file]")
        .last()
        .setInputFiles(
          ["main.js", ".env", "credentials.json"].map((name) => ({
            name,
            mimeType: "text/plain",
            buffer: Buffer.from('const apiKey="dontsend"\n// testprivate'),
          })),
        );
    } else if (id !== "ignore") await d.locator(".link").click();
    await d.locator(".primary").first().click();
    const s = await d.locator(".result textarea").inputValue();
    assert(s.trim().length);
    if (id === "context")
      assert(
        s.includes("testprivate") &&
          !s.includes("dontsend") &&
          !s.includes("credentials.json"),
      );
    assert(await d.evaluate((el) => el.scrollWidth <= el.clientWidth + 1));
    console.log(id, s.length);
    await p.keyboard.press("Escape");
  }
  await p.keyboard.press("Control+k");
  await p.keyboard.type("AGENTS.md");
  await p.keyboard.press("Enter");
  await p.locator("dialog").waitFor();
  assert.deepEqual(errors, []);
  assert(
    events.every((e) => Object.keys(e).sort().join() === "device,event,id"),
  );
  assert(!JSON.stringify(events).includes("testprivate"));
  console.log("Passed", events.length);
} finally {
  await browser.close();
}
