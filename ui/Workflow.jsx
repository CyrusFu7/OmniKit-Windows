import React, { useState, useRef, useEffect } from "react";
import {
  ClipboardCopy,
  Copy,
  Download,
  Files,
  FolderOpen,
  ChevronRight,
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  Paperclip,
  GitBranch,
  FileCheck2,
  TerminalSquare,
} from "lucide-react";
import { fileName } from "./coding";
import { copy, download } from "./tools";
import {
  modes,
  samples,
  templateKey,
  exportTemplates,
  mergeTemplates,
  keys,
  assemble,
  inspectFiles,
  sourceLimit,
  fillTemplate,
} from "./workflow.js";
import "./workflow.css";
const init = {
  goal: "",
  done: "",
  limits: "",
  accept: "",
  mode: "实现需求",
  patch: "",
  logs: "",
};
const demo = {
  ...init,
  mode: "修复问题",
  goal: "修复购物车中数量为 0 时显示旧总价的问题",
  done: "已定位到 cart.ts，切换商品会重新计算价格。",
  limits: "保留现有接口，不引入新依赖。",
  accept: "数量为 0 时总价为 0\n连续增减后总价与单价一致",
  logs: "TypeError: Cannot read properties of undefined\n    at recalculate (src/cart.ts:42)",
  patch:
    "--- a/cart.ts\n+++ b/cart.ts\n@@ -1 +1 @@\n-if (qty) update(qty);\n+update(qty);",
};
const tab = (value, label, handler) => (
  <button
    type="button"
    key={label}
    aria-pressed={value === label}
    onClick={() => handler(label)}
  >
    {label}
  </button>
);
function Output({ data, filename, log, notify, back }) {
  const [text, edit] = useState(data.markdown);
  const send = (s) =>
    copy(s, (msg) => {
      if (msg.includes("已复制")) log("copy");
      notify(msg);
    });
  return (
    <section className="flowOutput">
      <button className="backLink" onClick={back}>
        <ArrowLeft />
        返回编辑输入
      </button>
      <div className="resultHead">
        <b>{filename}</b>
        <span>{text.length.toLocaleString()} 字符</span>
      </div>
      <textarea
        aria-label="可编辑的输出"
        rows={14}
        value={text}
        onChange={(e) => edit(e.target.value)}
      />
      <p className="fine">
        请先检查敏感内容。复制和保存使用当前预览，返回输入页会重置预览改动。
      </p>
      <footer>
        <button disabled={!text} onClick={() => send(text)}>
          <Copy />
          复制全文
        </button>
        <button
          className="primary"
          disabled={!text}
          onClick={() => {
            download(text, filename, notify);
            log("download");
          }}
        >
          <Download />
          {window.omni ? "另存为" : "下载"}
        </button>
      </footer>
      {data.prompt && (
        <details className="briefOnly">
          <summary>只取任务指令 · 不含附件</summary>
          <textarea
            readOnly
            aria-label="原始任务指令"
            value={data.prompt}
            rows={6}
          />
          <button className="outline" onClick={() => send(data.prompt)}>
            <ClipboardCopy />
            复制原始指令
          </button>
        </details>
      )}
    </section>
  );
}
function readTemplates() {
  try {
    return JSON.parse(localStorage.getItem(templateKey) || "[]")
      .filter((t) => typeof t?.name === "string" && typeof t.body === "string")
      .slice(0, 40);
  } catch {
    return [];
  }
}
export function Workflow({ id, notify, log }) {
  const bundle = id === "bundle";
  const [d, D] = useState(init),
    [out, O] = useState(null),
    [error, E] = useState(""),
    [busy, B] = useState(false);
  const [{ valid, skip }, source] = useState({ valid: [], skip: 0 }),
    [excluded, exclude] = useState(new Set()),
    [query, Q] = useState("");
  const included = valid.filter((f) => !excluded.has(f)),
    bytes = included.reduce((n, f) => n + f.size, 0);
  const matches = valid.filter((f) =>
    fileName(f).toLowerCase().includes(query.toLowerCase()),
  );
  const [saved, S] = useState(readTemplates),
    [title, T] = useState(samples[0].name),
    [body, H] = useState(samples[0].body),
    [values, V] = useState(new Map()),
    [selected, choose] = useState(samples[0].name);
  const [opened, P] = useState(false),
    [attach, A] = useState(false);
  const top = useRef();
  useEffect(() => {
    const dlg = top.current.closest("dialog");
    if (dlg) dlg.scrollTop = 0;
  }, [out]);
  function set(key, value) {
    D({ ...d, [key]: value });
    E("");
  }
  function pick(list) {
    const info = inspectFiles(list);
    source(info);
    exclude(new Set());
    Q("");
    E("");
  }
  function load(t) {
    choose(t.name);
    T(t.name);
    H(t.body);
    V(new Map());
    E("");
  }
  function store(next) {
    try {
      localStorage.setItem(templateKey, JSON.stringify(next));
      S(next);
      return true;
    } catch {
      E("无法写入本地存储，请允许本地存储或清理空间。");
      return false;
    }
  }
  function save() {
    const name = title.trim();
    if (!name || !body.trim()) return E("请填写名称和模板正文");
    if (samples.some((t) => t.name === name))
      return E("内置模板只读，请换个名称保存副本。");
    const prior = saved.find((t) => t.name === name);
    if (prior && selected !== name) return E("模板名称已存在，请换一个名称。");
    if (!prior && saved.length >= 40)
      return E("已达 40 个模板，请先删除不用的模板。");
    if (store([{ name, body }, ...saved.filter((t) => t.name !== name)])) {
      E("");
      choose(name);
      T(name);
      notify("模板已保存在此设备");
    }
  }
  async function restore(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    B(true);
    E("");
    try {
      if (f.size > 3 * 1024 * 1024) throw Error("模板文件请限制在 3 MB 内");
      const { next, added, skipped } = mergeTemplates(saved, await f.text());
      if (!added || store(next))
        notify("已导入 " + added + " 个模板，跳过 " + skipped + " 个同名项");
    } catch (err) {
      E(err.message);
      notify("无法导入，请检查模板文件");
    } finally {
      B(false);
    }
  }
  async function run() {
    E("");
    B(true);
    try {
      O(
        bundle
          ? await assemble(d, included)
          : { markdown: fillTemplate(body, values) },
      );
      log("ok");
    } catch (err) {
      E(err.message);
      log("fail");
    } finally {
      B(false);
    }
  }
  const field = (k, label, placeholder, rows = 2) => (
    <label className="field">
      {label}
      <textarea
        rows={rows}
        value={d[k]}
        onChange={(e) => set(k, e.target.value)}
        placeholder={placeholder}
        maxLength={k === "patch" || k === "logs" ? 300000 : 10000}
      />
    </label>
  );
  const own = saved.some((t) => t.name === selected);
  return (
    <div ref={top} className="workflow">
      {out ? (
        <Output
          data={out}
          filename={bundle ? "HANDOFF.md" : "prompt.md"}
          log={log}
          notify={notify}
          back={() => O(null)}
        />
      ) : (
        <>
          <fieldset disabled={busy}>
            {bundle ? (
              <>
                <div className="description">
                  <p>汇总任务与项目资料，生成 HANDOFF.md。</p>
                  <button
                    className="link"
                    onClick={() => {
                      D(demo);
                      P(true);
                      A(true);
                      E("");
                    }}
                  >
                    填入示例
                  </button>
                </div>
                <div className="segments">
                  {Object.keys(modes).map((label) =>
                    tab(d.mode, label, (k) => set("mode", k)),
                  )}
                </div>
                {field("goal", "任务目标", "这次希望 Codex 完成什么？", 3)}
                <div className="twocol">
                  {field("done", "当前进度", "可选，已完成和卡住的地方")}
                  {field("accept", "验收条件", "可选，每行一个检查项")}
                </div>
                <details
                  open={opened}
                  onToggle={(e) => P(e.currentTarget.open)}
                >
                  <summary>
                    <GitBranch />
                    约束、Git 差异与日志{" "}
                    <span>
                      {[d.limits, d.patch, d.logs].filter((x) => x.trim())
                        .length || "可选"}
                    </span>
                    <ChevronRight />
                  </summary>
                  {field("limits", "约束", "不能修改的文件、依赖或接口")}
                  {field(
                    "patch",
                    "Git 差异",
                    "粘贴 git diff，仅导出统计与检查项",
                    3,
                  )}
                  {field(
                    "logs",
                    "运行日志",
                    "粘贴日志，提取错误行和排查建议",
                    3,
                  )}
                </details>
                <details
                  open={attach}
                  onToggle={(e) => A(e.currentTarget.open)}
                >
                  <summary>
                    <Paperclip />
                    附上源码{" "}
                    <span>
                      {valid.length
                        ? included.length + " / " + valid.length + " 个文件"
                        : "可选"}
                    </span>
                    <ChevronRight />
                  </summary>
                  <div className="sources">
                    {!window.omni?.android && (
                      <label>
                        <FolderOpen />
                        选目录
                        <input
                          hidden
                          type="file"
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
                      选文件
                      <input
                        type="file"
                        multiple
                        hidden
                        onChange={(e) => {
                          pick(e.target.files);
                          e.target.value = "";
                        }}
                      />
                    </label>
                    {!!(valid.length + skip) && (
                      <button onClick={() => pick([])}>清空</button>
                    )}
                  </div>
                  <p className="fine">
                    重新选择会替换文件列表。仅处理常见源码和文档，跳过隐藏文件、依赖目录与超过
                    512 KB 的文件。导出前请检查敏感内容。
                  </p>
                  {!!(valid.length + skip) && (
                    <>
                      <div className="fileMeta">
                        <b>{included.length} / 300 个文件</b>
                        <span>{(bytes / 1048576).toFixed(2)} / 2 MB</span>
                        <span>跳过 {skip} 项</span>
                      </div>
                      <div className="budget">
                        <div
                          style={{
                            width:
                              Math.min((bytes / sourceLimit) * 100, 100) + "%",
                            background:
                              bytes > sourceLimit ? "#d56145" : undefined,
                          }}
                        />
                      </div>
                    </>
                  )}
                  {!!valid.length && (
                    <>
                      <input
                        placeholder="按路径筛选文件"
                        aria-label="筛选文件"
                        value={query}
                        onChange={(e) => Q(e.target.value)}
                      />
                      <div className="fileMeta">
                        <button
                          onClick={() =>
                            exclude(new Set([...excluded, ...matches]))
                          }
                        >
                          排除匹配项
                        </button>
                        <button
                          onClick={() => {
                            const m = new Set(matches);
                            exclude(
                              new Set([...excluded].filter((f) => !m.has(f))),
                            );
                          }}
                        >
                          选中匹配项
                        </button>
                        <span>{matches.length} 项</span>
                      </div>
                      <div className="filesScroll">
                        {matches.slice(0, 300).map((f, i) => (
                          <label key={i}>
                            <input
                              type="checkbox"
                              checked={!excluded.has(f)}
                              onChange={() => {
                                const next = new Set(excluded);
                                if (!next.delete(f)) next.add(f);
                                exclude(next);
                              }}
                            />
                            {fileName(f)}
                          </label>
                        ))}
                      </div>
                      {matches.length > 300 && (
                        <p>仅列出前 300 项，可用路径缩小范围。</p>
                      )}
                    </>
                  )}
                </details>
              </>
            ) : (
              <>
                <p>选择场景，填写变量。可修改模板并保存为自己的版本。</p>
                <div className="backups">
                  <span>我的模板 · {saved.length}/40</span>
                  <button
                    disabled={!saved.length}
                    onClick={() => {
                      download(
                        exportTemplates(saved),
                        "OmniKit-templates.json",
                        notify,
                      );
                      log("download");
                    }}
                  >
                    <Download />
                    导出模板
                  </button>
                  <label>
                    <FolderOpen />
                    导入模板
                    <input
                      hidden
                      type="file"
                      aria-label="导入模板"
                      onChange={restore}
                    />
                  </label>
                </div>
                <p className="fine">
                  可跨设备导入 JSON，同名跳过。导入后请先核对模板内容。
                </p>
                <div className="tplList">
                  {[...samples, ...saved].map((t) =>
                    tab(selected, t.name, () => load(t)),
                  )}
                  <button onClick={() => load({ name: "", body: "" })}>
                    <Plus />
                    新建
                  </button>
                </div>
                <label className="field">
                  模板名称
                  <input
                    value={title}
                    maxLength={48}
                    onChange={(e) => T(e.target.value)}
                    placeholder="新模板名称"
                    aria-label="模板名称"
                  />
                </label>
                <label className="field">
                  模板正文
                  <textarea
                    rows={5}
                    maxLength={12000}
                    value={body}
                    onChange={(e) => H(e.target.value)}
                    placeholder="在 {{模块}} 中实现 {{需求}}"
                  />
                </label>
                <p className="fine">
                  用 {"{{名称}}"}{" "}
                  设置变量。保存时仅在本机记录名称和正文，请勿填写密钥。
                </p>
                <div className="tplActions">
                  <button className="outline" onClick={save}>
                    <Save />
                    {own && title.trim() === selected ? "更新模板" : "保存副本"}
                  </button>
                  {own && (
                    <button
                      onClick={() => {
                        if (
                          window.confirm(
                            "删除本机的「" + selected + "」模板？",
                          ) &&
                          store(saved.filter((t) => t.name !== selected))
                        )
                          load(samples[0]);
                      }}
                    >
                      <Trash2 />
                      删除
                    </button>
                  )}
                </div>
                <div className="twocol">
                  {keys(body)
                    .slice(0, 12)
                    .map((k) => (
                      <label key={k} className="field">
                        {k}
                        <textarea
                          rows={2}
                          value={values.get(k) || ""}
                          onChange={(e) =>
                            V(new Map(values).set(k, e.target.value))
                          }
                          maxLength={5000}
                          placeholder={"填写" + k}
                        />
                      </label>
                    ))}
                </div>
              </>
            )}
          </fieldset>
          {error && (
            <p className="err" role="alert">
              {error}
            </p>
          )}
          <div className="flowGo">
            <span>
              {bundle
                ? included.length
                  ? "含 " + included.length + " 份源码"
                  : "仅整理文字"
                : "变量值不会保存"}
            </span>
            <button className="primary" disabled={busy} onClick={run}>
              {bundle ? <FileCheck2 /> : <TerminalSquare />}
              {busy ? "正在整理…" : bundle ? "生成交接包" : "预览提示词"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
