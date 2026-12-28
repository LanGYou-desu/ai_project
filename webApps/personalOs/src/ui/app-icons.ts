// 18 × 18 像素画。按色合并路径，同一份图形用于菜单、窗口和启动器。
const palette: Record<string, string> = {
  '#': '#292636', w: '#fffbee', i: '#f4e4c3', d: '#ba947c', b: '#79576a',
  y: '#ffcc51', o: '#e78b37', l: '#fff795', r: '#f86162', p: '#ffa2aa',
  m: '#b73b63', t: '#78efc3', g: '#32ad98', a: '#317085', s: '#99e0fc',
  u: '#55a5e4', v: '#4963a2', k: '#3b4259', h: '#a9aace', j: '#737699',
}

function sprite(rows: string) {
  const colors = new Map<string, string>()
  rows.trim().split('\n').forEach((row, y) => {
    Array.from(row.trim()).forEach((key, x) => {
      if (key === '.') return
      const color = palette[key]
      if (!color || x >= 18 || y >= 18) throw new Error('应用图标像素无效')
      colors.set(color, (colors.get(color) ?? '') + `M${x} ${y}h1v1h-1z`)
    })
  })
  return Array.from(colors, ([fill, d]) => ({ fill, d }))
}

export const APP_ICONS: Record<string, ReturnType<typeof sprite>> = {
  about: sprite(`
  ..................
  ...############...
  ..#wwwwwwwwwwww#..
  ..#wi########id#..
  ..#w#aggggggg#d#..
  ..#w#gttttttt#d#..
  ..#w#gt#ttt#t#d#..
  ..#w#gt#ttt#t#d#..
  ..#w#gtt###tt#d#..
  ..#wi########id#..
  ..#wiiiiiiiiiid#..
  ..#wi##iiii##rd#..
  ..#dddddddddddd#..
  ...############...
  ..#wwwwwwwwwwww#..
  .#i#i#i#i#i#i#id#.
  .#dddddddddddddd#.
  ..##############..`),
  files: sprite(`
  ..................
  ..................
  ..######..........
  .#wlllly#.........
  #wyyyyyyy#######..
  #lyyyyyyyyyyyyyo#.
  #lyy#############.
  #ly#wwwwwwwwwwwi#.
  #l###############.
  ##wllllllllllllly#
  #wyyyyyyyyyyyyyyo#
  #lyyyyyyyyyyyyyyo#
  #lyyyyyyyyyyyyyyo#
  #lyyyyyyyyyyyyyyo#
  #yoooooooooooooo#.
  .###############..
  ..................`),
  projects: sprite(`
  ..................
  ......######......
  .....#wwwwii#.....
  .....#i####d#.....
  ..##############..
  .#wsssssssssssss#.
  #wssuuuuuuuuuuuuu#
  #ssuuuuuuuuuuuuuv#
  #suuuuuuuuuuuuuuv#
  #vuuuuu####uuuuuv#
  .######yllo######.
  .#suuu#oyo#uuuuv#.
  .#suuuu###uuuuuv#.
  .#suuuuuuuuuuuuv#.
  .#uvvvvvvvvvvvvv#.
  ..##############..`),
  contact: sprite(`
  ..................
  ..................
  ..................
  .################.
  #wwwwwwwwwwwwwwww#
  #i#wwwwwwwwwwww#i#
  #wi#wwwwwwwwww#iw#
  #wwi##mmwwmm##iww#
  #wwwimrrmmrrmiwww#
  #wwwwmprrrrrmwwww#
  #wwwdimrrrrmidwww#
  #wwdwiimrrmiiwdww#
  #wdwwwwimmiwwwwdw#
  #dwwwwwwwwwwwwwwd#
  #iiiiiiiiiiiiiiii#
  .################.`),
  music: sprite(`
  ..................
  .............###..
  .........####wp#..
  .....####wppprr#..
  ....#wppprrrrrr#..
  ....#prrrrrrmmp#..
  ....#prrmm###pr#..
  ....#pr###..#pr#..
  ....#pr#....#pr#..
  ....#pr#..###pr#..
  ....#pr#.#wprrr#..
  ..###pr##wprrrm#..
  .#wprrr##prrmm#...
  #wprrrm#.#####....
  #prrrm#...........
  #rmmm#............
  .####.............`),
  terminal: sprite(`
  ..................
  ..................
  .################.
  #hhwwwwwwwwwwwwhh#
  #jhhhhhjjj##j##jj#
  ##################
  #kkkkkkkkkkkkkkkj#
  #kkttkkkkkkkkkkkj#
  #kkkttkkkkkkkkkkj#
  #kkkkttkkkkkkkkkj#
  #kkkttkkkkkkkkkkj#
  #kkttkkkttttttkkj#
  #kkkkkkkkkkkkkkkj#
  #kkkkkkkkkkkkkkkj#
  #jjjjjjjjjjjjjjjj#
  .################.`),
  notepad: sprite(`
  ..................
  ....##..##..##....
  ..##jj##jj##jj##..
  .#wp##pp##pp##pr#.
  .#prrrrrrrrrrrrm#.
  .#mmmmmmmmmmmmmm#.
  .#wwwwwwwwwwwwwi#.
  .#wwwwwwwwwwwwwi#.
  .#wwaaaaaaaaawwi#.
  .#wwwwwwwwwwwwwi#.
  .#wwaaaaaaaaawwi#.
  .#wwwwwwwwwwwwwi#.
  .#wwaaaaaww#####..
  .#wwwwwwwww#ll#...
  .#wwwwwwwww#y#....
  .#iiiiiiiii##.....
  ..##########......`),
  settings: sprite(`
  .......####.......
  .......#ww#.......
  ...##.#whhh#.##...
  ..#ww#whhhhh#wh#..
  ..#whhhhhhhhhhj#..
  ...#hhhjjjjhhh#...
  ..#whhj####jhhj#..
  ##whhj#....#jhhj##
  #whhhj#....#jhhhj#
  #whhhj#....#jhhhj#
  ##jhhj#....#jhhj##
  ..#jhhj####jhhj#..
  ...#hhhjhhhhhj#...
  ..#whhhhhhhhhhj#..
  ..#hj#jhhhhj#jj#..
  ...##.#jhhj#.##...
  .......#jj#.......
  .......####.......`),
  taskmgr: sprite(`
  ..................
  ..................
  .################.
  #wwwwwwwwwwwwwwww#
  #w##############h#
  #w#kkkkkkkkkkkk#h#
  #w#kkkktkkkkkkk#h#
  #w#kkkktkkktkkk#h#
  #w#kkktktkktkkk#h#
  #w#tttkkkttkttt#h#
  #w#kkkkkkkkkkkk#h#
  #w##############h#
  #hhhhhhhhhhhhhhhj#
  .################.
  .......#jj#.......
  .....##hhhh##.....
  ....##########....`),
  launcher: sprite(`
  ..................
  ..######..######..
  .#wppppr##wlllly#.
  .#prrrrm##lyyyyo#.
  .#prrrrm##lyyyyo#.
  .#prrrrm##lyyyyo#.
  .#rmmmmm##yooooo#.
  ..######..######..
  ..................
  ..######..######..
  .#wttttg##wssssu#.
  .#tgggga##suuuuv#.
  .#tgggga##suuuuv#.
  .#tgggga##suuuuv#.
  .#gaaaaa##uvvvvv#.
  ..######..######..`),
}

export const DEFAULT_APP_ICON = APP_ICONS.about
