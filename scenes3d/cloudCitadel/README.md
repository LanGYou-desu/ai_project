# 云山巨城 · Cloud Citadel

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[体素沙盘](https://langyousaikyo.top/?category=three&section=%E4%BD%93%E7%B4%A0%E6%B2%99%E7%9B%98#works)　[作品页](https://langyousaikyo.top/#work/cloudCitadel)　[在线体验](https://play.langyousaikyo.top/cloudCitadel/)

**本地入口**　`index.html`
<!-- /archive-nav -->

夕照落在西峰七重塔上，南门的摊贩还在收拾货物。沿着桥头红灯往上走，越过瀑布和九十二级石阶，抬头就能看见五重碧瓦的凌霄殿。

![夕照下的云山巨城](preview.jpg)

## 登城

双击 [index.html](index.html) 即可离线游览，单独复制这一个文件也能运行。推荐开启硬件加速的新版 Edge 或 Chrome，使用 WebGL 2。场景体量较大，低内存设备可能出现卡顿。

点「自动巡游」会依次经过云山全境、南门灯市、飞瀑虹桥、白玉天阶、七重风塔和凌霄金殿。点左下角景名可以阅读六景图。手动拖动镜头随时接管视角。

| 操作 | 鼠标或触屏 | 键盘 |
| --- | --- | --- |
| 环顾 | 拖动或单指滑动 | |
| 推拉与平移 | 滚轮缩放、右键拖动，双指捏合或平移 | W A S D 平移，Q 下降，E 上升，Shift 加速 |
| 当前景点归位 | 右下角准星 | R |
| 选择景点 | 底部菱形或左右箭头 | 1–6 或左右方向键 |
| 自动巡游 | 自动巡游或暂停巡游 | 空格 |
| 切换夕照、月夜、晴岚 | 时辰按钮 | T |
| 收起或展开云雾 | 云朵按钮 | M |
| 隐藏或恢复界面 | 右下角收起，右上角恢复 | H |
| 导出无界面 PNG | 相机按钮 | P |

相机允许穿过建筑，适合自由选取街巷或屋顶的角度。若镜头进入石壁，按 R 归位。场景以建筑外观和环境漫游为主，没有室内关卡、角色碰撞或声音。照片按当前渲染分辨率下载到本机。

![月夜与浮灯](moon.jpg)

## 城市与渲染

固定种子生成的主体包括 143 栋民居、14 座殿阁与门楼、13 座塔、9 座桥、4 道瀑布和 560 棵树。它们共占据 27,391,939 个体素。建筑使用阶梯屋面、挑檐、朱柱和金色脊饰。三艘飞舟、鸟群、夜间浮灯与流云为独立动态对象。

- [voxel.js](js/voxel.js) 负责体素写入和表面提取。先剔除相邻实心块的内面，再按分区贪心合并同材质表面。主城最终有 285,130 个四边形。
- [citadel.js](js/citadel.js) 生成台地、山崖、建筑、树木、灯市与桥梁。
- [paint.js](js/paint.js) 绘制远山、天空、阴影、雾层、环境光遮蔽和夜景辉光。[life.js](js/life.js) 控制城中的动态物体。
- [tour.js](js/tour.js)、[ui.js](js/ui.js) 和 [view.js](js/view.js) 负责镜头、操作与渲染循环。

## 构建、检查与模型导出

开发时打开 [shell.html](shell.html) 查看分文件版本。在项目目录用 Node.js 18 或更新版本运行以下命令，生成独立 HTML、执行 23 项测试及导出静态模型。

```sh
node build.js
node test/run.js
node exportModel.js cloudCitadel.glb
```

模型导出器只写新文件，已有同名文件时可改用其他输出路径。GLB 保存 86 个分区的可见表面与顶点颜色，可在 Blender 等支持 glTF 的软件中打开。静态网格包含山体、楼宇、桥梁、植被和水体外形。程序化远山与天空、飞舟、流云、动态灯光及其余动画保留在网页里。若要修改体素布局，编辑生成代码后重新构建即可。

根目录运行 `npm test -- cloudCitadel` 也可验证。另有 Edge 离线浏览器测试，覆盖键鼠交互、六景、天色、雾层、快照、巡游和模拟手机竖屏。复用仓库网站已安装的 Playwright 依赖时，在仓库根目录运行以下 PowerShell 命令。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node scenes3d/cloudCitadel/test/browser.js
```

## 参考与许可

设计时参考了 [Voxel City](https://github.com/idearoller/voxel-city) 的分区思路和 [Afterglow City](https://github.com/J-o-h-n-M/afterglow-city) 的程序化城市表现。山城布局、建筑、飞舟和场景效果由本项目代码生成。采用仓库内已有的单文件构建方式和本地 Three.js，[MIT 许可](vendor/three-LICENSE.txt) 随发行文件保留。
