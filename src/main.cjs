const {
  app,
  BrowserWindow,
  Menu,
  session,
  ipcMain,
  protocol,
  dialog,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const home = "omni://desktop/";
protocol.registerSchemesAsPrivileged([
  {
    scheme: "omni",
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      corsEnabled: true,
    },
  },
]);
app.setName("OmniKit");
app.setAppUserModelId("CyrusFu.OmniKit");
let win,
  saving = false;
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
};
async function local(req) {
  const url = new URL(req.url);
  const file = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  if (
    url.host !== "desktop" ||
    !/^([a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(js|css|html|svg|png)$/.test(file)
  )
    return new Response(null, { status: 404 });
  try {
    const bytes = await fs.readFile(path.join(__dirname, "dist", file));
    return new Response(bytes, {
      headers: {
        "Content-Type": types[path.extname(file)],
        "Content-Security-Policy":
          "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; worker-src 'self' blob:; connect-src 'self' blob: data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
ipcMain.handle("save-result", async (e, name, bytes) => {
  if (
    e.sender !== win.webContents ||
    e.senderFrame !== win.webContents.mainFrame ||
    !e.senderFrame.url.startsWith(home)
  )
    return "无效的保存请求";
  if (saving) return "请先完成上一次保存";
  if (typeof name !== "string" || !(bytes instanceof Uint8Array))
    return "格式错误";
  name = name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_").slice(-160);
  if (
    !/\.(pdf|csv|webp|jpg|jpeg|png|zip|md|html|json|txt|ts|diff|gitignore)$/i.test(
      name,
    )
  )
    name = "OmniKit.txt";
  saving = true;
  try {
    const r = await dialog.showSaveDialog(win, {
      title: "保存结果",
      defaultPath: path.join(app.getPath("downloads"), name),
      properties: ["showOverwriteConfirmation"],
    });
    if (r.canceled || !r.filePath) return "已取消保存";
    await fs.writeFile(r.filePath, bytes);
    return "已保存到 " + path.basename(r.filePath);
  } catch {
    return "无法保存，请检查磁盘空间与目录权限";
  } finally {
    saving = false;
  }
});
app
  .whenReady()
  .then(async () => {
    Menu.setApplicationMenu(null);
    protocol.handle("omni", local);
    const s = session.defaultSession;
    s.setPermissionRequestHandler((_w, permission, cb) =>
      cb(permission === "clipboard-sanitized-write"),
    );
    s.on("will-download", (e) => e.preventDefault());
    s.webRequest.onBeforeRequest(
      { urls: ["http://*/*", "https://*/*", "ws://*/*", "wss://*/*"] },
      (_, done) => done({ cancel: true }),
    );
    win = new BrowserWindow({
      title: "OmniKit",
      width: 1300,
      height: 900,
      minWidth: 760,
      minHeight: 560,
      backgroundColor: "#ffffff",
      icon: path.join(__dirname, "dist", "icon.png"),
      webPreferences: {
        preload: path.join(__dirname, "preload.cjs"),
        sandbox: true,
        nodeIntegration: false,
        contextIsolation: true,
        webviewTag: false,
      },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
    win.webContents.on("will-navigate", (e) => e.preventDefault());
    win.webContents.on("before-input-event", (e, k) => {
      if (k.type !== "keyDown") return;
      if (k.key === "F11") {
        win.setFullScreen(!win.isFullScreen());
        e.preventDefault();
      }
      if (k.control && ["+", "=", "-", "0"].includes(k.key)) {
        const w = win.webContents;
        w.setZoomLevel(
          k.key === "0"
            ? 0
            : Math.min(
                3,
                Math.max(-2, w.getZoomLevel() + (k.key === "-" ? -0.5 : 0.5)),
              ),
        );
        e.preventDefault();
      }
    });
    await win.loadURL(home);
  })
  .catch((e) => {
    dialog.showErrorBox("OmniKit 启动失败", e.message);
    app.quit();
  });
app.on("window-all-closed", () => app.quit());
