// ============================================================================
//  스토리 생성기 — 영어 문장 1개 + 랜덤(누가/어디서/언제/무엇을/어떻게/왜)
//  → 6~8장면(페이지)짜리 20~40초 영어 동화.
//  각 페이지: { en(영어 한 줄), ko(뜻), prompt(이미지 생성 프롬프트), dur(초), key? }
//  학습 문장(curriculum)은 한 페이지에 자연스럽게 등장하며 'key' 로 강조됩니다.
//  외부 LLM 없이 템플릿+랜덤으로 구성하여 100% 무료/오프라인.
// ============================================================================

import { emphasizeVisual } from './visualize.js';

const rand = (arr, r) => arr[Math.floor(r() * arr.length)];
// "baby deer" → "a baby deer"(중복 방지), "panda cub" → "a panda cub", "fox" → "a baby fox"
const babyDesc = (a) => {
  const base = /\bbaby\b|cub$/.test(a.en) ? a.en : `baby ${a.en}`;
  return `a ${base} ${a.feat}`;
};

// 시드 기반 난수(같은 시드 = 같은 이야기)
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ANIMALS = [
  { en: 'fox', ko: '여우', emoji: '🦊', feat: 'with a fluffy orange tail and big sparkly eyes' },
  { en: 'bunny', ko: '토끼', emoji: '🐰', feat: 'with long soft ears and a tiny pink nose' },
  { en: 'bear cub', ko: '곰돌이', emoji: '🐻', feat: 'with round chubby cheeks and tiny ears' },
  { en: 'kitten', ko: '아기 고양이', emoji: '🐱', feat: 'with a stripy tail and round green eyes' },
  { en: 'puppy', ko: '강아지', emoji: '🐶', feat: 'with floppy ears and a waggy tail' },
  { en: 'duckling', ko: '아기 오리', emoji: '🐤', feat: 'with fuzzy yellow down and a tiny orange beak' },
  { en: 'hedgehog', ko: '고슴도치', emoji: '🦔', feat: 'with soft tiny spikes and a little snout' },
  { en: 'penguin', ko: '아기 펭귄', emoji: '🐧', feat: 'with fluffy grey down and tiny flippers' },
  { en: 'baby deer', ko: '아기 사슴', emoji: '🦌', feat: 'with a white-spotted back and gentle eyes' },
  { en: 'panda cub', ko: '판다', emoji: '🐼', feat: 'with soft black-and-white fur and round ears' },
  { en: 'squirrel', ko: '다람쥐', emoji: '🐿️', feat: 'with a big bushy tail and round cheeks' },
  { en: 'baby owl', ko: '아기 부엉이', emoji: '🦉', feat: 'with big round eyes and fluffy feathers' },
  { en: 'lamb', ko: '아기 양', emoji: '🐑', feat: 'with curly soft wool and tiny hooves' },
  { en: 'mouse', ko: '생쥐', emoji: '🐭', feat: 'with round pink ears and a tiny tail' },
];

// 액세서리는 "어디에 착용하는지"까지 명시해 AI가 입에 무는 등 엉뚱한 배치를 하지 않게 함
const ACCESSORIES = [
  { en: 'a tiny red scarf neatly tied around its neck', ko: '빨간 목도리' },
  { en: 'a little yellow hat worn on top of its head', ko: '노란 모자' },
  { en: 'a soft blue ribbon bow on top of its head', ko: '파란 리본' },
  { en: 'tiny round glasses resting on its face', ko: '동그란 안경' },
  { en: 'a small green backpack worn on its back', ko: '초록 가방' },
  { en: 'a pink flower crown on its head', ko: '꽃 화관' },
];

const PLACES = [
  { en: 'in a cozy forest', ko: '아늑한 숲에', vis: 'a cozy magical forest with soft moss, mushrooms and tall friendly trees' },
  { en: 'in a sunny meadow', ko: '햇살 가득한 들판에', vis: 'a sunny green meadow full of colorful wildflowers and butterflies' },
  { en: 'by a sparkling pond', ko: '반짝이는 연못가에', vis: 'a sparkling little pond with lily pads and gentle reflections' },
  { en: 'on a flower hill', ko: '꽃 언덕 위에', vis: 'a rolling hill covered in colorful flowers under a soft sky' },
  { en: 'in a mushroom village', ko: '작은 버섯 마을에', vis: 'a tiny cozy village of round mushroom houses' },
  { en: 'by the seaside', ko: '바닷가에', vis: 'a gentle sandy beach with soft turquoise waves and seashells' },
];

