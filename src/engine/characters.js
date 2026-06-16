// ============================================================================
//  캐릭터 렌더러 — 코드로 그리는 귀여운 벡터 캐릭터.
//  drawX(ctx, size, state)  ← (0,0) = 캐릭터 중심. 호출 측이 위치/모션 변환을 처리.
//  state = { t, speaking, motion }
// ============================================================================

function blinkAmount(t) {
  const cycle = t % 3.4;
  return cycle > 3.2 ? 1 - Math.abs((cycle - 3.3) / 0.1) : 0; // 0=뜸, 1=감음
}
function mouthOpen(state) {
  return state.speaking ? 0.35 + 0.35 * (0.5 + 0.5 * Math.sin(state.t * 18)) : 0.08;
}

// 모션 변환 (호출 측에서 사용)
export function applyMotion(ctx, size, state) {
  const bob = Math.sin(state.t * 2.2) * size * 0.03;
  let jump = 0, rot = 0, sway = 0;
  const m = state.motion;
  if (m === 'bounce') jump = -Math.abs(Math.sin(state.t * 3)) * size * 0.12;
  else if (m === 'spin') rot = Math.sin(state.t * 1.3) * 0.18;
  else if (m === 'dance') { sway = Math.sin(state.t * 3) * size * 0.06; rot = Math.sin(state.t * 3) * 0.08; }
  ctx.translate(sway, bob + jump);
  ctx.rotate(rot);
}

function eyes(ctx, size, lx, rx, ey, state, color = '#2d2d2d') {
  const b = blinkAmount(state.t);
  const r = size * 0.05;
  for (const ex of [lx, rx]) {
    ctx.fillStyle = color;
    if (b > 0.5) {
      ctx.lineWidth = size * 0.018;
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(ex - r, ey);
      ctx.lineTo(ex + r, ey);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(ex, ey, r, r * 1.2, 0, 0, 7);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(ex - r * 0.3, ey - r * 0.4, r * 0.35, 0, 7);
      ctx.fill();
    }
  }
}

function blush(ctx, size, lx, rx, y) {
  ctx.fillStyle = 'rgba(255,140,170,0.55)';
  for (const ex of [lx, rx]) {
    ctx.beginPath();
    ctx.ellipse(ex, y, size * 0.05, size * 0.03, 0, 0, 7);
    ctx.fill();
  }
}

