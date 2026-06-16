// ============================================================================
//  슬라이드쇼 렌더러 — 생성된 동화 이미지들을 세로(1080×1920) 릴스로 합성.
//  켄번스(천천히 확대/이동) + 페이지 전환(크로스페이드) + 이중 자막(영어/한글).
// ============================================================================

const PALETTE = {
  panel: 'rgba(255,253,248,0.94)',
  ink: '#4a3b52',
  sub: '#8a7790',
  accent: '#ff7fa3',
  accentSoft: '#ffe3ec',
  gold: '#ffb84d',
};

const FONT = (size, weight = 800) =>
  `${weight} ${size}px "Pretendard", "Apple SD Gothic Neo", "Segoe UI", system-ui, sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (line && ctx.measureText(test).width > maxW) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrap(ctx, text, cx, topY, maxW, lineH) {
  const lines = wrapLines(ctx, text, maxW);
  lines.forEach((l, i) => ctx.fillText(l, cx, topY + i * lineH));
  return lines.length * lineH;
}

// 반투명 글씨 + 살짝 보이는 테두리(외곽선) — 자막을 투명하게 띄우는 핵심
function outlinedText(ctx, text, x, y, { size, weight = 800, fill, stroke, strokeW }) {
  ctx.font = FONT(size, weight);
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.lineWidth = strokeW ?? size * 0.06;
  ctx.strokeStyle = stroke;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function drawWrapOutlined(ctx, text, cx, topY, maxW, lineH, opts) {
  ctx.font = FONT(opts.size, opts.weight || 800);
  const lines = wrapLines(ctx, text, maxW);
  lines.forEach((l, i) => outlinedText(ctx, l, cx, topY + i * lineH, opts));
  return lines.length * lineH;
}

// 페이지 인덱스/진행도 계산
export function pageAt(story, tSec) {
  let acc = 0;
  for (let i = 0; i < story.pages.length; i++) {
    const d = story.pages[i].dur;
    if (tSec < acc + d) return { index: i, local: (tSec - acc) / d, start: acc };
    acc += d;
  }
  const last = story.pages.length - 1;
  return { index: last, local: 1, start: acc - story.pages[last].dur };
}

function drawCover(ctx, bmp, W, H, zoom, panX, panY, alpha) {
  const ir = bmp.width / bmp.height;
  const cr = W / H;
  let dw, dh;
  if (ir > cr) { dh = H * zoom; dw = dh * ir; }
  else { dw = W * zoom; dh = dw / ir; }
  const x = (W - dw) / 2 + panX;
  const y = (H - dh) / 2 + panY;
  ctx.globalAlpha = alpha;
  ctx.drawImage(bmp, x, y, dw, dh);
  ctx.globalAlpha = 1;
}

function drawPlaceholder(ctx, W, H, page) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#ffe3ec');
  g.addColorStop(1, '#e7f0ff');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.font = '200px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🧸', W / 2, H * 0.4);
  ctx.fillStyle = PALETTE.sub;
  ctx.font = FONT(34, 600);
  ctx.fillText('(이미지 생성 실패 — 토큰/네트워크 확인)', W / 2, H * 0.52);
}

function drawImageLayer(ctx, W, H, images, page) {
  const { index, local } = page;
  const zoom = 1.05 + local * 0.1;
  const dir = index % 2 === 0 ? 1 : -1;
  const panX = dir * (local - 0.5) * 40;
  const panY = -(local - 0.5) * 30;
  const cur = images[index];

  // 직전 페이지를 바닥에 깔고, 현재 페이지를 0.18 구간 동안 페이드인(크로스페이드)
  if (index > 0) {
    const prev = images[index - 1];
    if (prev?.bitmap) drawCover(ctx, prev.bitmap, W, H, 1.14, 0, 0, 1);
    else drawPlaceholder(ctx, W, H);
  }
  const alpha = index > 0 ? Math.min(1, local / 0.18) : 1;
  if (cur?.bitmap) drawCover(ctx, cur.bitmap, W, H, zoom, panX, panY, alpha);
  else if (index === 0) drawPlaceholder(ctx, W, H);
}

function drawTopRibbon(ctx, W, H) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(ctx, '📖 English Story Time', W / 2, H * 0.062, {
    size: 38, weight: 800,
    fill: 'rgba(255,255,255,0.5)', stroke: 'rgba(40,28,55,0.5)', strokeW: 3,
  });
}

function drawDots(ctx, W, H, total, index) {
  const r = 7;
  const gap = 26;
  const totalW = (total - 1) * gap;
  const x0 = W / 2 - totalW / 2;
  const y = H * 0.11;
  for (let i = 0; i < total; i++) {
    ctx.beginPath();
    ctx.arc(x0 + i * gap, y, i === index ? r + 2 : r, 0, 7);
    ctx.fillStyle = i === index ? PALETTE.accent : 'rgba(255,255,255,0.7)';
    ctx.fill();
  }
}

function drawCaption(ctx, W, H, story, page) {
  const p = story.pages[page.index];
  const cx = W / 2;
  const maxW = W * 0.86;
  const appear = Math.min(1, page.local / 0.12);
  const rise = (1 - appear) * 24;

  ctx.save();
  ctx.translate(0, rise);
  ctx.globalAlpha = appear;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  let y = H * 0.71;

  if (p.key) {
    outlinedText(ctx, '⭐ 오늘의 한 문장', cx, y, {
      size: 30, weight: 800,
      fill: 'rgba(255,214,236,0.62)', stroke: 'rgba(150,40,90,0.5)', strokeW: 3,
    });
    y += 48;
  }

  // 영어 — 반투명 글씨 + 살짝 보이는 테두리
  const enSize = p.key ? 60 : 52;
  const enH = drawWrapOutlined(ctx, p.en, cx, y, maxW, enSize * 1.2, {
    size: enSize, weight: 800,
    fill: p.key ? 'rgba(255,255,255,0.64)' : 'rgba(255,255,255,0.48)',
    stroke: p.key ? 'rgba(255,120,160,0.7)' : 'rgba(30,22,42,0.5)',
    strokeW: enSize * (p.key ? 0.06 : 0.05),
  });
  y += enH + 12;

  // 한글
  drawWrapOutlined(ctx, p.ko, cx, y, maxW, 46, {
    size: 38, weight: 600,
    fill: 'rgba(255,255,255,0.44)', stroke: 'rgba(30,22,42,0.45)', strokeW: 2.4,
  });

  if (p.ending && p.recap) {
    outlinedText(ctx, `오늘 배운 문장: ${p.recap}`, cx, H * 0.9, {
      size: 32, weight: 700,
      fill: 'rgba(255,228,150,0.62)', stroke: 'rgba(120,80,20,0.5)', strokeW: 2.6,
    });
  }
  ctx.restore();

  // 브랜드 칩 (반투명 외곽선 텍스트)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  outlinedText(
    ctx,
    `📚 Daily English · Lv.${story.sentence.level} #${String(story.sentence.index).padStart(2, '0')}`,
    cx, H * 0.957,
    { size: 27, weight: 700, fill: 'rgba(255,255,255,0.5)', stroke: 'rgba(20,15,30,0.5)', strokeW: 2.4 }
  );
}

// 자막/리본/점/그라데이션 오버레이 (이미지·영상 공통 사용)
export function drawOverlay(ctx, W, H, story, page) {
  const g = ctx.createLinearGradient(0, H * 0.58, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.32)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.58, W, H * 0.42);
  const gt = ctx.createLinearGradient(0, 0, 0, H * 0.16);
  gt.addColorStop(0, 'rgba(0,0,0,0.22)');
  gt.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gt;
  ctx.fillRect(0, 0, W, H * 0.16);
  drawTopRibbon(ctx, W, H);
  drawDots(ctx, W, H, story.pages.length, page.index);
  drawCaption(ctx, W, H, story, page);
}

export function drawStoryFrame(ctx, W, H, { story, images, tSec }) {
  const page = pageAt(story, tSec);
  drawImageLayer(ctx, W, H, images, page);
  drawOverlay(ctx, W, H, story, page);
}
