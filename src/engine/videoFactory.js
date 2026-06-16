// ============================================================================
//  영상 공장 (동화 슬라이드쇼) — 생성된 이미지들로 릴스를 녹화/미리보기.
//  이미지 생성은 App 에서 imagegen.generateStoryImages 로 먼저 수행하고
//  여기서는 그 결과(images)를 받아 슬라이드쇼로 만듭니다.
// ============================================================================

import { createStoryAudio } from './audio.js';
import { createRecorder } from './recorder.js';
import { drawStoryFrame, pageAt } from './render.js';
import { speakPreview, cancelPreviewSpeech } from './tts.js';

const W = 1080;
const H = 1920;

export async function generateStoryVideo({ canvas, story, images, music, onProgress = () => {}, onStatus = () => {} }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  onStatus('🎬 릴스 녹화 중... (영상 길이만큼 실시간)');
  const audio = createStoryAudio(music);
  drawStoryFrame(ctx, W, H, { story, images, tSec: 0 });
  const recorder = createRecorder(canvas, audio.stream, { fps: 30 });

  const startWall = performance.now();
  audio.start(story);
  recorder.start();

  await new Promise((resolve) => {
    function loop() {
      const tSec = (performance.now() - startWall) / 1000;
      const tt = Math.min(tSec, story.duration);
      drawStoryFrame(ctx, W, H, { story, images, tSec: tt });
      onProgress(Math.min(1, tSec / story.duration));
      if (tSec >= story.duration + 0.15) return resolve();
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  });

  onStatus('💾 영상 마무리 중...');
  const blob = await recorder.stop();
  audio.stop();
  const url = URL.createObjectURL(blob);
  return {
    blob,
    url,
    mime: recorder.mime || 'video/webm',
    ext: recorder.ext,
    duration: story.duration,
    sizeMB: blob.size / 1048576,
  };
}

export function playStoryPreview({ canvas, story, images, narration = true, onProgress = () => {}, onDone = () => {} }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  let raf = 0;
  let stopped = false;
  let lastPage = -1;
  const startWall = performance.now();

  function loop() {
    if (stopped) return;
    const tSec = (performance.now() - startWall) / 1000;
    const tt = Math.min(tSec, story.duration);
    drawStoryFrame(ctx, W, H, { story, images, tSec: tt });
    const page = pageAt(story, tt);
    if (narration && page.index !== lastPage) {
      lastPage = page.index;
      const line = story.pages[page.index].en.replace(/[🌙⭐📖]/g, '');
      speakPreview(line, { rate: 0.92, pitch: 1.5 }); // 귀여운 톤(높은 피치)
    }
    onProgress(Math.min(1, tSec / story.duration));
    if (tSec >= story.duration) {
      stopped = true;
      cancelPreviewSpeech();
      onDone();
      return;
    }
    raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    cancelPreviewSpeech();
  };
}

export function drawStoryStill({ canvas, story, images, tSec = null }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  // 기본: 학습 문장(key) 페이지 또는 첫 페이지
  let t = 0;
  if (tSec != null) t = tSec;
  else {
    let acc = 0;
    for (const p of story.pages) {
      if (p.key) { t = acc + p.dur * 0.4; break; }
      acc += p.dur;
    }
  }
  drawStoryFrame(ctx, W, H, { story, images, tSec: t });
}
