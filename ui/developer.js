// Keep large inputs and generated reports bounded even on mobile WebViews.
function input(text, label) {
  if (typeof text !== "string" || !text.trim()) throw Error("请填写" + label);
  if (text.length > 300000) throw Error(label + "超过 30 万字符，请分段处理");
  return text;
}

function parse(text, label) {
  const raw = input(text, label).replace(/^\uFEFF/, "");
  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    // Do not echo fragments of possibly sensitive input in a syntax error.
    throw Error(label + " 格式无效，请检查引号、逗号和括号");
  }
  let count = 0;
  function check(node, depth) {
    if (depth > 48) throw Error(label + " 嵌套超过 48 层，请拆分数据");
    if (++count > 30000) throw Error(label + " 节点超过 3 万个，请缩小样本");
    if (typeof node === "number" && !Number.isFinite(node))
      throw Error(label + " 包含超出可处理范围的数值");
    if (node !== null && typeof node === "object")
      for (const child of Object.values(node)) check(child, depth + 1);
  }
  check(value, 0);
  return value;
}

function typeOf(v) {
  if (v === null) return "null";
  return Array.isArray(v) ? "array" : typeof v;
}

function compareShape([before, after]) {
  const left = parse(before, "旧 JSON");
  const right = parse(after, "新 JSON");
  const counts = { 新增: 0, 移除: 0, 类型变化: 0 };
  const lines = [];
  function record(kind, path, detail) {
    counts[kind]++;
    if (lines.length < 300)
      lines.push(kind + "  " + path + "  (" + detail + ")");
  }
  function walk(a, b, path) {
    const oldType = typeOf(a);
    const newType = typeOf(b);
    if (oldType !== newType)
      return record("类型变化", path, oldType + " → " + newType);
    if (oldType !== "object" && oldType !== "array") return;
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const step =
        oldType === "array"
          ? "[" + key + "]"
          : /^[a-zA-Z_$][\w$]*$/.test(key)
            ? "." + key
            : "[" + JSON.stringify(key) + "]";
      // A very long shared path can otherwise be repeated thousands of times.
      if (path.length + step.length > 2048)
        throw Error("字段路径过长，请缩短字段名或拆分数据");
      const next = path + step;
      if (!Object.hasOwn(a, key)) record("新增", next, typeOf(b[key]));
      else if (!Object.hasOwn(b, key)) record("移除", next, typeOf(a[key]));
      else walk(a[key], b[key], next);
    }
  }
  walk(left, right, "$");
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return [
    "JSON 结构对比 · 旧版 → 新版",
    "数组按位置比较，索引从 0 开始。整段新增或移除只列出最外层，忽略同类型的值变化。",
    "",
    Object.entries(counts)
      .map(([k, n]) => k + " " + n)
      .join(" · "),
    ...(total ? lines : ["两份 JSON 结构相同。"]),
    ...(total > lines.length ? ["仅显示前 " + lines.length + " 项。"] : []),
  ].join("\n");
}

// Group by type at each depth, then merge object properties across samples.
// Properties absent from even one object at that depth stay optional.
function infer(samples) {
  if (!samples.length) return {};
  const byType = new Map();
  for (const value of samples) {
    const type = typeOf(value);
    if (!byType.has(type)) byType.set(type, []);
    byType.get(type).push(value);
  }
  const schemas = [];
  for (const [type, values] of byType) {
    if (type === "object") {
      const properties = Object.create(null);
      const required = [];
      const groups = new Map();
      for (const obj of values)
        for (const [key, v] of Object.entries(obj)) {
          if (!groups.has(key)) groups.set(key, []);
          groups.get(key).push(v);
        }
      for (const [key, children] of groups) {
        properties[key] = infer(children);
        if (children.length === values.length) required.push(key);
      }
      schemas.push({
        type,
        properties,
        ...(required.length ? { required } : {}),
      });
    } else if (type === "array") {
      schemas.push({ type, items: infer(values.flat()) });
    } else if (type === "number" && values.every(Number.isSafeInteger)) {
      schemas.push({ type: "integer" });
    } else schemas.push({ type });
  }
  return schemas.length === 1 ? schemas[0] : { anyOf: schemas };
}

function jsonSchema([sample]) {
  const schema = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    ...infer([parse(sample, "JSON 样本")]),
  };
  const result = JSON.stringify(schema, null, 2);
  return result.length <= 1500000 ? result : JSON.stringify(schema);
}

