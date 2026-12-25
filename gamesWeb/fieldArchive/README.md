# 绝境档案 · 鳌太线 / 潜渊

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[户外探索](https://langyousaikyo.top/?category=webgames&section=%E6%88%B7%E5%A4%96%E6%8E%A2%E7%B4%A2#works)　[作品页](https://langyousaikyo.top/#work/fieldArchive)　[在线体验](https://play.langyousaikyo.top/fieldArchive/)

**本地入口**　`fieldArchive.html`
<!-- /archive-nav -->

双击 [fieldArchive.html](./fieldArchive.html) 进入合并版。完整离线内容都在这个文件里，支持 WebGL 的 Edge 和 Chrome 可直接打开。选择篇章后进入对应的主界面，通过右上角“选篇”返回。单独的项目入口保留供开发和独立试玩。

## 操作

进入第一人称后直接移动鼠标环顾。L 释放或恢复指针，Esc 解除浏览器锁定或打开暂停菜单。浏览器限制自动锁定时，移动指针仍可以环视，单击画面可重新请求锁定。手机使用单指滑动和触控按钮。

- [鳌太线](../aoTaiTrail/README.md) 提供六章搜救、自由探索、11 处观察点和 360° 拍摄。
- [潜渊](../caveEcho/README.md) 提供七处洞穴的自由探索、55 个测站、七篇调查手记和五卷剧情。W 朝视线游，M 选测站，G 望向下一转折，T 返航。

两篇按 J 查看随身装备。山上可查前方高程剖面、风力和目标方位。水下按 X 扫描，再按 J 看声呐回波，按 B 切换备灯。按 M 能查看最近一段实际行走或游动轨迹。

## 湖底回声

合并版的“鳌太线 → 自由探索 → 林地与湖畔观景点”可直达大爷海或二爷海。走进水面后按 F 对准湖心，按住 W 游至提示出现。按住 C 或屏幕上的“下潜”约 4 秒，松开会回浮。触底后会直接进入一场新的潜水调查。七处洞穴等概率选择，原有三处进入剧情调查，另四处进入自由探索。选中鹰巢后再随机取一卷剧情。暂停或返航结算时可返回原湖。

彩蛋使用单独的洞潜存档。湖底过渡是虚构的游戏设计，湖水网格只为画面服务，不表示实际湖深或湖泊与洞穴之间存在通道。游戏内容不适用于实地行动。

## 开发

在仓库根目录运行 `node gamesWeb/fieldArchive/build.js` 同时重建各篇与合并版。选篇背景为两个游戏引擎渲染的截图。合并版内嵌两份文档，一次只运行一个 WebGL 场景。以静态服务器打开 index.html 可加载两个同级源码目录。

运行 `node gamesWeb/fieldArchive/test.mjs` 可在 Edge 离线环境验证选篇、免拖动、两处湖心下潜、随机洞潜和回到湖边。该测试使用 website 项目的 playwright-core。