const TIMES = [
  { en: 'One sunny morning', ko: '어느 맑은 아침', vis: 'warm golden morning light' },
  { en: 'One starry night', ko: '어느 별빛 밤', vis: 'a starry night sky with soft moonlight' },
  { en: 'On a cozy afternoon', ko: '포근한 오후에', vis: 'soft golden afternoon light' },
  { en: 'Early one spring day', ko: '어느 봄날 아침', vis: 'fresh bright spring morning light' },
];

const OBJECTS = [
  { en: 'a shiny red balloon', ko: '반짝이는 빨간 풍선', vis: 'holding a shiny red balloon' },
  { en: 'a basket of berries', ko: '딸기 한 바구니', vis: 'a little basket full of red berries' },
  { en: 'a tiny paper boat', ko: '작은 종이배', vis: 'a tiny folded paper boat' },
  { en: 'a glowing lantern', ko: '반짝이는 작은 등불', vis: 'a small warm glowing lantern' },
  { en: 'a fluffy white feather', ko: '보송한 하얀 깃털', vis: 'a fluffy white feather' },
  { en: 'a little golden bell', ko: '작은 금빛 방울', vis: 'a tiny shiny golden bell' },
];

const ACTIONS = [
  { en: 'danced and giggled', ko: '춤추고 깔깔 웃었어요', vis: 'dancing and giggling happily together' },
  { en: 'played hide and seek', ko: '숨바꼭질을 했어요', vis: 'playing hide and seek behind flowers' },
  { en: 'built a tiny sandcastle', ko: '작은 모래성을 만들었어요', vis: 'building a tiny sandcastle together' },
  { en: 'watched the twinkling stars', ko: '반짝이는 별을 바라봤어요', vis: 'lying down and watching twinkling stars' },
  { en: 'shared sweet berries', ko: '달콤한 딸기를 나눠 먹었어요', vis: 'sharing sweet red berries' },
  { en: 'rolled down the grassy hill', ko: '풀 언덕을 데굴데굴 굴렀어요', vis: 'rolling down a soft grassy hill, laughing' },
];

const WHYS = [
  { en: 'because they were best friends', ko: '둘은 가장 친한 친구니까요' },
  { en: 'because sharing is fun', ko: '나누면 즐거우니까요' },
  { en: 'because today felt magical', ko: '오늘은 마법 같은 날이니까요' },
  { en: 'because they helped each other', ko: '서로 도와줬으니까요' },
];

const STYLE_TAIL =
  'same characters throughout, consistent character design, adorable, wholesome, for toddlers, ' +
  'correct natural anatomy, properly placed body parts, accessories worn correctly in the right place, ' +
  'centered, no text, no words, no letters';

function keyContext(sentence, animal, r) {
  const a = `the little ${animal.en}`;
  const A = a.charAt(0).toUpperCase() + a.slice(1);
  const s = sentence.en;
  if (s.trim().endsWith('?')) {
    return { en: `${A} looked up and asked, "${s}"`, ko: `${animal.ko}가 고개를 들고 물었어요. "${sentence.ko}"`, vis: 'looking up curiously, talking, expressive face, close up' };
  }
  if (/^let's/i.test(s.trim())) {
    return { en: `${A} cheered, "${s}"`, ko: `${animal.ko}가 신나서 외쳤어요. "${sentence.ko}"`, vis: 'cheering happily with paws up, joyful, close up' };
  }
  const verbs = ['smiled and said', 'happily said', 'softly said'];
  return { en: `${A} ${rand(verbs, r)}, "${s}"`, ko: `${animal.ko}가 웃으며 말했어요. "${sentence.ko}"`, vis: 'smiling warmly and talking, expressive happy face, close up' };
}

