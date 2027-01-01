import React, { useState } from "react";
import {
  PackageOpen,
  FolderTree,
  FileTerminal,
  GitPullRequest,
  TerminalSquare,
  GitCompare,
  FileType2,
  Braces,
  ClipboardList,
  FolderInput,
  Settings2,
  ListTodo,
  Copy,
  Download,
  Upload,
  Plus,
  FileCode2,
  Files,
  FileCheck2,
  FileSearch,
  FileCog,
} from "lucide-react";
import { copy, download } from "./tools";
import { names, allow, fileName, generate, ignores } from "./coding";
import { Workflow } from "./Workflow.jsx";
import { devTools } from "./developer";
import { verifyTools } from "./verification";
import {
  GitMerge,
  GitBranch,
  BookOpenCheck,
  FileJson,
  ClipboardCheck,
  ListChecks,
  FolderKanban,
  MessagesSquare,
} from "lucide-react";
const extraTools = { ...devTools, ...verifyTools };
const design = {
  shape: [FileJson, "blue"],
  schema: [Braces, "indigo"],
  conflict: [GitMerge, "orange"],
  tests: [ListChecks, "green"],
  changelog: [GitBranch, "violet"],
};
export const additions = {
  bundle: [FolderKanban, "green", "合并任务、源码和报错，导出 HANDOFF.md"],
  prompts: [MessagesSquare, "violet", "保存带变量的模板，复用常用编程指令"],
  ...Object.fromEntries(
    Object.entries(extraTools).map(([id, t]) => [
      id,
      [...design[id], t.desc, t.filename, t.fields, t.demo],
    ]),
  ),
};
export const features = {
  ...additions,
  task: [
    FileTerminal,
    "green",
    "将需求整理成可执行的编程任务",
    "任务说明.md",
    ["任务目标", "项目背景与技术栈", "范围限制", "验收条件"],
    [
      "为订单列表添加组合筛选",
      "React + TypeScript，复用现有列表组件",
      "不改接口和路由",
      "组合条件正确，重置后显示全部，补充空结果测试",
    ],
  ],
  context: [
    PackageOpen,
    "blue",
    "打包多份源码，生成 Markdown 上下文",
    "context.md",
  ],
  compare: [
    GitCompare,
    "violet",
    "逐行对比两个版本，导出差异补丁",
    "changes.diff",
    ["旧版本", "新版本"],
    ["const price = qty * unit;", "const price = Math.max(0, qty) * unit;"],
  ],
  logs: [
    TerminalSquare,
    "orange",
    "聚合同类报错，提取位置与排查建议",
    "errors.md",
    ["粘贴运行日志或错误堆栈"],
    [
      "TypeError: Cannot read properties of undefined\n    at load (src/cart.ts:42)\nError: ENOENT config.json\nTypeError: Cannot read properties of undefined",
    ],
  ],
  agents: [
    FileCheck2,
    "indigo",
    "为仓库生成 Codex 项目指令",
    "AGENTS.md",
    [
      "项目与技术栈",
      "目录结构",
      "安装、测试和构建命令",
      "开发约定",
      "提交前验证",
    ],
    [
      "订单管理平台，React + TypeScript",
      "src/pages 页面，src/lib 工具函数",
      "npm ci\nnpm test\nnpm run build",
      "优先复用组件，使用严格类型。",
      "测试和构建通过后汇报变更。",
    ],
  ],
  patch: [
    GitPullRequest,
    "red",
    "统计改动行数，列出审查要点",
    "review.md",
    ["粘贴 git diff 或 git diff --staged 的输出"],
    [
      "diff --git a/cart.js b/cart.js\n--- a/cart.js\n+++ b/cart.js\n@@ -1 +1,2 @@\n-const n = qty;\n+const n = Math.max(0,qty);\n+console.log(n);",
    ],
  ],
  tree: [FolderTree, "orange", "从本地项目导出目录结构", "tree.txt"],
  types: [
    Braces,
    "blue",
    "从嵌套数据推导字段与可选类型",
    "types.ts",
    ["JSON 数据"],
    ['[{"id":1,"name":"Lin","tags":["new"]},{"id":2,"name":null}]'],
  ],
  env: [
    Settings2,
    "green",
    "只比对变量名，查找遗漏和多余项",
    ".env.example.txt",
    ["参考配置 · 请使用示例值", "目标配置 · 请使用示例值"],
    ["PORT=\nLANG=\nMODE=", "PORT=\nMODE=\nRUN_ID="],
  ],
  pkg: [
    FileSearch,
    "violet",
    "查看 package.json 命令和重复依赖",
    "dependencies.md",
    ["粘贴 package.json"],
    [
      '{"name":"web","packageManager":"pnpm@9","scripts":{"dev":"vite","test":"vitest"},"dependencies":{"react":"^19"},"devDependencies":{"vite":"^8"}}',
    ],
  ],
  ignore: [FileCog, "red", "按技术栈组合 Git 忽略规则", ".gitignore"],
  todo: [
    ListTodo,
    "green",
    "将代码中的 TODO 转为带行号的待办",
    "TODO.md",
    ["粘贴带有注释的代码"],
    ["// TODO: 增加键盘导航\nrender()\n// FIXME: 处理空数据"],
  ],
};
export function Coder(props) {
  return ["bundle", "prompts"].includes(props.id) ? (
    <Workflow {...props} />
  ) : (
    <Standard {...props} />
  );
}
function Standard({ id, log, notify }) {
  const [, , desc, filename, fields = [], demo] = features[id];
  const [v, V] = useState(id === "ignore" ? ["通用", "Node.js"] : []),
    [out, O] = useState(""),
    [err, E] = useState(""),
    [files, F] = useState([]),
    [skip, K] = useState(0),
    [busy, B] = useState(false);
  const result = React.useRef(null);
  React.useEffect(() => {
    if (out) result.current?.scrollIntoView({ block: "nearest" });
  }, [!!out]);
  const local = ["context", "tree"].includes(id);
  function change(val) {
    V(val);
    O("");
    E("");
  }
  function pick(list) {
    const valid = [...list]
      .filter(allow)
      .sort((a, b) => fileName(a).localeCompare(fileName(b)));
    K(list.length - valid.length);
    F(valid);
    O("");
    E(valid.length ? "" : "没有符合条件的源文件");
  }
  async function run() {
    B(true);
    O("");
    E("");
    try {
      if (id === "ignore" && !v.length) throw Error("请选择技术栈");
      O(
        extraTools[id]
          ? await extraTools[id].run(v)
          : await generate(id, v, files),
      );
      log("ok");
    } catch (e) {
      E(e.message);
      log("fail");
    } finally {
      B(false);
    }
  }
  return (
    <>
      <div className="description">
        <p>{desc}</p>
        {demo && (
          <button className="link" onClick={() => change([...demo])}>
            填入示例
          </button>
        )}
      </div>
      <fieldset disabled={busy}>
        {local ? (
          <>
            <div className="sources">
              {!window.omni?.android && (
                <label>
                  <FolderInput />
                  选择目录
                  <input
                    type="file"
                    hidden
                    multiple
                    webkitdirectory=""
                    onChange={(e) => {
                      pick(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
              <label>
                <Files />
                选择文件
                <input
                  hidden
                  type="file"
                  multiple
                  onChange={(e) => {
                    pick(e.target.files);
                    e.target.value = "";
                  }}
                />
              </label>
            </div>
            <p className="hint">
              最多 300 个文件，上下文合计不超过 2
              MB。仅包含常见源码与文档。跳过隐藏文件、依赖目录和大于 512 KB
              的文件。不会执行代码。复制前请检查是否含敏感信息。
            </p>
            {files.length + skip > 0 && (
              <p>
                选中 {files.length} 项 · 自动跳过 {skip} 项
              </p>
            )}
            <div className="filelist">
              {files.slice(0, 300).map((f, i) => (
                <div key={i}>
                  <span>{fileName(f)}</span>
                  <button
                    onClick={() => {
                      F(files.filter((x) => x !== f));
                      O("");
                    }}
                  >
                    移除
                  </button>
                </div>
              ))}
            </div>
          </>
        ) : id === "ignore" ? (
          <div className="choices">
            {Object.keys(ignores).map((k) => (
              <label key={k}>
                <input
                  type="checkbox"
                  checked={v.includes(k)}
                  onChange={() =>
                    change(v.includes(k) ? v.filter((x) => x !== k) : [...v, k])
                  }
                />
                {k}
              </label>
            ))}
          </div>
        ) : (
          fields.map((title, i) => (
            <div className="field" key={i}>
              {title}
              {extraTools[id] && (
                <label className="loadText">
                  <Upload />
                  导入文件
                  <input
                    type="file"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (!f) return;
                      if (f.size > 1024 * 1024)
                        return E("单个文本文件请限制在 1 MB 内");
                      B(true);
                      try {
                        const input = await f.text();
                        if (input.includes("\0")) throw Error();
                        change(
                          Array.from({ length: fields.length }, (_, j) =>
                            j === i ? input : v[j] || "",
                          ),
                        );
                      } catch {
                        E("无法读取，请选择 UTF-8 文本文件");
                      } finally {
                        B(false);
                      }
                    }}
                  />
                </label>
              )}
              <textarea
                aria-label={title}
                rows={fields.length === 1 ? 8 : fields.length === 2 ? 4 : 2}
                value={v[i] || ""}
                placeholder={
                  fields.length > 2
                    ? i
                      ? "可选"
                      : "请输入项目目标…"
                    : "在这里粘贴内容…"
                }
                onChange={(e) => {
                  const next = Array.from({ length: fields.length }, (_, j) =>
                    j === i ? e.target.value : v[j] || "",
                  );
                  change(next);
                }}
              />
            </div>
          ))
        )}
      </fieldset>
      <button className="primary" onClick={run} disabled={busy}>
        {busy
          ? "处理中…"
          : id === "compare"
            ? "对比代码"
            : id === "logs"
              ? "分析日志"
              : id === "patch"
                ? "生成审查清单"
                : "生成结果"}
      </button>
      {err && (
        <p role="alert" className="err">
          {err}
        </p>
      )}
      {out && (
        <section ref={result} className="result">
          <div className="resultHead">
            <b>{filename}</b>
            <span>{out.length.toLocaleString()} 字符</span>
          </div>
          <textarea
            aria-label="可编辑的输出"
            rows={9}
            value={out}
            onChange={(e) => O(e.target.value)}
          />
          <footer>
            <button
              onClick={() =>
                copy(out, (s) => {
                  if (s.includes("已复制")) log("copy");
                  notify(s);
                })
              }
            >
              <Copy />
              复制结果
            </button>
            <button
              className="primary"
              onClick={() => {
                download(out, filename, notify);
                log("download");
              }}
            >
              <Download />
              {window.omni ? "另存为" : "下载"}
            </button>
          </footer>
        </section>
      )}
    </>
  );
}
