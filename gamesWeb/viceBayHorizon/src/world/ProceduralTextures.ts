import * as THREE from 'three';

export class ProceduralTextures {
  private static makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d')!;
    return [c, ctx];
  }

  static createAsphaltRoad(): { map: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
    const [c, ctx] = this.makeCanvas(512, 512);
    ctx.fillStyle = '#454756';
    ctx.fillRect(0, 0, 512, 512);

    // Asphalt micro noise
    for (let i = 0; i < 14000; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const v = 48 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Subtle tire wear tracks
    ctx.fillStyle = 'rgba(12, 14, 18, 0.32)';
    ctx.fillRect(95, 0, 85, 512);
    ctx.fillRect(332, 0, 85, 512);

    // Side edge white lines
    ctx.fillStyle = 'rgba(235, 240, 250, 0.78)';
    ctx.fillRect(14, 0, 8, 512);
    ctx.fillRect(490, 0, 8, 512);

    // Double yellow center line
    ctx.fillStyle = '#f5b935';
    ctx.fillRect(249, 0, 5, 512);
    ctx.fillRect(258, 0, 5, 512);

    // Dashed lane dividers
    ctx.fillStyle = 'rgba(235, 242, 255, 0.7)';
    for (let y = 16; y < 512; y += 64) {
      ctx.fillRect(130, y, 5, 34);
      ctx.fillRect(377, y, 5, 34);
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;

    // Wet puddle reflection roughness map
    const [rc, rctx] = this.makeCanvas(256, 256);
    rctx.fillStyle = '#b8b8b8';
    rctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 22; i++) {
      const px = Math.random() * 256;
      const py = Math.random() * 256;
      const r = 18 + Math.random() * 44;
      const g = rctx.createRadialGradient(px, py, 2, px, py, r);
      g.addColorStop(0, '#1e1e1e'); // glossy puddle
      g.addColorStop(1, 'rgba(184,184,184,0)');
      rctx.fillStyle = g;
      rctx.beginPath();
      rctx.arc(px, py, r, 0, Math.PI * 2);
      rctx.fill();
    }
    const roughnessMap = new THREE.CanvasTexture(rc);
    roughnessMap.wrapS = roughnessMap.wrapT = THREE.RepeatWrapping;

    return { map, roughnessMap };
  }

  static createIntersection(): THREE.CanvasTexture {
    const [c, ctx] = this.makeCanvas(512, 512);
    ctx.fillStyle = '#20232b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 8000; i++) {
      const v = 26 + Math.floor(Math.random() * 22);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
    // Crosswalks on 4 sides
    ctx.fillStyle = 'rgba(235, 240, 248, 0.8)';
    for (let i = 45; i < 465; i += 34) {
      ctx.fillRect(i, 12, 18, 42);
      ctx.fillRect(i, 458, 18, 42);
      ctx.fillRect(12, i, 42, 18);
      ctx.fillRect(458, i, 42, 18);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  static createSidewalk(): THREE.CanvasTexture {
    const [c, ctx] = this.makeCanvas(256, 256);
    ctx.fillStyle = '#7e818c';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 3500; i++) {
      const v = 115 + Math.floor(Math.random() * 30);
      ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    ctx.strokeStyle = 'rgba(50, 52, 60, 0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 256; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createBeachSand(): THREE.CanvasTexture {
    const [c, ctx] = this.makeCanvas(256, 256);
    ctx.fillStyle = '#e4c998';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      const r = 212 + Math.floor(Math.random() * 34);
      const g = 185 + Math.floor(Math.random() * 30);
      const b = 136 + Math.floor(Math.random() * 26);
      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 60);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  static createSkyscraperFacade(palette: { base: string; glowA: string; glowB: string }): {
    map: THREE.CanvasTexture;
    emissiveMap: THREE.CanvasTexture;
  } {
    const [c, ctx] = this.makeCanvas(256, 512);
    const [ec, ectx] = this.makeCanvas(256, 512);

    ctx.fillStyle = palette.base;
    ctx.fillRect(0, 0, 256, 512);
    ectx.fillStyle = '#000000';
    ectx.fillRect(0, 0, 256, 512);

    const cols = 8;
    const rows = 20;
    const padX = 6;
    const padY = 5;
    const winW = (256 - padX * (cols + 1)) / cols;
    const winH = (512 - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      const floorLitBias = Math.random();
      for (let col = 0; col < cols; col++) {
        const x = padX + col * (winW + padX);
        const y = padY + r * (winH + padY);
        const isLit = Math.random() < (0.18 + floorLitBias * 0.24);

        if (isLit) {
          const warmOrNeon = Math.random();
          const colStr = warmOrNeon < 0.65 ? '#ffe7b3' : warmOrNeon < 0.84 ? palette.glowA : palette.glowB;
          ctx.fillStyle = '#714c63';
          ctx.fillRect(x, y, winW, winH);
          ectx.fillStyle = colStr;
          ectx.fillRect(x, y, winW, winH);
        } else {
          ctx.fillStyle = '#313655';
          ctx.fillRect(x, y, winW, winH);
        }
        ctx.fillStyle='rgba(24,19,42,.55)';
        ctx.fillRect(x,y,winW,3);
        ctx.fillRect(x+winW*.5,y,1,winH);
        ctx.fillStyle='rgba(255,213,160,.45)';
        ctx.fillRect(x-3,y+winH,winW+6,2);
      }
    }

    const map = new THREE.CanvasTexture(c);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;

    const emissiveMap = new THREE.CanvasTexture(ec);
    emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
    emissiveMap.colorSpace = THREE.SRGBColorSpace;

    return { map, emissiveMap };
  }

  static createBillboard(title: string, subtitle: string, bgA: string, bgB: string): THREE.CanvasTexture {
    const [c, ctx] = this.makeCanvas(512, 256);
    const grad = ctx.createLinearGradient(0, 0, 512, 256);
    grad.addColorStop(0, bgA);
    grad.addColorStop(1, bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, 488, 232);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 58px Impact, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, 256, 125);

    ctx.fillStyle = '#090b16';
    ctx.fillRect(70, 155, 372, 46);
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(subtitle, 256, 187);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }
}
