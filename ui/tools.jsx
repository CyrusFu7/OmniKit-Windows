import { convertText, readCSV } from "./convert";
import React, { useState } from "react";
import {
  Braces,
  FileText,
  FileStack,
  Image,
  Globe,
  Sparkles,
  Clock,
  CodeXml,
  Binary,
  Link,
  FileJson,
  Sheet,
  QrCode,
  Scissors,
  Archive,
  CaseSensitive,
  FileCode2,
  NotebookPen,
  Clipboard,
  Download,
  Save,
  Upload,
  FileImage,
  Shield,
  FileType,
  Images,
  Hash,
} from "lucide-react";
import Papa from "papaparse";
import { marked } from "marked";
import DOMPurify from "dompurify";
export const cats = ["开发工具", "文件处理", "网络与媒体", "文本工具"];
export const tools = [
  [
    "图片转 PDF",
    1,
    Images,
    "red",
    "将多张图片按顺序合成一份 PDF",
    null,
    "image/jpeg,image/png,image/webp",
  ],
  [
    "JSON 格式化",
    0,
    Braces,
    "blue",
    "验证、格式化或压缩 JSON",
    ["格式化", "压缩"],
  ],
  ["Markdown 编辑", 3, NotebookPen, "violet", "实时预览与保存笔记"],
  [
    "PDF 工具",
    1,
    FileStack,
    "red",
    "合并 PDF 或提取指定页面",
    ["合并", "提取页面"],
    "application/pdf",
  ],
  [
    "图片压缩",
    2,
    Image,
    "green",
    "批量压缩和转换图片",
    ["WebP", "JPEG", "PNG"],
    "image/jpeg,image/png,image/webp",
  ],
  ["网页转 MD", 2, Globe, "orange", "将粘贴的 HTML 源码转换成 Markdown"],
  ["提示词库", 3, Sparkles, "indigo", "收藏、编辑与复用提示词"],
  [
    "时间戳转换",
    0,
    Clock,
    "orange",
    "Unix 秒、毫秒与日期互转",
    ["时间戳转日期", "日期转时间戳"],
  ],
  ["Base64", 0, Binary, "green", "UTF-8 文本编码与解码", ["编码", "解码"]],
  ["URL 编解码", 0, Link, "blue", "处理 URL 参数", ["编码", "解码"]],
  [
    "JSON ⇄ CSV",
    0,
    FileJson,
    "violet",
    "对象数组与表格文本互转",
    ["JSON 转 CSV", "CSV 转 JSON"],
  ],
  ["代码片段", 0, CodeXml, "indigo", "保存并复用常用代码"],
  [
    "CSV 合并",
    1,
    Sheet,
    "green",
    "按表头合并 UTF-8 表格",
    ["保留所有行", "整行去重"],
    ".csv",
  ],
  ["ZIP 打包", 1, Archive, "orange", "将本地文件打包下载", null, "*"],
  ["批量重命名", 1, FileType, "indigo", "按顺序命名并打包下载", null, "*"],
  ["二维码生成", 2, QrCode, "indigo", "将文本或网址转换为 PNG"],
  ["链接提取", 2, Link, "blue", "从文本中提取网址并去重"],
  ["网页收藏", 2, Globe, "green", "管理常用网站"],
  ["字数统计", 3, Hash, "blue", "统计字符、汉字与行数"],
  ["文本去重", 3, Scissors, "violet", "逐行去重并移除空行"],
  ["隐私遮盖", 3, Shield, "red", "简单遮盖手机号与邮箱，请人工复核"],
  ["大小写转换", 3, CaseSensitive, "green", "切换字母大小写", ["大写", "小写"]],
  ["Markdown 转 HTML", 1, FileCode2, "orange", "导出 HTML 片段"],
];
export const defaults = tools.slice(0, 6).map((t) => t[0]);
export const getTool = (name) => tools.find((t) => t[0] === name);
export const shortcuts = {
  提示词库: "提示词",
  代码片段: "代码",
  网页收藏: "书签",
};
export const iconMap = {
  项目: [FileStack, "blue"],
  笔记: [FileText, "violet"],
  待办: [Clipboard, "green"],
  代码: [CodeXml, "blue"],
  提示词: [Sparkles, "orange"],
  文件: [FileImage, "indigo"],
  书签: [Globe, "green"],
};
export function Tile({ def }) {
  let [Icon, color] = def;
  return (
    <span className={"tile " + color}>
      <Icon />
    </span>
  );
}
export function preview(s) {
  return DOMPurify.sanitize(marked.parse(s), {
    ALLOWED_TAGS:
      "p strong h1 h2 h3 h4 h5 h6 blockquote ul li ol pre code hr br em del table thead tbody th td tr".split(
        " ",
      ),
    ALLOWED_ATTR: [],
  });
}
export async function download(data, name, notify) {
  if (window.omni) {
    try {
      const blob = data instanceof Blob ? data : new Blob([data]);
      const max = window.omni.android ? 64 : 256;
      if (blob.size > max * 1024 ** 2)
        return notify("单次保存上限 " + max + " MB，请分批处理");
      notify(
        await window.omni.save(name, new Uint8Array(await blob.arrayBuffer())),
      );
    } catch {
      notify("保存失败，请尝试更小的文件");
    }
    return;
  }
  const url = URL.createObjectURL(
    data instanceof Blob
      ? data
      : new Blob([data], { type: "text/plain;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function fileData(file) {
  if (file.size > 5 * 1024 ** 2)
    throw Error("保存到工作空间的单个文件不能超过 5 MB");
  return new Promise((resolve, reject) => {
    let r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(Error("读取失败"));
    r.readAsDataURL(file);
  });
}
export async function copy(value, notify) {
  try {
    if (window.omni?.android) await window.omni.copy(value);
    else await navigator.clipboard.writeText(value);
    notify("已复制到剪贴板");
  } catch {
    notify("复制失败，请手动选择文本复制");
  }
}
async function convert(name, s, m) {
  switch (name) {
    case "Markdown 转 HTML":
      return preview(s);
    case "网页转 MD": {
      const Turndown = (await import("turndown")).default;
      const tpl = document.createElement("template");
      tpl.innerHTML = s;
      tpl.content
        .querySelectorAll("script,style,iframe,object,head,svg")
        .forEach((n) => n.remove());
      return new Turndown({ headingStyle: "atx" }).turndown(tpl.content);
    }
    case "二维码生成":
      return await new Promise((ok, fail) =>
        import("qrcode")
          .then(({ default: qr }) =>
            qr.toCanvas(s, { width: 480 }).then((c) => c.toBlob(ok)),
          )
          .catch(fail),
      );
    default:
      return convertText(name, s, m);
  }
}
async function processFiles(name, files, m, param, q) {
  if (!files.length) throw Error("请先选择文件");
  if (files.reduce((v, f) => v + f.size, 0) > 150 * 1024 ** 2)
    throw Error("文件总量超过 150 MB，请分批处理");
  if (name === "图片转 PDF") {
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.create();
    for (const f of files) {
      const img = await createImageBitmap(f);
      const scale = Math.min(2200 / Math.max(img.width, img.height), 1);
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.width * scale));
      c.height = Math.max(1, Math.round(img.height * scale));
      const ctx = c.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      const jpg = await pdf.embedJpg(c.toDataURL("image/jpeg", 0.91));
      const page = pdf.addPage(c.width > c.height ? [842, 595] : [595, 842]);
      const { width, height } = jpg.scaleToFit(
        page.getWidth() - 32,
        page.getHeight() - 32,
      );
      page.drawImage(jpg, {
        width,
        height,
        x: (page.getWidth() - width) / 2,
        y: (page.getHeight() - height) / 2,
      });
    }
    return [
      new Blob([await pdf.save()], { type: "application/pdf" }),
      "图片合集.pdf",
    ];
  }
  if (name === "PDF 工具") {
    const { PDFDocument } = await import("pdf-lib");
    const dest = await PDFDocument.create();
    for (const f of files) {
      const src = await PDFDocument.load(await f.arrayBuffer());
      let ids = src.getPageIndices();
      if (m)
        ids = param.split(/[,，]/).flatMap((range) => {
          const [a, b = a] = range.trim().split("-").map(Number);
          if (
            !/^\d+(-\d+)?$/.test(range.trim()) ||
            a < 1 ||
            b < a ||
            b > src.getPageCount()
          )
            throw Error("请输入有效的页码范围");
          return Array.from({ length: b - a + 1 }, (_, i) => a + i - 1);
        });
      for (const page of await dest.copyPages(src, ids)) dest.addPage(page);
    }
    return [
      new Blob([await dest.save()], { type: "application/pdf" }),
      "结果.pdf",
    ];
  }
  if (name === "CSV 合并") {
    let rows = (
      await Promise.all(files.map(async (f) => readCSV(await f.text())))
    ).flat();
    if (!rows.length) throw Error("表格没有数据行");
    const fields = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    let data = rows.map((r) =>
      fields.map((k) => (Object.hasOwn(r, k) ? r[k] : "")),
    );
    if (m)
      data = [...new Set(data.map((r) => JSON.stringify(r)))].map((r) =>
        JSON.parse(r),
      );
    return [
      new Blob([
        "\ufeff",
        Papa.unparse({ fields, data }, { escapeFormulae: true }),
      ]),
      "合并.csv",
    ];
  }
  const Zip = (await import("jszip")).default,
    zip = new Zip();
  for (const [i, f] of files.entries()) {
    let b = f,
      filename = f.name;
    if (name === "图片压缩") {
      let img = await createImageBitmap(f);
      const c = document.createElement("canvas");
      const ratio =
        Number(param) > 0
          ? Math.min(1, Number(param) / Math.max(img.width, img.height))
          : 1;
      c.width = Math.max(1, Math.round(img.width * ratio));
      c.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = c.getContext("2d");
      if (m === 1) {
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, c.width, c.height);
      }
      ctx.drawImage(img, 0, 0, c.width, c.height);
      img.close();
      b = await new Promise((ok) =>
        c.toBlob(ok, "image/" + ["webp", "jpeg", "png"][m], q / 100),
      );
      if (!b) throw Error("无法编码该图片");
      filename = f.name.replace(/\.[^.]*$/, "") + "." + b.type.split("/")[1];
      if (files.length === 1) return [b, filename];
    }
    if (name === "批量重命名")
      filename =
        (param || "file").replace(/[^\p{L}\d_-]/gu, "_") +
        "_" +
        String(i + 1).padStart(3, "0") +
        (f.name.match(/\.[^.]*$/)?.[0] || "");
    while (zip.file(filename)) filename = "_" + filename;
    zip.file(filename, b);
  }
  return [await zip.generateAsync({ type: "blob" }), "OmniKit.zip"];
}
export function ToolPanel({ name, notify, log }) {
  const [, , Icon, color, desc, modes, accept] = getTool(name);
  const [mode, M] = useState(0),
    [input, I] = useState(""),
    [out, O] = useState(null),
    [busy, B] = useState(false),
    [files, F] = useState([]),
    [param, P] = useState(""),
    [quality, Q] = useState(80);
  const md = name === "Markdown 编辑",
    pdf = name === "PDF 工具",
    pic = name === "图片压缩";
  async function run() {
    B(true);
    O(null);
    try {
      if (accept) {
        O(await processFiles(name, files, mode, param, quality));
        log("ok");
        return;
      }
      if (!input.trim()) throw Error("请先输入内容");
      let r = await convert(name, input, mode);
      log("ok");
      O([
        r,
        name +
          ({
            "JSON 格式化": ".json",
            二维码生成: ".png",
            "网页转 MD": ".md",
            "Markdown 转 HTML": ".html",
            "JSON ⇄ CSV": mode ? ".json" : ".csv",
          }[name] || ".txt"),
      ]);
    } catch (e) {
      log("fail");
      notify(e.message);
    } finally {
      B(false);
    }
  }
  const [value, filename] = md ? [input, "笔记.md"] : out || [];
  const [url, U] = useState("");
  React.useEffect(() => {
    if (value instanceof Blob && value.type.startsWith("image/")) {
      const u = URL.createObjectURL(value);
      U(u);
      return () => URL.revokeObjectURL(u);
    }
    U("");
  }, [value]);
  return (
    <>
      <p>{desc} · 在浏览器本地处理</p>
      <fieldset disabled={busy} onChange={() => O(null)}>
        {modes && (
          <div className="tabs">
            {modes.map((x, i) => (
              <button
                className={i === mode ? "active" : ""}
                key={x}
                onClick={() => {
                  M(i);
                  O(null);
                  F([]);
                }}
              >
                {x}
              </button>
            ))}
          </div>
        )}
        {accept ? (
          <>
            <label
              className="upload"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                let f = [...e.dataTransfer.files];
                F(pdf && mode ? f.slice(0, 1) : f);
                O(null);
              }}
            >
              <Upload />{" "}
              {files.length
                ? "已选 " +
                  files.length +
                  " 个文件 · " +
                  (files.reduce((v, f) => v + f.size, 0) / 1048576).toFixed(2) +
                  " MB"
                : "选择本地文件" + (pdf && mode ? "" : "（可多选）")}
              <input
                key={mode}
                hidden
                type="file"
                multiple={!(pdf && mode)}
                accept={accept === "*" ? "" : accept}
                onChange={(e) => {
                  F([...e.target.files]);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="filelist">
              {files.map((f, i) => (
                <div key={i}>
                  <span>
                    {i + 1}. {f.name}
                  </span>
                  {i > 0 && (
                    <button
                      onClick={() => {
                        const next = [...files];
                        next.splice(i, 1);
                        next.splice(i - 1, 0, f);
                        F(next);
                        O(null);
                      }}
                    >
                      上移
                    </button>
                  )}
                  <button
                    onClick={() => {
                      F(files.filter((_, j) => i !== j));
                      O(null);
                    }}
                  >
                    移除
                  </button>
                </div>
              ))}
            </div>
            {pic && (
              <input
                type="number"
                min={1}
                placeholder="最长边像素，例如 1920（留空保留尺寸）"
                value={param}
                onChange={(e) => P(e.target.value)}
              />
            )}
            {((pdf && mode === 1) || name === "批量重命名") && (
              <input
                placeholder={pdf ? "页码，例如 1-3,5" : "文件前缀，默认 file"}
                value={param}
                onChange={(e) => P(e.target.value)}
              />
            )}
            {pic && mode !== 2 && (
              <label>
                图片质量 {quality}%
                <input
                  type="range"
                  value={quality}
                  min="5"
                  max="100"
                  onChange={(e) => Q(+e.target.value)}
                />
              </label>
            )}
          </>
        ) : (
          <textarea
            autoFocus
            placeholder={
              name === "网页转 MD"
                ? "在这里粘贴 HTML 源码…"
                : "在这里输入或粘贴内容…"
            }
            value={input}
            onChange={(e) => I(e.target.value)}
          />
        )}
      </fieldset>
      {!md && (
        <button className="primary" disabled={busy} onClick={run}>
          {busy ? "处理中…" : "开始处理"}
        </button>
      )}
      {value != null && (
        <div className="result">
          {url && <img className="thumb" src={url} alt="图片预览" />}
          {md ? (
            <article dangerouslySetInnerHTML={{ __html: preview(input) }} />
          ) : typeof value === "string" ? (
            <textarea readOnly value={value} />
          ) : (
            <p>
              {filename} · {(value.size / 1024).toFixed(1)} KB{" "}
              {pic &&
                value.size < files.reduce((v, f) => v + f.size, 0) &&
                " · 节省 " +
                  Math.round(
                    100 -
                      (100 * value.size) /
                        files.reduce((v, f) => v + f.size, 0),
                  ) +
                  "%"}
            </p>
          )}
          <footer>
            {typeof value === "string" && (
              <button
                onClick={() =>
                  copy(value, (s) => {
                    if (s.includes("已复制")) log("copy");
                    notify(s);
                  })
                }
              >
                <Clipboard />
                复制
              </button>
            )}
            <button
              onClick={() => {
                download(value, filename, notify);
                log("download");
              }}
            >
              <Download />
              {window.omni ? "另存为" : "下载"}
            </button>
          </footer>
        </div>
      )}
    </>
  );
}
