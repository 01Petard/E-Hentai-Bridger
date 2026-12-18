<div align="center">
  <img src="src/assets/icon.svg" width="80" height="80" alt="E-Hentai Bridger 标志">
  <h1>E-Hentai Bridger</h1>
  <p><strong>让 E 站浏览更顺手。</strong></p>
  <p>面向 Chrome / Edge 的轻量扩展，增强 E-Hentai / ExHentai 的日常浏览体验。</p>
  <p>
    <a href="#安装与更新">安装</a> ·
    <a href="#开始使用">使用</a> ·
    <a href="#目录结构">目录结构</a> ·
    <a href="#开发与验证">开发</a>
  </p>
  <p>
    <a href="https://github.com/01Petard/E-Hentai-Bridger">GitHub</a> ·
    <a href="https://github.com/01Petard/E-Hentai-Fetcher">关联项目</a>
  </p>
</div>

## 项目定位

E-Hentai Bridger 围绕 E-Hentai / ExHentai 的实际使用场景，为源站页面提供轻量的体验增强与快捷操作，减少浏览中的重复步骤，让常用操作更顺手。

目前提供 Extended 查询结果浏览增强和 Gallery Lens 双向跳转，两项功能独立工作。

## 当前功能

### Extended 结果浏览增强

- 根据 `table.itg.glte` 及结果行结构识别页面，适用于搜索、标签、上传者及其他路径，首页存在相同结果结构时也会生效。
- 每次打开页面都从紧凑封面网格开始，标题位于封面上方，分类、评分、时间和页数排列在下方；网格不显示标签和上传者。
- 列表按分类、时间评分、标题标签、上传者页数分列，不直接显示封面。鼠标悬浮标题或用键盘聚焦标题链接可预览封面；移开、按 Escape、滚动或切换布局时关闭预览。
- 保留原站搜索筛选、统计、分页、收藏、评分、上传者链接与种子弹窗。勾选「显示原内容」立即恢复原站结果布局。
- 增强开关保存在扩展本地存储，E-Hentai / ExHentai 共用；当前页重新开启会恢复本页选择的布局，刷新或打开其他页面则从网格开始。

控件优先放在搜索区右侧、原站显示模式下拉框上方，不占用结果区域的独立整行；右侧空间不足时，收为分页上方的紧凑一行。

仅增强 Extended 结果，不自动切换源站显示模式；无结果或无法识别的结构保持原样。扩展在完整页面加载时初始化。

### Gallery Lens 快捷入口

- 在 E-Hentai / ExHentai 页面右侧显示项目图标快捷按钮。
- 按源站页面打开 Gallery Lens 的画廊详情、单图或搜索结果。
- 完整保留当前源站 URL，包括搜索条件与分页参数。
- 在新标签页打开目标，保留当前页面；支持 Tab、Enter 与空格操作。

