import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Search,
  Star,
  ShieldCheck,
  LifeBuoy,
  X,
  Download,
  Copy,
  GitCompare,
  ClipboardList,
  Clock3,
  Layers,
  ChevronRight,
  Check,
} from "lucide-react";
import { ToolPanel, Tile, getTool, cats, download, copy } from "./tools";
import labels from "./catalog.json";
import { features, Coder, additions } from "./Codex";
import {
  LayoutGrid,
  PanelLeft,
  PanelLeftOpen,
  Menu,
  Moon,
  Sun,
  CodeXml,
  Files,
  Image,
  Type,
  SquareTerminal,
  History,
  Settings2,
  Grid2x2,
  List,
  ArrowUp,
  Command,
  FolderCode,
  Code2,
  ChevronDown,
  ShieldCheck as Shield,
  FileText,
  FileImage,
  Braces,
  SquarePen,
  BookOpen,
  Keyboard,
  Trash2,
  FolderOpen,
} from "lucide-react";
import "./home.css";
const extras = {
  handoff: [
    "项目交接",
    3,
    ClipboardList,
    "indigo",
    "整理进展，导出 Markdown 任务清单",
  ],
  diff: ["清单比对", 3, GitCompare, "green", "查找新增、删除与相同的行"],
};
const ids = [
  "pic",
  "pdf",
  "imgs",
  "csv",
  "handoff",
  "diff",
  "json",
  "md",
  "qr",
  "rename",
  "zip",
  "dedup",
  "mask",
  "table",
  "links",
  "htmlmd",
  "count",
  "b64",
  "ts",
  "url",
  "letter",
  "html",
];
const info = (id) =>
  features[id]
    ? [labels[id], 5, ...features[id]]
    : extras[id] || getTool(labels[id]);
