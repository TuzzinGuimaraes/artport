import * as THREE from 'three';

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Letreiro luminoso superior da TARDIS (substituindo "POLICE PUBLIC CALL BOX").
 * Texto pedido: "Artur Guimaraes Portfolio Hub Welcome!"
 */
export function createTopSignTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 160);

  // Fundo preto fosco de acrílico retroiluminado
  const bg = ctx.createLinearGradient(0, 0, 0, 160);
  bg.addColorStop(0, '#05080f');
  bg.addColorStop(0.5, '#0b101c');
  bg.addColorStop(1, '#04070d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 160);

  // Moldura interna sutil
  ctx.strokeStyle = 'rgba(255, 245, 224, 0.24)';
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, 1004, 140);

  // Halo luminoso suave atrás do texto
  const glow = ctx.createRadialGradient(512, 80, 40, 512, 80, 480);
  glow.addColorStop(0, 'rgba(255, 248, 228, 0.14)');
  glow.addColorStop(1, 'rgba(255, 248, 228, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1024, 160);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Linha principal (estilo "POLICE BOX" condensado clássico)
  ctx.shadowColor = 'rgba(255, 244, 214, 0.9)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff9ec';
  ctx.font = '700 66px "Oswald", "Arial Narrow", sans-serif';
  ctx.fillText('ARTUR GUIMARAES', 512, 60);

  // Subtítulo luminoso estilo "PUBLIC CALL"
  ctx.shadowBlur = 10;
  ctx.fillStyle = '#ffe5b4';
  ctx.font = '600 30px "Oswald", "Inter", sans-serif';
  ctx.fillText('PORTFOLIO HUB   •   WELCOME!', 512, 120);

  return finalizeTexture(canvas);
}

/**
 * Placa branca clássica "PULL TO OPEN" da porta esquerda — adaptada ao portfólio.
 */
export function createPullToOpenTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 640);

  // Fundo esmalte envelhecido
  const grad = ctx.createLinearGradient(0, 0, 512, 640);
  grad.addColorStop(0, '#f3efe4');
  grad.addColorStop(0.5, '#e8e2d2');
  grad.addColorStop(1, '#dcd4c0');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 640);

  // Moldura dupla preta
  ctx.strokeStyle = '#141a24';
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, 472, 600);
  ctx.lineWidth = 4;
  ctx.strokeRect(38, 38, 436, 564);

  ctx.fillStyle = '#111620';
  ctx.textAlign = 'center';

  ctx.font = '700 44px "Oswald", sans-serif';
  ctx.fillText('PORTFOLIO HUB', 256, 106);

  ctx.fillRect(72, 128, 368, 4);

  ctx.font = '700 48px "Oswald", sans-serif';
  ctx.fillText('FREE', 256, 192);
  ctx.font = '600 28px "Oswald", sans-serif';
  ctx.fillText('FOR USE OF VISITORS', 256, 232);

  ctx.font = '500 25px "Inter", sans-serif';
  ctx.fillText('PROJECTS, DEMOS', 256, 300);
  ctx.fillText('& FRONTEND EXPERIMENTS', 256, 336);
  ctx.fillText('AVAILABLE INSIDE.', 256, 372);

  ctx.fillRect(100, 412, 312, 3);

  ctx.font = '700 42px "Oswald", sans-serif';
  ctx.fillText('CLICK TO OPEN', 256, 478);

  ctx.font = '600 26px "Oswald", sans-serif';
  ctx.fillStyle = '#1c3c6e';
  ctx.fillText('BIGGER ON THE INSIDE', 256, 536);

  return finalizeTexture(canvas);
}

/**
 * Emblema circular estilo St. John Ambulance (porta direita da TARDIS do 12º Doctor).
 */
