<div align="center">
  <img src="ui/public/icon.png" width="82" alt="OmniKit">
  <h1>OmniKit for Windows</h1>
  <p><b>把项目进度、源码和报错整理成一份能交给 Codex 的 Markdown 文档。</b></p>
  <p>41 项本地工具 · Windows 10 / 11 x64 · 中文界面 · 无需账号或 API 密钥</p>
  <p><i>An offline Windows toolkit for Codex handoffs, Git reviews, test reports and batch file processing.</i></p>
  <p>
    <a href="https://github.com/CyrusFu7/OmniKit-Windows/releases/download/v1.1.0/OmniKit-Setup-1.1.0-x64.exe"><b>下载安装版</b></a>　·　
    <a href="https://github.com/CyrusFu7/OmniKit-Windows/releases/download/v1.1.0/OmniKit-1.1.0-Windows-x64.zip"><b>下载免安装版</b></a>　·　
    <a href="https://github.com/CyrusFu7/OmniKit-Windows/releases">版本记录</a>
  </p>
</div>

![OmniKit 首页，包含搜索、工具分类、收藏和最近使用](docs/home.png)

OmniKit 是一款面向开发者和 Codex 用户的 Windows 离线工具箱。换会话时，可以把已经做过的工作、还没解决的问题和相关代码放进同一个交接包。日常开发时，还可以在这里核对接口变化、整理测试报告、处理图片和文档。

## 第一次使用

1. **下载**　安装版会为当前用户创建桌面和开始菜单快捷方式。免安装版请完整解压，保留所有同目录文件，双击 `OmniKit.exe`。
2. **试用交接包**　点首页的「打包交接」→「填入示例」。查看任务、进度和验收条件，按需添加 Git 差异、运行日志或源码。
3. **继续开发**　点「生成交接包」，核对预览内容，另存为 `HANDOFF.md`。在下一个会话中附上这份文件，也可以只复制任务指令。

![填写任务目标、当前进度和验收条件](docs/win-handoff.png)

## 可以做什么

| 工作场景 | 用得上的工具 |
|---|---|
| 为 Codex 准备任务 | 交接包、带变量的提示词模板、任务说明、AGENTS.md、源码打包、项目目录树 |
| 检查代码改动 | Git 差异统计、冲突拆分、两个版本逐行对比、TODO 提取、提交记录转更新日志 |
| 排查测试失败 | JUnit XML 和 Jest JSON 报告汇总、日志报错聚合、环境变量名对比、依赖与脚本分析 |
| 维护 API | 比对 JSON 字段与类型，根据样本生成 JSON Schema 或 TypeScript 类型 |
| 批量处理文件 | PDF 合并与拆分、图片压缩、图片转 PDF、CSV 合并、批量重命名、ZIP 打包 |
| 整理日常资料 | Markdown 编辑、文本去重、链接提取、二维码、隐私遮盖、清单比对 |

<details>
<summary>查看代码对比、测试报告和深色模式截图</summary>

![双版本代码对比](docs/compare.png)

![测试报告汇总](docs/win-tests.png)

![深色模式](docs/dark.png)

</details>

### 复用一条编程指令

打开「提示词模板库」，点「新建」，给模板取名并填入下面这段文字。

```text
请在 {{模块}} 中复现 {{问题}}，先说明原因，再进行最小修复。
为 {{问题}} 补充回归测试，列出实际执行的检查和未验证项。
```

同名变量只需填写一次。自定义模板可用 JSON 在设备间迁移，导出只包含名称和正文，导入时跳过重名模板。

**快捷键**　`Ctrl + K` 搜索　·　`Enter` 打开首项　·　`Esc` 返回　·　`F11` 全屏　·　`Ctrl + 0` 恢复缩放

## 数据与运行边界

- 桌面端在本机处理文件和文本，不收集使用统计。没有自动云同步或模型调用。交接材料由你决定何时分享。
- 收藏、最近使用、偏好和主动保存的模板保留在本机。关闭工具前请保存需要的结果。
- 源码打包最多 300 个文件，每个不超过 512 KB，合计不超过 2 MB。另存为单次上限为 256 MB。自动遮盖可能遗漏敏感信息，分享前请检查源码、日志和模板正文。
- v1.1.0 尚未进行 Windows 代码签名。请核对 [SHA-256 校验值](https://github.com/CyrusFu7/OmniKit-Windows/releases/download/v1.1.0/SHA256SUMS.txt)，并保留系统安全防护。安装和卸载仍需 Windows 真机验证。

### 如何核对下载文件

在下载目录里打开 PowerShell，按下载的文件选择一条命令，检查输出是否与本版本的 `SHA256SUMS.txt` 一致。

```powershell
Get-FileHash .\OmniKit-Setup-1.1.0-x64.exe -Algorithm SHA256
Get-FileHash .\OmniKit-1.1.0-Windows-x64.zip -Algorithm SHA256
```

## 本地构建

准备 Windows x64、Node.js 24、系统自带的 `tar.exe` 和 NSIS 3 Unicode，将 `makensis.exe` 加到 PATH。在干净的源码目录打开 PowerShell，首次构建需要联网下载依赖。脚本会校验 Electron 45.8.3 的 SHA-256。

```powershell
.\build.ps1
```

构建后可在项目根目录运行桌面测试。测试中会模拟文件对话框的选择，在临时目录中实际写入并回读文件。

```powershell
cd ui
node smoke.mjs ..\OmniKit\OmniKit.exe
node newtools.mjs win ..\OmniKit\OmniKit.exe
```

React 和 Vite 界面位于 `ui/`，Electron 主进程和隔离预加载脚本位于 `src/`，安装程序配置见 `setup.nsi`。第三方许可随发行包提供，见 `LICENSE`、`LICENSES.chromium.html` 和 `ThirdPartyNotices.txt`。

## 反馈

欢迎在 [Issues](https://github.com/CyrusFu7/OmniKit-Windows/issues) 提交问题。请说明 Windows 版本、应用版本、操作步骤和预期结果，使用虚构数据复现。请勿公开密钥、客户文件或含个人信息的截图。

由 **CyrusFu** 开发。OmniKit 为独立项目，与 OpenAI 无隶属关系。
