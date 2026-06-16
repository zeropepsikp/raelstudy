// ============================================================================
//  영상 공장 — 타임라인 + 오디오 + 렌더 + 녹화를 하나로 묶는 오케스트레이터.
//   · generateVideo() : 실제 파일(MP4/WebM) 생성 (실시간 녹화)
//   · playPreview()   : 녹화 없이 미리보기 재생 (Web Speech 음성)
//   · drawStill()     : 한 프레임만 그려서 썸네일/정지화면 표시
// ============================================================================

import { THEMES, byId } from '../data/concepts.js';
import { buildTimeline, beatAt } from './storyline.js';
import { createAudioEngine } from './audio.js';
import { createRecorder } from './recorder.js';
import { drawFrame } from './render.js';
import { speakPreview, cancelPreviewSpeech } from './tts.js';

const W = 1080;
const H = 1920;

export async function generateVideo({ canvas, sentence, options, onProgress = () => {}, onStatus = () => {} }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const palette = byId(THEMES, options.theme);
  const timeline = buildTimeline(sentence, options);

  onStatus('🎵 음악·음성 준비 중...');
  const audio = createAudioEngine(options.music);
  const voiceCount = await audio.prepareNarration(timeline);

  onStatus(
    voiceCount > 0
      ? '🎬 녹화 중... 영상 길이만큼 실시간으로 걸려요 (음성 포함)'
      : '🎬 녹화 중... 영상 길이만큼 실시간으로 걸려요 (음악 + 단어 강조 + 자막)'
  );

  drawFrame(ctx, W, H, { timeline, tSec: 0, options, palette });
  const recorder = createRecorder(canvas, audio.stream, { fps: 30 });

  const startWall = performance.now();
  audio.start(timeline);
  recorder.start();

  await new Promise((resolve) => {
    function loop() {
      const tSec = (performance.now() - startWall) / 1000;
      const tt = Math.min(tSec, timeline.duration);
      drawFrame(ctx, W, H, { timeline, tSec: tt, options, palette });
      onProgress(Math.min(1, tSec / timeline.duration));
      if (tSec >= timeline.duration + 0.12) return resolve();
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
    duration: timeline.duration,
    sizeMB: blob.size / 1048576,
    voiceCount,
  };
}

export function playPreview({ canvas, sentence, options, onProgress = () => {}, onDone = () => {} }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const palette = byId(THEMES, options.theme);
  const timeline = buildTimeline(sentence, options);
  let raf = 0;
  let stopped = false;
  let lastBeat = null;
  const startWall = performance.now();

  function loop() {
    if (stopped) return;
    const tSec = (performance.now() - startWall) / 1000;
    const tt = Math.min(tSec, timeline.duration);
    drawFrame(ctx, W, H, { timeline, tSec: tt, options, palette });
    const beat = beatAt(timeline, tt);
    if (options.narration && beat.id !== lastBeat) {
      lastBeat = beat.id;
      if (beat.speak && ['karaoke', 'greet', 'bubble'].includes(beat.kind)) {
        speakPreview(beat.speak);
      }
    }
    onProgress(Math.min(1, tSec / timeline.duration));
    if (tSec >= timeline.duration) {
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

export function drawStill({ canvas, sentence, options, tSec = null }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const palette = byId(THEMES, options.theme);
  const timeline = buildTimeline(sentence, options);
  const teach = timeline.beats.find((b) => b.kind === 'karaoke') || timeline.beats[0];
  const t = tSec == null ? teach.t0 + teach.dur * 0.5 : tSec;
  drawFrame(ctx, W, H, { timeline, tSec: t, options, palette });
}