// 공통: 랜덤 슬롯/캐릭터 묶음
function pickContext(sentence, r) {
  const animal = rand(ANIMALS, r);
  let friend = rand(ANIMALS, r);
  while (friend.en === animal.en) friend = rand(ANIMALS, r);
  const acc = rand(ACCESSORIES, r);
  const friendAcc = rand(ACCESSORIES, r);
  const place = rand(PLACES, r);
  const time = rand(TIMES, r);
  const object = rand(OBJECTS, r);
  const action = rand(ACTIONS, r);
  const why = rand(WHYS, r);
  const charDesc = `${babyDesc(animal)}, wearing ${acc.en}`;
  const friendDesc = `${babyDesc(friend)}, wearing ${friendAcc.en}`;
  const key = keyContext(sentence, animal, r);
  return { animal, friend, place, time, object, action, why, charDesc, friendDesc, key };
}

function facts(c) {
  return {
    who: `${c.animal.emoji} 꼬마 ${c.animal.ko} & ${c.friend.emoji} ${c.friend.ko}`,
    where: c.place.ko.replace(/에$/, ''),
    when: c.time.ko,
    what: c.object.ko,
    how: c.action.ko.replace(/었어요$|았어요$/, '기'),
    why: c.why.ko.replace(/니까요$/, '서'),
  };
}

// 영상(클립) 버전: 4~6장면 × 5초 = 20~30초
export function buildVideoStory(sentence, seed = Date.now()) {
  const r = mulberry32(seed >>> 0);
  const c = pickContext(sentence, r);
  const aCap = `The little ${c.animal.en}`;
  const n = 4 + Math.floor(r() * 3); // 4,5,6

  const opening = {
    en: `${c.time.en}, a little ${c.animal.en} lived ${c.place.en}.`,
    ko: `${c.time.ko}, ${c.animal.ko} 한 마리가 ${c.place.ko} 살았어요.`,
    prompt: `${c.charDesc}, ${c.time.vis}, ${c.place.vis}, full body, walking and looking around`,
  };
  const friendPage = {
    en: `Then a little ${c.friend.en} came along to play.`,
    ko: `그때 ${c.friend.ko} 한 마리가 놀러 왔어요.`,
    prompt: `${c.charDesc} meeting ${c.friendDesc}, both waving and bouncing happily, ${c.place.vis}`,
  };
  const discovery = {
    en: `One day, ${aCap.toLowerCase()} found ${c.object.en}.`,
    ko: `어느 날, ${c.animal.ko}는 ${c.object.ko}을 발견했어요.`,
    prompt: `${c.charDesc} ${c.object.vis}, eyes sparkling with wonder, ${c.place.vis}`,
  };
  const keyPage = { en: c.key.en, ko: c.key.ko, key: true, prompt: `${c.charDesc} with ${c.friendDesc}, ${c.key.vis}, ${c.place.vis}` };
  const actionPage = {
    en: `Together, they ${c.action.en}.`,
    ko: `둘은 함께 ${c.action.ko}`,
    prompt: `${c.charDesc} and ${c.friendDesc} ${c.action.vis}, ${c.place.vis}, joyful motion`,
  };
  const ending = {
    en: `The End. See you tomorrow! 🌙`, ko: `끝! 내일 또 만나요 🌙`, ending: true, recap: sentence.en,
    prompt: `${c.charDesc} and ${c.friendDesc} waving goodbye, ${c.time.vis}, cozy heartwarming ending`,
  };

  const pages = [opening];
  if (n >= 5) pages.push(friendPage);
  if (n >= 6) pages.push(discovery);
  pages.push(keyPage, actionPage, ending);

  for (const p of pages) p.dur = 5; // 클립당 5초
  return emphasizeVisual({
    seed, sentence, pages, duration: pages.length * 5, mode: 'video',
    style: { charDesc: c.charDesc, friendDesc: c.friendDesc, tail: STYLE_TAIL },
    facts: facts(c),
  });
}

