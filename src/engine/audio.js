// ============================================================================
//  오디오 엔진 — Web Audio API 로 배경음악 + 효과음을 "합성"합니다(저작권 0원).
//  나레이션(tts.js) 버퍼도 타임라인에 맞춰 스케줄하고,
//  MediaStreamAudioDestinationNode 로 녹화 트랙을 함께 내보냅니다.
// ============================================================================

import { MUSIC_MOODS, byId } from '../data/concepts.js';
import { synthToBuffer } from './tts.js';

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  pentatonic: [0, 2, 4, 7, 9],
  lydian: [0, 2, 4, 6, 7, 9, 11],
};

const semis = (root, n) => root * Math.pow(2, n / 12);

function playNote(ctx, out, freq, start, dur, wave, vol) {
  const o = ctx.createOscillator();
  o.type = wave;
  o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g);
  g.connect(out);
  o.start(start);
  o.stop(start + dur + 0.03);
}

function scheduleMusic(ctx, out, mood, t0, duration) {
  const root = 130.81; // C3
  const scale = SCALES[mood.scale] || SCALES.major;
  const prog = [0, 7, 9, 5]; // I - V - vi - IV (반음 기준 근음)
  const spb = 60 / mood.tempo;
  const eighth = spb / 2;
  let t = t0;
  let step = 0;
  let chordIdx = 0;
  while (t < t0 + duration) {
    const chordRoot = prog[chordIdx % prog.length];
    if (step % 8 === 0) {
      // 패드(긴 화음)
      playNote(ctx, out, semis(root, chordRoot), t, spb * 2.4, 'sine', 0.05);
      playNote(ctx, out, semis(root, chordRoot + 7), t, spb * 2.4, 'sine', 0.035);
      chordIdx++;
    }
    // 멜로디(아르페지오) — 한 옥타브 위
    const degree = scale[step % scale.length];
    playNote(ctx, out, semis(root, chordRoot + degree + 12), t, eighth * 0.9, mood.wave, 0.085);
    t += eighth;
    step++;
  }
}

function pop(ctx, out, start) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  const g = ctx.createGain();
  o.frequency.setValueAtTime(620, start);
  o.frequency.exponentialRampToValueAtTime(220, start + 0.1);
  g.gain.setValueAtTime(0.18, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.13);
  o.connect(g);
  g.connect(out);
  o.start(start);
  o.stop(start + 0.15);
}

function chime(ctx, out, start) {
  for (const [f, v] of [[880, 0.12], [1760, 0.05]]) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(v, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.35);
    o.connect(g);
    g.connect(out);
    o.start(start);
    o.stop(start + 0.4);
  }
}

function sparkle(ctx, out, start) {
  [0, 4, 7, 12].forEach((n, i) => {
    playNote(ctx, out, semis(523.25, n), start + i * 0.07, 0.18, 'triangle', 0.1);
  });
}

export function createAudioEngine(moodId) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const dest = ctx.createMediaStreamDestination();
  master.connect(ctx.destination); // 생성 중 사용자도 들을 수 있게
  master.connect(dest); // 녹화 오디오 트랙

  const musicGain = ctx.createGain();
  musicGain.gain.value = 0.22;
  musicGain.connect(master);
  const sfxGain = ctx.createGain();
  sfxGain.gain.value = 0.5;
  sfxGain.connect(master);
  const voiceGain = ctx.createGain();
  voiceGain.gain.value = 1.0;
  voiceGain.connect(master);

  const mood = byId(MUSIC_MOODS, moodId);
  let narration = [];

  return {
    ctx,
    stream: dest.stream,

    // 나레이션 음성 미리 합성(시간 오래 걸릴 수 있어 녹화 전에 준비)
    async prepareNarration(timeline) {
      narration = [];
      for (const sp of timeline.speeches) {
        const buf = await synthToBuffer(sp.text, ctx);
        if (buf) narration.push({ time: sp.t0, buffer: buf });
      }
      return narration.length; // 0이면 음성 없이 음악만
    },

    start(timeline) {
      if (ctx.state === 'suspended') ctx.resume();
      const t0 = ctx.currentTime + 0.15;
      scheduleMusic(ctx, musicGain, mood, t0, timeline.duration);
      sparkle(ctx, sfxGain, t0 + 0.05);
      for (const b of timeline.beats) {
        pop(ctx, sfxGain, t0 + b.t0);
        if (b.kind === 'karaoke' && b.words?.length) {
          const n = b.words.length;
          for (let i = 0; i < n; i++) {
            chime(ctx, sfxGain, t0 + b.t0 + ((i + 0.5) / n) * b.dur);
          }
        }
      }
      for (const nr of narration) {
        const src = ctx.createBufferSource();
        src.buffer = nr.buffer;
        src.connect(voiceGain);
        // 음성이 나올 땐 음악을 살짝 줄였다가 복귀(더킹)
        const dur = nr.buffer.duration;
        musicGain.gain.setValueAtTime(0.22, t0 + nr.time - 0.05);
        musicGain.gain.linearRampToValueAtTime(0.1, t0 + nr.time);
        musicGain.gain.linearRampToValueAtTime(0.22, t0 + nr.time + dur + 0.2);
        src.start(t0 + nr.time);
      }
    },

    stop() {
      try {
        ctx.close();
      } catch {
        /* 무시 */
      }
    },
  };
}

// ---------------------------------------------------------------------------
//  동화 슬라이드쇼용 오디오 — 배경음악 + 페이지 넘김 효과음(저작권 0원).
//  (녹화 음성은 무료 범위에서 안정적으로 담기 어려워 미리보기 Web Speech 로 제공)
// ---------------------------------------------------------------------------
export function createStoryAudio(moodId) {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  const ctx = new Ctx();
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const dest = ctx.createMediaStreamDestination();
  master.connect(ctx.destination);
  master.connect(dest);

  const musicGain = ctx.createGain();
  musicGain.gain.value = 0.18;
  musicGain.connect(master);
  const sfxGain = ctx.createGain();
  sfxGain.gain.value = 0.4;
  sfxGain.connect(master);

  const mood = byId(MUSIC_MOODS, moodId);

  return {
    ctx,
    stream: dest.stream,
    start(story) {
      if (ctx.state === 'suspended') ctx.resume();
      const t0 = ctx.currentTime + 0.15;
      scheduleMusic(ctx, musicGain, mood, t0, story.duration);
      sparkle(ctx, sfxGain, t0 + 0.05);
      let acc = 0;
      for (const p of story.pages) {
        if (acc > 0) chime(ctx, sfxGain, t0 + acc); // 페이지 넘김
        acc += p.dur;
      }
    },
    stop() {
      try {
        ctx.close();
      } catch {
        /* 무시 */
      }
    },
  };
}
