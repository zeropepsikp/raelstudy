// ============================================================================
//  배경 렌더러 — 모두 코드로 그리는 벡터 아트(외부 이미지/AI 불필요).
//  각 함수 시그니처: draw(ctx, W, H, t, palette)
//    t = 영상 시작부터의 초(애니메이션용), palette = THEMES 항목
// ============================================================================

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sky(ctx, W, H, palette) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, palette.sky[0]);
  g.addColorStop(1, palette.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function roundedBlob(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// --------------------------- 🏝️ 동물의 숲 ---------------------------
function animalcrossing(ctx, W, H, t, palette) {
  sky(ctx, W, H, palette);
  // 해
  roundedBlob(ctx, W * 0.78, H * 0.16, 90, 'rgba(255,236,150,0.95)');
  roundedBlob(ctx, W * 0.78, H * 0.16, 130, 'rgba(255,236,150,0.25)');
  // 구름
  const cx = (t * 18) % (W + 400) - 200;
  for (const [ox, oy, s] of [[0, 0, 1], [120, 30, 0.7]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(cx + ox, H * 0.12 + oy, 46 * s, 0, 7);
    ctx.arc(cx + ox + 55 * s, H * 0.12 + oy, 60 * s, 0, 7);
    ctx.arc(cx + ox + 120 * s, H * 0.12 + oy, 46 * s, 0, 7);
    ctx.fill();
  }
  // 둥근 언덕들
  const hills = [['#a7e06a', H * 0.62, W * 0.9], ['#8ed257', H * 0.72, W * 1.1], ['#7ac24a', H * 0.82, W * 1.3]];
  for (const [c, y, r] of hills) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(W * 0.5, y + r, r, r, 0, Math.PI, Math.PI * 2);
    ctx.fill();
  }
  // 땅
  ctx.fillStyle = '#7ac24a';
  ctx.fillRect(0, H * 0.78, W, H * 0.22);
  // 강
  ctx.fillStyle = '#7fd0ff';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.9);
  ctx.bezierCurveTo(W * 0.3, H * 0.86, W * 0.7, H * 0.96, W, H * 0.9);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.fill();
  // 작은 집
  ctx.fillStyle = '#fff3e0';
  ctx.fillRect(W * 0.12, H * 0.66, 120, 90);
  ctx.fillStyle = '#ff8a65';
  ctx.beginPath();
  ctx.moveTo(W * 0.12 - 14, H * 0.66);
  ctx.lineTo(W * 0.12 + 60, H * 0.6);
  ctx.lineTo(W * 0.12 + 134, H * 0.66);
  ctx.fill();
  // 나무들
  for (const tx of [W * 0.7, W * 0.86]) {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(tx - 10, H * 0.62, 20, 70);
    roundedBlob(ctx, tx, H * 0.6, 48, '#5fb84a');
    roundedBlob(ctx, tx - 28, H * 0.63, 34, '#69c455');
    roundedBlob(ctx, tx + 28, H * 0.63, 34, '#69c455');
  }
  // 떠다니는 나뭇잎
  const r = mulberry32(7);
  for (let i = 0; i < 10; i++) {
    const bx = r() * W;
    const by = (r() * H + t * (20 + r() * 20)) % H;
    ctx.fillStyle = 'rgba(120,200,90,0.6)';
    ctx.beginPath();
    ctx.ellipse(bx + Math.sin(t + i) * 12, by, 9, 5, t + i, 0, 7);
    ctx.fill();
  }
}

// --------------------------- 🌊 바닷속 ---------------------------
function ocean(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#33c9e8');
  g.addColorStop(1, '#0b4d8c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 빛줄기
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x = (i / 5) * W + Math.sin(t * 0.3 + i) * 40;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 120, 0);
    ctx.lineTo(x + 260, H);
    ctx.lineTo(x + 60, H);
    ctx.fill();
  }
  ctx.restore();
  // 모래 바닥
  ctx.fillStyle = '#e9d9a8';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.9);
  ctx.bezierCurveTo(W * 0.3, H * 0.86, W * 0.7, H * 0.94, W, H * 0.88);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  // 해초
  for (const bx of [W * 0.15, W * 0.3, W * 0.82, W * 0.92]) {
    ctx.strokeStyle = '#2f9e6a';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, H * 0.9);
    for (let s = 1; s <= 4; s++) {
      ctx.lineTo(bx + Math.sin(t * 2 + s) * 18, H * 0.9 - s * 45);
    }
    ctx.stroke();
  }
  // 거품
  const r = mulberry32(21);
  for (let i = 0; i < 22; i++) {
    const bx = r() * W;
    const by = H - ((r() * H + t * (40 + r() * 50)) % H);
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(bx + Math.sin(t + i) * 10, by, 4 + r() * 6, 0, 7);
    ctx.fill();
  }
  // 물고기 한 마리
  const fx = (t * 90) % (W + 200) - 100;
  ctx.fillStyle = '#ff9f43';
  ctx.beginPath();
  ctx.ellipse(fx, H * 0.4, 34, 20, 0, 0, 7);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx - 34, H * 0.4);
  ctx.lineTo(fx - 60, H * 0.4 - 18);
  ctx.lineTo(fx - 60, H * 0.4 + 18);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(fx + 16, H * 0.4 - 5, 5, 0, 7); ctx.fill();
}

