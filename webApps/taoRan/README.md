# 陶然制器 · Taoran Studio

<!-- archive-nav -->
[总目录](../../README.md)　[网页应用](../README.md)　[创作与工作台](https://langyousaikyo.top/?category=apps&section=%E5%88%9B%E4%BD%9C%E4%B8%8E%E5%B7%A5%E4%BD%9C%E5%8F%B0#works)　[作品页](https://langyousaikyo.top/#work/taoRan)　[在线体验](https://play.langyousaikyo.top/taoRan/)

**本地入口**　`index.html`
<!-- /archive-nav -->

在浏览器中亲手拉坯、施釉、绘纹、落款，做一件带自己印记的陶器。拖动轮廓改变器身曲线，择一色釉彩与纹饰，再转动转台细看成器。

![制器台](preview.jpg)

## 快速开始

- **直接打开**：完整保留同级 `css/`、`js/`、`vendor/` 目录后，双击 [index.html](index.html) 即可在支持 WebGL 的现代浏览器中离线运行。
- **本地静态服务（可选）**：
  ```bash
  python -m http.server 8000
  # 浏览器访问 http://127.0.0.1:8000
  ```
- **单文件打包（可选）**：使用 `node tools/bundle.js taoRan.html` 可生成独立单文件 HTML，直接双击打开即可使用。

模型计算、程序化纹饰绘制与成品导出全部在本机浏览器中完成，无后端依赖。

## 操作与功能

- **器型与拉坯塑形**：提供玉壶春、梅瓶、天球瓶、直筒与茶盏五种基础器型。在「塑形」模式下，按住器身向中心拖动收紧、向外拖动扩张；「塑形范围」控制相邻轮廓联动的幅度。切换器型会重置轮廓与高度，同时保留当前釉色、纹饰与落款。
- **器高与视角控制**：通过「器高」滑杆在 7–35 厘米间调节比例。拖动背景、按住 `Shift` 拖动或切换至「观察」模式可旋转与俯仰查看；滚轮或双指缩放，按 `Space` 切换转台自转，点击取景框图标重置视角。
- **釉色、纹饰与落款**：内置月白、粉青、霁蓝、柿红、松石与乌金六种釉色，以及远山、竹影、飞鹤、海波与素面五类纹饰；远山与竹影支持点击「换一幅」重新随机构图。落款最多支持四个汉字，留空则隐藏印章。
- **历史与藏品架**：顶栏提供撤销与重做（快捷键 `Ctrl/Cmd + Z` / `Ctrl/Cmd + Shift + Z`），最多保留 60 步历史；刷新页面仅恢复最后一次草稿。点击「收入藏品架」可保存独立快照（最多 36 件），点击缩略图可继续编辑，移除需在 3 秒内点击两次。

| 操作 / 快捷键 | 功能 |
| --- | --- |
| 拖动器身（塑形模式） | 向内收紧或向外扩张轮廓 |
| 拖动背景 / `Shift` + 拖动 | 旋转与俯看器物 |
| 滚轮 / 双指捏合 | 缩放视角 |
| `Space` | 开关转台自转 |
| `Ctrl/Cmd + Z` | 撤销（最多 60 步） |
| `Ctrl/Cmd + Shift + Z` | 重做 |

> 草稿与藏品保存在当前浏览器的 `localStorage` 中；移动文件位置、更换浏览器或清理站点数据可能导致记录丢失，重要作品建议导出 JSON 备份。

![飞鹤梅瓶](crane.jpg)

## 导出格式

| 格式 | 内容说明 |
| --- | --- |
| **PNG** | `2400 × 3000` 高清作品照，按当前视角重新构图，保留转台并隐藏界面控件 |
| **GLB** | 带材质与内嵌贴图的 3D 陶器网格（含内壁、圈足与圆口，单位为米），可直接导入 Blender 查看；浏览器环境反光与转台不写入模型 |
| **JSON** | 完整工程文件，记录器型、109 个半径采样、器高、纹饰种子、釉色与落款；可通过「藏品架 → 导入工程」恢复 |

本工具采用旋转对称造型，拖动时整圈半径同步变化；界面尺寸仅表示几何比例，未模拟泥料体积、干燥收缩或窑烧变形。导出的 GLB 适用于可视化展示，若用于实际制作需自行核验壁厚与工艺。

![粉青竹影](bamboo.jpg)

## 目录结构

```text
taoRan/
├── index.html           页面结构与制器台入口
├── css/
│   └── studio.css       界面布局、控件与响应样式
├── js/
│   ├── clay.js          轮廓插值、局部变形、旋转曲面网格、历史记录与工程校验
│   ├── porcelain.js     Canvas 程序化釉面纹饰与落款绘制
│   ├── stage.js         Three.js 场景、自定义着色器、转台、接触阴影与环境反光
│   ├── studio.js        键鼠与触屏交互、藏品架及文件读写
│   └── glb.js           GLB 打包（材质、UV、法线与内嵌贴图）
├── vendor/
│   ├── three.min.js     Three.js r160
│   └── three-LICENSE.txt
├── tools/
│   └── bundle.js        独立单文件 HTML 打包脚本
├── test/
│   ├── run.js           Node 单元测试（19 项）
│   └── browser.js       Playwright 端到端浏览器测试
└── preview.jpg / crane.jpg / bamboo.jpg / gallery.jpg
```

相同的工程参数可复现一致的纹饰构图，但系统字体差异可能轻微影响印章字形。`vendor/` 中的 Three.js r160 遵循 [MIT 许可](vendor/three-LICENSE.txt)。

## 测试与构建

需要 Node.js 18 或更高版本：

```bash
# 本目录运行 19 项单元测试
node test/run.js

# 仓库根目录运行测试
npm test -- taoRan

# 生成独立单文件 HTML（若目标文件已存在则中止）
node tools/bundle.js taoRan.html
```

可选的浏览器端到端测试需要环境提供 `playwright-core` 与本机 Edge，覆盖断网加载、塑形、撤销、选择器、收藏、工程读写、导出与四种视口：

```bash
# 验证目录版
node test/browser.js

# 验证单文件版
node test/browser.js taoRan.html
```

![藏品架示例，初次打开时为空](gallery.jpg)

## 设计参考

在线制陶与直接拉动轮廓的交互灵感源自 [Google Arts & Culture 的 3D Pottery](https://experiments.withgoogle.com/3d-pottery) 与 [Keramos](https://github.com/tol-is/keramos)。器型数据、程序化纹饰、交互逻辑与着色器渲染均独立实现。