// ----------------------------- 🐱 동물의 숲 주민 -----------------------------
function villager(ctx, size, state) {
  const s = size;
  // 몸
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.34, s * 0.26, s * 0.24, 0, 0, 7);
  ctx.fill();
  // 멜빵 옷
  ctx.fillStyle = '#5fc1e8';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.42, s * 0.24, s * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // 팔
  const wave = state.motion === 'wave' ? Math.sin(state.t * 8) * 0.6 : 0.1;
  for (const sgn of [-1, 1]) {
    ctx.save();
    ctx.translate(sgn * s * 0.24, s * 0.28);
    ctx.rotate(sgn * (0.3 + (sgn > 0 ? wave : 0)));
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.1, s * 0.06, s * 0.11, 0, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  // 귀
  ctx.fillStyle = '#ffcf90';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sgn * s * 0.14, -s * 0.18);
    ctx.lineTo(sgn * s * 0.26, -s * 0.42);
    ctx.lineTo(sgn * s * 0.02, -s * 0.28);
    ctx.closePath();
    ctx.fill();
  }
  // 머리
  ctx.fillStyle = '#ffe0b0';
  ctx.beginPath();
  ctx.arc(0, -s * 0.1, s * 0.27, 0, 7);
  ctx.fill();
  // 얼굴
  eyes(ctx, s, -s * 0.1, s * 0.1, -s * 0.12, state);
  blush(ctx, s, -s * 0.17, s * 0.17, -s * 0.04);
  // 코 + 입
  ctx.fillStyle = '#d98b5f';
  ctx.beginPath();
  ctx.arc(0, -s * 0.04, s * 0.022, 0, 7);
  ctx.fill();
  const mo = mouthOpen(state) * s * 0.06;
  ctx.strokeStyle = '#a05a3a';
  ctx.lineWidth = s * 0.012;
  ctx.beginPath();
  ctx.arc(0, -s * 0.02, s * 0.05 + mo, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

// ----------------------------- 🤖 꼬마 로봇 -----------------------------
function robot(ctx, size, state) {
  const s = size;
  // 몸
  ctx.fillStyle = '#9fb3c8';
  ctx.beginPath();
  ctx.moveTo(-s * 0.22, s * 0.14);
  ctx.lineTo(s * 0.22, s * 0.14);
  ctx.lineTo(s * 0.18, s * 0.5);
  ctx.lineTo(-s * 0.18, s * 0.5);
  ctx.closePath();
  ctx.fill();
  // 가슴 버튼
  for (const c of ['#ff6b6b', '#ffd93d', '#6bcB77']) {
    const i = ['#ff6b6b', '#ffd93d', '#6bcB77'].indexOf(c);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(-s * 0.08 + i * s * 0.08, s * 0.28, s * 0.025, 0, 7);
    ctx.fill();
  }
  // 팔
  for (const sgn of [-1, 1]) {
    ctx.strokeStyle = '#7d93a8';
    ctx.lineWidth = s * 0.05;
    ctx.lineCap = 'round';
    const sw = state.motion === 'wave' && sgn > 0 ? Math.sin(state.t * 8) * 0.5 : 0;
    ctx.beginPath();
    ctx.moveTo(sgn * s * 0.2, s * 0.18);
    ctx.lineTo(sgn * s * 0.32, s * 0.32 + sw * s * 0.2);
    ctx.stroke();
  }
  // 안테나
  ctx.strokeStyle = '#7d93a8';
  ctx.lineWidth = s * 0.02;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.34);
  ctx.lineTo(0, -s * 0.46);
  ctx.stroke();
  const blink = 0.5 + 0.5 * Math.sin(state.t * 6);
  ctx.fillStyle = `rgba(255,80,80,${0.5 + blink * 0.5})`;
  ctx.beginPath();
  ctx.arc(0, -s * 0.49, s * 0.03, 0, 7);
  ctx.fill();
  // 머리
  ctx.fillStyle = '#cdd9e5';
  roundRect(ctx, -s * 0.24, -s * 0.34, s * 0.48, s * 0.42, s * 0.08);
  ctx.fill();
  // 화면(얼굴)
  ctx.fillStyle = '#16323f';
  roundRect(ctx, -s * 0.18, -s * 0.28, s * 0.36, s * 0.3, s * 0.05);
  ctx.fill();
  // 눈(빛)
  const b = blinkAmount(state.t);
  ctx.fillStyle = '#5ef0ff';
  for (const ex of [-s * 0.08, s * 0.08]) {
    if (b > 0.5) { ctx.fillRect(ex - s * 0.04, -s * 0.16, s * 0.08, s * 0.012); }
    else { ctx.beginPath(); ctx.arc(ex, -s * 0.15, s * 0.035, 0, 7); ctx.fill(); }
  }
  // 입(스피커 바)
  const mo = mouthOpen(state);
  ctx.fillStyle = '#5ef0ff';
  for (let i = -2; i <= 2; i++) {
    const h = s * (0.01 + mo * 0.05 * (1 - Math.abs(i) * 0.25));
    ctx.fillRect(i * s * 0.04 - s * 0.008, -s * 0.04 - h / 2, s * 0.016, h);
  }
}