export function createStJohnBadgeTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);

  // Círculo preto de fundo
  ctx.beginPath();
  ctx.arc(128, 128, 118, 0, Math.PI * 2);
  ctx.fillStyle = '#0f131b';
  ctx.fill();

  // Anel externo branco
  ctx.beginPath();
  ctx.arc(128, 128, 112, 0, Math.PI * 2);
  ctx.strokeStyle = '#ece6d8';
  ctx.lineWidth = 8;
  ctx.stroke();

  // Anel interno
  ctx.beginPath();
  ctx.arc(128, 128, 76, 0, Math.PI * 2);
  ctx.strokeStyle = '#ece6d8';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Cruz de Malta simplificada ao centro
  ctx.save();
  ctx.translate(128, 128);
  ctx.fillStyle = '#ece6d8';
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(-22, -62);
    ctx.lineTo(0, -48);
    ctx.lineTo(22, -62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Pequeno texto ao redor (pontos decorativos)
  ctx.fillStyle = '#ece6d8';
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const x = 128 + Math.cos(angle) * 94;
    const y = 128 + Math.sin(angle) * 94;
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

/**
 * Textura de madeira pintada em azul TARDIS clássico (St. John / Capaldi Prussian Blue).
 */
export function createTardisWoodTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#0f305e';
  ctx.fillRect(0, 0, 512, 512);

  // Veios sutis de madeira pintada
  for (let i = 0; i < 240; i++) {
    const x = Math.random() * 512;
    const w = 1 + Math.random() * 3;
    const alpha = 0.03 + Math.random() * 0.06;
    ctx.fillStyle = Math.random() > 0.5 ? `rgba(4, 15, 34, ${alpha})` : `rgba(38, 86, 156, ${alpha})`;
    ctx.fillRect(x, 0, w, 512);
  }

  // Leve desgaste nas bordas
  const vig = ctx.createRadialGradient(256, 256, 120, 256, 256, 360);
  vig.addColorStop(0, 'rgba(32, 74, 134, 0.08)');
  vig.addColorStop(1, 'rgba(3, 10, 22, 0.28)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 512, 512);

  return finalizeTexture(canvas, 1, 1);
}

/**
 * Anéis Gallifreyan circulares brilhantes suspensos acima do console do 12º Doctor.
 */
export function createGallifreyanRingTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  ctx.clearRect(0, 0, 1024, 1024);

  const cx = 512;
  const cy = 512;

  ctx.strokeStyle = '#ff9c38';
  ctx.shadowColor = '#ff7b1c';
  ctx.shadowBlur = 18;

  // Anéis concêntricos principais
  [470, 442, 376, 354].forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.lineWidth = i % 2 === 0 ? 5 : 2.5;
    ctx.stroke();
  });

  // Glifos circulares de Gallifrey ao longo do anel
  const glyphCount = 18;
  for (let i = 0; i < glyphCount; i++) {
    const angle = (i / glyphCount) * Math.PI * 2;
    const rCenter = 409;
    const gx = cx + Math.cos(angle) * rCenter;
    const gy = cy + Math.sin(angle) * rCenter;
    const radius = 16 + (i % 3) * 7;

    ctx.beginPath();
    ctx.arc(gx, gy, radius, 0, Math.PI * 2);
    ctx.lineWidth = 3;
    ctx.stroke();

    // Círculo interno excêntrico
    ctx.beginPath();
    ctx.arc(
      gx + Math.cos(angle + 1.2) * (radius * 0.35),
      gy + Math.sin(angle + 1.2) * (radius * 0.35),
      radius * 0.42,
      0,
      Math.PI * 2
    );
    ctx.lineWidth = 2;
    ctx.stroke();

    // Linhas radiais conectando glifos
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 354, cy + Math.sin(angle) * 354);
      ctx.lineTo(cx + Math.cos(angle) * 470, cy + Math.sin(angle) * 470);
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Pontos orbitais
    const dotAngle = angle + Math.PI / glyphCount;
    ctx.fillStyle = '#ffd584';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(dotAngle) * 412, cy + Math.sin(dotAngle) * 412, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas);
}

/**
 * Quadros-negros icônicos do 12º Doctor (Peter Capaldi) com equações em giz e desenhos Gallifreyan.
 */
