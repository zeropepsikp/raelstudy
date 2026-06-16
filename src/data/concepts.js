// ============================================================================
//  컨셉 카탈로그 — 매일 다른 조합으로 영상을 뽑을 수 있게 옵션을 풍부하게 구성.
//  배경/캐릭터/컬러테마/음악무드/길이/캐릭터 동작 등을 조합하면 수백 가지 변형이 나옵니다.
//  (모든 그래픽은 코드로 그리는 벡터 아트라 외부 이미지/AI 키가 필요 없습니다.)
// ============================================================================

// --- 배경 컨셉 (동물의 숲 + 3개) ---
export const BACKGROUNDS = [
  { id: 'animalcrossing', label: '🏝️ 동물의 숲 마을', emoji: '🏝️', desc: '잔디 언덕 · 강 · 마을 회관 · 떠다니는 나뭇잎' },
  { id: 'ocean',          label: '🌊 바닷속',          emoji: '🌊', desc: '햇살 · 거품 · 흔들리는 해초 · 헤엄치는 물고기' },
  { id: 'space',          label: '🚀 우주',            emoji: '🚀', desc: '반짝이는 별 · 행성 · 지나가는 혜성' },
  { id: 'candy',          label: '🍭 사탕 나라',        emoji: '🍭', desc: '솜사탕 언덕 · 막대사탕 · 둥둥 뜨는 하트' },
];

// --- 캐릭터 컨셉 (동물의 숲 주민 + 3개) ---
export const CHARACTERS = [
  { id: 'villager', label: '🐱 동물의 숲 주민', emoji: '🐱', desc: '동글동글 동물 친구' },
  { id: 'robot',    label: '🤖 꼬마 로봇',      emoji: '🤖', desc: '눈이 깜빡이는 네모 로봇' },
  { id: 'dino',     label: '🦕 아기 공룡',      emoji: '🦕', desc: '초록 등에 뿔이 달린 공룡' },
  { id: 'unicorn',  label: '🦄 유니콘',         emoji: '🦄', desc: '무지개 갈기의 유니콘' },
];

// --- 컬러 테마 (배경 위에 입히는 분위기) ---
export const THEMES = [
  { id: 'sunny',    label: '☀️ 화창한 낮',  sky: ['#aee9ff', '#eaffd0'], accent: '#ff9f43', text: '#2d3436', panel: '#ffffff' },
  { id: 'sunset',   label: '🌅 노을',       sky: ['#ffd194', '#ff8c94'], accent: '#ff5e7e', text: '#3a2b3a', panel: '#fff6ef' },
  { id: 'night',    label: '🌙 별밤',       sky: ['#1b1f4b', '#3a2f6b'], accent: '#ffd54f', text: '#ffffff', panel: '#2a2f6b' },
  { id: 'pastel',   label: '🎨 파스텔',     sky: ['#fcd5ff', '#d5f0ff'], accent: '#8e7bff', text: '#4a3a6b', panel: '#ffffff' },
  { id: 'mint',     label: '🌿 민트',       sky: ['#caffe3', '#bdf0ff'], accent: '#16c79a', text: '#22463b', panel: '#ffffff' },
];

// --- 음악 무드 (Web Audio로 합성, 저작권 0%) ---
export const MUSIC_MOODS = [
  { id: 'happy',    label: '😄 신나는',   tempo: 132, scale: 'major',     wave: 'triangle' },
  { id: 'calm',     label: '😌 잔잔한',   tempo: 92,  scale: 'major',     wave: 'sine' },
  { id: 'playful',  label: '🎈 통통 튀는', tempo: 150, scale: 'pentatonic', wave: 'square' },
  { id: 'dreamy',   label: '✨ 몽환적인', tempo: 78,  scale: 'lydian',    wave: 'sine' },
];

// --- 영상 길이 ---
export const LENGTHS = [
  { id: 30, label: '30초 (짧게)' },
  { id: 45, label: '45초 (추천)' },
  { id: 60, label: '60초 (자세히)' },
];

// --- 캐릭터 동작 강조 ---
export const MOTIONS = [
  { id: 'bounce', label: '🦘 통통 점프' },
  { id: 'wave',   label: '👋 손 흔들기' },
  { id: 'spin',   label: '🌀 빙글 회전' },
  { id: 'dance',  label: '💃 좌우 춤' },
];

export const DEFAULTS = {
  background: 'animalcrossing',
  character: 'villager',
  theme: 'sunny',
  music: 'happy',
  length: 45,
  motion: 'bounce',
  narration: true, // 미리보기 음성(Web Speech) on/off
};

// 날짜+문장 기반 시드로 "오늘의 추천 조합"을 매일 다르게 뽑아줌 (결정론적이라 같은 날엔 동일)
function hashSeed(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function dailyCombo(sentenceId, dateStr = new Date().toISOString().slice(0, 10)) {
  const seed = hashSeed(`${dateStr}|${sentenceId}`);
  const pick = (arr, salt) => arr[(seed >> salt) % arr.length].id;
  return {
    background: pick(BACKGROUNDS, 0),
    character: pick(CHARACTERS, 3),
    theme: pick(THEMES, 6),
    music: pick(MUSIC_MOODS, 9),
    motion: pick(MOTIONS, 12),
  };
}

export const byId = (arr, id) => arr.find((x) => x.id === id) || arr[0];
