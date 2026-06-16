// ============================================================================
//  프레임 렌더러 — 매 프레임 캔버스(1080×1920)에 배경 + 캐릭터 + 자막을 그립니다.
//  drawFrame() 은 videoFactory(녹화)와 미리보기에서 공통으로 호출됩니다.
// ============================================================================

import { beatAt } from './storyline.js';
import { BACKGROUND_RENDERERS } from './backgrounds.js';
import { CHARACTER_RENDERERS, applyMotion, roundRect } from './characters.js';

const FONT = (size, weight = 800) => `${weight} ${size}px "Segoe UI", "Apple SD Gothic Neo", system-ui, sans-serif`;

function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function panel(ctx, x, y, w, h, r, fill, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  roundRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function wrapLines(ctx, text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (line && ctx.measureText(test).width > maxW) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawWrapCentered(ctx, text, cx, topY, maxW, lineH) {
  const lines = wrapLines(ctx, text, maxW);
  lines.forEach((l, i) => ctx.fillText(l, cx, topY + i * lineH));
  return lines.length * lineH;
}

function layoutWords(ctx, words, size, maxW) {
  ctx.font = FONT(size);
  const space = ctx.measureText(' ').width;
  const lines = [];
  let line = [];
  let lw = 0;
  for (let i = 0; i < words.length; i++) {
    const ww = ctx.measureText(words[i]).width;
    if (line.length && lw + space + ww > maxW) {
      lines.push(line);
      line = [];
      lw = 0;
    }
    lw += (line.length ? space : 0) + ww;
    line.push({ w: words[i], i, ww });
  }
  if (line.length) lines.push(line);
  return { lines, space };
}

// 단어 단위 강조(노래방 스타일)
function drawSentenceWords(ctx, words, cur, cx, topY, maxW, palette) {
  let size = 92;
  let r = layoutWords(ctx, words, size, maxW);
  while (r.lines.length > 2 && size > 46) {
    size -= 6;
    r = layoutWords(ctx, words, size, maxW);
  }
  const lineH = size * 1.32;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = FONT(size);
  r.lines.forEach((line, li) => {
    const lw = line.reduce((a, t) => a + t.ww, 0) + (line.length - 1) * r.space;
    let x = cx - lw / 2;
    const y = topY + li * lineH + size * 0.66;
    for (const t of line) {
      if (t.i === cur) {
        const padX = 14;
        roundRect(ctx, x - padX, y - size * 0.62, t.ww + padX * 2, size * 1.22, 16);
        ctx.fillStyle = palette.accent;
        ctx.fill();
        ctx.fillStyle = '#ffffff';
      } else {
        ctx.fillStyle = palette.text;
      }
      ctx.fillText(t.w, x, y);
      x += t.ww + r.space;
    }
  });
  return r.lines.length * lineH;
}

function drawProp(ctx, W, H, t, emoji) {
  ctx.save();
  ctx.globalAlpha = 0.92;
  ctx.font = '110px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, W * 0.83 + Math.sin(t * 1.5) * 12, H * 0.3 + Math.cos(t * 1.2) * 16);
  ctx.fillText(emoji, W * 0.15 + Math.sin(t * 1.3 + 2) * 12, H * 0.34 + Math.cos(t) * 14);
  ctx.restore();
}

function drawBrandChip(ctx, W, H, s) {
  const text = `📚 Daily English · Lv.${s.level} #${String(s.index).padStart(2, '0')}`;
  ctx.font = FONT(34, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 56;
  const x = (W - w) / 2;
  const y = H * 0.935;
  const h = 64;
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, W / 2, y + h / 2 + 2);
}

function drawTitle(ctx, W, H, beat, local, palette) {
  const pop = easeOutBack(Math.min(1, local * 4));
  ctx.save();
  ctx.translate(W / 2, H * 0.2);
  ctx.scale(pop, pop);
  ctx.font = FONT(82, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = ctx.measureText(beat.title).width;
  const bw = Math.max(tw + 120, 560);
  const bh = 240;
  panel(ctx, -bw / 2, -bh / 2, bw, bh, 44, palette.panel, 0.97);
  ctx.fillStyle = palette.accent;
  ctx.fillText(beat.title, 0, -34);
  ctx.font = FONT(42, 700);
  ctx.fillStyle = palette.text;
  ctx.fillText(beat.sub, 0, 58);
  ctx.restore();
}

function drawCaptionPanel(ctx, W, H, beat, palette) {
  const y0 = H * 0.6, ph = H * 0.32, x0 = W * 0.06, pw = W * 0.88;
  panel(ctx, x0, y0, pw, ph, 44, palette.panel, 0.96);
  return { y0, ph, x0, pw };
}

function drawKaraoke(ctx, W, H, beat, local, palette) {
  const { y0, ph, pw } = drawCaptionPanel(ctx, W, H, beat, palette);
  const cur = Math.min(beat.words.length - 1, Math.floor(local * beat.words.length));
  ctx.font = FONT(40, 700);
  ctx.fillStyle = palette.accent;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(beat.label || '', W / 2, y0 + 28);
  drawSentenceWords(ctx, beat.words, cur, W / 2, y0 + ph * 0.26, pw - 90, palette);
  ctx.font = FONT(42, 600);
  ctx.fillStyle = palette.text;
  ctx.globalAlpha = 0.85;
  ctx.textBaseline = 'bottom';
  drawWrapCentered(ctx, beat.ko, W / 2, y0 + ph - 56, pw - 90, 48);
  ctx.globalAlpha = 1;
}

function drawRepeat(ctx, W, H, beat, local, palette) {
  const { y0, ph, pw } = drawCaptionPanel(ctx, W, H, beat, palette);
  ctx.textAlign = 'center';
  ctx.fillStyle = palette.accent;
  ctx.font = FONT(42, 700);
  ctx.textBaseline = 'top';
  ctx.fillText(beat.label || '', W / 2, y0 + 26);
  if (local < 0.5) {
    const phase = (local / 0.5) * 3; // 0..3
    const n = Math.max(1, 3 - Math.floor(phase));
    const frac = phase % 1;
    const scale = 1 + 0.25 * (1 - frac);
    ctx.save();
    ctx.translate(W / 2, y0 + ph * 0.55);
    ctx.scale(scale, scale);
    ctx.fillStyle = palette.accent;
    ctx.font = FONT(190, 900);
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 0, 0);
    ctx.restore();
    ctx.fillStyle = palette.text;
    ctx.font = FONT(40, 600);
    ctx.textBaseline = 'bottom';
    ctx.fillText('큰 소리로 말해봐요! 🗣️', W / 2, y0 + ph - 44);
  } else {
    const lp = (local - 0.5) / 0.5;
    const cur = Math.min(beat.words.length - 1, Math.floor(lp * beat.words.length));
    drawSentenceWords(ctx, beat.words, cur, W / 2, y0 + ph * 0.28, pw - 90, palette);
    ctx.fillStyle = palette.text;
    ctx.globalAlpha = 0.85;
    ctx.font = FONT(40, 600);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    drawWrapCentered(ctx, beat.ko, W / 2, y0 + ph - 50, pw - 90, 46);
    ctx.globalAlpha = 1;
  }
}

function drawBubble(ctx, W, H, beat, local, palette) {
  // 캐릭터 위 말풍선
  const bw = W * 0.82, bh = H * 0.19, bx = W * 0.5 - bw / 2, by = H * 0.14;
  panel(ctx, bx, by, bw, bh, 42, '#ffffff', 0.98);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - 24, by + bh - 2);
  ctx.lineTo(W * 0.5 + 24, by + bh - 2);
  ctx.lineTo(W * 0.5, by + bh + 42);
  ctx.fill();
  ctx.fillStyle = '#2d3436';
  ctx.font = FONT(58, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  drawWrapCentered(ctx, beat.en, W / 2, by + 40, bw - 80, 70);

  // 하단 코칭 패널
  const y0 = H * 0.72, ph = H * 0.18, x0 = W * 0.06, pw = W * 0.88;
  panel(ctx, x0, y0, pw, ph, 40, palette.accent, 0.96);
  ctx.fillStyle = '#ffffff';
  ctx.font = FONT(50, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText(`${beat.prop} ${beat.caption}`, W / 2, y0 + 28);
  ctx.font = FONT(44, 600);
  drawWrapCentered(ctx, beat.ko, W / 2, y0 + ph * 0.5, pw - 80, 50);
}

function drawGreet(ctx, W, H, beat, local, palette) {
  const bw = W * 0.6, bh = 150, bx = W * 0.5 - bw / 2, by = H * 0.16;
  const pop = easeOutBack(Math.min(1, local * 5));
  ctx.save();
  ctx.translate(W / 2, by + bh / 2);
  ctx.scale(pop, pop);
  panel(ctx, -bw / 2, -bh / 2, bw, bh, 40, '#ffffff', 0.98);
  ctx.fillStyle = '#ff6b6b';
  ctx.font = FONT(64, 900);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Hello! 👋', 0, 0);
  ctx.restore();
  // 캡션
  const y0 = H * 0.74, ph = 150, x0 = W * 0.1, pw = W * 0.8;
  panel(ctx, x0, y0, pw, ph, 36, palette.panel, 0.95);
  ctx.fillStyle = palette.text;
  ctx.font = FONT(46, 700);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(beat.caption, W / 2, y0 + ph / 2);
}

export function drawFrame(ctx, W, H, { timeline, tSec, options, palette }) {
  const beat = beatAt(timeline, tSec);
  const local = (tSec - beat.t0) / Math.max(0.001, beat.dur);

  // 1) 배경
  (BACKGROUND_RENDERERS[options.background] || BACKGROUND_RENDERERS.animalcrossing)(ctx, W, H, tSec, palette);
  // 2) 떠다니는 소품
  drawProp(ctx, W, H, tSec, timeline.prop);
  // 3) 캐릭터
  const charState = {
    t: tSec,
    speaking: !!beat.speak && local < 0.94,
    motion: beat.motion || options.motion,
  };
  ctx.save();
  ctx.translate(W * 0.5, H * 0.45);
  applyMotion(ctx, 380, charState);
  (CHARACTER_RENDERERS[options.character] || CHARACTER_RENDERERS.villager)(ctx, 380, charState);
  ctx.restore();
  // 4) 장면별 오버레이
  switch (beat.kind) {
    case 'title':
      drawTitle(ctx, W, H, beat, local, palette);
      break;
    case 'greet':
      drawGreet(ctx, W, H, beat, local, palette);
      break;
    case 'karaoke':
      drawKaraoke(ctx, W, H, beat, local, palette);
      break;
    case 'repeat':
      drawRepeat(ctx, W, H, beat, local, palette);
      break;
    case 'bubble':
      drawBubble(ctx, W, H, beat, local, palette);
      break;
    default:
      break;
  }
  // 5) 브랜딩 칩
  drawBrandChip(ctx, W, H, timeline.sentence);
}
