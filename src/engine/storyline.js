// ============================================================================
//  스토리라인 생성기 — 문장 1개 → 타임라인(장면별 시작/끝 + 대사 + 자막).
//  매번 같은 구조(인트로→배우기→따라하기→상황극→복습→아웃트로)지만
//  문장/포커스에 맞춰 소품 이모지와 코칭 문구가 달라집니다.
//  새 영어 문장을 자동 생성하지 않고(오류 방지) 학습 문장만 반복·강조합니다.
// ============================================================================

import { LEVEL_TITLES } from '../data/curriculum.js';

const PROP_BY_FOCUS = {
  greeting: '👋', manners: '🙏', feeling: '💖', self: '🙂', thing: '📦',
  color: '🎨', see: '⭐', numbers: '🔢', look: '👀', action: '🏃',
  like: '🍎', have: '🧸', want: '💧', eat: '🍎', drink: '🥛', describe: '✨',
  family: '👪', play: '⚽', ability: '💪', body: '👀', friend: '🤝',
  question: '❓', answer: '✅', place: '📍', ask: '🙋', routine: '⏰',
  together: '🧒', activity: '🎨', kind: '💝', praise: '🌟',
  because: '🔗', and: '➕', when: '⏳', so: '➡️', if: '🔀', before: '⏪',
};

const ACTION_BY_FOCUS = {
  greeting: 'wave', ability: 'bounce', action: 'bounce', play: 'bounce',
  feeling: 'dance', praise: 'dance', together: 'dance',
};

export function propFor(focus) {
  return PROP_BY_FOCUS[focus] || '✨';
}

// 가중치(대략 초) → 목표 길이에 맞춰 비례 스케일
const BEAT_PLAN = [
  { id: 'intro',  kind: 'title',   w: 3.2 },
  { id: 'greet',  kind: 'greet',   w: 3.0 },
  { id: 'teach',  kind: 'karaoke', w: 8.5 },
  { id: 'repeat', kind: 'repeat',  w: 7.5 },
  { id: 'story',  kind: 'bubble',  w: 8.0 },
  { id: 'recap',  kind: 'karaoke', w: 5.0 },
  { id: 'outro',  kind: 'title',   w: 4.0 },
];

export function buildTimeline(sentence, options) {
  const target = Number(options.length) || 45;
  const totalW = BEAT_PLAN.reduce((a, b) => a + b.w, 0);
  const scale = target / totalW;

  const prop = propFor(sentence.focus);
  const storyMotion = ACTION_BY_FOCUS[sentence.focus] || options.motion || 'bounce';

  const payloads = {
    intro: {
      title: "Today's English!",
      sub: `Level ${sentence.level} · ${sentence.index}번째 표현`,
    },
    greet: {
      speak: "Hello! Let's learn English!",
      caption: '안녕! 오늘도 같이 배워요 🙌',
      motion: 'wave',
    },
    teach: {
      speak: sentence.en,
      en: sentence.en,
      ko: sentence.ko,
      words: sentence.words,
      label: '👂 잘 듣고 따라 읽어요',
    },
    repeat: {
      speak: sentence.en,
      en: sentence.en,
      ko: sentence.ko,
      words: sentence.words,
      label: '🗣️ 이번엔 너 차례!',
      countdown: true,
    },
    story: {
      speak: sentence.en,
      en: sentence.en,
      ko: sentence.ko,
      caption: '이렇게 말해요!',
      prop,
      motion: storyMotion,
    },
    recap: {
      speak: sentence.en,
      en: sentence.en,
      ko: sentence.ko,
      words: sentence.words,
      label: '🔁 한 번 더!',
    },
    outro: {
      title: '매일 한 문장 📚',
      sub: '팔로우하고 같이 영어 배워요!',
    },
  };

  let t = 0;
  const beats = BEAT_PLAN.map((b) => {
    const dur = b.w * scale;
    const beat = { ...b, t0: t, t1: t + dur, dur, ...payloads[b.id] };
    t += dur;
    return beat;
  });

  return {
    duration: t,
    beats,
    sentence,
    prop,
    levelTitle: LEVEL_TITLES[sentence.level],
    // 음성으로 읽어줄 구간(녹화 오디오 스케줄용)
    speeches: beats.filter((b) => b.speak).map((b) => ({ t0: b.t0, text: b.speak, beatId: b.id })),
  };
}

// 현재 시각(초)에 해당하는 beat
export function beatAt(timeline, tSec) {
  return timeline.beats.find((b) => tSec >= b.t0 && tSec < b.t1) || timeline.beats[timeline.beats.length - 1];
}
