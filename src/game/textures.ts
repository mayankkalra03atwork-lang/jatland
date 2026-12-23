import * as THREE from 'three';

export interface WorldTextures {
  asphalt: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltPuddles: THREE.CanvasTexture;
  cobblestone: THREE.CanvasTexture;
  cobblestoneNormal: THREE.CanvasTexture;
  footpath: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  sandstoneNormal: THREE.CanvasTexture;
  buildingFacade: THREE.CanvasTexture;
  buildingFacadeNormal: THREE.CanvasTexture;
  buildingEmissive: THREE.CanvasTexture;
  masjidWall: THREE.CanvasTexture;
  stripedPole: THREE.CanvasTexture;
  mallGlass: THREE.CanvasTexture;
  mallEmissive: THREE.CanvasTexture;
  skylineEmissive: THREE.CanvasTexture;
  grassGround: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  headlightBeam: THREE.CanvasTexture;
  streetLightPool: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function heightToNormalCanvas(heightCanvas: HTMLCanvasElement, strength = 2.0): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const hCtx = heightCanvas.getContext('2d')!;
  const src = hCtx.getImageData(0, 0, w, h).data;
  const [outCanvas, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);

  const sample = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return src[(cy * w + cx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);
      const dx = (hL - hR) * strength;
      const dy = (hU - hD) * strength;
      const dz = 1.0;
      const len = Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      dst.data[idx] = Math.round(((dx / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 1] = Math.round(((dy / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 2] = Math.round(((dz / len) * 0.5 + 0.5) * 255);
      dst.data[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return outCanvas;
}

export function createWorldTextures(maxAnisotropy: number): WorldTextures {
  // 1. Gritty Realistic Dark Charcoal Indian Tarmac Asphalt (cinematic contrast against golden sunlight!)
  const [asphCanvas, asphCtx] = makeCanvas(512, 512);
  asphCtx.fillStyle = '#2b2f35';
  asphCtx.fillRect(0, 0, 512, 512);

  const [asphHCanvas, asphHCtx] = makeCanvas(256, 256);
  asphHCtx.fillStyle = '#808080';
  asphHCtx.fillRect(0, 0, 256, 256);

  // Broad subtle dark tar patches & light sun-bleached aggregate variation
  for (let i = 0; i < 48; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 28 + Math.random() * 76;
    const g = asphCtx.createRadialGradient(px, py, 4, px, py, rad);
    const isDark = i % 2 === 0;
    if (isDark) {
      g.addColorStop(0, 'rgba(20, 22, 26, 0.42)');
      g.addColorStop(1, 'rgba(20, 22, 26, 0)');
    } else {
      g.addColorStop(0, 'rgba(66, 70, 76, 0.28)');
      g.addColorStop(1, 'rgba(66, 70, 76, 0)');
    }
    asphCtx.fillStyle = g;
    asphCtx.beginPath();
    asphCtx.arc(px, py, rad, 0, Math.PI * 2);
    asphCtx.fill();
  }

  // Fine basalt mineral aggregate & silica speckle
  for (let i = 0; i < 22000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const pick = Math.random();
    if (pick < 0.45) {
      asphCtx.fillStyle = 'rgba(72, 76, 82, 0.28)';
    } else if (pick < 0.82) {
      asphCtx.fillStyle = 'rgba(28, 30, 35, 0.36)';
    } else {
      asphCtx.fillStyle = 'rgba(116, 118, 120, 0.22)';
    }
    asphCtx.fillRect(x, y, 1.5, 1.5);

    if (i < 12000) {
      const hv = 102 + Math.floor(Math.random() * 54);
      asphHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      asphHCtx.fillRect((x * 0.5) | 0, (y * 0.5) | 0, 1.4, 1.4);
    }
  }

  // Smooth worn rubber tire tracks along driving lanes
  asphCtx.fillStyle = 'rgba(18, 20, 24, 0.30)';
  asphCtx.fillRect(82, 0, 52, 512);
  asphCtx.fillRect(166, 0, 50, 512);
  asphCtx.fillRect(296, 0, 50, 512);
  asphCtx.fillRect(378, 0, 52, 512);

  // Faint weathered hairline cracks
  asphCtx.strokeStyle = 'rgba(14, 16, 20, 0.42)';
  asphCtx.lineWidth = 1.1;
  for (let c = 0; c < 10; c++) {
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    asphCtx.beginPath();
    asphCtx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (Math.random() - 0.5) * 32;
      cy += (Math.random() - 0.5) * 32;
      asphCtx.lineTo(cx, cy);
    }
    asphCtx.stroke();
  }

  // Subtle warm sand-dust accumulation along curb shoulders only
  const edgeLeft = asphCtx.createLinearGradient(0, 0, 34, 0);
  edgeLeft.addColorStop(0, 'rgba(128, 108, 82, 0.36)');
  edgeLeft.addColorStop(1, 'rgba(128, 108, 82, 0)');
  asphCtx.fillStyle = edgeLeft;
  asphCtx.fillRect(0, 0, 34, 512);
  const edgeRight = asphCtx.createLinearGradient(478, 0, 512, 0);
  edgeRight.addColorStop(0, 'rgba(128, 108, 82, 0)');
  edgeRight.addColorStop(1, 'rgba(128, 108, 82, 0.36)');
  asphCtx.fillStyle = edgeRight;
  asphCtx.fillRect(478, 0, 34, 512);

  const asphalt = new THREE.CanvasTexture(asphCanvas);
  asphalt.colorSpace = THREE.SRGBColorSpace;
  asphalt.wrapS = THREE.RepeatWrapping;
  asphalt.wrapT = THREE.RepeatWrapping;
  asphalt.anisotropy = maxAnisotropy;

  const asphaltNormal = new THREE.CanvasTexture(heightToNormalCanvas(asphHCanvas, 1.9));
  asphaltNormal.wrapS = THREE.RepeatWrapping;
  asphaltNormal.wrapT = THREE.RepeatWrapping;

  // Rain puddle roughness map (ONLY active during Monsoon Rain!)
  const [pudCanvas, pudCtx] = makeCanvas(256, 256);
  pudCtx.fillStyle = '#b4b4b4';
  pudCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 10 + Math.random() * 24;
    const grad = pudCtx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, 'rgba(18,18,18,0.88)');
    grad.addColorStop(1, 'rgba(180,180,180,0)');
    pudCtx.fillStyle = grad;
    pudCtx.beginPath();
    pudCtx.arc(x, y, r, 0, Math.PI * 2);
    pudCtx.fill();
  }
  const asphaltPuddles = new THREE.CanvasTexture(pudCanvas);
  asphaltPuddles.wrapS = THREE.RepeatWrapping;
  asphaltPuddles.wrapT = THREE.RepeatWrapping;

  // 2. Weathered Delhi Basalt & Sandstone Paving (subtle joints, natural grit — no harsh tile grid)
  const [cobCanvas, cobCtx] = makeCanvas(512, 512);
  const [cobHCanvas, cobHCtx] = makeCanvas(256, 256);
  cobCtx.fillStyle = '#3b3c3f';
  cobCtx.fillRect(0, 0, 512, 512);
  cobHCtx.fillStyle = '#787878';
  cobHCtx.fillRect(0, 0, 256, 256);

  // Subtle staggered basalt setts with low-contrast weathered joints
  const settH = 24;
  const settW = 48;
  for (let row = 0; row < 512 / settH + 1; row++) {
    const offset = (row % 2) * (settW / 2);
    for (let col = -1; col <= 512 / settW + 1; col++) {
      const sx = col * settW + offset;
      const sy = row * settH;
      const shade = 54 + Math.floor(Math.random() * 14);
      const warm = Math.floor(Math.random() * 5);
      cobCtx.fillStyle = `rgb(${shade + warm}, ${shade + Math.floor(warm * 0.6)}, ${shade + 1})`;
      cobCtx.fillRect(sx + 1, sy + 1, settW - 2, settH - 2);
      cobCtx.fillStyle = 'rgba(255, 248, 236, 0.035)';
      cobCtx.fillRect(sx + 1, sy + 1, settW - 2, 2);
      const hv = 132 + Math.floor(Math.random() * 28);
      cobHCtx.fillStyle = `rgb(${hv},${hv},${hv})`;
      cobHCtx.fillRect(((sx + 1) * 0.5) | 0, ((sy + 1) * 0.5) | 0, ((settW - 2) * 0.5) | 0, ((settH - 2) * 0.5) | 0);
    }
  }
  // Organic dust & wear bands breaking up any repetitive pattern
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 32 + Math.random() * 68;
    const grad = cobCtx.createRadialGradient(x, y, 4, x, y, r);
    grad.addColorStop(0, Math.random() < 0.55 ? 'rgba(42, 43, 46, 0.24)' : 'rgba(110, 96, 80, 0.14)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    cobCtx.fillStyle = grad;
    cobCtx.beginPath();
    cobCtx.arc(x, y, r, 0, Math.PI * 2);
    cobCtx.fill();
  }
  for (let i = 0; i < 9500; i++) {
    cobCtx.fillStyle = Math.random() < 0.5 ? 'rgba(18, 18, 20, 0.24)' : 'rgba(120, 114, 106, 0.15)';
    cobCtx.fillRect(Math.random() * 512, Math.random() * 512, 1.8, 1.8);
  }

  const cobblestone = new THREE.CanvasTexture(cobCanvas);
  cobblestone.colorSpace = THREE.SRGBColorSpace;
  cobblestone.wrapS = THREE.RepeatWrapping;
  cobblestone.wrapT = THREE.RepeatWrapping;
  cobblestone.anisotropy = maxAnisotropy;

  const cobblestoneNormal = new THREE.CanvasTexture(heightToNormalCanvas(cobHCanvas, 1.0));
  cobblestoneNormal.wrapS = THREE.RepeatWrapping;
  cobblestoneNormal.wrapT = THREE.RepeatWrapping;

  // 3. Crisp Interlocking Grey-Sandstone Concrete Paver Footpaths
  const [fpCanvas, fpCtx] = makeCanvas(256, 256);
  fpCtx.fillStyle = '#5c5852';
  fpCtx.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 8; r++) {
    const off = (r % 2) * 16;
    for (let c = -1; c < 9; c++) {
      const shade = 132 + Math.floor(Math.random() * 20);
      const isWarm = (r + c) % 4 === 0;
      fpCtx.fillStyle = isWarm
        ? `rgb(${shade + 10}, ${shade - 4}, ${shade - 14})`
        : `rgb(${shade}, ${shade - 2}, ${shade - 5})`;
      fpCtx.fillRect(c * 32 + off + 1.5, r * 32 + 1.5, 29, 29);
    }
  }
  for (let i = 0; i < 2400; i++) {
    fpCtx.fillStyle = Math.random() > 0.5 ? 'rgba(30, 28, 25, 0.16)' : 'rgba(220, 212, 200, 0.12)';
    fpCtx.fillRect(Math.random() * 256, Math.random() * 256, 1.8, 1.8);
  }
  const footpath = new THREE.CanvasTexture(fpCanvas);
  footpath.colorSpace = THREE.SRGBColorSpace;
  footpath.wrapS = THREE.RepeatWrapping;
  footpath.wrapT = THREE.RepeatWrapping;
  footpath.anisotropy = maxAnisotropy;

  // 4. Mughal Red Sandstone Texture + Tangent Normal Map
  const [sandCanvas, sandCtx] = makeCanvas(256, 256);
  const [sandHCanvas, sandHCtx] = makeCanvas(256, 256);
  sandCtx.fillStyle = '#924f35';
  sandCtx.fillRect(0, 0, 256, 256);
  sandHCtx.fillStyle = '#404040';
  sandHCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 12; row++) {
    const y = row * (256 / 12);
    const h = 256 / 12;
    const offset = (row % 2) * 20;
    for (let col = -1; col < 6; col++) {
      const x = col * 48 + offset;
      const tone = 136 + Math.floor(Math.random() * 34);
      sandCtx.fillStyle = `rgb(${tone}, ${Math.floor(tone * 0.54)}, ${Math.floor(tone * 0.39)})`;
      sandCtx.fillRect(x + 1.5, y + 1.5, 45, h - 3);

      const bv = 165 + Math.floor(Math.random() * 50);
      sandHCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
      sandHCtx.fillRect(x + 1.5, y + 1.5, 45, h - 3);
    }
  }
  const sandstone = new THREE.CanvasTexture(sandCanvas);
  sandstone.colorSpace = THREE.SRGBColorSpace;
  sandstone.wrapS = THREE.RepeatWrapping;
  sandstone.wrapT = THREE.RepeatWrapping;
  sandstone.anisotropy = maxAnisotropy;

  const sandstoneNormal = new THREE.CanvasTexture(heightToNormalCanvas(sandHCanvas, 2.4));
  sandstoneNormal.wrapS = THREE.RepeatWrapping;
  sandstoneNormal.wrapT = THREE.RepeatWrapping;

  // 5. High-Detail Indian Stucco/Concrete Facade + Recessed Sky-Reflective Windows + Tangent Normal Map
  const [facCanvas, facCtx] = makeCanvas(512, 512);
  const [facHCanvas, facHCtx] = makeCanvas(256, 256);
  const [facEmCanvas, facEmCtx] = makeCanvas(512, 512);
  facCtx.fillStyle = '#d2c7b8';
  facCtx.fillRect(0, 0, 512, 512);
  facHCtx.fillStyle = '#b4b4b4';
  facHCtx.fillRect(0, 0, 256, 256);
  facEmCtx.fillStyle = '#000000';
  facEmCtx.fillRect(0, 0, 512, 512);

  // Subtle architectural monsoon weathering & sunlit plaster mottling
  for (let s = 0; s < 32; s++) {
    const sx = Math.random() * 512;
    const sw = 10 + Math.random() * 26;
    const sh = 65 + Math.random() * 170;
    const sy = Math.random() * 340;
    const grad = facCtx.createLinearGradient(sx, sy, sx, sy + sh);
    grad.addColorStop(0, 'rgba(66, 56, 44, 0.16)');
    grad.addColorStop(1, 'rgba(66, 56, 44, 0)');
    facCtx.fillStyle = grad;
    facCtx.fillRect(sx, sy, sw, sh);
  }
  for (let i = 0; i < 6000; i++) {
    facCtx.fillStyle = Math.random() > 0.48 ? 'rgba(52,44,36,0.09)' : 'rgba(255,252,244,0.08)';
    facCtx.fillRect(Math.random() * 512, Math.random() * 512, 2.2, 2.2);
  }

  for (let floor = 0; floor < 4; floor++) {
    const fy = floor * 128;
    // Projecting floor slab molding & realistic under-lip AO shadow
    facCtx.fillStyle = '#b8ad9d';
    facCtx.fillRect(0, fy, 512, 12);
    facCtx.fillStyle = 'rgba(20,16,12,0.34)';
    facCtx.fillRect(0, fy + 12, 512, 8);
    facHCtx.fillStyle = '#f2f2f2';
    facHCtx.fillRect(0, (fy * 0.5) | 0, 256, 6);

    const wy = fy + 26;
    for (let win = 0; win < 4; win++) {
      const wx = 24 + win * 122;
      // Molded concrete outer reveal frame (raised in height map!)
      facCtx.fillStyle = '#e2d8ca';
      facCtx.fillRect(wx - 7, wy - 7, 92, 84);
      facCtx.fillStyle = '#3c342e';
      facCtx.fillRect(wx - 3, wy - 3, 84, 76);
      facHCtx.fillStyle = '#f8f8f8';
      facHCtx.fillRect(((wx - 7) * 0.5) | 0, ((wy - 7) * 0.5) | 0, 46, 42);
      facHCtx.fillStyle = '#242424';
      facHCtx.fillRect(((wx) * 0.5) | 0, ((wy) * 0.5) | 0, 39, 35);

      // Sky-reflective deep window glass gradient (realistic urban depth!)
      const grad = facCtx.createLinearGradient(wx, wy, wx + 78, wy + 70);
      grad.addColorStop(0, '#36587a');
      grad.addColorStop(0.28, '#1b3146');
      grad.addColorStop(0.7, '#0f1b28');
      grad.addColorStop(1, '#080e16');
      facCtx.fillStyle = grad;
      facCtx.fillRect(wx, wy, 78, 70);

      // Crisp diagonal sky reflection sheen
      facCtx.fillStyle = 'rgba(210, 232, 255, 0.14)';
      facCtx.beginPath();
      facCtx.moveTo(wx + 8, wy);
      facCtx.lineTo(wx + 34, wy);
      facCtx.lineTo(wx + 12, wy + 70);
      facCtx.lineTo(wx, wy + 70);
      facCtx.closePath();
      facCtx.fill();

      // Subtle warm interior curtains on alternating windows
      if ((floor + win) % 3 === 0) {
        facCtx.fillStyle = 'rgba(182, 152, 118, 0.28)';
        facCtx.fillRect(wx + 2, wy + 2, 18, 66);
        facCtx.fillRect(wx + 58, wy + 2, 18, 66);
      }

      // Clean double-hung aluminum/iron mullions
      facCtx.fillStyle = '#4e4842';
      facCtx.fillRect(wx + 37, wy, 4, 70);
      facCtx.fillRect(wx, wy + 34, 78, 3.5);
      for (let bx = wx + 18; bx < wx + 76; bx += 20) {
        facCtx.fillRect(bx, wy, 1.5, 70);
      }

      // Projecting concrete chajja sunshade + strong cast drop shadow
      facCtx.fillStyle = '#b9ae9e';
      facCtx.fillRect(wx - 11, wy - 10, 100, 7);
      facCtx.fillRect(wx - 10, wy + 74, 98, 9);
      facCtx.fillStyle = 'rgba(16,12,8,0.40)';
      facCtx.fillRect(wx - 10, wy + 83, 98, 6);

      // Warm apartment glow at night only
      const litSeed = (floor * 5 + win * 3) % 7;
      if (floor === 3 || litSeed <= 4) {
        const warm = floor === 3 || litSeed % 2 === 0;
        const emGrad = facEmCtx.createLinearGradient(wx, wy, wx, wy + 70);
        if (warm) {
          emGrad.addColorStop(0, floor === 3 ? '#ffedd5' : '#fde68a');
          emGrad.addColorStop(1, floor === 3 ? '#f59e0b' : '#b45309');
        } else {
          emGrad.addColorStop(0, '#bae6fd');
          emGrad.addColorStop(1, '#0284c7');
        }
        facEmCtx.fillStyle = emGrad;
        facEmCtx.fillRect(wx + 2, wy + 2, 74, 66);
        facEmCtx.fillStyle = '#000000';
        facEmCtx.fillRect(wx + 37, wy, 4, 70);
        facEmCtx.fillRect(wx, wy + 34, 78, 3.5);
      }
    }
  }
  const buildingFacade = new THREE.CanvasTexture(facCanvas);
  buildingFacade.colorSpace = THREE.SRGBColorSpace;
  buildingFacade.wrapS = THREE.RepeatWrapping;
  buildingFacade.wrapT = THREE.RepeatWrapping;
  buildingFacade.anisotropy = maxAnisotropy;

  const buildingFacadeNormal = new THREE.CanvasTexture(heightToNormalCanvas(facHCanvas, 2.2));
  buildingFacadeNormal.wrapS = THREE.RepeatWrapping;
  buildingFacadeNormal.wrapT = THREE.RepeatWrapping;

  const buildingEmissive = new THREE.CanvasTexture(facEmCanvas);
  buildingEmissive.colorSpace = THREE.SRGBColorSpace;
  buildingEmissive.wrapS = THREE.RepeatWrapping;
  buildingEmissive.wrapT = THREE.RepeatWrapping;
  buildingEmissive.anisotropy = maxAnisotropy;

  // 5B. Stained White Plaster Masjid Wall Texture (matches Jama Masjid corner in reference!)
  const [mjCanvas, mjCtx] = makeCanvas(512, 512);
  mjCtx.fillStyle = '#e5ded2';
  mjCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 65; i++) {
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    const rad = 18 + Math.random() * 52;
    const g = mjCtx.createRadialGradient(px, py, 2, px, py, rad);
    g.addColorStop(0, 'rgba(130, 108, 86, 0.28)');
    g.addColorStop(1, 'rgba(130, 108, 86, 0)');
    mjCtx.fillStyle = g;
    mjCtx.beginPath();
    mjCtx.arc(px, py, rad, 0, Math.PI * 2);
    mjCtx.fill();
  }
  for (let i = 0; i < 4200; i++) {
    mjCtx.fillStyle = Math.random() > 0.5 ? 'rgba(92,76,60,0.16)' : 'rgba(255,255,255,0.12)';
    mjCtx.fillRect(Math.random() * 512, Math.random() * 512, 2.2, 2.2);
  }
  // Darker damp soot along bottom plinth
  const botGrime = mjCtx.createLinearGradient(0, 410, 0, 512);
  botGrime.addColorStop(0, 'rgba(65,54,44,0)');
  botGrime.addColorStop(1, 'rgba(65,54,44,0.42)');
  mjCtx.fillStyle = botGrime;
  mjCtx.fillRect(0, 410, 512, 102);

