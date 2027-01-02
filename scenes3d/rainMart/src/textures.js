import * as T from 'three';
export function signage(tools, scene) {
  const { plaque } = tools;
  return function sign(x, y, z, w, h, text, bg, fg, yaw = 0, style = 'plain', parent = scene) {
    return plaque(parent, x, y, z, w, h, yaw, text + bg + fg + style + w / h, (c, u, v) => {
      const rect = (x, y, w, h, color) => {
        c.fillStyle = color;
        c.fillRect(x * u, y * v, w * u, h * v);
      };
      rect(0, 0, 1, 1, bg);
      const type = (line, x, y, f, width, color = fg) => {
        c.fillStyle = color;
        c.textBaseline = 'middle';
        c.textAlign = 'center';
        c.font = '900 ' + Math.round(v * f) + 'px "Yu Gothic","Microsoft Yahei",sans-serif';
        c.fillText(line, u * x, v * y, u * width);
      };
      if (style === 'store') {
        rect(0, 0, 1, 0.072, fg);
        rect(0, 0.928, 1, 0.072, fg);
        rect(0, 0.82, 1, 0.08, '#eb641d');
        rect(0.031, 0.139, 0.116, 0.639, fg);
        type('★', 0.09, 0.457, 0.555, 0.099, bg);
        type(text, 0.51, 0.499, 0.59, 0.663);
        type('24', 0.916, 0.476, 0.543, 0.104, '#cd392a');
      } else if (style === 'poster') {
        rect(0.036, 0.032, 0.928, 0.936, fg);
        rect(0.041, 0.038, 0.918, 0.924, bg);
        type(text, 0.5, 0.196, 0.172, 0.845);
        c.fillStyle = '#ffd778';
        c.beginPath();
        c.arc(u * 0.494, v * 0.522, u * 0.32, 0, 7);
        c.fill();
        type('🍙', 0.5, 0.53, 0.369, 0.61);
        type('¥ 128', 0.5, 0.837, 0.154, 0.72);
      } else if (style === 'vertical') {
        const chars = Array.from(text);
        chars.forEach((s, i) => type(s, 0.5, (i + 0.5) / chars.length, 0.86 / chars.length, 0.83));
      } else type(text, 0.5, 0.525, 0.66, 0.9);
    });
  };
}
