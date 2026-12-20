/* NEON VICE · 霓虹罪城 — 原创 GTA6 风格概念作品
 * 所有角色、城市、电台、品牌与剧情均为原创虚构内容，不使用任何 GTA6 素材。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.NV = root.NV || {}; root.NV.data = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const PALETTE = {
    bg: '#060b14',
    panel: '#0b1320',
    ink: '#f4efe4',
    dim: '#93a0b3',
    pink: '#ff5c8a',
    coral: '#ff826b',
    teal: '#5ce1d4',
    gold: '#ffc65c',
    violet: '#9b7bff',
    blue: '#5fa8ff',
    danger: '#ff4d6d',
    success: '#7ee787'
  };

  const STATIONS = [
    {
      id: 'nova', freq: '98.6', name: 'NOVA FM', genre: '午夜合成器', color: PALETTE.pink,
      host: 'Roxy Vale', track: 'Lila Vane — Midnight Cartography',
      bpm: 96, root: 220, scale: [0, 3, 7, 10, 12, 15], wave: 'sawtooth',
      tag: '为还醒着的人播放。', hostLines: [
        '现在是 22:41。海岸线在下雨，而你还不想回家。',
        '下一首来自 Lila Vane，写给所有把地图折进口袋的人。',
        '如果你正被警车跟着——别切台，这首歌还有两分钟。'
      ]
    },
    {
      id: 'costa', freq: '104.2', name: 'COSTA RADIO', genre: '黄金海岸', color: PALETTE.gold,
      host: 'Don Beto', track: 'Los Faroles — Costa de Oro',
      bpm: 108, root: 196, scale: [0, 4, 7, 9, 12, 16], wave: 'triangle',
      tag: '海风、旧情人和一杯太甜的咖啡。', hostLines: [
        'Buenas noches，Costa Vela。今晚的月亮像一枚没花出去的硬币。',
        '把车窗摇下来，Don Beto 给你放一首会让人开错路的歌。',
        '记住：在这座城里，慢一点的人才有故事。'
      ]
    },
    {
      id: 'salt', freq: '89.1', name: 'SALTWAVE', genre: '海盐慢拍', color: PALETTE.teal,
      host: 'June', track: 'The Quiet Tides — Salt on the Dashboard',
      bpm: 74, root: 174.61, scale: [0, 5, 7, 10, 12, 17], wave: 'sine',
      tag: '潮湿的吉他，和没有寄出的信。', hostLines: [
        '这里是 Saltwave。雨会停，但有些潮汐不会。',
        '送给刚刚经过潮汐旅馆的人。你车里的东西，最好值得。',
        '如果世界太吵，就把音量调小，听轮胎压过水面的声音。'
      ]
    },
    {
      id: 'night', freq: '96.4', name: 'NIGHTLINE', genre: '夜行频率', color: PALETTE.violet,
      host: 'DJ HEXA', track: 'HEXA — No Signal',
      bpm: 128, root: 130.81, scale: [0, 3, 7, 10, 12, 15], wave: 'square',
      tag: '没有信号，只有心跳。', hostLines: [
        'NIGHTLINE 96.4。前方红绿灯故障，请相信自己的速度。',
        'HEXA 的新单曲《No Signal》——献给每一个从后视镜里消失的人。',
        '两星通缉？那只是城市在跟你打招呼。'
      ]
    },
    {
      id: 'talk', freq: '101.7', name: 'VELA TALK', genre: '城市谈话', color: PALETTE.ink,
      host: 'Mara Cruz', track: 'Costa Vela Tonight',
      bpm: 0, root: 0, scale: [], wave: 'sine',
      tag: '今晚的话题：这座城市还剩下多少真话？', hostLines: [
        '欢迎收听 VELA TALK。今晚我们聊一聊：一座城市要丢掉多少东西，才配叫“发展”。',
        '市长说海湾会变得更好。可我在旧码头看见的，只有更多的围栏。',
        '下一位来电者，是来自 Marea 的司机。他说他今晚很忙。'
      ]
    },
    {
      id: 'off', freq: '—', name: 'RADIO OFF', genre: '静音', color: '#7f8b9d',
      host: '', track: '只有引擎和雨。',
      bpm: 0, root: 0, scale: [], wave: 'sine',
      tag: '关闭电台，听城市自己说话。', hostLines: []
    }
  ];

  const CONTACTS = [
    { id: 'sol', name: '索尔', role: '搭档 / 接线人', color: PALETTE.pink, initial: 'S' },
    { id: 'mama', name: '玛玛·维拉', role: '潮汐旅馆老板', color: PALETTE.gold, initial: 'M' },
    { id: 'unknown', name: '未知号码', role: '无法回拨', color: PALETTE.danger, initial: '?' },
    { id: 'voss', name: '卡迈恩·沃斯', role: '白鸢财团', color: PALETTE.violet, initial: 'V' }
  ];

  const PHONE_THREADS = [
    {
      id: 'sol', unread: 2, messages: [
        { from: 'sol', time: '22:31', text: '车拿到了吗？别告诉我你又把钥匙弄丢了。' },
        { from: 'sol', time: '22:37', text: '我在潮汐旅馆，6 号房。后门进，别按喇叭，玛玛会骂人。' },
        { from: 'me', time: '22:38', text: '路上有点堵。城里今晚很亮。' },
        { from: 'sol', time: '22:39', text: '亮是因为警车多。接到我就走，别回头。' }
      ]
    },
    {
      id: 'mama', unread: 1, messages: [
        { from: 'mama', time: '22:12', text: '房间 6 的钥匙在花盆下面。你欠我的房费够买一辆新车了。' },
        { from: 'me', time: '22:14', text: '今晚之后两清。' },
        { from: 'mama', time: '22:40', text: '你每次都这么说。别把沙子带进我的地毯。' }
      ]
    },
    {
      id: 'unknown', unread: 1, messages: [
        { from: 'unknown', time: '22:42', text: '后备箱里的账本不属于你。把它留在车里。' },
        { from: 'unknown', time: '22:42', text: '这不是建议。' }
      ]
    },
    {
      id: 'voss', unread: 0, messages: [
        { from: 'voss', time: '21:58', text: '阿岚，我听说你今晚会经过 Marea。替我问索尔好。' },
        { from: 'voss', time: '21:58', text: '还有——我的东西，最好别弄湿。' }
      ]
    }
  ];

  const MISSION = {
    id: 'tidal-line',
    number: '01',
    title: '潮汐线',
    en: 'TIDAL LINE',
    location: '潮汐汽车旅馆 → 海盐车库',
    district: 'MAREA DISTRICT',
    time: '22:41',
    reward: 2500,
    intro: {
      kicker: '第一话',
      line: '有些夜晚，你只能一直往前开。',
      quote: '“别问后备箱里是什么。问就是我们的下半辈子。”',
      speaker: '索尔'
    },
    objectives: {
      enterCar: '坐进那辆黑色跑车',
      toMotel: '开车前往潮汐汽车旅馆',
      pickup: '停进光圈，接索尔上车',
      escape: '甩开警察，前往海盐车库',
      free: '自由驾驶 · 这座城市归你了'
    },
    steps: [
      { id: 'car', label: '上车' },
      { id: 'motel', label: '接索尔' },
      { id: 'garage', label: '抵达海盐车库' }
    ],
    next: {
      number: '02', title: '玻璃雨', en: 'GLASS RAIN',
      teaser: '金港码头，保险库，以及一场不该下的雨。',
      unlocked: false
    }
  };

  const WEAPONS = [
    { id: 'fist', key: '1', name: '拳头', icon: '✊', ammo: null, mag: null, rate: 0.38, damage: 7, spread: 0.1, speed: 620 },
    { id: 'pistol', key: '2', name: '手枪', icon: '⌐', ammo: 48, mag: 12, rate: 0.24, damage: 24, spread: 0.035, speed: 980 },
    { id: 'smg', key: '3', name: '冲锋枪', icon: '⌐⌐', ammo: 120, mag: 30, rate: 0.085, damage: 13, spread: 0.075, speed: 1050 },
    { id: 'shotgun', key: '4', name: '霰弹枪', icon: '≡', ammo: 18, mag: 6, rate: 0.7, damage: 12, spread: 0.18, speed: 820, pellets: 5 }
  ];

  const DISTRICTS = [
    { id: 'marea', name: 'MAREA', cn: '潮汐区', color: PALETTE.teal, x: 0, y: 1380, w: 1600, h: 2020 },
    { id: 'centro', name: 'VELA CENTRO', cn: '旧城', color: PALETTE.pink, x: 1600, y: 1380, w: 1400, h: 1120 },
    { id: 'palma', name: 'PALMA HEIGHTS', cn: '棕榈高地', color: PALETTE.gold, x: 0, y: 0, w: 1600, h: 1380 },
    { id: 'aurora', name: 'NUEVA AURORA', cn: '新曙光', color: '#98e08a', x: 1600, y: 0, w: 1400, h: 1380 },
    { id: 'oro', name: 'PUERTO ORO', cn: '金港', color: PALETTE.violet, x: 3000, y: 0, w: 1100, h: 2500 },
    { id: 'salar', name: 'SALAR FLATS', cn: '盐滩', color: '#b7c7d6', x: 1600, y: 2500, w: 2500, h: 900 },
    { id: 'beach', name: 'COSTA BEACH', cn: '海岸线', color: PALETTE.blue, x: 4100, y: 0, w: 700, h: 3400 }
  ];

  const EVENT_DIALOGUE = {
    start: [
      { who: '阿岚', text: '又是这种湿漉漉的夜。', dur: 2600 },
      { who: '阿岚', text: '车在街对面。希望索尔这次真的把钥匙留在了轮毂上。', dur: 3600 }
    ],
    enterCar: [
      { who: '阿岚', text: 'V8 还在。今晚运气不错。', dur: 2800 },
      { who: '索尔', text: '（电话）别急着高兴。先来潮汐旅馆，我有个坏消息。', dur: 3800, phone: true }
    ],
    nearMotel: [
      { who: '索尔', text: '（电话）看到旅馆的粉色灯牌了吗？后门。别熄火。', dur: 3600, phone: true }
    ],
    pickup: [
      { who: '索尔', text: '后座有个包。别问。', dur: 2600 },
      { who: '阿岚', text: '你身上有烟味，还有……警笛味。', dur: 3200 },
      { who: '索尔', text: '那不是我带来的。是来找你的。', dur: 3000 },
      { who: '旁白', text: '两辆警车从街角滑了出来。后备箱里的东西开始发烫。', dur: 3800 }
    ],
    wanted: [
      { who: '阿岚', text: '警察怎么来得这么快？', dur: 2400 },
      { who: '索尔', text: '因为你从不低调。左转，进旧城高架！', dur: 3200 }
    ],
    nearGarage: [
      { who: '索尔', text: '前面那条巷子，海盐车库。卷帘门我来开。', dur: 3400 },
      { who: '阿岚', text: '如果他们跟着进来呢？', dur: 2200 },
      { who: '索尔', text: '那就把门关上。连同他们一起。', dur: 2800 }
    ],
    complete: [
      { who: '玛玛·维拉', text: '东西放下，人走。今晚我没见过你们。', dur: 3600 },
      { who: '索尔', text: '下一票在金港。保险库，玻璃雨。', dur: 3400 },
      { who: '阿岚', text: '你确定我们还有下一票？', dur: 2600 }
    ],
    free: [
      { who: '阿岚', text: '城市还醒着。我们也是。', dur: 2800 },
      { who: '索尔', text: '电台别关，下一话还在写。', dur: 2800 }
    ]
  };

  const HOST_LINES = {
    nova: ['这里是 NOVA FM。雨夜行车，请注意后视镜。', 'Lila Vane 的新专辑，适合在红灯前想一个不该想的人。'],
    costa: ['Don Beto 陪你度过黄金海岸的每一个路口。', '慢一点，Costa Vela 不会跑。'],
    salt: ['Saltwave。把音量调到刚好能听见雨。', '如果你正在离开某个人，这首歌是给你的。'],
    night: ['NIGHTLINE 96.4。心跳和低音炮，哪个更快？', '警方提示：今夜多处道路施工。当然，他们从不说真话。'],
    talk: ['VELA TALK：城市更新，还是城市清场？', '来电听众说，海风里有一股铁锈味。'],
    off: []
  };

  const ABOUT = {
    title: '关于这部作品',
    body: [
      '《NEON VICE · 霓虹罪城》是一部受现代开放世界犯罪游戏 UI 启发的原创互动概念作品。',
      '城市、角色、电台、品牌、任务与全部文字均为原创虚构内容；不使用《GTA6》的任何素材、角色、商标、音乐或剧情。',
      '制作方式：原生 HTML / CSS / JavaScript，Canvas 2D 程序化城市，WebAudio 合成电台，无第三方依赖，双击即可游玩。'
    ]
  };

  return {
    PALETTE, STATIONS, CONTACTS, PHONE_THREADS, MISSION, WEAPONS,
    DISTRICTS, EVENT_DIALOGUE, HOST_LINES, ABOUT
  };
});