  const masjidWall = new THREE.CanvasTexture(mjCanvas);
  masjidWall.colorSpace = THREE.SRGBColorSpace;
  masjidWall.wrapS = THREE.RepeatWrapping;
  masjidWall.wrapT = THREE.RepeatWrapping;
  masjidWall.anisotropy = maxAnisotropy;

  // 5C. Black & Yellow Striped Indian Electric / Traffic Signal Pole Texture
  const [spCanvas, spCtx] = makeCanvas(64, 256);
  spCtx.fillStyle = '#e5e2dc';
  spCtx.fillRect(0, 0, 64, 256);
  const bands: Array<[number, number, string]> = [
    [130, 26, '#eab308'],
    [156, 26, '#1f2124'],
    [182, 26, '#eab308'],
    [208, 26, '#1f2124'],
    [234, 22, '#eab308'],
  ];
  for (const [by, bh, col] of bands) {
    spCtx.fillStyle = col;
    spCtx.fillRect(0, by, 64, bh);
  }
  const stripedPole = new THREE.CanvasTexture(spCanvas);
  stripedPole.colorSpace = THREE.SRGBColorSpace;
  stripedPole.wrapS = THREE.RepeatWrapping;
  stripedPole.wrapT = THREE.ClampToEdgeWrapping;
  stripedPole.anisotropy = maxAnisotropy;

