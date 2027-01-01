import { test } from "node:test";
import assert from "node:assert/strict";
import { devTools } from "./developer.js";
const { shape, schema, conflict } = devTools;
test("All demos create output", () => {
  for (const tool of Object.values(devTools))
    assert.ok(tool.run(tool.demo).trim().length > 20);
});
test("shape respects type, path and array index without scalar values", () => {
  const s = shape.run([
    '{"a.b":[{"secret":"SHOULD_NOT_APPEAR","n":1,"retired":false}]}',
    '{"a.b":[{"secret":null,"n":42,"active":true},{}]}',
  ]);
  assert.ok(s.includes('$["a.b"][0].secret  (string → null)'));
  assert.ok(s.includes("新增 2 · 移除 1 · 类型变化 1"));
  assert.ok(!s.includes("SHOULD_NOT_APPEAR") && !s.includes(".n "));
  assert.match(
    shape.run(['{"user":"a","id":1}', '{"id":12,"user":"b"}']),
    /结构相同/,
  );
  assert.match(shape.run(["[]", "null"]), /array → null/);
});
test("hostile keys stay plain data", () => {
  const sample = '{"__proto__":{"id":1},"constructor":null,"toString":false}';
  const fields = JSON.parse(schema.run([sample])).properties;
  assert.equal(fields.__proto__.properties.id.type, "integer");
  assert.equal(fields.constructor.type, "null");
  assert.match(shape.run(["{}", sample]), /新增 3/);
  assert.equal({}.id, undefined);
});
test("nullability, empty arrays, mixed samples and optional properties", () => {
  const data = JSON.parse(
    schema.run([
      '[{"id":8,"a":null,"tags":[]},{"id":3.5,"a":"value","nick":"K","tags":[42,null]},null]',
    ]),
  );
  assert.equal(data.type, "array");
  const [obj, nil] = data.items.anyOf;
  assert.equal(nil.type, "null");
  assert.deepEqual(obj.required, ["id", "a", "tags"]);
  assert.equal(obj.properties.id.type, "number");
  assert.deepEqual(obj.properties.a.anyOf, [
    { type: "null" },
    { type: "string" },
  ]);
  assert.deepEqual(obj.properties.tags.items.anyOf, [
    { type: "integer" },
    { type: "null" },
  ]);
  assert.deepEqual(JSON.parse(schema.run(["[]"])).items, {});
});
test("diff3, repeated conflict and empty branch preserve common code", () => {
  const text =
    "shared\r\n<<<<<<< HEAD\r\na\r\n||||||| base\r\nbase\r\n=======\r\nb\r\n>>>>>>> other\r\nmore\r\n<<<<<<<\r\n=======\r\nc\r\n>>>>>>>\r\nend";
  const output = conflict.run([text]);
  assert.match(output, /共 2 处 · 第 2–8 行、第 10–13 行/);
  assert.ok(output.includes("shared\r\na\r\nmore\r\nend"));
  assert.ok(output.includes("shared\r\nb\r\nmore\r\nc\r\nend"));
  assert.doesNotMatch(output, /base|<<<<<<<|>>>>>>>/);
});
test("malformed and oversized inputs are rejected", () => {
  assert.throws(() => conflict.run(["example"]), /未找到/);
  assert.throws(() => conflict.run(["<<<<<<< HEAD\nfoo\n======="]), /未闭合/);
  assert.throws(() => conflict.run(["<<<<<<< HEAD\nfoo\n>>>>>>>"]), /第 3 行/);
  assert.throws(() => schema.run(["[".repeat(70) + "]".repeat(70)]), /嵌套/);
  assert.throws(() => shape.run(["null", "[bad]"]), /新 JSON/);
  assert.throws(() => schema.run(["0".repeat(300001)]), /30 万/);
  assert.throws(() => schema.run(["1e1000"]), /数值/);
});