export function createChalkboardTexture(variant: 0 | 1): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 640);

  // Fundo ardósia escuro
  ctx.fillStyle = '#181c20';
  ctx.fillRect(0, 0, 1024, 640);

  // Poeira de giz apagado
  for (let i = 0; i < 90; i++) {
    const x = Math.random() * 1024;
    const y = Math.random() * 640;
    const r = 30 + Math.random() * 90;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(235, 240, 245, 0.035)');
    g.addColorStop(1, 'rgba(235, 240, 245, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.strokeStyle = 'rgba(238, 240, 232, 0.78)';
  ctx.fillStyle = 'rgba(242, 242, 234, 0.86)';
  ctx.lineWidth = 2.5;

  if (variant === 0) {
    ctx.font = 'italic 34px "Georgia", serif';
    ctx.fillText('TIME VORTEX MANIFOLD  Δt = γ·Δt₀', 56, 92);
    ctx.font = '26px "Georgia", serif';
    ctx.fillText('∫ (space × time) dΩ  →  BIGGER ON THE INSIDE', 56, 152);
    ctx.fillText('g_μν + Λg_μν = (8πG/c⁴) T_μν', 56, 214);

    // Diagrama Gallifreyan em giz à direita
    ctx.beginPath();
    ctx.arc(790, 320, 145, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(790, 320, 92, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(835, 285, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(740, 355, 32, 0, Math.PI * 2);
    ctx.stroke();

    // Rabiscos de notas do 12º Doctor
    ctx.font = 'italic 30px "Georgia", serif';
    ctx.fillStyle = 'rgba(255, 214, 140, 0.85)';
    ctx.fillText('"NEVER BE CRUEL, NEVER BE COWARDLY."', 56, 492);
    ctx.fillStyle = 'rgba(242, 242, 234, 0.75)';
    ctx.font = '24px "Georgia", serif';
    ctx.fillText('— ARTUR GUIMARAES // PORTFOLIO CONSOLE v12', 56, 558);
  } else {
    ctx.font = 'italic 36px "Georgia", serif';
    ctx.fillText('THE BOOTSTRAP PARADOX', 58, 94);
    ctx.font = '26px "Georgia", serif';
    ctx.fillText('Who really composed Beethoven’s 5th?', 58, 150);
    ctx.fillText('frontend → shaders → 60fps → infinity', 58, 224);

    // Onda senoidal / vórtice
    ctx.beginPath();
    for (let x = 60; x < 640; x += 6) {
      const y = 360 + Math.sin(x * 0.032) * 58 * Math.cos(x * 0.008);
      if (x === 60) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Órbita desenhada à direita
    ctx.beginPath();
    ctx.ellipse(810, 340, 130, 56, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(810, 340, 130, 56, 0.45, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(130, 232, 255, 0.82)';
    ctx.font = 'italic 28px "Georgia", serif';
    ctx.fillText('SELECT ANY MONITOR TO LAUNCH PROJECT ↗', 58, 530);
  }

  return finalizeTexture(canvas);
}

/**
 * Placa de latão gravada na estante central da galeria superior indicando o Currículo / Biblioteca.
 */
export function createLibraryPlaqueTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 112);

  const grad = ctx.createLinearGradient(0, 0, 512, 112);
  grad.addColorStop(0, '#5a3d1e');
  grad.addColorStop(0.5, '#8c6333');
  grad.addColorStop(1, '#4f3519');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 112);

  ctx.strokeStyle = '#ffd994';
  ctx.lineWidth = 5;
  ctx.strokeRect(8, 8, 496, 96);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3d6';
  ctx.font = '700 32px "Cinzel", serif';
  ctx.fillText('CURRICULUM • ARCHIVES', 256, 44);

  ctx.fillStyle = '#ffda96';
  ctx.font = '600 18px "Orbitron", monospace';
  ctx.fillText('CLICK BOOKSHELF TO READ', 256, 80);

  return finalizeTexture(canvas);
}

/**
 * Estantes de livros vintage da galeria superior do 12º Doctor (Capaldi).
 */
export function createBookshelfTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  // Fundo escuro da estante
  ctx.fillStyle = '#18110c';
  ctx.fillRect(0, 0, 512, 512);

  const spineColors = [
    '#5e221b',
    '#253a52',
    '#234532',
    '#6e491c',
    '#3e243d',
    '#7c351e',
    '#2c343f',
    '#574025',
    '#856634',
  ];

  const rows = 4;
  const rowH = 512 / rows;

  for (let r = 0; r < rows; r++) {
    const yBase = (r + 1) * rowH - 12;

    // Prateleira de madeira/latão
    ctx.fillStyle = '#3c291b';
    ctx.fillRect(0, yBase, 512, 12);
    ctx.fillStyle = '#6e4e2e';
    ctx.fillRect(0, yBase, 512, 3);

    let x = 6;
    let seed = (r + 1) * 37;
    while (x < 504) {
      seed = (seed * 9301 + 49297) % 233280;
      const rand = seed / 233280;
      const bw = 14 + Math.floor(rand * 20);
      const bh = 68 + Math.floor(((seed * 13) % 100) * 0.38);
      const color = spineColors[seed % spineColors.length];

      ctx.fillStyle = color;
      ctx.fillRect(x, yBase - bh, bw - 2, bh);

      // Detalhe dourado na lombada
      ctx.fillStyle = 'rgba(235, 195, 112, 0.55)';
      ctx.fillRect(x + 2, yBase - bh + 12, bw - 6, 3);
      ctx.fillRect(x + 2, yBase - 18, bw - 6, 2);

      // Sombra lateral
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x + bw - 4, yBase - bh, 2, bh);

      x += bw;
    }
  }

  return finalizeTexture(canvas, 2, 1);
}

/**
 * Parede inferior (ABAIXO do feixe de LED branco do mezanino, y = -1.55 -> +1.95):
 * Proporção 1:1 exata (640x512 repetido 12x = 4.45m x 3.55m por baia) com 4 colunas exatas
 * de hexágonos regulares sem emenda horizontal (fiel a tardis interior whole view.jpeg!).
 */
export function createRoundelWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(640, 512);

  // Fundo cobre-escuro metálico
  ctx.fillStyle = '#201612';
  ctx.fillRect(0, 0, 640, 512);

  // 4 colunas exatas por baia (dx = 160px) -> hexágonos perfeitamente regulares e sem emenda!
  const cols = 4;
  const dx = 640 / cols; // 160
  const hexR = dx / Math.sqrt(3); // 92.376
  const dy = hexR * 1.5; // 138.564

  const drawHex = (cx: number, cy: number, r: number) => {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  };

  for (let row = 0; row < 5; row++) {
    const offset = row % 2 === 0 ? 0 : dx * 0.5;
    for (let col = -1; col <= cols + 1; col++) {
      const cx = col * dx + offset;
      const cy = row * dy + 24;

      // Borda hexagonal externa em alto relevo cobre-escuro
      drawHex(cx, cy, hexR * 0.95);
      ctx.fillStyle = '#2f2019';
      ctx.fill();
      ctx.strokeStyle = '#7c5334';
      ctx.lineWidth = 6;
      ctx.stroke();

      // Anel luminoso interno em âmbar quente
      drawHex(cx, cy, hexR * 0.78);
      const rimGrad = ctx.createRadialGradient(cx, cy, hexR * 0.34, cx, cy, hexR * 0.8);
      rimGrad.addColorStop(0, '#3a2216');
      rimGrad.addColorStop(0.55, '#d97a28');
      rimGrad.addColorStop(0.84, '#ffe2a8');
      rimGrad.addColorStop(1, '#633012');
      ctx.fillStyle = rimGrad;
      ctx.fill();

      // Disco interno escuro acobreado no centro de cada hexágono
      ctx.beginPath();
      ctx.arc(cx, cy, hexR * 0.44, 0, Math.PI * 2);
      ctx.fillStyle = '#361f14';
      ctx.fill();
      ctx.strokeStyle = '#ffb85c';
      ctx.lineWidth = 5;
      ctx.stroke();
    }
  }

  return finalizeTexture(canvas, 12, 1);
}

/**
 * Parede superior (ACIMA do feixe de LED branco do mezanino, y = +1.95 -> +4.95):
 * Proporção 1:1 exata (768x512 = 1.50, repetido 12x = 4.45m x 3.00m por baia -> aspect 1.483)
 * garantindo roundels PERFEITAMENTE CIRCULARES (núcleo laranja + anel de pontinhos azul-branco)
 * sem qualquer deformação oval e alinhados às 12 baias entre nervuras!
 */
export function createUpperGalleryWallTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(768, 512);

  // Fundo cobre/pedra quente bem iluminado
  const bg = ctx.createLinearGradient(0, 0, 0, 512);
  bg.addColorStop(0, '#786050');
  bg.addColorStop(0.5, '#8f7462');
  bg.addColorStop(1, '#5d4a3f');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  // Moldura arquitetônica da baia (1 baia = 1 tile de 768x512)
  ctx.strokeStyle = 'rgba(32, 34, 44, 0.75)';
  ctx.lineWidth = 8;
  ctx.strokeRect(14, 18, 740, 476);

  // Dois roundels perfeitamente circulares ladeando o vão central da estante (x = 165 e x = 603)
  [165, 603].forEach((cx) => {
    const cy = 228;

    // Circuitos angulares escuros estilo Gallifrey
    ctx.strokeStyle = 'rgba(34, 38, 48, 0.78)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - 102, 466);
    ctx.lineTo(cx - 72, 336);
    ctx.lineTo(cx - 72, 128);
    ctx.lineTo(cx + 72, 128);
    ctx.lineTo(cx + 72, 336);
    ctx.lineTo(cx + 102, 466);
    ctx.stroke();

    // Acento laranja paralelo nos circuitos
    ctx.strokeStyle = 'rgba(235, 146, 60, 0.58)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 88, 466);
    ctx.lineTo(cx - 60, 336);
    ctx.lineTo(cx - 60, 142);
    ctx.lineTo(cx + 60, 142);
    ctx.lineTo(cx + 60, 336);
    ctx.lineTo(cx + 88, 466);
    ctx.stroke();

    // Base circular escura do roundel
    ctx.fillStyle = '#141924';
    ctx.beginPath();
    ctx.arc(cx, cy, 68, 0, Math.PI * 2);
    ctx.fill();

    // Núcleo laranja brilhante
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 38);
    core.addColorStop(0, '#fff7d6');
    core.addColorStop(0.45, '#ff9828');
    core.addColorStop(1, 'rgba(190, 72, 12, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, 38, 0, Math.PI * 2);
    ctx.fill();

    // Anel característico de pontos AZUL-BRANCO ao redor do núcleo laranja!
    ctx.fillStyle = '#8ad8ff';
    ctx.shadowColor = '#3eb0ff';
    ctx.shadowBlur = 10;
    for (let d = 0; d < 18; d++) {
      const a = (d / 18) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  });

  // Painel central sutil onde fica a estante de livros (x = 284..484)
  ctx.strokeStyle = 'rgba(42, 34, 28, 0.45)';
  ctx.lineWidth = 4;
  ctx.strokeRect(284, 114, 200, 360);

  return finalizeTexture(canvas, 12, 1);
}

/**
 * Moldura metálica gravada com padrões Gallifreyan ao redor da entrada da porta da TARDIS.
 */
export function createDoorFrameGallifreyTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 1024);

  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, '#8d867e');
  grad.addColorStop(0.5, '#b8b0a6');
  grad.addColorStop(1, '#7d7770');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 1024);

  // Bordas escuras da moldura
  ctx.strokeStyle = '#302c2a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 240, 1008);

  // Padrões circulares Gallifreyan gravados ao longo da moldura (como na foto à esquerda!)
  ctx.strokeStyle = 'rgba(54, 46, 40, 0.55)';
  ctx.lineWidth = 4;
  for (let y = 90; y < 980; y += 160) {
    ctx.beginPath();
    ctx.arc(128, y, 56, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, y, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(154, y - 22, 16, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(42, y + 62);
    ctx.lineTo(214, y - 62);
    ctx.stroke();
  }

  return finalizeTexture(canvas, 1, 1);
}

/**
 * Piso circular principal do 12º Doctor (cor taupe/bronze quente + placas perfuradas RETROILUMINADAS!).
 * Retorna { map, emissiveMap } para que os furinhos octogonais brilhem exatamente como em Capaldi-TARDIS.jpg!
 */
export function createMainConsoleFloorTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const [eCanvas, eCtx] = makeCanvas(1024, 1024);
  const cx = 512;
  const cy = 512;

  // Piso taupe-bronze quente claro (igual às fotos reais do estúdio da BBC!)
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
  bg.addColorStop(0, '#8d7362');
  bg.addColorStop(0.55, '#735e52');
  bg.addColorStop(1, '#584840');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Fundo preto no mapa emissivo (apenas os furos perfurados brilham!)
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, 1024, 1024);

  const drawPerforatedRing = (radius: number, stripLen: number, stripW: number) => {
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;

      [ctx, eCtx].forEach((c, isEmissive) => {
        c.save();
        c.translate(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius);
        c.rotate(angle + Math.PI / 2);

        if (!isEmissive) {
          c.fillStyle = '#6b5a50';
          c.fillRect(-stripLen / 2, -stripW / 2, stripLen, stripW);
          c.strokeStyle = '#3b302a';
          c.lineWidth = 3;
          c.strokeRect(-stripLen / 2, -stripW / 2, stripLen, stripW);
        }

        // Furos luminosos branco-dourados (retroiluminados por baixo do piso!)
        c.fillStyle = isEmissive ? '#ffe4b0' : '#fff2d2';
        for (let x = -stripLen / 2 + 12; x < stripLen / 2 - 8; x += 14) {
          for (let y = -stripW / 2 + 10; y < stripW / 2 - 6; y += 14) {
            c.beginPath();
            c.arc(x, y, 3.6, 0, Math.PI * 2);
            c.fill();
          }
        }
        c.restore();
      });
    }
  };

  drawPerforatedRing(195, 118, 44);
  drawPerforatedRing(350, 212, 54);

  // Emendas radiais sutis das chapas
  ctx.strokeStyle = 'rgba(42, 32, 28, 0.38)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110);
    ctx.lineTo(cx + Math.cos(a) * 512, cy + Math.sin(a) * 512);
    ctx.stroke();
  }

  return {
    map: finalizeTexture(canvas),
    emissiveMap: finalizeTexture(eCanvas),
  };
}

