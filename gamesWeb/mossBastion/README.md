# 苔堡守卫 · Moss Bastion

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[模拟经营](https://langyousaikyo.top/?category=webgames&section=%E6%A8%A1%E6%8B%9F%E7%BB%8F%E8%90%A5#works)　[作品页](https://langyousaikyo.top/#work/mossBastion)　[在线体验](https://play.langyousaikyo.top/mossBastion/)

**本地入口**　`index.html`
<!-- /archive-nav -->

风车转了一整夜。清晨，守林人带回一枚印着王室纹章的黑色种子。第一群苔团从石门涌出时，城墙上只剩一座哨箭塔。

![琥珀峡谷的余烬门，弧光塔和霜晶塔在弯道拦截荆棘王](preview.jpg)

## 开始守城

双击 [index.html](index.html)，在支持 WebGL 的 Edge 或 Chrome 中离线运行。所有运行资源均已内嵌，无需服务器。手机竖屏时，城堡在上方，敌人从下方进攻。

1. 点圆形地基的加号建塔。第一关有 155 金币，可以先在中央弯道建一座弧光塔，用剩下的 50 金币升级已有的哨箭塔。
2. 点击右下角迎战。战斗期间仍能建塔、升级、拆除和施法。点击右上角的书查看敌军构成与本关建议。
3. 点击已建的塔查看射程。每座塔可升至三级，目标可在最前、强敌、最快之间切换。拆除返还累计投入的 72%，向下取整。
4. 每击倒一名敌人都会获得金币。两波之间额外获得 30 金币，两个法术的冷却各缩短 5 秒。等待布防时冷却停止。

| 控制 | 作用 |
| --- | --- |
| 空格 | 启动下一波，战斗时暂停或继续 |
| 1 或陨火按钮 | 再点敌群，灼烧选定区域。冷却 17 秒，落空不消耗 |
| 2 或冰封按钮 | 冻结全场敌人 3.35 秒，首领冻结 1.65 秒。冷却 24 秒 |
| Esc | 取消瞄准、关闭面板或暂停 |
| 左下角地图 | 查看星级，重玩已解锁的关卡 |
| 右上角倍速与暂停 | 切换 1 至 3 倍速度，在暂停菜单重开或关闭音效 |

## 防线与敌军

哨箭塔擅长处理疾行的赤尾。熔火炮适合堵住拥挤的路口。霜晶塔能让目标及周围敌军减速，配合弧光塔的连锁闪电能穿透岩甲卫的护甲。花冠灵会治疗同伴，暮影能抵抗大部分减速。留意头戴红冠的荆棘王，每次突破都会损失 6 点城防。

| 章节 | 关卡 | 每关波次 |
| --- | --- | --- |
| 青苔林地 | 风车哨口、蕨叶小径、长桥堡 | 4 |
| 琥珀峡谷 | 落叶渡、赤枫回廊、余烬门 | 5 |
| 霜白山口 | 雪松前线、封冻河谷、黎明之约 | 6 |

三条路线在各章轮换，塔位跟随路线变化。每章末关有首领。守住 12 点城防得三星，剩余 6 至 11 点得两星，剩余 1 至 5 点得一星。通关后开放无尽守望，每三波有首领，第九波起每波末尾还会追加一名首领。

浏览器在本机保存最近选择的关卡、历史最佳星级、无尽最高完整波次与静音设置。刷新会从所选关卡开头重新布防。更换浏览器或移动本地文件可能会切换存档位置。

## 构建和验证

在仓库根目录运行以下命令。修改 [界面](shell.html)、样式或脚本后重新构建入口。

```sh
node gamesWeb/mossBastion/build.js
npm test -- mossBastion
```

单独解压后也可在项目目录运行 `node build.js` 和 `node test/run.js`。25 项测试涵盖离线入口、塔与法术、胜负和存档，包含全部九关的三星布防模拟。

浏览器测试需要本地 Edge 与 playwright-core。可复用网站开发依赖，在仓库根目录运行以下 PowerShell 命令。

```powershell
$env:NODE_PATH = (Resolve-Path website/node_modules).Path
node gamesWeb/mossBastion/test/browser.js
```

战斗规则位于 [rules.js](js/rules.js)，微缩模型、地形与画面分别位于 [models.js](js/models.js)、[forest.js](js/forest.js) 和 [view.js](js/view.js)。[main.js](js/main.js) 负责交互、存档和 Web Audio 合成音效。复用仓库内 cloudRail 的几何合并工具、后处理和单文件打包方式。内嵌的 Three.js 遵循 [MIT 许可](vendor/three-LICENSE.txt)。
