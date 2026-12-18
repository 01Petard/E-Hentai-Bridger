# E-Hentai Bridger 1.2.0 商店资料

## 单一用途

帮助用户在 E-Hentai、ExHentai 与 Gallery Lens 之间连续浏览同一组画廊。扩展在当前 Extended 结果页提供网格、列表和封面预览，用户点击悬浮按钮即可在新标签页打开对应页面。

## 隐私与权限

- `storage` 仅保存增强开关和按钮相对高度。
- 源站内容脚本读取当前页面的结果和网址。用户主动跳转时，Gallery Lens 接收对应的源站网址。
- Gallery Lens 线上及本地开发实例的内容脚本读取搜索请求地址或画廊链接，供用户返回源站。
- [公开隐私政策](https://github.com/01Petard/E-Hentai-Bridger/blob/main/PRIVACY.md)
- [支持页面](https://github.com/01Petard/E-Hentai-Bridger/issues)

## 审核测试步骤

1. 扩展本身无需注册。打开 https://e-hentai.org/ 并完成网站自身要求的访问步骤。受限站点仍需用户具备相应访问权限。
2. 在有结果的页面选择 Extended 模式，切换网格和列表。悬停列表标题预览封面，按 Esc 关闭。勾选“显示原内容”恢复原布局。
3. 上下拖动右侧按钮，松开后其他已打开的支持页面应同步高度。单击按钮在新标签页打开 Gallery Lens。
4. 在 Gallery Lens 搜索页或画廊页点击右侧按钮，确认对应源站在新标签页打开。无需提供个人 Cookie 即可验证跳转。

## 商店截图

使用示例数据展示[网格](store/grid.png)和[列表](store/list.png)，尺寸均为 1280 × 800。