function event() {}
function localStorageSafe(key, def) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? def;
  } catch {
    return def;
  }
}
function pref(key, def) {
  let [s, S] = useState(() => localStorageSafe(key, def));
  return [
    s,
    (x) => {
      S(x);
      try {
        localStorage.setItem(key, JSON.stringify(x));
      } catch {}
    },
  ];
}
function Extra({ id, log, notify }) {
  const diff = id === "diff";
  const [out, O] = useState(""),
    [a, A] = useState(""),
    [b, B] = useState(""),
    [title, T] = useState(""),
    [view, V] = useState(0),
    [parts, P] = useState([]);
  const lines = (t) => [
    ...new Set(
      t
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  ];
  function run() {
    if (!a.trim() && !b.trim()) {
      notify("请先填写内容");
      log("fail");
      return;
    }
    let x = lines(a),
      y = lines(b);
    if (diff) {
      const X = new Set(x),
        Y = new Set(y);
      const data = [
        y.filter((l) => !X.has(l)),
        x.filter((l) => !Y.has(l)),
        x.filter((l) => Y.has(l)),
      ];
      P(data);
      V(0);
      O("ready");
    } else
      O(
        "# " +
          (title.trim() || "项目交接") +
          "\n\n## 已完成\n" +
          x.map((l) => "- [x] " + l).join("\n") +
          "\n\n## 下一步\n" +
          y.map((l) => "- [ ] " + l).join("\n"),
      );
    log("ok");
  }
  let value = diff && out ? parts[view].join("\n") : out;
  return (
    <>
      <p>
        {diff
          ? "每行一项，自动去重并忽略行首尾空格。"
          : "填写项目进展，复制给 ChatGPT 或 Codex 继续处理。"}
      </p>
      {!diff && (
        <input
          placeholder="项目名称"
          value={title}
          onChange={(e) => {
            T(e.target.value);
            O("");
          }}
        />
      )}
      <div className="pair">
        {[a, b].map((v, i) => (
          <textarea
            key={i}
            placeholder={
              (diff ? ["原清单", "新清单"] : ["已完成", "下一步"])[i] +
              "，每行一项"
            }
            value={v}
            onChange={(e) => {
              (i ? B : A)(e.target.value);
              O("");
            }}
          />
        ))}
      </div>
      <button className="primary" onClick={run}>
        {diff ? "开始比对" : "生成交接清单"}
      </button>
      {out && (
        <div className="result">
          {diff && (
            <div className="tabs">
              {parts.map((arr, i) => (
                <button
                  key={i}
                  className={i === view ? "active" : ""}
                  onClick={() => V(i)}
                >
                  {["新增", "删除", "共同"][i]} {arr.length}
                </button>
              ))}
            </div>
          )}
          <textarea readOnly value={value} placeholder="此组为空" />
          <footer>
            <button
              disabled={!value}
              onClick={() =>
                copy(value, (s) => {
                  if (s.includes("已复制")) log("copy");
                  notify(s);
                })
              }
            >
              <Copy />
              复制
            </button>
            <button
              disabled={!value}
              onClick={() => {
                download(value, diff ? "比对结果.txt" : "交接.md", notify);
                log("download");
              }}
            >
              <Download />
              另存为
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
const all = [
  ...new Set([
    "bundle",
    "prompts",
    "tests",
    "conflict",
    "shape",
    "schema",
    "changelog",
    "context",
    "json",
    "compare",
    "logs",
    "pic",
    "pdf",
    "task",
    "agents",
    "patch",
    "handoff",
    "imgs",
    "csv",
    "types",
    "tree",
    "env",
    "pkg",
    "ignore",
    "todo",
    ...ids,
  ]),
];
const sections = [
  ["全部工具", LayoutGrid, -1],
  ["我的收藏", Star, 4],
  ["最近使用", History, 6],
  ["Codex 编程", SquareTerminal, 5],
  ["开发工具", CodeXml, 0],
  ["文件处理", Files, 1],
  ["网络与媒体", Image, 2],
  ["文本工具", Type, 3],
];
const tags = {
  bundle: "handoff 项目打包 交接文档 上下文 换号 额度 续接",
  prompts: "变量 prompt 模板库 复用",
  tests: "junit xml jest json 测试失败 复测",
  conflict: "merge 三方合并 git 冲突 还原",
  shape: "json diff 接口变化 API 对比",
  schema: "json schema 校验 数据结构",
  changelog: "git log commit 发版 release notes",
  context: "合并源码 文件夹 源代码 导出 repo code",
  task: "prompt 提示词 需求 任务拆解",
  agents: "agent 规则 项目规范",
  patch: "git patch diff 代码审查 review",
  logs: "debug error 异常 排错 调试",
  compare: "diff patch 差异 比较",
  env: ".env 配置",
  types: "ts interface 接口",
  pkg: "package.json npm",
  pic: "照片 大小 webp jpg png 缩小",
  csv: "表格 去重 excel",
  htmlmd: "html markdown",
  md: "笔记",
  qr: "链接 扫码",
  diff: "列表 对比",
};
const remember = (v) =>
  Array.isArray(v) ? v.filter((k) => all.includes(k)) : [];
function App() {
  const [id, I] = useState(null),
    [cat, C] = useState(location.hash === "#codex" ? 5 : -1),
    [q, Q] = useState(""),
    [msg, N] = useState(""),
    [starred, S] = pref("stars", []),
    [history, R] = pref("recent", []),
    [night, D] = pref("dark", false),
    [list, L] = pref("layout", false),
    [menu, M] = useState(false),
    [collapsed, H] = pref("collapsed", false);
  const stars = remember(starred),
    recent = remember(history);
  const settings = id === "settings",
    input = React.useRef(),
    dialog = React.useRef();
  function open(k) {
    M(false);
    I(k);
    if (k !== "settings") {
      R([k, ...recent.filter((i) => i !== k)].slice(0, 15));
      event(k, "open");
    }
  }
  function notify(s) {
    N(s);
    clearTimeout(window.tip);
    window.tip = setTimeout(() => N(""), 2800);
  }
  function select(k) {
    window.history.replaceState(
      null,
      "",
      location.pathname + location.search + (k === 5 ? "#codex" : ""),
    );
    C(k);
    Q("");
    M(false);
    window.scrollTo(0, 0);
  }
  function subset(n) {
    return n === -1
      ? all
      : n === 4
        ? stars
        : n === 6
          ? recent
          : all.filter((k) => info(k)[1] === n);
  }
  const title = sections.find((s) => s[2] === cat)[0],
    words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
  let visible = words.length
    ? all.filter((k) =>
        words.every((w) =>
          [k, labels[k], info(k)[4], tags[k], features[k] ? "codex 编程" : ""]
            .join(" ")
            .toLowerCase()
            .includes(w),
        ),
      )
    : subset(cat);
  useEffect(() => {
    event("home", "view");
    if (location.hash === "#handoff") open("bundle");
    const update = () =>
      location.hash === "#handoff"
        ? open("bundle")
        : select(location.hash === "#codex" ? 5 : -1);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape") {
        if (id) I(null);
        else if (menu) M(false);
        else Q("");
      }
      if (
        !id &&
        (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") ||
          (e.key === "/" && e.target.tagName !== "INPUT"))
      ) {
        e.preventDefault();
        M(false);
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [id, menu]);
  useEffect(() => {
    document.body.classList.toggle("dark", !!night);
  }, [night]);
  useEffect(() => {
    document.body.style.overflow = id || menu ? "hidden" : "";
    if (id) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }
  }, [id, menu]);
  const toggle = () => (innerWidth <= 850 ? M(!menu) : H(!collapsed));
  const nav = ([name, Icon, key]) => (
    <button
      key={key}
      className={!words.length && cat === key ? "selected" : ""}
      onClick={() => select(key)}
    >
      <Icon />
      {name}
      {key !== 6 && <small>{subset(key).length}</small>}
    </button>
  );
  return (
    <div
      className={
        "shell " + (collapsed ? "compact " : "") + (menu ? "opened" : "")
      }
    >
      {menu && (
        <button
          className="veil"
          aria-label="关闭菜单"
          onClick={() => M(false)}
        />
      )}
      <aside>
        <div className="brand">
          <button onClick={() => select(-1)}>
            <img src="/logo.svg" alt="" />
            OmniKit
          </button>
          <button className="icon" aria-label="收起侧栏" onClick={toggle}>
            <PanelLeft />
          </button>
        </div>
        <nav>
          {sections.slice(0, 3).map(nav)}
          <h3>工具分类</h3>
          {sections.slice(3).map(nav)}
          {recent.length > 0 && (
            <>
              <h3>最近打开</h3>
              {recent.slice(0, 4).map((k) => {
                const Icon = info(k)[2];
                return (
                  <button key={k} onClick={() => open(k)}>
                    <Icon />
                    {labels[k]}
                  </button>
                );
              })}
            </>
          )}
        </nav>
        <div className="support">
          <button onClick={() => open("settings")}>
            <LifeBuoy />
            使用帮助
          </button>
          <button onClick={() => open("settings")}>
            <Settings2 />
            偏好设置
          </button>
        </div>
      </aside>
      <main>
        <header>
          <button
            className="icon toggle"
            aria-label="展开菜单"
            onClick={toggle}
          >
            <PanelLeftOpen />
          </button>
          <button className="topName" onClick={() => select(-1)}>
            OmniKit
          </button>
          <ChevronRight className="sep" />
          <span>{words.length ? "搜索结果" : title}</span>
          <button className="safety" onClick={() => open("settings")}>
            <ShieldCheck />
            本地处理
          </button>
          <button
            className="icon"
            aria-label={night ? "浅色模式" : "深色模式"}
            title={night ? "浅色模式" : "深色模式"}
            onClick={() => D(!night)}
          >
            {night ? <Sun /> : <Moon />}
          </button>
        </header>
        <div className="body">
          <section className={"welcome " + (cat === -1 ? "" : "sub")}>
            {cat === -1 && (
              <>
                <img src="/companion.svg" className="buddy" alt="" />
                <h1>今天想完成什么？</h1>
              </>
            )}
            <div className="finder">
              <Search />
              <input
                ref={input}
                aria-label="搜索工具"
                value={q}
                placeholder="搜索工具或输入需求，例如「对比代码」"
                onChange={(e) => Q(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.nativeEvent.isComposing &&
                    words.length &&
                    visible.length
                  ) {
                    e.preventDefault();
                    open(visible[0]);
                  }
                }}
              />
              {q ? (
                <button
                  aria-label="清空搜索"
                  onClick={() => {
                    Q("");
                    input.current.focus();
                  }}
                >
                  <X />
                </button>
              ) : (
                <kbd>Ctrl K</kbd>
              )}
              <button
                aria-label="打开匹配工具"
                className="submit"
                onClick={() => {
                  if (words.length && visible.length) open(visible[0]);
                  else if (!words.length) {
                    input.current.focus();
                    notify("输入关键词后回车，打开第一个匹配工具");
                  } else notify("没有找到匹配工具");
                }}
              >
                <ArrowUp />
              </button>
            </div>
            {cat === -1 && !words.length && (
              <div className="quick">
                {[
                  ["bundle", FolderCode, "打包交接"],
                  ["prompts", BookOpen, "提示词模板"],
                  ["md", SquarePen, "写 Markdown"],
                  ["imgs", FileImage, "图片转 PDF"],
                ].map(([key, Icon, label]) => (
                  <button key={key} onClick={() => open(key)}>
                    <Icon />
                    {label}
                  </button>
                ))}
              </div>
            )}
          </section>
          <div className="heading">
            <h2>{words.length ? "搜索结果" : title}</h2>
            <span>{visible.length}</span>
            {cat === 6 && !q && recent.length > 0 && (
              <button className="clear" onClick={() => R([])}>
                清空记录
              </button>
            )}
            <div className="layout">
              <button
                title="网格视图"
                aria-label="网格视图"
                aria-pressed={!list}
                onClick={() => L(false)}
              >
                <Grid2x2 />
              </button>
              <button
                title="列表视图"
                aria-label="列表视图"
                aria-pressed={!!list}
                onClick={() => L(true)}
              >
                <List />
              </button>
            </div>
          </div>
          <div className={"grid " + (list ? "rows" : "")}>
            {visible.map((k) => {
              const [name, , Icon, c, desc] = info(k),
                fav = stars.includes(k);
              return (
                <div key={k} className="box">
                  <button className="launch" onClick={() => open(k)}>
                    <Tile def={[Icon, c]} />
                    {additions[k] && <span className="newMark">新增</span>}
                    <strong>{name}</strong>
                    <small>{desc}</small>
                  </button>
                  <button
                    className={"fav " + (fav ? "saved" : "")}
                    aria-label={(fav ? "取消收藏" : "收藏") + name}
                    onClick={() => {
                      S(fav ? stars.filter((x) => x !== k) : [...stars, k]);
                      notify(fav ? "已取消收藏" : "已添加到我的收藏");
                    }}
                  >
                    <Star fill={fav ? "currentColor" : "none"} />
                  </button>
                </div>
              );
            })}
          </div>
          {!visible.length && (
            <div className="empty">
              {q
                ? "未找到匹配的工具，请试试更短的关键词。"
                : cat === 4
                  ? "点击工具旁的星号，收藏常用工具。"
                  : "打开过的工具将显示在这里。"}
              <button onClick={() => select(-1)}>浏览全部工具</button>
            </div>
          )}
          <div className="bottom">
            <span>
              OmniKit 1.1 · {window.omni?.android ? "Android" : "Windows"} ·
              CyrusFu
            </span>
            <button onClick={() => open("settings")}>帮助与隐私</button>
          </div>
        </div>
      </main>
      {id && (
        <dialog
          ref={dialog}
          className={
            ["bundle", "prompts"].includes(id) ? "dialog wide" : "dialog"
          }
          aria-label={settings ? "偏好设置" : labels[id]}
          onCancel={(e) => {
            e.preventDefault();
            I(null);
          }}
        >
          <div className="dialoghead">
            {!settings && <Tile def={info(id).slice(2, 4)} />}
            <h2>{settings ? "偏好设置" : labels[id]}</h2>
            <button className="icon" aria-label="关闭" onClick={() => I(null)}>
              <X />
            </button>
          </div>
          {settings ? (
            <>
              <p>
                文件和文本在本机处理，不会自动发送给
                Codex。自定义模板的名称和正文仅保存在此设备，变量值不保存。复制代码前请检查敏感信息。
              </p>
              <label className="setting">
                深色模式
                <input
                  type="checkbox"
                  checked={night}
                  onChange={() => D(!night)}
                />
              </label>
              {window.omni?.android ? (
                <p>
                  点击选择文件导入资料，使用系统文件选择器保存。单次保存上限为
                  64 MB。
                </p>
              ) : (
                <>
                  <h3>桌面快捷键</h3>
                  <p>
                    Ctrl + K 搜索工具，Esc 关闭窗口内的面板，F11 切换全屏。用
                    Ctrl 与加减号缩放界面，Ctrl + 0 恢复。
                  </p>
                </>
              )}
              <h3>保存和隐私</h3>
              <p>
                点击「另存为」选择文件位置。关闭工具前请保存结果，草稿不会自动保存。收藏、最近使用和偏好保存在此设备，不收集使用统计。
              </p>
              <p>编程工具使用本地规则生成材料，请自行检查后再复制给 AI。</p>
              <button
                className="outline"
                onClick={() => {
                  R([]);
                  notify("已清空最近使用");
                }}
              >
                清空最近使用
              </button>
            </>
          ) : (
            React.createElement(
              features[id] ? Coder : extras[id] ? Extra : ToolPanel,
              { id, name: labels[id], notify, log: (e) => event(id, e) },
            )
          )}
          {msg && (
            <div role="status" className="toast">
              {msg}
            </div>
          )}
        </dialog>
      )}
      {!id && msg && (
        <div role="status" className="toast">
          {msg}
        </div>
      )}
    </div>
  );
}
const GitPullRequestIcon = features.patch[0];
createRoot(document.querySelector("#root")).render(<App />);