/**
 * Textura arquitetônica com profundidade e chapas radiais para o piso do SUBNÍVEL INFERIOR.
 */
export function createLowerSublevelFloorTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 1024);
  const cx = 512;
  const cy = 512;

  const bg = ctx.createRadialGradient(cx, cy, 180, cx, cy, 512);
  bg.addColorStop(0, '#3a2e28');
  bg.addColorStop(0.7, '#4f3d34');
  bg.addColorStop(1, '#664a38');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 1024);

  // Anéis concêntricos e divisórias radiais para dar perspectiva imediata ao subnível
  ctx.strokeStyle = 'rgba(26, 20, 18, 0.65)';
  ctx.lineWidth = 4;
  [340, 415, 485].forEach((r) => {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 300, cy + Math.sin(a) * 300);
    ctx.lineTo(cx + Math.cos(a) * 512, cy + Math.sin(a) * 512);
    ctx.stroke();
  }

  // Grades de ventilação metálicas ao redor do anel inferior
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 448, cy + Math.sin(a) * 448);
    ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = '#2d2522';
    ctx.fillRect(-34, -14, 68, 28);
    ctx.fillStyle = 'rgba(255, 178, 92, 0.35)';
    for (let x = -26; x <= 26; x += 10) {
      ctx.fillRect(x, -9, 5, 18);
    }
    ctx.restore();
  }

  return finalizeTexture(canvas);
}

