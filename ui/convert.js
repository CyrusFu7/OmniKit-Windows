import Papa from "papaparse";
export function convertText(name, s, m) {
  switch (name) {
    case "JSON 格式化":
      return JSON.stringify(JSON.parse(s), null, m ? 0 : 2);
    case "时间戳转换": {
      const d = new Date(
        m ? s.trim() : Number(s) * (Math.abs(Number(s)) < 1e11 ? 1000 : 1),
      );
      if (!isFinite(+d)) throw Error("请输入有效日期或数字");
      return m
        ? Math.floor(+d / 1000) + " 秒\n" + +d + " 毫秒"
        : d.toLocaleString() + "\n" + d.toISOString();
    }
    case "URL 编解码":
      return m ? decodeURIComponent(s) : encodeURIComponent(s);
    case "Base64":
      return m
        ? new TextDecoder().decode(
            Uint8Array.from(atob(s), (c) => c.charCodeAt(0)),
          )
        : btoa(
            Array.from(new TextEncoder().encode(s), (x) =>
              String.fromCharCode(x),
            ).join(""),
          );
    case "JSON ⇄ CSV":
      return m
        ? JSON.stringify(readCSV(s), null, 2)
        : Papa.unparse(JSON.parse(s), { escapeFormulae: true });
    case "链接提取":
      return (
        [...new Set(s.match(/https?:\/\/[^\s<>"'，。；）]+/gi))].join("\n") ||
        "未找到链接"
      );
    case "字数统计":
      return (
        "总字符数：" +
        [...s].length +
        "\n不含空白：" +
        [...s.replace(/\s/g, "")].length +
        "\n汉字：" +
        (s.match(/\p{Script=Han}/gu) || []).length +
        "\n行数：" +
        s.split("\n").length
      );
    case "文本去重":
      return [
        ...new Set(
          s
            .split("\n")
            .map((x) => x.trim())
            .filter(Boolean),
        ),
      ].join("\n");
    case "隐私遮盖":
      return s
        .replace(/1[3-9]\d{9}/g, "[手机号]")
        .replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi, "[邮箱]");
    case "大小写转换":
      return m ? s.toLowerCase() : s.toUpperCase();
  }
}
export function readCSV(s) {
  let r = Papa.parse(s, { header: true, skipEmptyLines: true });
  if (r.errors.some((e) => e.code !== "UndetectableDelimiter"))
    throw Error("CSV 格式错误，请检查列数和引号");
  return r.data;
}
