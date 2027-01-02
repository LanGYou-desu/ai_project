window.Lumen = {
  clamp: (x, a, b) => Math.max(a, Math.min(b, x)),
  // zenith, middle sky, horizon, cloud shadow, rim, sun, two ridges, deep water,
  // shallows, masonry, tiles, shadow, trim, window, leaves, backlight, sun track
  palettes: {
    morning:
      '397dd4 78cee9 fff4bb c1ebed fffde9 ffffe0 90c7cc 589bb7 154e89 2da9bd fde2a7 db533e 29466a e9fcf9 57a6c9 216469 79ac60 d4ffef',
    dusk: '373781 dd6290 ffb855 a65185 ffab77 fff7b7 db7772 965075 25265a 90518e f99459 c43846 302653 ffc77a ffe392 283358 906053 ffc462',
    night:
      '090e34 252161 8e57a0 302965 6567ae fff4ba 59458e 342967 0c1038 214887 635592 984567 151634 9897d9 ffd780 151e43 35568d a8dbfc',
  },
};
