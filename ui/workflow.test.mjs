import test from "node:test";
import assert from "node:assert/strict";
import { assemble, inspectFiles, keys, fillTemplate } from "./workflow.js";
const base = {
  mode: "只读审查",
  goal: "核对边界",
  done: "",
  accept: "a\nb",
  limits: "",
  logs: "",
  patch: "",
};
test("只有目标即可，审查不下达写入指令", async () => {
  const { markdown } = await assemble(base, []);
  assert.match(markdown, /不修改文件/);
  assert.match(markdown, /- \[ \] a\n- \[ \] b/);
  await assert.rejects(assemble({ ...base, goal: " " }, []), /目标/);
});
test("过滤文件和遮盖样例密钥，保留摘要和可编辑的上下文", async () => {
  const list = [".env", "secret.json", "cart.ts", ".hidden.js", "cert.pem"].map(
    (n) => new File(['const apiKey="NOT_PUBLIC"\n// demo'], n),
  );
  const { valid, skip } = inspectFiles(list);
  assert.equal(skip, 4);
  const { markdown, prompt } = await assemble(
    {
      ...base,
      logs: "TypeError: demo",
      patch: "--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-a\n+b",
    },
    valid,
  );
  for (const word of [
    "cart.ts",
    "变更概览",
    "TypeError",
    "// demo",
    "[已遮盖]",
  ])
    assert.ok(markdown.includes(word));
  assert.ok(!markdown.includes("NOT_PUBLIC") && !prompt.includes("cart.ts"));
  await assert.rejects(assemble(base, list), /移除/);
  await assert.rejects(assemble(base, Array(301).fill(valid[0])), /300/);
});
test("变量去重、特殊名称、缺值与字面替换", () => {
  const tpl = "{{ x }} {{x}} {{__proto__}}";
  assert.deepEqual(keys(tpl), ["x", "__proto__"]);
  assert.equal(
    fillTemplate(
      tpl,
      new Map([
        ["x", "$&"],
        ["__proto__", "{{x}}"],
      ]),
    ),
    "$& $& {{x}}",
  );
  assert.throws(() => fillTemplate(tpl, new Map()), /填写变量/);
});
import { exportTemplates, mergeTemplates } from "./workflow.js";
test("模板可跨设备迁移且不带变量值，同名不覆盖，异常文件拒绝导入", () => {
  const seed = [
    { name: "常用", body: "fix {{task}}", values: ["never-visible"] },
  ];
  const json = exportTemplates(seed);
  assert(!json.includes("never-visible"));
  const p = mergeTemplates([], json);
  assert.equal(p.added, 1);
  assert.equal(mergeTemplates(p.next, json).skipped, 1);
  assert.equal(
    mergeTemplates(p.next, json.replace("fix", "rewrite")).next[0].body,
    "fix {{task}}",
  );
  assert.throws(
    () => mergeTemplates([], exportTemplates([{ name: "empty" }])),
    /无效/,
  );
});