// --------------------------- 🚀 우주 ---------------------------
function space(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c1033');
  g.addColorStop(1, '#241a52');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 별 (반짝임)
  const r = mulberry32(99);
  for (let i = 0; i < 120; i++) {
    const x = r() * W, y = r() * H;
    const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
    ctx.fillStyle = `rgba(255,255,255,${a})`;
    ctx.fillRect(x, y, 2 + (i % 3 === 0 ? 1 : 0), 2);
  }
  // 행성 (고리 포함)
  ctx.save();
  ctx.translate(W * 0.72, H * 0.22);
  ctx.fillStyle = '#ff8e72';
  ctx.beginPath(); ctx.arc(0, 0, 80, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.arc(-24, -20, 80, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,128,0.8)';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 0, 130, 36, -0.4, 0, 7); ctx.stroke();
  ctx.restore();
  // 달
  roundedBlob(ctx, W * 0.2, H * 0.34, 50, '#dfe6ff');
  roundedBlob(ctx, W * 0.17, H * 0.32, 12, 'rgba(150,160,210,0.6)');
  roundedBlob(ctx, W * 0.24, H * 0.37, 8, 'rgba(150,160,210,0.6)');
  // 혜성
  const px = (t * 160) % (W + 400) - 200;
  const py = H * 0.55 - px * 0.15 + 200;
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - 120, py + 22); ctx.stroke();
  roundedBlob(ctx, px, py, 9, '#fff');
}

// --------------------------- 🍭 사탕 나라 ---------------------------
function candy(ctx, W, H, t) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffd6f5');
  g.addColorStop(1, '#ffe9c7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // 솜사탕 언덕
  for (const [c, y, r] of [['#ffc2e2', H * 0.7, W * 0.9], ['#ffb3d9', H * 0.8, W * 1.2]]) {
    ctx.fillStyle = c;
    ctx.beginPath(); ctx.ellipse(W * 0.5, y + r, r, r, 0, Math.PI, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffb3d9';
  ctx.fillRect(0, H * 0.82, W, H * 0.18);
  // 막대사탕
  for (const [lx, ly, hue] of [[W * 0.16, H * 0.6, 0], [W * 0.84, H * 0.58, 200]]) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx, ly + 150); ctx.stroke();
    ctx.save(); ctx.translate(lx, ly);
    for (let a = 0; a < 7; a += 0.5) {
      ctx.strokeStyle = a % 1 < 0.5 ? `hsl(${hue},90%,70%)` : '#fff';
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(0, 0, 6 + a * 4.5, a, a + 0.55); ctx.stroke();
    }
    ctx.restore();
  }
  // 떠다니는 하트/별
  const r = mulberry32(33);
  for (let i = 0; i < 14; i++) {
    const bx = r() * W;
    const by = H - ((r() * H + t * (25 + r() * 30)) % H);
    ctx.fillStyle = i % 2 ? 'rgba(255,120,170,0.7)' : 'rgba(255,210,120,0.8)';
    ctx.font = `${20 + r() * 18}px serif`;
    ctx.fillText(i % 2 ? '♥' : '★', bx, by);
  }
}

export const BACKGROUND_RENDERERS = { animalcrossing, ocean, space, candy };
