# 风迹绘卷 · 美术记录

使用内置 ImageGen 制作项目原画，使用 Sharp 转为 WebP。在游戏中按图集锚点裁取角色和绘制地景。没有引入其他游戏的素材、字体、音乐或联网资源。游戏中的短提示音由 Web Audio 实时合成。

| 文件 | 用途 |
| --- | --- |
| coast.webp | 标题及档案馆封面 |
| faces.webp | 绫与八位见证人的九宫格头像 |
| cast.webp | 初版形象参考，保留作俯视图集的输入素材 |
| overhead.webp | 实机俯视角色、街坊和白羽。逐帧标记鞋底或爪尖位置 |
| chart0.webp | 麦浪岬海岸和基础地景 |
| land0.webp | 麦浪岬街区近景，使用风车门、面包坊、广场马赛克和屋顶进行定位 |
| land1.webp 至 land8.webp | 按世界顺序从琉璃京到余日渡的独立地图 |
| land9.webp 至 land11.webp | 十二座外岛，每张四岛 |
| post.webp、ferry.webp | 无日退信局、蝶渡站。两张 1536×1024 的独立场景，见[支线生成记录](letters.md) |

高清地图使用内置 ImageGen 按以下旧图重绘。所有 land 文件均为 1536×1024 无损 WebP，提示词见 [高清地图记录](maps-hd.md)。

| 初稿 | 对应区域 |
| --- | --- |
| chart1.webp | 琉璃京、横帆港 |
| chart2.webp | 花眠谷、赤铜坞 |
| chart3.webp | 霜缝岭、夜笛森 |
| chart4.webp | 烬旗关、余日渡 |
| reefs.webp | 十二座外岛 |

[岛屿及行走角色的生成提示词](landscapes.md)

## 主视觉提示词

Create an original premium 16:9 wide game title screen BACKGROUND ILLUSTRATION only, no lettering anywhere. Exquisite hand placed sharp visible square pixel art at 640x360 aesthetic, masterpiece luminous 1990s Japanese anime RPG pixel landscape, rich clusters, beautifully art directed, vibrant turquoise, deep ultramarine, warm cream, vermilion, lush green. On the RIGHT third a striking large heroic female cartographer shown from behind in three-quarter profile facing left overlooking an immense coastal fantasy world from a high grassy flower strewn hill. Short windswept silver bob, tiny gold wing hairclip, billowing long bright vermilion scarf trailing to the right, navy and ivory short traveling coat with gold embroidery, brown satchel and leather boots, holding a fluttering parchment map. Her full figure about 60% image height. Tiny cream winged fox pet beside her. In middle distance a spectacular romantic hillside town with terracotta roofs and a tall white windmill by white stone aqueducts on cliffs plunging into dazzling turquoise sea, more islands and mountains receding into blue distance, huge sunlit cumulus clouds, a single majestic enormous flying indigo manta ray with gold markings sails high in the sky at center. Pink petals and seagulls on the wind. Left third is quieter low detail deep blue sky and distant blue ocean with deep shadow wildflowers foreground, providing negative space for future title. Cinematic composition, sense of wanderlust, sunlight, immense depth. Edge to edge, no text no lettering no symbols or logo, no UI or borders. Clearly PIXEL ART not painterly.

## 立绘提示词

Generate a square game asset atlas composed of EXACTLY 3 columns x 3 rows equal size square tiles filling the entire square. Nine separate distinct charming fantasy JRPG anime character head and shoulders portraits. No spacing. Each face centered within its own square area, fully contained. Crisp beautiful colorful 16-bit detailed pixel art, visible pixel clusters, beautiful expressive anime eyes and rim lighting, consistent scale, simple solid different rich colored background per square. No captions, letters, borders, lines or UI. All characters in a whimsical coastal archipelago. Top row from left: (1) heroine young woman cartographer with short silver-white bob, gold wing hairclip, teal eyes, bright red scarf and navy jacket, sky blue background. (2) jolly ginger haired young man windmill baker in green cap, cream tunic, warm green background. (3) mysterious woman long dark indigo hair gold tiara wearing white and blue royal robes, violet background. Middle row: (4) old white bearded captain in navy hat and coat, ocean background. (5) cheerful pink-haired florist with many flowers in her hair, peach background. (6) young dark skinned mechanic woman short auburn dreadlocks, brass goggles on forehead, ochre background. Bottom row: (7) white-haired elderly lady in fur hood, ice blue background. (8) slim teal haired pointed ear bard boy with feathered hat, emerald background. (9) quiet black-haired young man in crimson cloak, dark red background. Perfect equal grid of 9 faces, no overlap, no text.