/**
 * Letreiro invertido retroiluminado acima das portas internas creme da TARDIS (detalhe clássico!).
 */
export function createReversedTransomTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 96);
  ctx.fillStyle = '#0c0d12';
  ctx.fillRect(0, 0, 512, 96);

  ctx.save();
  // Espelhado horizontalmente — exatamente como visto de dentro da TARDIS nas fotos!
  ctx.translate(512, 0);
  ctx.scale(-1, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5dc';
  ctx.shadowColor = '#ffe0a3';
  ctx.shadowBlur = 10;
  ctx.font = '700 40px "Oswald", sans-serif';
  ctx.fillText('ARTUR GUIMARAES HUB', 256, 48);
  ctx.restore();

  return finalizeTexture(canvas);
}

/**
 * Painel de instrumentos detalhado para os 2 Consoles Laterais curvos com cadeiras.
 */
export function createSideConsoleTopTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(1024, 320);

  // Superfície metálica clara acinzentada (como na foto de referência!)
  const bg = ctx.createLinearGradient(0, 0, 0, 320);
  bg.addColorStop(0, '#9b9790');
  bg.addColorStop(0.5, '#7e7a74');
  bg.addColorStop(1, '#5d5a56');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1024, 320);

  ctx.strokeStyle = '#2d2b2b';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 1008, 304);

  // Dois grandes mostradores circulares escuros (como nos consoles laterais da foto)
  [300, 724].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(dx, 165, 68, 0, Math.PI * 2);
    ctx.fillStyle = '#1f2024';
    ctx.fill();
    ctx.strokeStyle = '#484644';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(dx, 165, 36, 0, Math.PI * 2);
    ctx.strokeStyle = '#c98838';
    ctx.lineWidth = 4;
    ctx.stroke();
  });

  // Bloco central de sliders & LEDs brilhantes (âmbar, branco, verde, azul)
  const ledColors = ['#ffbe4d', '#58f287', '#6be5ff', '#ff8b3d', '#fff4d4'];
  for (let i = 0; i < 14; i++) {
    const x = 408 + i * 15;
    ctx.fillStyle = '#25262a';
    ctx.fillRect(x, 78, 8, 110);
    ctx.fillStyle = ledColors[i % ledColors.length];
    ctx.fillRect(x - 1, 212, 10, 18);
  }

  // Botões luminosos nas extremidades esquerda e direita
  [80, 125, 170, 845, 890, 935].forEach((bx, idx) => {
    ctx.fillStyle = ledColors[(idx + 1) % ledColors.length];
    ctx.beginPath();
    ctx.arc(bx, 110, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#26282c';
    ctx.beginPath();
    ctx.arc(bx, 200, 18, 0, Math.PI * 2);
    ctx.fill();
  });

  return finalizeTexture(canvas);
}

