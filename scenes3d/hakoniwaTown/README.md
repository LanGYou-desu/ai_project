# 箱庭小镇 · Hakoniwa Town

<!-- archive-nav -->
[总目录](../../README.md)　[三维世界](../README.md)　[城镇漫游](https://langyousaikyo.top/?category=three&section=%E5%9F%8E%E9%95%87%E6%BC%AB%E6%B8%B8#works)　[作品页](https://langyousaikyo.top/#work/hakoniwaTown)　[在线体验](https://play.langyousaikyo.top/hakoniwaTown/)

**本地入口**　`index.html`
<!-- /archive-nav -->

## 潮汐钟港

打开 [index.html](index.html) 即可游览。小镇用本地 Three.js r158 绘制，支持离线运行，需要浏览器支持 WebGL。

六座相接的圆形台地环绕港湾，沿岸建有四面钟楼、喷泉广场、摩天轮、帆船栈桥和红白灯塔。钟表跟随场景时间走动，入夜后可以从全景看烟花。

| 操作 | 功能 |
| --- | --- |
| 左键或单指拖动 | 旋转视角 |
| 滚轮或双指捏合 | 缩放 |
| 右键拖动 | 平移镜头 |
| 全景、钟楼、帆船港、灯塔 | 切换观察位置 |
| 跟随 | 跟随一名居民，再次点击可换人 |
| Esc | 关闭设置或返回全景 |
| 右上角时钟 | 暂停时间、拖动时间轴、跳到下一时段 |
| 更多设置 | 切换时间倍率、自动环游、动态元素和烟花，保存照片或切换全屏 |

暂停时间后，飞艇、居民和船只仍继续运动。可在更多设置里关闭动态元素。

### 项目结构

- `js/workshop.js` 按几何体和材质合并重复部件。
- `js/town.js` 构建台地、街屋、钟楼、灯塔及游乐设施。
- `js/terrain.js` 根据岸线和系泊位置绘制海面、浪花与船底阴影。
- `js/dynamics.js` 驱动居民、船只、飞艇、飞鸟、时钟和烟花。
- `js/main.js` 管理相机、光照、触控交互和页面生命周期。

运行 `node test/run.js` 可检查组件变换、日夜循环、触控、相机预设、动画暂停及页面恢复。测试使用本地 Three.js 和模拟渲染器，材质与最终画面还需在浏览器中检查。
