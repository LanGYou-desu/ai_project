// Site-level citations are shipped as links only. The atlas runs offline.
const publisher='https://www.takeshobo.co.jp/sp/made-in-abyss/abyss_guide/';
const artbook=['动画背景美术','https://www.cinematoday.jp/page/A0007082'];
const official=['官方纵剖面',publisher+'images/hero.jpg'];
const encyclopedia=id=>'https://anna-movies.com/madeinabyss/locations/'+id+'/';
const episode=(n,s=1)=>['动画第'+s+'季第'+n+'话','https://miabyss.com/'+(s===2?'story/':'')+'story'+String(n).padStart(2,'0')+'.html'];
guide[0].refs=[artbook,official,['奥斯百科',encyclopedia('orth')]];
guide[1].refs=[episode(4),artbook,['埋葬塔','https://zh.wikipedia.org/wiki/來自深淵用語列表'],['地点索引','https://itemaps.com/maps/made-in-abyss'],['作者访谈','https://febri.jp/topics/madeinabyss_interview5/']];
guide[2].refs=[episode(5),episode(6),artbook];
guide[3].refs=[episode(9),['船骸与地貌','https://itemaps.com/maps/made-in-abyss']];
guide[4].refs=[episode(10),artbook,['用语百科','https://zh.wikipedia.org/wiki/來自深淵用語列表']];
guide[5].refs=[['前线基地与祭坛',encyclopedia('ido-front')],['剧场版预告集','https://miabyss.com/movie/gallery.html?movie']];
guide[6].refs=[episode(2,2),episode(3,2),episode(4,2),['黄金乡','https://miabyss.com/index_2nd.html']];
guide[9].refs=[['第五营地',encyclopedia('camp-number-5')],['剧场版预告','https://miabyss.com/movie_part1/movie.html']];
guide[7].refs=[['第 66 话','https://anna-movies.com/madeinabyss/manga/chapter-066/'],['第 67 话','https://anna-movies.com/madeinabyss/manga/chapter-067/'],official,['七层百科',encyclopedia('7th-layer')]];
for(let i=1;i<=7;i++)guide[i].refs.unshift(['原作层景',publisher+'images/layer-'+i+'.jpg']);
