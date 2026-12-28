// Choose before first paint. Auth visits never overwrite the saved preference.
(() => {
  window.archiveThemes = Object.freeze({
    summer:'夏日海岸', sakura:'樱色黄昏', night:'海港星夜', rain:'雨中咖啡馆', snow:'雪夜车站',
    forest:'林间萤火', maple:'枫庭午后', festival:'夏夜花火', windmill:'云端风车', aurora:'极光冰湖'
  });
  const themes = Object.keys(window.archiveThemes);
  const root = document.documentElement;
  if (root.hasAttribute('data-random-scene')) {
    root.dataset.theme = themes[Math.floor(Math.random() * themes.length)];
    return;
  }
  try {
    const theme = localStorage.getItem('archive.theme');
    if (themes.includes(theme)) root.dataset.theme = theme;
  } catch { /* Storage is optional. */ }
})();