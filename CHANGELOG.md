## OmniKit 1.1.0 · Windows x64

41 个本地工具，无需账号。下载下方任意一种 Windows 发行包即可使用。

| 文件 | 适用场景 |
|---|---|
| `OmniKit-Setup-1.1.0-x64.exe` | 为当前用户安装，创建桌面和开始菜单快捷方式 |
| `OmniKit-1.1.0-Windows-x64.zip` | 解压全部内容后运行 OmniKit.exe，保留同目录文件 |
| `SHA256SUMS.txt` | 两个发行包的 SHA-256 校验值 |

### 本次新增

- **Codex 交接包**支持把任务、验收条件、源码和日志摘要整理成 HANDOFF.md。
- **提示词模板库**提供 5 个常用场景，支持自定义变量和 JSON 导入导出。
- 导入 JUnit XML、Jest JSON，生成复测清单。拆分 Git 冲突，从提交历史整理更新日志。
- 对比 JSON 结构，或从样本推导 JSON Schema。

### 使用前请注意

支持 Windows 10/11 x64。应用使用本地规则整理材料，无需 API 密钥。交接前请检查敏感信息。升级前请先保存工作并退出旧版。

当前构建未做 Windows 代码签名。已在 Linux Electron 环境检查界面和文件写入，尚未在 Windows 真机验证安装、启动和卸载。请核对下载来源与文件校验值，保留系统安全防护。
