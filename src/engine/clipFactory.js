// ============================================================================
//  영상 클립 합치기 — 제공자가 만든 클립들을 세로 릴스로 이어붙여 녹화.
//  각 클립을 순서대로 재생하며 캔버스에 그리고, 자막 오버레이 + 음악을 얹어 녹화합니다.
//  (영상 제공자(videoProviders.js)가 실제 클립을 반환하면 동작합니다.)
// ============================================================================

import { createStoryAudio } from './audio.js';
import { createRecorder } from './recorder.js';
import { drawOverlay, pageAt } from './render.js';

const W = 1080, H = 1920;

function drawCover(ctx, src, sw, sh) {
  const ir = sw / sh, cr = W / H;
  let dw, dh;
  if (ir > cr) { dh = H; dw = dh * ir; } else { dw = W; dh = dw / ir; }
  ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
}

export async function generateClipReel({ canvas, story, clips, music, onProgress = () => {}, onStatus = () => {} }) {
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');

  const vid = document.createElement('video');
  vid.muted = true; vid.playsInline = true; vid.loop = true;

  const audio = createStoryAudio(music);
  const recorder = createRecorder(canvas, audio.stream, { fps: 30 });

  let curIndex = -1;
  const setClip = (i) => {
    curIndex = i;
    const clip = clips[i];
    if (clip?.url) { vid.src = clip.url; vid.play().catch(() => {}); }
  };

  onStatus('🎬 클립을 이어붙이는 중...');
  setClip(0);
  const startWall = performance.now();
  audio.start(story);
  recorder.start();

  await new Promise((resolve) => {
    function loop() {
      const tSec = (performance.now() - startWall) / 1000;
      const tt = Math.min(tSec, story.duration);
      const page = pageAt(story, tt);
      if (page.index !== curIndex) setClip(page.index);

      if (clips[page.index]?.url && vid.readyState >= 2) {
        drawCover(ctx, vid, vid.videoWidth || W, vid.videoHeight || H);
      } else {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#2a2440'); g.addColorStop(1, '#3a2f5a');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      }
      drawOverlay(ctx, W, H, story, page);
      onProgress(Math.min(1, tSec / story.duration));
      if (tSec >= story.duration + 0.12) return resolve();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  });

  onStatus('💾 영상 마무리 중...');
  const blob = await recorder.stop();
  audio.stop();
  return {
    blob, url: URL.createObjectURL(blob), mime: recorder.mime || 'video/webm',
    ext: recorder.ext, duration: story.duration, sizeMB: blob.size / 1048576,
  };
}