function splitConflicts([source]) {
  const text = input(source, "含 Git 冲突标记的文件");
  // Preserve each line terminator and all untouched source lines on both sides.
  const upper = [],
    lower = [],
    ranges = [];
  let state = "shared",
    start,
    width,
    line = 0;
  const fail = (message) => {
    throw Error("第 " + line + " 行" + message);
  };
  for (const match of text.matchAll(/[^\r\n]*(?:\r\n|\n|\r|$)/g)) {
    const raw = match[0];
    if (!raw) continue;
    line++;
    const body = raw.replace(/[\r\n]+$/, "");
    const marker = /^([<|=>])\1{6,}/.exec(body);
    const tail = marker ? body.slice(marker[0].length) : "";
    if (
      !marker ||
      (tail && !/^[ \t]/.test(tail)) ||
      (marker[1] === "=" && tail.trim())
    ) {
      if (state === "shared" || state === "upper") upper.push(raw);
      if (state === "shared" || state === "lower") lower.push(raw);
      continue;
    }
    const symbol = marker[1];
    if (symbol === "<") {
      if (state !== "shared") fail("发现嵌套冲突，请先处理内层冲突");
      state = "upper";
      start = line;
      width = marker[0].length;
      continue;
    }
    // Underlined Markdown headings and ASCII separators can be normal text.
    if (state === "shared" && symbol === "=") {
      upper.push(raw);
      lower.push(raw);
      continue;
    }
    if (state === "shared") fail("缺少对应的冲突开始标记");
    if (marker[0].length !== width) fail("冲突标记长度不一致");
    if (symbol === "|" && state === "upper") state = "base";
    else if (symbol === "=" && (state === "upper" || state === "base"))
      state = "lower";
    else if (symbol === ">" && state === "lower") {
      ranges.push("第 " + start + "–" + line + " 行");
      state = "shared";
    } else fail("冲突标记顺序错误，请检查分隔行");
  }
  if (state !== "shared") throw Error("第 " + start + " 行开始的冲突未闭合");
  if (!ranges.length)
    throw Error("未找到 Git 冲突，请粘贴含完整冲突标记的文件");
  const fence = "~".repeat(
    (text.match(/~+/g) || []).reduce((n, m) => Math.max(n, m.length + 1), 3),
  );
  function block(lines) {
    const value = lines.join("");
    return (
      fence +
      "\n" +
      value +
      (value && !/[\r\n]$/.test(value) ? "\n" : "") +
      fence
    );
  }
  return [
    "# Git 冲突拆分",
    "共 " +
      ranges.length +
      " 处 · " +
      ranges.slice(0, 100).join("、") +
      (ranges.length > 100 ? "（仅列前 100 处）" : ""),
    "两个版本均保留公共代码，省略共同祖先区块。请逐处检查后手动合并。",
    "## 版本 A · 全部采用上半段",
    block(upper),
    "## 版本 B · 全部采用下半段",
    block(lower),
  ].join("\n\n");
}

export const devTools = {
  shape: {
    name: "JSON 结构对比",
    desc: "按路径列出字段增删与类型变化，隐藏具体值",
    filename: "structure.txt",
    fields: ["旧 JSON", "新 JSON"],
    demo: [
      '{"orders":[{"id":1,"price":25,"tag":"new"}]}',
      '{"orders":[{"id":"1","price":25,"paid":true}]}',
    ],
    run: compareShape,
  },
  schema: {
    name: "JSON 转 Schema",
    desc: "从样本推导 JSON Schema、必填字段与混合类型",
    filename: "schema.json",
    fields: ["JSON 样本 · 同类对象可组成数组"],
    demo: ['[{"id":1,"name":"小林","vip":true},{"id":2,"name":null}]'],
    run: jsonSchema,
  },
  conflict: {
    name: "Git 冲突拆分",
    desc: "定位冲突行，分别还原上下两份候选代码",
    filename: "conflicts.md",
    fields: ["粘贴包含 Git 冲突标记的完整文件"],
    demo: [
      "export function total(qty, price) {\n<<<<<<< HEAD\n  return Math.max(qty, 0) * price;\n=======\n  return qty * Math.round(price * 100) / 100;\n>>>>>>> rounding\n}",
    ],
    run: splitConflicts,
  },
};
