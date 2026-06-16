// ============================================================================
//  문장 → 시각 요소 추출 (이미지/영상 프롬프트 정교화)
//  "This is a dog." 처럼 핵심 대상(강아지)이 이미지에 확실히 나오도록,
//  문장에서 핵심 사물/색/동작을 뽑아 프롬프트에 강하게 녹입니다. (LLM 불필요·무료)
// ============================================================================

// 여러 단어 표현(먼저 매칭)
const MULTI = [
  ['ice cream', 'a yummy ice cream cone'],
  ['teddy bear', 'a soft cuddly teddy bear'],
  ['green apples', 'shiny green apples'],
];

// 단어 → 시각 표현 (긴 단어/복수형을 앞에 둬서 우선 매칭)
const NOUN = {
  apples: 'shiny red apples',
  apple: 'a shiny red apple',
  dog: 'a cute happy puppy',
  cat: 'a cute fluffy kitten',
  birds: 'cute little birds flying in the sky',
  bird: 'a cute little bird',
  fish: 'a cute colorful little fish',
  ball: 'a colorful bouncy ball',
  water: 'a clear glass of fresh water',
  milk: 'a glass of milk',
  star: 'a big bright twinkling star',
  sun: 'a big bright smiling sun',
  moon: 'a glowing crescent moon',
  rainbows: 'beautiful colorful rainbows',
  rainbow: 'a big beautiful colorful rainbow',
  bike: 'a cute little bicycle',
  book: 'an open colorful storybook',
  picture: 'a colorful child-style drawing',
  toys: 'a pile of cute toys',
  berries: 'a basket of fresh red berries',
  birthday: 'a birthday cake with candles and balloons',
  coat: 'a cozy warm coat',
  breakfast: 'a yummy breakfast on a table',
  park: 'a fun playground with swings and a slide',
  school: 'a cute little school building',
  hat: 'a cute little hat',
};

const COLORS = ['red', 'blue', 'yellow', 'green', 'pink', 'orange', 'purple'];

const ACTIONS = {
  jump: 'jumping high in the air',
  run: 'running fast',
  fly: 'flying happily in the sky',
  swim: 'swimming cheerfully',
  dance: 'dancing joyfully',
  sing: 'singing happily',
  draw: 'drawing a colorful picture',
  read: 'reading an open book',
  ride: 'riding a little bicycle',
};

// 문장 포커스 → 캐릭터와 대상의 관계(행동)
const RELATION = {
  see: 'looking at and pointing at',
  look: 'looking up at',
  have: 'holding up',
  like: 'happily hugging and showing',
  eat: 'happily eating',
  drink: 'drinking',
  thing: 'presenting and pointing at',
  color: 'showing',
  body: 'pointing at',
};

function hasWord(s, w) { return s.includes(' ' + w + ' '); }

export function visualizeSentence(sentence) {
  const s = ' ' + sentence.en.toLowerCase().replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';

  let centerpiece = null;
  for (const [k, v] of MULTI) { if (hasWord(s, k)) { centerpiece = v; break; } }
  if (!centerpiece) { for (const k of Object.keys(NOUN)) { if (hasWord(s, k)) { centerpiece = NOUN[k]; break; } } }

  let colorTheme = null;
  for (const c of COLORS) { if (hasWord(s, c)) { colorTheme = c; break; } }

  // 색만 있는 문장("It is red.") → 그 색의 사물을 보여줌
  if (!centerpiece && colorTheme) centerpiece = `a big bright ${colorTheme} balloon`;

  let action = null;
  for (const k of Object.keys(ACTIONS)) { if (hasWord(s, k)) { action = ACTIONS[k]; break; } }

  const relation = RELATION[sentence.focus] || 'happily showing';
  return { centerpiece, colorTheme, action, relation };
}

// 스토리의 모든 페이지 프롬프트에 핵심 대상/색/동작을 강하게 주입
export function emphasizeVisual(story) {
  const vz = visualizeSentence(story.sentence);
  const cd = story.style.charDesc;

  for (const p of story.pages) {
    if (p.key) {
      if (vz.centerpiece) {
        // 핵심 대상을 맨 앞(가중치 높음) + 상호작용 + 전경 명시 (캐릭터 설명은 원본에 이미 있음)
        p.prompt =
          `${vz.centerpiece}, ` + p.prompt +
          (vz.action ? `, ${cd} ${vz.action}` : '') +
          `, ${vz.relation} ${vz.centerpiece}, ${vz.centerpiece} clearly visible and prominently featured in the foreground, in sharp focus`;
      } else if (vz.action) {
        p.prompt = `${cd} ${vz.action}, ` + p.prompt;
      }
    } else if (vz.centerpiece && !p.ending) {
      // 다른 장면에도 핵심 대상이 등장해 이야기가 문장과 일관되게
      p.prompt += `, with ${vz.centerpiece} also visible in the scene`;
    }
    if (vz.colorTheme) p.prompt += `, gentle ${vz.colorTheme} color theme`;
  }

  story.visual = vz;
  return story;
}
