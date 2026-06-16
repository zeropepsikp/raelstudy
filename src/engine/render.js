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

function drawTopRibbon(ctx, W, H, story) {
  const text = '📖 English Story Time';
  ctx.font = FONT(36, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 56;
  const x = (W - w) / 2;
  const y = H * 0.045;
  const h = 70;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText(text, W / 2, y + h / 2 + 1);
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
  const x0 = W * 0.06;
  const pw = W * 0.88;
  const y0 = H * 0.7;
  const ph = H * 0.235;

  // 살짝 떠오르는 등장
  const rise = (1 - Math.min(1, page.local / 0.12)) * 30;
  ctx.save();
  ctx.translate(0, rise);
  ctx.globalAlpha = Math.min(1, page.local / 0.12);

  // 패널
  ctx.shadowColor = 'rgba(60,40,70,0.28)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, x0, y0, pw, ph, 40);
  ctx.fillStyle = PALETTE.panel;
  ctx.fill();
  ctx.shadowColor = 'transparent';

  if (p.key) {
    ctx.lineWidth = 6;
    ctx.strokeStyle = PALETTE.accent;
    roundRect(ctx, x0, y0, pw, ph, 40);
    ctx.stroke();
    // 별 태그
    ctx.font = FONT(30, 800);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const tag = '⭐ 오늘의 한 문장';
    const tw = ctx.measureText(tag).width + 40;
    roundRect(ctx, W / 2 - tw / 2, y0 - 26, tw, 52, 26);
    ctx.fillStyle = PALETTE.accent;
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(tag, W / 2, y0 + 1);
  }

  // 영어
  ctx.fillStyle = p.key ? PALETTE.accent : PALETTE.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = FONT(p.key ? 60 : 52, 800);
  const enH = drawWrap(ctx, p.en, W / 2, y0 + 40, pw - 90, (p.key ? 60 : 52) * 1.22);

  // 한글
  ctx.fillStyle = PALETTE.sub;
  ctx.font = FONT(40, 600);
  drawWrap(ctx, p.ko, W / 2, y0 + 40 + enH + 14, pw - 90, 46);

  // 엔딩 페이지: 오늘 배운 문장 리캡
  if (p.ending && p.recap) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = FONT(34, 700);
    ctx.fillText(`오늘 배운 문장: ${p.recap}`, W / 2, y0 + ph - 52);
  }

  ctx.restore();

  // 브랜드 칩
  ctx.font = FONT(28, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const chip = `📚 Daily English · Lv.${story.sentence.level} #${String(story.sentence.index).padStart(2, '0')}`;
  const cw = ctx.measureText(chip).width + 44;
  roundRect(ctx, (W - cw) / 2, H * 0.955, cw, 52, 26);
  ctx.fillStyle = 'rgba(74,59,82,0.55)';
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.fillText(chip, W / 2, H * 0.955 + 27);
}

export function drawStoryFrame(ctx, W, H, { story, images, tSec }) {
  const page = pageAt(story, tSec);
  drawImageLayer(ctx, W, H, images, page);
  // 가독성용 하단 그라데이션
  const g = ctx.createLinearGradient(0, H * 0.6, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);

  drawTopRibbon(ctx, W, H, story);
  drawDots(ctx, W, H, story.pages.length, page.index);
  drawCaption(ctx, W, H, story, page);
}
