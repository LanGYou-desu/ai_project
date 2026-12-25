# 潮汐镇 · Tide Haven

<!-- archive-nav -->
[总目录](../../README.md)　[网页游戏](../README.md)　[模拟经营](https://langyousaikyo.top/?category=webgames&section=%E6%A8%A1%E6%8B%9F%E7%BB%8F%E8%90%A5#works)　[作品页](https://langyousaikyo.top/#work/tideHaven)　[在线体验](https://play.langyousaikyo.top/tideHaven/)

**本地入口**　`index.html`
<!-- /archive-nav -->

风暴过后，岛上只剩下八位居民。十八天后，最后一班渡船会来找灯塔的光。

![潮汐镇海岛与建筑](preview.jpg)

## 第一次上岛

用支持 WebGL 的浏览器打开 [index.html](index.html)。故事模式每天可施工一次，每三天有渡船靠岸。在第十八天结束前修好三级灯塔，并为至少三十人找到住处。若想先试布局，可以从菜单进入自由模式。

1. 点选菜园，再点一块风车旁的空地，确认建造。邻接风车能让菜园每天多产两份食物。
2. 在菜园旁放置海风居，让一间房多容纳一人。先算好床位，再迎接下一班渡船。
3. 留意航海日志和居民来信。第 5、10、15、18 天有风暴，普通渔港会停航。修复一级灯塔需要 12 块木料和 8 格电，别把储备全花在房子上。
4. 用撤回按钮比较两种布局。在明信片模式切换日夜、调整构图，保存岛屿照片。

浏览器在本机按模式分别记录进度。换设备、切换到另一个网站地址或清除网站数据后，原有记录可能无法读取。

## 修改与验证

[岛屿规则](js/island.js) 负责地块邻接、产出、来信与结局。[操作层](js/game.js) 将操作记入历史，撤回与读档都按历史重放。[模型](js/miniatures.js) 和 [海面](js/sea.js) 由 [场景](js/view.js) 组合。

在本目录使用 Node.js 18 或更高版本。改动模板、样式或脚本后，先重新生成单文件版。

```sh
node build.js
node test/run.js
node test/browser.js
```

规则测试覆盖三条结局路线与打包一致性。浏览器测试需安装 playwright-core 和 Edge，覆盖地块拾取、触屏、恢复来信与明信片下载。随包提供 [Three.js MIT 许可](vendor/three-LICENSE.txt)。