  // 6. Luxury Mall & CyberHub Curtain-Wall Glass + Warm/Cyan Atrium Emissive
  const [mallCanvas, mallCtx] = makeCanvas(512, 512);
  const [mallEmCanvas, mallEmCtx] = makeCanvas(512, 512);
  mallCtx.fillStyle = '#091524';
  mallCtx.fillRect(0, 0, 512, 512);
  mallEmCtx.fillStyle = '#000000';
  mallEmCtx.fillRect(0, 0, 512, 512);

  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const g = mallCtx.createLinearGradient(x, y, x + 60, y + 60);
      g.addColorStop(0, (x + y) % 128 === 0 ? '#1f4e78' : '#143656');
      g.addColorStop(1, '#0b1e33');
      mallCtx.fillStyle = g;
      mallCtx.fillRect(x + 3, y + 3, 58, 58);

      const isGroundAtrium = y >= 384;
      const isLit = isGroundAtrium || (x + y * 3) % 192 === 0 || (x * 5 + y) % 256 === 0;
      if (isLit) {
        const eg = mallEmCtx.createLinearGradient(x, y, x, y + 60);
        eg.addColorStop(0, isGroundAtrium ? '#fef3c7' : '#bae6fd');
        eg.addColorStop(1, isGroundAtrium ? '#f59e0b' : '#0369a1');
        mallEmCtx.fillStyle = eg;
        mallEmCtx.fillRect(x + 4, y + 4, 56, 56);
      }
    }
  }
  const mallGlass = new THREE.CanvasTexture(mallCanvas);
  mallGlass.colorSpace = THREE.SRGBColorSpace;
  mallGlass.wrapS = THREE.RepeatWrapping;
  mallGlass.wrapT = THREE.RepeatWrapping;
  mallGlass.anisotropy = maxAnisotropy;

  const mallEmissive = new THREE.CanvasTexture(mallEmCanvas);
  mallEmissive.colorSpace = THREE.SRGBColorSpace;
  mallEmissive.wrapS = THREE.RepeatWrapping;
  mallEmissive.wrapT = THREE.RepeatWrapping;
  mallEmissive.anisotropy = maxAnisotropy;

  // 7. Distant Skyline High-Rise Window Grid Emissive Texture
  const [skyCanvas, skyCtx] = makeCanvas(512, 512);
  skyCtx.fillStyle = '#060a12';
  skyCtx.fillRect(0, 0, 512, 512);
  for (let row = 10; row < 502; row += 12) {
    if (row % 48 === 10) continue;
    for (let col = 10; col < 502; col += 12) {
      const seed = (row * 17 + col * 31) % 23;
      if (seed < 7) {
        skyCtx.fillStyle = seed === 0 ? '#fde68a' : seed < 4 ? '#f59e0b' : '#7dd3fc';
        skyCtx.fillRect(col, row, 6, 4);
      }
    }
  }
  const skylineEmissive = new THREE.CanvasTexture(skyCanvas);
  skylineEmissive.colorSpace = THREE.SRGBColorSpace;
  skylineEmissive.wrapS = THREE.RepeatWrapping;
  skylineEmissive.wrapT = THREE.RepeatWrapping;

  // 8. Lush Sunlit North-Indian Meadow Turf & Warm Earth Grain (512x512 seamless)
  const [grassCanvas, grassCtx] = makeCanvas(512, 512);
  grassCtx.fillStyle = '#536238';
  grassCtx.fillRect(0, 0, 512, 512);

  // Helper to paint wrapped shapes across tile edges for seamless tiling
  const drawWrapped = (fn: (ox: number, oy: number) => void) => {
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        fn(ox, oy);
      }
    }
  };

  // Broad soft radial blotches for natural dusty earth vs olive turf variation
  let gSeed = 4219;
  const gRand = () => {
    gSeed = (gSeed * 16807) % 2147483647;
    return (gSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 140; i++) {
    const cx = gRand() * 512;
    const cy = gRand() * 512;
    const rad = 28 + gRand() * 68;
    const p = gRand();
    const rgba =
      p > 0.62
        ? 'rgba(84, 96, 48, 0.22)' // olive scrub grass patch
        : p > 0.3
          ? 'rgba(130, 106, 70, 0.20)' // sunlit dry soil
          : 'rgba(72, 58, 39, 0.20)'; // darker damp earth
    drawWrapped((ox, oy) => {
      if (cx + ox < -rad || cx + ox > 512 + rad || cy + oy < -rad || cy + oy > 512 + rad) return;
      const gr = grassCtx.createRadialGradient(cx + ox, cy + oy, 2, cx + ox, cy + oy, rad);
      gr.addColorStop(0, rgba);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      grassCtx.fillStyle = gr;
      grassCtx.beginPath();
      grassCtx.arc(cx + ox, cy + oy, rad, 0, Math.PI * 2);
      grassCtx.fill();
    });
  }

  // Fine mineral grain & subtle pebbles (1-2px rounded dots, never chunky squares)
  for (let i = 0; i < 9500; i++) {
    const gx = gRand() * 512;
    const gy = gRand() * 512;
    const r = 0.6 + gRand() * 1.1;
    const pick = gRand();
    grassCtx.fillStyle =
      pick > 0.72
        ? 'rgba(156, 134, 96, 0.35)'
        : pick > 0.42
          ? 'rgba(90, 96, 52, 0.38)'
          : 'rgba(62, 48, 32, 0.34)';
    grassCtx.beginPath();
    grassCtx.arc(gx, gy, r, 0, Math.PI * 2);
    grassCtx.fill();
  }

  // Crisp wispy dry & olive grass blades
  grassCtx.lineWidth = 1.0;
  for (let i = 0; i < 2400; i++) {
    const bx = gRand() * 512;
    const by = gRand() * 512;
    const ang = -Math.PI / 2 + (gRand() - 0.5) * 1.3;
    const len = 3 + gRand() * 7;
    grassCtx.strokeStyle =
      gRand() > 0.45 ? 'rgba(104, 114, 58, 0.34)' : 'rgba(148, 124, 78, 0.28)';
    grassCtx.beginPath();
    grassCtx.moveTo(bx, by);
    grassCtx.lineTo(bx + Math.cos(ang) * len, by + Math.sin(ang) * len);
    grassCtx.stroke();
  }

  const grassGround = new THREE.CanvasTexture(grassCanvas);
  grassGround.colorSpace = THREE.SRGBColorSpace;
  grassGround.wrapS = THREE.RepeatWrapping;
  grassGround.wrapT = THREE.RepeatWrapping;
  grassGround.repeat.set(260, 260);
  grassGround.anisotropy = maxAnisotropy;

  // 9. Soft Radial Contact Shadow Disc
  const [shadCanvas, shadCtx] = makeCanvas(128, 128);
  const sGrad = shadCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.75)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.35)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  shadCtx.fillStyle = sGrad;
  shadCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  // 10. Soft Twin-Projector Headlight Ground Cone Texture
  const [hlCanvas, hlCtx] = makeCanvas(256, 256);
  hlCtx.clearRect(0, 0, 256, 256);
  for (const cx of [86, 170]) {
    const g = hlCtx.createRadialGradient(cx, 238, 4, cx, 110, 130);
    g.addColorStop(0, 'rgba(255, 250, 224, 0.72)');
    g.addColorStop(0.45, 'rgba(254, 240, 199, 0.24)');
    g.addColorStop(1, 'rgba(254, 240, 199, 0)');
    hlCtx.fillStyle = g;
    hlCtx.beginPath();
    hlCtx.moveTo(cx - 12, 245);
    hlCtx.lineTo(cx - 78, 10);
    hlCtx.lineTo(cx + 78, 10);
    hlCtx.lineTo(cx + 12, 245);
    hlCtx.closePath();
    hlCtx.fill();
  }
  const headlightBeam = new THREE.CanvasTexture(hlCanvas);
  headlightBeam.colorSpace = THREE.SRGBColorSpace;

  // 11. Warm Sodium-Amber Streetlamp Ground Pool Texture
  const [poolCanvas, poolCtx] = makeCanvas(128, 128);
  const pGrad = poolCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  pGrad.addColorStop(0, 'rgba(255, 214, 130, 0.58)');
  pGrad.addColorStop(0.45, 'rgba(251, 182, 65, 0.22)');
  pGrad.addColorStop(1, 'rgba(251, 182, 65, 0)');
  poolCtx.fillStyle = pGrad;
  poolCtx.fillRect(0, 0, 128, 128);
  const streetLightPool = new THREE.CanvasTexture(poolCanvas);
  streetLightPool.colorSpace = THREE.SRGBColorSpace;

  return {
    asphalt,
    asphaltNormal,
    asphaltPuddles,
    cobblestone,
    cobblestoneNormal,
    footpath,
    sandstone,
    sandstoneNormal,
    buildingFacade,
    buildingFacadeNormal,
    buildingEmissive,
    masjidWall,
    stripedPole,
    mallGlass,
    mallEmissive,
    skylineEmissive,
    grassGround,
    contactShadow,
    headlightBeam,
    streetLightPool,
    dispose: () => {
      asphalt.dispose();
      asphaltNormal.dispose();
      asphaltPuddles.dispose();
      cobblestone.dispose();
      cobblestoneNormal.dispose();
      footpath.dispose();
      sandstone.dispose();
      sandstoneNormal.dispose();
      buildingFacade.dispose();
      buildingFacadeNormal.dispose();
      buildingEmissive.dispose();
      masjidWall.dispose();
      stripedPole.dispose();
      mallGlass.dispose();
      mallEmissive.dispose();
      skylineEmissive.dispose();
      grassGround.dispose();
      contactShadow.dispose();
      headlightBeam.dispose();
      streetLightPool.dispose();
    },
  };
}