当前版本 **1.2.0**。快捷入口的目标实例为 [Gallery Lens](https://e-gallery.bugstack.top/)。

![image-20261021185056150](https://cdn.jsdelivr.net/gh/01Petard/imageURL@main/img/202610211850351.png)

![Snipaste_2026-10-21_18-50-24](https://cdn.jsdelivr.net/gh/01Petard/imageURL@main/img/202610211851421.png)

## 安装与更新

### 直接安装发布包

1. 获取 `release/e-hentai-bridger-<最新版>.zip`，解压到一个长期保留的目录。
2. 打开 `chrome://extensions/` 或 `edge://extensions/`，开启「开发者模式」。
3. 选择「加载已解压的扩展」，加载**解压后直接包含 `manifest.json` 的目录**。
4. 刷新已打开的 E-Hentai / ExHentai 页面。

使用发布包不需要 Node.js 或 pnpm；浏览器不能通过此安装方式直接加载 ZIP。

### 从源码安装

准备 **Node.js 24+、pnpm 10.34.6**，在项目目录执行：

```sh
pnpm install --frozen-lockfile
pnpm run verify
```

随后按上面的浏览器步骤加载本项目的 **`dist/`**。项目根目录、`src/` 和 `public/` 用于开发，均不是完整安装目录。

更新源码后重新构建，再在扩展管理页点击 E-Hentai Bridger 的「重新加载」，最后刷新源站页面。此前从项目根目录安装的版本，请移除旧条目并改为加载 `dist/`。

详细步骤及常见问题见[安装与更新引导](docs/INSTALL.md)。

## 开始使用

扩展在两个源站和 Gallery Lens（线上及本地开发端口 8765）的顶层页面提供快捷入口。在 Gallery Lens 搜索页和画廊页点击按钮可返回源站。按钮尺寸为 36×36px，贴靠右边缘。按住按钮上下拖动可调整高度，同一浏览器配置下所有站点共用一个相对高度。松手后，已打开的标签页同步更新。默认半透明，悬停或通过键盘聚焦时恢复不透明，悬停提示保留完整用途说明。

| 源站页面 | 按钮行为 |
| --- | --- |
| 两个源站的纯首页 | 直接打开 `https://e-gallery.bugstack.top/` |
| 画廊详情 | 打开 `https://e-gallery.bugstack.top/gallery?url=...` |
| 单张图片 | 打开 `https://e-gallery.bugstack.top/image?url=...` |
| 搜索、标签或上传者结果页 | 打开 `https://e-gallery.bugstack.top/?url=...` |
| 其他页面 | 打开 Gallery Lens 首页 |

带搜索参数的首页可以跳转。完整源站 URL 通过 `encodeURIComponent` 编码一次，不切换 E-Hentai / ExHentai 域名。

点击快捷入口时，Gallery Lens 会收到支持页面的源站网址，其中可包含搜索词、分页和画廊标识。详见[隐私政策](PRIVACY.md)。结果增强读取当前页已有的结果节点。扩展不读取或传递 Cookie、账号信息，不包含后台服务或浏览器工具栏面板。`storage` 权限用于保存增强开关和按钮位置，不保存搜索记录或画廊数据。

使用已支持智能跳转的 Gallery Lens 版本，搜索框会恢复原关键词，结果会按源站的筛选和分页条件重新查询。详情和单图按传入的域名打开。

## 目录结构

```text
E-hentai Bridger/
├── src/
│   ├── content/index.js       # 地址判断、按钮、跳转
│   ├── content/results.js     # Extended 识别、布局与偏好
│   ├── content/results.css    # 限定在增强结果和控件内的样式
│   └── assets/icon.svg        # E 字形与链环扩展图标
├── public/manifest.json       # 扩展名称、版本与站点匹配配置
├── scripts/
│   ├── build.mjs              # 清理构建、监听源码变更
│   ├── validate-release.mjs   # 检查安装目录、版本和运行文件
│   └── package-release.mjs    # 生成带版本号的 ZIP
├── tests/
│   ├── bridger.test.cjs       # 跳转规则与站点限制
│   ├── release.test.mjs       # 构建、发布校验和 ZIP 内容
│   ├── browser.mjs            # 加载 dist 的浏览器验收
│   └── results-browser.mjs    # 使用三个 HTML 示例验证结果增强
├── docs/
│   ├── INSTALL.md             # 安装、更新、卸载与排错
│   ├── DEVELOPMENT.md         # 环境、命令与开发流程
│   └── verification.md        # 验证结果与边界
├── dist/                      # 构建生成；浏览器加载此目录
│   ├── manifest.json
│   ├── content.js
│   ├── results.js
│   ├── results.css
│   └── icons/                # 构建生成的 16 / 32 / 48 / 128px PNG
├── release/                  # 打包生成；ZIP 内直接包含运行文件
│   └── e-hentai-bridger-1.2.0.zip
├── output/playwright/        # 浏览器验证结果与截图
├── .nvmrc                    # Node.js 24
├── package.json
└── pnpm-lock.yaml
```

`dist/`、`release/`、`output/` 和 `node_modules/` 均为生成目录，不进入版本管理。ZIP 仅打包 `dist/` 的运行文件。

## 开发与验证

```sh
pnpm run dev           # 首次构建，并监听源码与 Manifest 变更
pnpm run lint          # 内容脚本语法检查
pnpm test              # Node 内置测试
pnpm run build         # 生成干净的 dist/
pnpm run verify        # 语法、测试、构建和发布目录检查
pnpm run package       # 完整验证后生成 release/*.zip
```

开发时在浏览器加载 `dist/`，保存文件后等待终端显示 `Built dist/`，再重新加载扩展并刷新源站。`dev` 是文件监听构建，不启动网页预览服务器，也不会自动刷新浏览器。

真实浏览器测试使用独立临时配置，加载实际 `dist/`，在匹配域名下返回受控 HTML：

```sh
pnpm exec playwright install chromium
pnpm run test:browser
```

完整环境准备、Edge 验证及版本更新流程见[开发引导](docs/DEVELOPMENT.md)。验证范围见[验证记录](docs/verification.md)。