/**
 * Textura de placa metálica com glifos Gallifreyan para os 3 anéis giratórios ("Whirligig of Time")
 * acima do console do 12º Doctor (inspirado diretamente nas referências 3D).
 */
export function createWhirligigDrumTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(2048, 256);

  // Fundo claro pedra/metal escovado (como em Capaldi-TARDIS.jpg e no modelo Blender!)
  ctx.fillStyle = '#c8c0b4';
  ctx.fillRect(0, 0, 2048, 256);

  const panels = 12;
  const pw = 2048 / panels;

  for (let i = 0; i < panels; i++) {
    const x0 = i * pw;
    const cx = x0 + pw / 2;
    const cy = 128;

    // Painel chanfrado claro de pedra/alumínio quente
    const grad = ctx.createLinearGradient(x0, 0, x0, 256);
    grad.addColorStop(0, '#dcd4c8');
    grad.addColorStop(0.5, '#cbc2b5');
    grad.addColorStop(1, '#b0a698');
    ctx.fillStyle = grad;
    ctx.fillRect(x0 + 4, 8, pw - 8, 240);

    ctx.strokeStyle = '#5a534c';
    ctx.lineWidth = 5;
    ctx.strokeRect(x0 + 4, 8, pw - 8, 240);

    // Glifo circular/hexagonal Gallifreyan gravado em preto/chumbo (como no vídeo de referência)
    ctx.save();
    ctx.strokeStyle = '#121418';
    ctx.fillStyle = '#121418';
    ctx.lineWidth = 4;

    const r = 68;
    if (i % 3 === 1) {
      // Hexágono externo
      ctx.beginPath();
      for (let s = 0; s < 6; s++) {
        const a = (s / 6) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Círculo interno + órbitas excêntricas + eixo diagonal
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
    ctx.stroke();

    const angle = (i * 1.15) % (Math.PI * 2);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * 24, cy + Math.sin(angle) * 24, 22, 0, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx - Math.cos(angle) * 28, cy - Math.sin(angle) * 20, 13, 0, Math.PI * 2);
    ctx.stroke();

    // Linha transversal característica dos símbolos do 12º Doctor
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(angle + 0.6) * 76, cy - Math.sin(angle + 0.6) * 76);
    ctx.lineTo(cx + Math.cos(angle + 0.6) * 76, cy + Math.sin(angle + 0.6) * 76);
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Pontos orbitais
    [0.3, 1.9, 3.6, 5.1].forEach((da, di) => {
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle + da) * (34 + di * 8), cy + Math.sin(angle + da) * (34 + di * 8), 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.restore();
  }

  return finalizeTexture(canvas, 1, 1);
}