export function createSignboardTexture(
  text: string,
  bgColor = '#0c1220',
  accentColor = '#f59e0b',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 128);
  const bg = ctx.createLinearGradient(0, 0, 512, 128);
  bg.addColorStop(0, bgColor);
  bg.addColorStop(1, '#120f0b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 112);

  const upper = text.toUpperCase();
  let fontSize = 38;
  ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
  while (fontSize > 20 && ctx.measureText(upper).width > 456) {
    fontSize -= 2;
    ctx.font = `bold ${fontSize}px "Outfit", sans-serif`;
  }
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(upper, 256, 66, 460);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createLicensePlateTexture(
  plate = 'HR 26 DK 0001',
  maxAnisotropy = 4,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 28, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 14, 38);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plate, 142, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createNameplateTexture(name: string, sub = 'HR-26'): THREE.CanvasTexture {
  const label = `${name} · ${sub}`;
  const [, measureCtx] = makeCanvas(64, 64);
  measureCtx.font = 'bold 22px "Outfit", sans-serif';
  const textW = measureCtx.measureText(label).width;
  const width = Math.max(256, Math.min(512, Math.ceil(textW + 56)));
  const height = 64;
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(12, 15, 20, 0.86)';
  ctx.beginPath();
  ctx.roundRect(6, 6, width - 12, height - 12, 12);
  ctx.fill();

  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width * 0.5, height * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
