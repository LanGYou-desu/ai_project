# 奈落图志 · 逐景考证

含第六、七层的漫画信息。地点名采用中文常见译法或景观描述，部分名称是为切换视角而取的短标题。表中的深度是模型区域原点，相机可能位于原点上方或下方。

## 依据与尺度

[竹书房《アビスガイド》](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/)给出洞口直径约 1,000 米、层界、地貌和上升负荷。[出版社纵剖面图](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/hero.jpg)用于判断大断层收窄、四层展开、海与下方环状结构的相对关系。另可查阅[动画官网地图商品页](https://miabyss.com/goods/goods030.html)。纵剖面是示意，未提供沿程半径。模型用 js/abyss.js 的 widthSurvey 插值，并为崖面添加局部起伏。

地表至第七层起点依次为 0、1,350、2,600、7,000、12,000、13,000、15,500 米。第五营地属于六层下部。所有层内分界、相机坐标、远近关系和推演区域的深度只用于展示。原作未给出深渊底部深度。

官方动画分集页的剧照和[《図説メイドインアビス 探窟記録》背景美术选登](https://www.cinematoday.jp/page/A0007082)用于校对轮廓、光色、植被和建筑。出版社层景图用于核对漫画中的形态。百科、读者整理的章节索引、地图只作补充。展示用的三维模型、材质和视角均在项目中单独制作。外部剧照、漫画页和视频没有嵌入项目。

## 地标与画面

| 区域原点（米） | 视角 | 可核对的画面或设定 | 模型补充与取舍 |
| --- | --- | --- | --- |
| 地表 0 | 环城远眺、公会露台、崖顶街巷、风中邮路 | [背景美术选登](https://www.cinematoday.jp/page/A0007082)中的奥斯全景、街景与公会露台，[动画一期 01](https://miabyss.com/story01.html)、[奥斯条目](https://anna-movies.com/madeinabyss/locations/orth/) | 环形坡城、红瓦、石栏和洞口雾海。屋顶排列、吊架和气球航线为程序布置。 |
| 一层 300 | 埋葬塔 | [用语列表](https://zh.wikipedia.org/wiki/來自深淵用語列表)中的浅层祈祷骸骨和埋葬塔，[一层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-1.jpg)中的植被 | 用残缺石塔、拱门、石座和骸骨表现。石塔外形、龛位和数量是补绘。 |
| 一层 540 | 瀑布吊笼、水车崖、横越吊桥 | [作者访谈](https://febri.jp/topics/madeinabyss_interview5/)介绍水力装置，[一期 04](https://miabyss.com/story04.html)和[背景美术](https://www.cinematoday.jp/page/A0007082)供浅层林崖参考 | 以同一片林崖串联水轮、吊索和木桥。水轮结构与吊桥走向为设计。 |
| 一层 1,280 | 御风风车 | [地点地图索引](https://itemaps.com/maps/made-in-abyss)收录一层风车地标 | 风车群位置、叶片和花草布局为推演。 |
| 二层 1,720 | 巨叶密林、树冠之间 | [一期 05](https://miabyss.com/story05.html)、[二层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-2.jpg)和[官方层级说明](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/) | 以直立树干、宽大叶片、蕨类和偏绿的透光雾表现密林。树冠层次与叶脉由程序生成。 |
| 二层 2,546 | 逆之森、监视基地、天上瀑布 | [一期 06](https://miabyss.com/story06.html)、[监视基地美术](https://www.cinematoday.jp/page/A0007082)、[用语列表](https://zh.wikipedia.org/wiki/來自深淵用語列表) | 近层底才出现倒生巨木、吊桥和逆流瀑布。以暮色和暖窗区分上部，木屋各层内部未展开。 |
| 三层 4,280 | 断层深处、被囚禁的船 | [一期 09](https://miabyss.com/story09.html)、[三层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-3.jpg)、[地图中的 Imprisoned Pirate Ship](https://itemaps.com/maps/made-in-abyss) | 船嵌于陡壁，周围是开放竖井。索具、残帆、船板及飞行生物轨迹为设计。 |
| 三层 5,310 | 弱者之道 | [官方指南](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/)说明绝壁有横穴路线，[一期 09](https://miabyss.com/story09.html) | 独立的岩洞内景。洞径、石笋、菌类与光源为补绘。 |
| 四层 7,570 | 水盆群、杯沿飞瀑 | [一期 10](https://miabyss.com/story10.html)、[四层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-4.jpg)及[背景美术](https://www.cinematoday.jp/page/A0007082) | 带肋的厚杯壁、起伏杯缘、积水、溢流与水汽。水盆数量和直径是估算。 |
| 四层 8,660 | 隐居处 | [背景美术中的隐居处](https://www.cinematoday.jp/page/A0007082)、[一期 13](https://miabyss.com/story13.html) | 苔藓球屋、圆窗和木梯位于林中。用独立绿荫场景表达偏离中轴的环境。 |
| 四层 9,720 | 不屈之花园 | [花海背景美术](https://www.cinematoday.jp/page/A0007082)、[用语列表](https://zh.wikipedia.org/wiki/來自深淵用語列表) | 取约 9,000 至 10,000 米区间中的一点。白花沿斜坡铺开，保留远处水盆。 |
| 五层 12,084 | 冰封海面、海中大瀑布 | [五层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-5.jpg)、[雪地背景美术](https://www.cinematoday.jp/page/A0007082)、[官方指南](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/) | 悬空湖面、冰缘和瀑流。中央开口、冰体分布和瀑流宽度为展示需要而估算。 |
| 五层 12,830 | 前线基地、绝界祭坛 | [前线基地场景资料](https://anna-movies.com/madeinabyss/locations/ido-front/)、[剧场版影像页](https://miabyss.com/movie/gallery.html?movie) | 参考圆盘轮廓、紫色悬浮体、竖向光束、球形祭坛与青色舷窗。建筑单元及光效为补绘。 |
| 六层 13,820 至 13,824 | 黄金乡、村口、高架回廊、生骸村市集 | [二期 02](https://miabyss.com/story/story02.html)、[二期 03](https://miabyss.com/story/story03.html)、[二期 04](https://miabyss.com/story/story04.html)、[六层原画](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-6.jpg) | 选择村庄仍在的时期。金色生长状建筑、拱廊和村内商铺分景制作，摊位、货物与室内光线是补绘。 |
| 六层下部 15,200 | 层界断崖、营火旁、通往七层 | [第五营地条目及画面](https://anna-movies.com/madeinabyss/locations/camp-number-5/)、[漫画卷目](https://miabyss.com/comics.html)、[地点索引](https://itemaps.com/maps/made-in-abyss) | 以距离七层入口约 300 米推算。峭壁、窄道、营地和下方亮口构成一组地点。帐篷、器具和岩道细节为补绘。 |
| 七层 15,518 | 层界之眼 | [竹书房七层图](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/layer-7.jpg)、[第 66 话资料](https://anna-movies.com/madeinabyss/manga/chapter-066/) | 沿倾斜亮口生成连续褶皱和卷纹。明暗依照黑白画面，配色为推演。 |
| 七层 15,620 | 雨中岩台、岩脊上的水珠 | [第 67 话资料](https://anna-movies.com/madeinabyss/manga/chapter-067/)、[七层地形条目](https://anna-movies.com/madeinabyss/locations/7th-layer/) | 上段保留雨、岩台、卷曲岩脊与细茎球状物。材质、大小、色彩及对球状物的解释均有推演。 |
| 七层深处 17,830 | 深处 · 旋涡、环带、岩壁 | [官方剖面](https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/images/hero.jpg)中可见交错环形轮廓。[七层资料](https://anna-movies.com/madeinabyss/locations/7th-layer/)供比对 | **艺术推演**。中轴在 16,500 米起过渡到螺旋纹理。环的数量、材质、位置、内部结构均未获证实，不能据此判断「枢机之环」的确切位置。 |

## 动画片段入口

以下链接来自官方页面的嵌入播放器。这里只核对了链接与对应作品，没有逐帧检查完整视频，故不列时间码，也不以预告证明某一具体场景或七层深处的配色。

* [剧场版影像库](https://miabyss.com/movie/gallery.html?movie)收录[前后篇总集篇 PV](https://www.youtube.com/watch?v=t_X8zqhIiJ0)和[《深魂的黎明》正式预告](https://www.youtube.com/watch?v=NNwD_Hx1GHY)。
* [《烈日的黄金乡》官网](https://miabyss.com/index_2nd.html)提供[宣传片一](https://www.youtube.com/watch?v=pJqoeoN6dg4)和[宣传片二](https://www.youtube.com/watch?v=lsDt6xQQxYY)。
* [剧场系列第一部《目覚める神秘》影像页](https://miabyss.com/movie_part1/movie.html)提供[正式预告](https://www.youtube.com/watch?v=Sy7cLG6XHRY)、[特报第二弹](https://www.youtube.com/watch?v=mG5jWSe7bU4)和[特报](https://www.youtube.com/watch?v=69XDNX-mfwU)。