/**
 * Circuitos Telepáticos iridescentes (Painel 4 da foto de referência — blocos trapezoidais violeta/ciano).
 */
export function createTelepathicCircuitsTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 384);

  ctx.fillStyle = '#4e4d4c';
  ctx.fillRect(0, 0, 512, 384);

  const rows = [
    { y: 18, h: 72, inset: 108, cols: 2 },
    { y: 104, h: 76, inset: 74, cols: 2 },
    { y: 194, h: 78, inset: 42, cols: 2 },
    { y: 286, h: 78, inset: 16, cols: 2 },
  ];

  rows.forEach((row, rIdx) => {
    const totalW = 512 - row.inset * 2;
    const gap = 14;
    const segW = (totalW - gap) / row.cols;

    for (let c = 0; c < row.cols; c++) {
      const x = row.inset + c * (segW + gap);
      const grad = ctx.createLinearGradient(x, row.y, x + segW, row.y + row.h);
      grad.addColorStop(0, rIdx % 2 === 0 ? '#8c7be8' : '#5bb9e6');
      grad.addColorStop(0.35, '#9d6be0');
      grad.addColorStop(0.68, '#55d1de');
      grad.addColorStop(1, '#c479cf');
      ctx.fillStyle = grad;
      ctx.fillRect(x, row.y, segW, row.h);

      // Textura orgânica psicodélica dentro dos pads telepáticos
      for (let k = 0; k < 10; k++) {
        const bx = x + ((k * 37 + rIdx * 29 + c * 53) % Math.max(20, segW - 14));
        const by = row.y + ((k * 19 + c * 23) % (row.h - 14));
        ctx.fillStyle = k % 2 === 0 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(65, 36, 130, 0.28)';
        ctx.beginPath();
        ctx.ellipse(bx + 8, by + 8, 18, 9, k * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = '#303236';
      ctx.lineWidth = 5;
      ctx.strokeRect(x, row.y, segW, row.h);
    }
  });

  return finalizeTexture(canvas);
}

/**
 * Poço circular azul com engrenagens ("Gallifreyan Pinball Machine" — Painel 1 da foto de referência).
 */
export function createCogwheelWellTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);

  // Fundo circular azul ciano brilhante
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 240);
  grad.addColorStop(0, '#44c8ff');
  grad.addColorStop(0.65, '#1988c9');
  grad.addColorStop(1, '#0b4475');
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  // Moldura metálica externa
  ctx.strokeStyle = '#75777a';
  ctx.lineWidth = 18;
  ctx.stroke();

  // Engrenagens metálicas prateadas/douradas internas
  const gears = [
    { x: 185, y: 200, r: 58, teeth: 14 },
    { x: 315, y: 185, r: 46, teeth: 12 },
    { x: 245, y: 315, r: 62, teeth: 16 },
    { x: 345, y: 295, r: 40, teeth: 10 },
    { x: 165, y: 300, r: 36, teeth: 10 },
  ];

  gears.forEach((g) => {
    ctx.save();
    ctx.translate(g.x, g.y);
    ctx.strokeStyle = '#d4d8df';
    ctx.fillStyle = '#9aa0a8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, g.r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, g.r * 0.52, 0, Math.PI * 2);
    ctx.stroke();

    for (let t = 0; t < g.teeth; t++) {
      const a = (t / g.teeth) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (g.r - 4), Math.sin(a) * (g.r - 4));
      ctx.lineTo(Math.cos(a) * (g.r + 9), Math.sin(a) * (g.r + 9));
      ctx.stroke();
    }

    // Eixo dourado central
    ctx.fillStyle = '#d4a652';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });

  return finalizeTexture(canvas);
}