// ----------------------------- 🦕 아기 공룡 -----------------------------
function dino(ctx, size, state) {
  const s = size;
  // 꼬리
  const tw = Math.sin(state.t * 4) * s * 0.04;
  ctx.fillStyle = '#7ed957';
  ctx.beginPath();
  ctx.moveTo(s * 0.18, s * 0.3);
  ctx.quadraticCurveTo(s * 0.42, s * 0.34 + tw, s * 0.46, s * 0.12 + tw);
  ctx.quadraticCurveTo(s * 0.34, s * 0.26, s * 0.18, s * 0.4);
  ctx.fill();
  // 몸
  ctx.beginPath();
  ctx.ellipse(0, s * 0.3, s * 0.24, s * 0.26, 0, 0, 7);
  ctx.fill();
  // 배
  ctx.fillStyle = '#d6f5b8';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.36, s * 0.15, s * 0.18, 0, 0, 7);
  ctx.fill();
  // 다리
  ctx.fillStyle = '#6cc746';
  for (const sgn of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(sgn * s * 0.1, s * 0.54, s * 0.06, s * 0.08, 0, 0, 7);
    ctx.fill();
  }
  // 등 스파이크
  ctx.fillStyle = '#ffb703';
  for (let i = 0; i < 4; i++) {
    const px = -s * 0.05 + i * s * 0.05;
    const py = -s * 0.16 + i * s * 0.02;
    ctx.beginPath();
    ctx.moveTo(px - s * 0.03, py + s * 0.04);
    ctx.lineTo(px, py - s * 0.06);
    ctx.lineTo(px + s * 0.03, py + s * 0.04);
    ctx.fill();
  }
  // 머리
  ctx.fillStyle = '#7ed957';
  ctx.beginPath();
  ctx.arc(-s * 0.06, -s * 0.14, s * 0.2, 0, 7);
  ctx.fill();
  // 눈
  eyes(ctx, s, -s * 0.14, s * 0.02, -s * 0.18, state);
  // 콧구멍
  ctx.fillStyle = '#4f9e34';
  ctx.beginPath(); ctx.arc(-s * 0.18, -s * 0.08, s * 0.012, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.07, s * 0.012, 0, 7); ctx.fill();
  // 입
  const mo = mouthOpen(state) * s * 0.05;
  ctx.strokeStyle = '#3f7e2a';
  ctx.lineWidth = s * 0.014;
  ctx.beginPath();
  ctx.arc(-s * 0.08, -s * 0.04, s * 0.06 + mo, 0.1 * Math.PI, 0.9 * Math.PI);
  ctx.stroke();
}

// ----------------------------- 🦄 유니콘 -----------------------------
function unicorn(ctx, size, state) {
  const s = size;
  const rainbow = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#4dabf7', '#b197fc'];
  // 몸
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(0, s * 0.32, s * 0.25, s * 0.22, 0, 0, 7);
  ctx.fill();
  // 다리
  for (const sgn of [-1, 1]) {
    ctx.fillStyle = '#f3eaff';
    ctx.fillRect(sgn * s * 0.12 - s * 0.03, s * 0.46, s * 0.06, s * 0.12);
  }
  // 꼬리(무지개)
  for (let i = 0; i < rainbow.length; i++) {
    ctx.strokeStyle = rainbow[i];
    ctx.lineWidth = s * 0.025;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(s * 0.22, s * 0.26 + i * s * 0.02);
    ctx.quadraticCurveTo(s * 0.4, s * 0.3 + i * s * 0.02 + Math.sin(state.t * 3) * 6, s * 0.36, s * 0.5 + i * s * 0.015);
    ctx.stroke();
  }
  // 머리
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(0, -s * 0.12, s * 0.2, 0, 7);
  ctx.fill();
  // 뿔
  ctx.fillStyle = '#ffd43b';
  ctx.beginPath();
  ctx.moveTo(-s * 0.04, -s * 0.28);
  ctx.lineTo(0, -s * 0.46);
  ctx.lineTo(s * 0.04, -s * 0.28);
  ctx.fill();
  // 갈기(무지개)
  for (let i = 0; i < rainbow.length; i++) {
    ctx.fillStyle = rainbow[i];
    ctx.beginPath();
    ctx.arc(-s * 0.16 + i * 1.5, -s * 0.18 + i * s * 0.04, s * 0.05, 0, 7);
    ctx.fill();
  }
  // 눈 + 속눈썹
  eyes(ctx, s, -s * 0.05, s * 0.1, -s * 0.14, state, '#5b3a7a');
  // 볼터치
  blush(ctx, s, -s * 0.12, s * 0.14, -s * 0.06);
  // 콧구멍 + 입
  ctx.fillStyle = '#f0b8d0';
  ctx.beginPath();
  ctx.arc(s * 0.02, -s * 0.02, s * 0.015, 0, 7);
  ctx.fill();
  const mo = mouthOpen(state) * s * 0.04;
  ctx.strokeStyle = '#c98bb0';
  ctx.lineWidth = s * 0.012;
  ctx.beginPath();
  ctx.arc(s * 0.04, 0, s * 0.04 + mo, 0.1 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export const CHARACTER_RENDERERS = { villager, robot, dino, unicorn };
export { roundRect };
