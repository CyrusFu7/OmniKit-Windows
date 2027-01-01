import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { verifyTools } from "./verification.js";
const tests = (data) => verifyTools.tests.run([JSON.stringify(data)]);
const notes = (text) => verifyTools.changelog.run([text]);
test("Jest workload, incomplete suites, privacy", () => {
  const s = tests({
    numTotalTests: 5,
    testResults: [
      {
        name: "/home/me/test/spec.js",
        assertionResults: [
          { status: "passed", title: "OK" },
          {
            status: "failed",
            title: "bad",
            failureMessages: ["token=privateString\nsecretStack"],
          },
          { status: "pending", title: "offline" },
          { status: "todo", title: "TODO" },
          { status: "other", title: "UNKNOWN" },
        ],
      },
      { status: "failed", name: "compile.js", assertionResults: [] },
    ],
  });
  assert.match(s, /共 5 项 · 通过 1 · 失败 1 · 跳过 2 · 未知 1/);
  assert.match(s, /spec.js \/ bad/);
  assert.match(s, /compile.js/);
  assert.doesNotMatch(s, /privateString|secretStack|\/home/);
  assert.match(
    tests({
      numTotalTests: 7,
      numPassedTests: 5,
      numFailedTests: 1,
      numPendingTests: 1,
    }),
    /通过 5 · 失败 1 · 跳过 1/,
  );
  assert.throws(() => tests({ numTotalTests: 1, numFailedTests: 4 }));
  assert.throws(() => tests({}));
  assert.throws(() => verifyTools.tests.run(["invalid"]));
});
test("Git grouping, decoration, breaking change and duplicate hash", () => {
  const s = notes(`cafebad (HEAD -> main, origin/main) feat(ui): 下载
cbe7ae1 fix: 表格
e888bb1 重构购物车
aaf43df refactor(api)!: /2
bbc47de BREAKING CHANGE: 移除旧字段
cafebad feat(ui): 下载
ee73611 Merge branch 'foo'
dd34ffe docs: add note
docs: readme
docs: readme
test: password=secretString
chore:
Author: bob`);
  assert.match(s, /整理 8 条 · 去重 2 条 · 忽略 3 行/);
  assert.match(s, /## 不兼容变更\n- api · \/2 .*\n- BREAKING CHANGE/);
  assert.match(s, /## 新增功能\n- ui · 下载/);
  assert.match(s, /## 优化与重构\n- 重构/);
  assert.doesNotMatch(s, /secretString|Author|origin\/main/);
  assert.throws(() => notes("abcdef1\n---"));
  assert.throws(() => notes("a".repeat(300001)));
});
test("Browser JUnit nested cases and XML error handling", async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage();
    const code = await readFile(
      new URL("./verification.js", import.meta.url),
      "utf8",
    );
    await p.evaluate(async (code) => {
      window.tools = (
        await import(
          URL.createObjectURL(new Blob([code], { type: "text/javascript" }))
        )
      ).verifyTools;
    }, code);
    const run = (s) => p.evaluate((s) => window.tools.tests.run([s]), s);
    const r = await run(
      `<testsuites tests="8"><testsuite tests="2" name="foo"><testcase name="bar" /><testcase name="fail"><failure message="api_key=secreto" /></testcase></testsuite><testsuite tests="6" failures="1" skipped="2" errors="1"/></testsuites>`,
    );
    assert.match(r, /共 8 项 · 通过 3 · 失败 3 · 跳过 2/);
    assert.match(r, /foo \/ fail/);
    assert.doesNotMatch(r, /secreto/);
    await assert.rejects(run("<wrong/>"));
    await assert.rejects(run("<testsuite><testcase/>"));
    await assert.rejects(run('<!DOCTYPE x><testsuite tests="8"/>'));
    const samples = await p.evaluate(() =>
      Object.values(window.tools).map((x) => x.run(x.demo)),
    );
    assert.match(samples[0], /通过 1 · 失败 1 · 跳过 1/);
    assert.match(samples[1], /整理 4 条/);
  } finally {
    await b.close();
  }
});