/**
 * Scanner oval azul-turquesa com núcleo dourado (Painel 3 da foto de referência).
 */
export function createOvalScannerTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 256);
  ctx.clearRect(0, 0, 512, 256);

  ctx.save();
  ctx.translate(256, 128);
  ctx.scale(1, 0.5);

  const grad = ctx.createRadialGradient(0, 0, 18, 0, 0, 230);
  grad.addColorStop(0, '#36b8d8');
  grad.addColorStop(0.55, '#137b9c');
  grad.addColorStop(1, '#083a52');
  ctx.beginPath();
  ctx.arc(0, 0, 228, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.strokeStyle = '#7b7d80';
  ctx.lineWidth = 18;
  ctx.stroke();

  // Retícula orbital interna
  ctx.strokeStyle = 'rgba(180, 245, 255, 0.45)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 150, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-200, 0);
  ctx.lineTo(200, 0);
  ctx.moveTo(0, -200);
  ctx.lineTo(0, 200);
  ctx.stroke();

  // Disco dourado central (exatamente como no brinquedo oficial)
  ctx.fillStyle = '#e5b842';
  ctx.beginPath();
  ctx.arc(0, 0, 42, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return finalizeTexture(canvas);
}

/**
 * Teclado colorido matricial (Painel 6 da foto de referência — amarelo, laranja, vermelho, verde, azul).
 */
export function createRainbowKeyboardTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 320);

  ctx.fillStyle = '#25272b';
  ctx.fillRect(0, 0, 512, 320);
  ctx.strokeStyle = '#66696e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 310);

  const rowColors = ['#e6c840', '#eb9636', '#e04f3a', '#4fd177', '#42b8e8', '#7d7ae6'];
  const cols = 10;
  const rows = 6;
  const padX = 24;
  const padY = 24;
  const cellW = (512 - padX * 2) / cols;
  const cellH = (320 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = rowColors[r];
      ctx.fillRect(padX + c * cellW + 4, padY + r * cellH + 4, cellW - 8, cellH - 8);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(padX + c * cellW + 4, padY + r * cellH + 4, cellW - 8, 5);
    }
  }

  return finalizeTexture(canvas);
}

/**
 * Textura de grade metálica industrial para o piso elevado do console.
 */
export function createDeckGrateTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(0, 0, 512, 512);

  // Padrão de losangos/furos metálicos com sub-brilho âmbar
  for (let y = 0; y < 512; y += 32) {
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = '#101318';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 8, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 164, 72, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // Anéis estruturais
  ctx.strokeStyle = '#3c3834';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 504, 504);

  return finalizeTexture(canvas, 4, 4);
}