export function buildStory(sentence, seed = Date.now()) {
  const r = mulberry32(seed >>> 0);

  const animal = rand(ANIMALS, r);
  let friend = rand(ANIMALS, r);
  while (friend.en === animal.en) friend = rand(ANIMALS, r);
  const acc = rand(ACCESSORIES, r);
  const friendAcc = rand(ACCESSORIES, r);
  const place = rand(PLACES, r);
  const time = rand(TIMES, r);
  const object = rand(OBJECTS, r);
  const action = rand(ACTIONS, r);
  const why = rand(WHYS, r);

  const charDesc = `${babyDesc(animal)}, wearing ${acc.en}`;
  const friendDesc = `${babyDesc(friend)}, wearing ${friendAcc.en}`;
  const key = keyContext(sentence, animal, r);

  const aCap = `The little ${animal.en}`;

  // --- 페이지 구성 (기본 6장 + 랜덤으로 1~2장 추가 → 6~8장) ---
  const pages = [];

  // 1) 오프닝
  pages.push({
    en: `${time.en}, a little ${animal.en} lived ${place.en}.`,
    ko: `${time.ko}, ${animal.ko} 한 마리가 ${place.ko} 살았어요.`,
    prompt: `${charDesc}, ${time.vis}, ${place.vis}, full body, wide establishing shot`,
  });

  // 2) 발견 (무엇을)
  pages.push({
    en: `One day, ${aCap.toLowerCase()} found ${object.en}.`,
    ko: `어느 날, ${animal.ko}는 ${object.ko}을 발견했어요.`,
    prompt: `${charDesc} ${object.vis}, ${place.vis}, curious and happy`,
  });

  // (옵션) 작은 모험 페이지
  if (r() < 0.6) {
    pages.push({
      en: `"Oh, how lovely!" ${aCap.toLowerCase()} whispered.`,
      ko: `"우와, 정말 예쁘다!" ${animal.ko}가 속삭였어요.`,
      prompt: `${charDesc}, eyes wide with wonder, sparkles, ${place.vis}, magical glow`,
    });
  }

  // 3) 친구 등장 (누가)
  pages.push({
    en: `Then a little ${friend.en} came along to play.`,
    ko: `그때 ${friend.ko} 한 마리가 놀러 왔어요.`,
    prompt: `${charDesc} meeting ${friendDesc}, both waving, ${place.vis}, friendly`,
  });

  // 4) ★ 학습 문장 (강조)
  pages.push({ en: key.en, ko: key.ko, prompt: `${charDesc} with ${friendDesc}, ${key.vis}, ${place.vis}`, key: true });

  // 5) 함께 놀기 (어떻게)
  pages.push({
    en: `Together, they ${action.en}.`,
    ko: `둘은 함께 ${action.ko}`,
    prompt: `${charDesc} and ${friendDesc} ${action.vis}, ${place.vis}, joyful`,
  });

  // (옵션) 도와주기 페이지
  if (r() < 0.5) {
    pages.push({
      en: `They helped each other and laughed.`,
      ko: `둘은 서로 도와주며 웃었어요.`,
      prompt: `${charDesc} and ${friendDesc} helping each other, giggling, ${place.vis}, heartwarming`,
    });
  }

  // 6) 마무리 (왜)
  pages.push({
    en: `Everyone was happy, ${why.en}.`,
    ko: `모두 행복했어요. ${why.ko}.`,
    prompt: `${charDesc} and ${friendDesc} hugging happily, warm soft glow, ${place.vis}`,
  });

  // 7) 엔딩
  pages.push({
    en: `The End. See you tomorrow! 🌙`,
    ko: `끝! 내일 또 만나요 🌙`,
    prompt: `${charDesc} and ${friendDesc} waving goodbye, ${time.vis}, cozy heartwarming ending scene`,
    ending: true,
    recap: sentence.en,
  });

  // --- 길이 계산 (페이지당 텍스트 길이 기반, 20~40초로 클램프) ---
  for (const p of pages) {
    const words = p.en.split(/\s+/).length;
    p.dur = Math.min(5.2, Math.max(3.0, 2.4 + words * 0.32));
  }
  let total = pages.reduce((a, p) => a + p.dur, 0);
  const target = Math.min(40, Math.max(20, total));
  const scale = target / total;
  for (const p of pages) p.dur *= scale;
  total = pages.reduce((a, p) => a + p.dur, 0);

  return emphasizeVisual({
    seed,
    sentence,
    pages,
    duration: total,
    style: { charDesc, friendDesc, tail: STYLE_TAIL },
    // UI 표시용 6하원칙 요약
    facts: {
      who: `${animal.emoji} 꼬마 ${animal.ko} & ${friend.emoji} ${friend.ko}`,
      where: place.ko.replace(/에$/, ''),
      when: time.ko,
      what: object.ko,
      how: action.ko.replace(/었어요$|았어요$/, '기'),
      why: why.ko.replace(/니까요$/, '서'),
    },
  });
}
