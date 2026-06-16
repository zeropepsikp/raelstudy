import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ART_STYLES, MUSIC_MOODS, DEFAULTS, byId } from './data/concepts.js';
import { CURRICULUM, LEVEL_TITLES, COUNT_PER_LEVEL, TOTAL_COUNT, getById } from './data/curriculum.js';
import { backend, usingFirebase, loadProgress, nextSentence, markDone, undoDone } from './firebase/store.js';
import { buildStory } from './engine/story.js';
import {
  generateStoryImages, hasToken, getMyToken, setMyToken,
  getTokenMode, setTokenMode, hasPublicToken, checkToken, onUsage, getLastUsage,
} from './engine/imagegen.js';
import { generateStoryVideo, playStoryPreview, drawStoryStill } from './engine/videoFactory.js';

const todayStr = () => new Date().toISOString().slice(0, 10);

export default function App() {
  const [user, setUser] = useState(null);
  const [progress, setProgress] = useState({ completed: {}, history: [] });
  const [options, setOptions] = useState(DEFAULTS);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('make');

  const [story, setStory] = useState(null);
  const [images, setImages] = useState([]);
  const [phase, setPhase] = useState('idle');
  const [previewing, setPreviewing] = useState(false);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);

  // 토큰/사용량
  const [showToken, setShowToken] = useState(false);
  const [tokenMode, setTokenModeState] = useState(getTokenMode());
  const [myTokenField, setMyTokenField] = useState('');
  const [tokenStatus, setTokenStatus] = useState(null); // null | 'checking' | {ok,...}
  const [usage, setUsage] = useState(getLastUsage());

  const canvasRef = useRef(null);
  const stopPreviewRef = useRef(null);

  const setOpt = (k, v) => setOptions((o) => ({ ...o, [k]: v }));
  const generating = phase === 'generatingImages' || phase === 'recording';

  const next = useMemo(() => nextSentence(progress), [progress]);
  const sentence = useMemo(() => getById(selectedId) || next.sentence || CURRICULUM[0], [selectedId, next.sentence]);
  const artSuffix = byId(ART_STYLES, options.artStyle).suffix;

  useEffect(() => {
    (async () => {
      const u = await backend.signIn();
      setUser(u);
      setProgress(await loadProgress(u.uid));
    })();
  }, []);

  useEffect(() => onUsage(setUsage), []);

  async function recheckToken() {
    setTokenStatus('checking');
    setTokenStatus(await checkToken());
  }
  useEffect(() => { recheckToken(); /* eslint-disable-next-line */ }, [tokenMode]);

  useEffect(() => {
    if (!canvasRef.current || previewing || generating) return;
    if (story) drawStoryStill({ canvas: canvasRef.current, story, images });
  }, [story, images, previewing, generating]);

  useEffect(() => {
    setStory(null); setImages([]); setResult(null); setPhase('idle');
  }, [selectedId]);

  function chooseMode(m) {
    setTokenMode(m);
    setTokenModeState(m);
  }
  function saveMyToken() {
    setMyToken(myTokenField);
    setMyTokenField('');
    if (tokenMode !== 'mine') { setTokenMode('mine'); setTokenModeState('mine'); }
    else recheckToken();
    setStatus(getMyToken() ? '✅ 내 토큰 저장됨.' : '토큰이 비워졌습니다.');
  }

  function rollStory() {
    stopPreviewRef.current?.();
    setPreviewing(false);
    const s = buildStory(sentence, Date.now());
    setStory(s);
    setImages(new Array(s.pages.length).fill(null));
    setResult(null);
    setPhase('storyReady');
    setStatus('이야기가 준비됐어요! 🎬 만들기를 누르면 이미지를 그려서 영상으로 만듭니다.');
  }

  async function handleMake() {
    if (!story || generating) return;
    if (!hasToken()) { setShowToken(true); setStatus('🔑 먼저 토큰을 설정해 주세요 (무료 공용 또는 내 토큰).'); return; }
    stopPreviewRef.current?.();
    setPreviewing(false);
    setResult(null);
    setPct(0);
    setPhase('generatingImages');
    const n = story.pages.length;
    try {
      const imgs = await generateStoryImages(story, artSuffix, {
        onProgress: (i, total) => { setStatus(`🖼️ 귀여운 이미지 그리는 중... ${Math.min(i + 1, total)}/${total}`); setPct((i / total) * 0.7); },
        onImage: (i, img) => setImages((prev) => { const a = [...prev]; a[i] = img; return a; }),
      });
      setImages(imgs);
      setPhase('recording');
      const res = await generateStoryVideo({
        canvas: canvasRef.current, story, images: imgs, music: options.music,
        onProgress: (p) => setPct(0.7 + p * 0.3), onStatus: setStatus,
      });
      setResult({ ...res, sentence });
      const updated = await markDone(user.uid, sentence, { ext: res.ext, kind: 'story' });
      setProgress(updated);
      setPhase('done');
      setStatus('✅ 완성! 아래에서 미리보고 다운로드하세요.');
      recheckToken();
    } catch (e) {
      console.error(e);
      if (e.code === 'NO_TOKEN' || e.code === 'BAD_TOKEN') {
        setShowToken(true);
        setStatus(e.code === 'BAD_TOKEN' ? '⚠️ 토큰이 올바르지 않아요. 다시 확인해 주세요.' : '🔑 토큰을 설정해 주세요.');
        recheckToken();
      } else setStatus('⚠️ 오류: ' + (e?.message || e));
      setPhase('storyReady');
    }
  }

  function handlePreview() {
    if (previewing) { stopPreviewRef.current?.(); setPreviewing(false); return; }
    if (!story) return;
    setResult(null);
    setPreviewing(true);
    stopPreviewRef.current = playStoryPreview({
      canvas: canvasRef.current, story, images, narration: options.narration, onDone: () => setPreviewing(false),
    });
  }

  async function handleUndo(id) { setProgress(await undoDone(user.uid, id)); }

  async function changeProfile() {
    const name = window.prompt('프로필 이름 (기기 안에서 진도를 구분)', user?.name || '게스트');
    if (name == null) return;
    await backend.setProfile(name);
    const u = await backend.signIn();
    setUser(u);
    setProgress(await loadProgress(u.uid));
  }

  const done = progress.completed || {};
  const completedCount = Object.keys(done).length;
  const fileName = result ? `english_story_${result.sentence.id}_${todayStr()}.${result.ext}` : '';
  const imagesReady = images.length > 0 && images.every((x) => x !== null) && phase !== 'generatingImages';
  const tokenOk = tokenStatus && tokenStatus !== 'checking' && tokenStatus.ok;

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">📖 영어 동화 릴스 공장 <span className="muted">English Story Reels</span></div>
        <div className="userbox">
          <span className="badge">{usingFirebase ? '☁️ Firebase' : '💾 로컬'}</span>
          <button className={tokenOk ? 'link ok' : 'link warn'} onClick={() => setShowToken((s) => !s)}>
            🔑 HF {tokenOk ? '연결됨' : '설정'}
          </button>
          <button className="link" onClick={changeProfile}>👤 {user?.name || '...'}</button>
        </div>
      </header>

      {showToken && (
        <div className="tokenbox">
          <b>🔑 Hugging Face 토큰 (이미지 생성용)</b>
          <div className="seg">
            <button className={tokenMode === 'public' ? 'on' : ''} disabled={!hasPublicToken()} onClick={() => chooseMode('public')}>
              🆓 무료 공용 토큰 사용
            </button>
            <button className={tokenMode === 'mine' ? 'on' : ''} onClick={() => chooseMode('mine')}>
              🔑 내 토큰 넣기
            </button>
          </div>
          {tokenMode === 'public' && (
            <p className="small muted">
              {hasPublicToken()
                ? '관리자가 넣어둔 무료 공용 토큰을 사용합니다. 사용량 한도가 빠르게 닳을 수 있어요.'
                : '아직 공용 토큰이 설정되지 않았습니다. 관리자가 src/config/userToken.js 에 토큰을 넣으면 활성화됩니다. 그 전까지는 “내 토큰 넣기”를 사용하세요.'}
            </p>
          )}
          {tokenMode === 'mine' && (
            <>
              <p className="small muted">
                <a href="https://huggingface.co/settings/tokens" target="_blank" rel="noreferrer">huggingface.co/settings/tokens</a>
                에서 <b>Read</b> 토큰 발급 후 붙여넣으세요. 이 브라우저에만 저장되며 저장소/빌드에는 올라가지 않습니다.
              </p>
              <div className="tokenrow">
                <input className="select" type="password" placeholder={getMyToken() ? '저장됨 — 교체하려면 다시 입력' : 'hf_...'}
                  value={myTokenField} onChange={(e) => setMyTokenField(e.target.value)} />
                <button className="btn primary" onClick={saveMyToken}>저장</button>
              </div>
            </>
          )}
        </div>
      )}

      <nav className="tabs">
        <button className={tab === 'make' ? 'tab on' : 'tab'} onClick={() => setTab('make')}>🎬 만들기</button>
        <button className={tab === 'collection' ? 'tab on' : 'tab'} onClick={() => setTab('collection')}>
          📒 학습 모음 ({completedCount}/{TOTAL_COUNT})
        </button>
      </nav>

      {tab === 'make' ? (
        <main className="layout">
          <section className="panel options">
            <div className="reco">
              <div className="reco-title">오늘의 진행 상황</div>
              <p className="reco-msg">{next.message}</p>
              <div className="levelbars">
                {[1, 2, 3, 4, 5].map((lv) => {
                  const total = COUNT_PER_LEVEL[lv];
                  const d = next.perLevelDone[lv] || 0;
                  return (
                    <div className="levelbar" key={lv}>
                      <span className="lv">L{lv}</span>
                      <div className="bar"><i style={{ width: `${(d / total) * 100}%` }} /></div>
                      <span className="cnt">{d}/{total}</span>
                    </div>
                  );
                })}
              </div>
              {next.sentence && (
                <button className="btn ghost full" onClick={() => setSelectedId(next.sentence.id)}>
                  👉 추천 문장으로 (오늘은 여기부터!)
                </button>
              )}
            </div>

            <Field label="① 오늘의 영어 문장">
              <select className="select" value={sentence.id} onChange={(e) => setSelectedId(e.target.value)}>
                {[1, 2, 3, 4, 5].map((lv) => (
                  <optgroup key={lv} label={LEVEL_TITLES[lv]}>
                    {CURRICULUM.filter((s) => s.level === lv).map((s) => (
                      <option key={s.id} value={s.id}>{done[s.id] ? '✓ ' : ''}#{s.index} {s.en} — {s.ko}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <div className="picked"><b>{sentence.en}</b><span className="muted"> · {sentence.ko}</span></div>
            </Field>

            <Field label="② 그림 스타일">
              <Chips items={ART_STYLES} value={options.artStyle} onPick={(v) => setOpt('artStyle', v)} />
            </Field>
            <Field label="③ 배경 음악">
              <Chips items={MUSIC_MOODS} value={options.music} onPick={(v) => setOpt('music', v)} />
            </Field>
            <label className="switch">
              <input type="checkbox" checked={options.narration} onChange={(e) => setOpt('narration', e.target.checked)} />
              미리보기에서 귀여운 영어 음성 듣기 (브라우저 내장 · 무료)
            </label>

            <button className="btn ghost full big" onClick={rollStory} disabled={generating}>🎲 랜덤 스토리 생성</button>

            {story && (
              <div className="storyinfo">
                <div className="facts">
                  <span>🧸 {story.facts.who}</span><span>📍 {story.facts.where}</span>
                  <span>🕐 {story.facts.when}</span><span>🎁 {story.facts.what}</span>
                </div>
                <div className="storymeta">📄 {story.pages.length}장면 · ⏱️ 약 {Math.round(story.duration)}초</div>
                <ol className="pagelist">
                  {story.pages.map((p, i) => (
                    <li key={i} className={p.key ? 'key' : ''}>
                      <span className="pthumb">{images[i] ? <img src={images[i].url} alt="" /> : <i className="ph">{i + 1}</i>}</span>
                      <span className="ptext"><b>{p.en}</b><br /><span className="muted">{p.ko}</span></span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </section>

          <section className="panel preview">
            <div className="phone">
              <canvas ref={canvasRef} className="screen" />
              {!story && <div className="phone-idle">🎲 <b>랜덤 스토리 생성</b>을<br />눌러 시작하세요</div>}
              {(previewing || generating) && <div className="progress"><i style={{ width: `${pct * 100}%` }} /></div>}
            </div>
            <div className="controls">
              <button className="btn" onClick={handlePreview} disabled={!story || generating || !imagesReady}>
                {previewing ? '⏹ 정지' : '▶ 미리보기'}
              </button>
              <button className="btn primary" onClick={handleMake} disabled={!story || generating}>
                {phase === 'generatingImages' ? `🖼️ ${Math.round(pct * 100)}%`
                  : phase === 'recording' ? `🎬 ${Math.round(pct * 100)}%` : '🎬 만들기'}
              </button>
            </div>
            {!imagesReady && story && phase === 'storyReady' && (
              <p className="hint">미리보기는 ‘만들기’로 이미지를 만든 뒤 가능합니다.</p>
            )}
            {status && <p className="status">{status}</p>}

            {result && (
              <div className="result">
                <video className="resultvid" src={result.url} controls playsInline loop />
                <div className="result-meta">
                  <span>형식 <b>.{result.ext.toUpperCase()}</b></span>
                  <span>길이 <b>{Math.round(result.duration)}초</b></span>
                  <span>용량 <b>{result.sizeMB.toFixed(1)}MB</b></span>
                </div>
                <a className="btn primary full" href={result.url} download={fileName}>⬇️ 다운로드 ({fileName})</a>
                <p className="hint">세로 1080×1920 · 유튜브 쇼츠 & 인스타 릴스용.
                  {result.ext === 'webm' && ' (이 브라우저는 WebM 저장 — 릴스용 MP4는 README 변환 안내 참고)'}</p>
              </div>
            )}
          </section>
        </main>
      ) : (
        <Collection progress={progress} onUndo={handleUndo} />
      )}

      <UsagePanel status={tokenStatus} usage={usage} mode={tokenMode} onRefresh={recheckToken} />

      <footer className="foot">
        무료 모드 · 이미지=Hugging Face FLUX.1-schnell · 토큰/사용량/업그레이드는 <code>README.md</code> 참고
      </footer>
    </div>
  );
}

function Field({ label, children }) {
  return <div className="field"><div className="field-label">{label}</div>{children}</div>;
}
function Chips({ items, value, onPick }) {
  return (
    <div className="chips">
      {items.map((it) => (
        <button key={it.id} className={value === it.id ? 'chip on' : 'chip'} onClick={() => onPick(it.id)}>{it.label}</button>
      ))}
    </div>
  );
}

const fmtKST = (d) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);

function UsagePanel({ status, usage, mode, onRefresh }) {
  let statusEl;
  if (status === 'checking' || status == null) statusEl = <span className="muted">확인 중…</span>;
  else if (status.ok) statusEl = <span className="ok">토큰 유효 ✅ {status.name ? `(${status.name})` : ''}</span>;
  else if (status.reason === 'invalid') statusEl = <span className="warn">토큰 무효 ❌ (재발급 필요)</span>;
  else if (status.reason === 'no_token') statusEl = <span className="warn">토큰 없음 ⚠️ (🔑 설정)</span>;
  else statusEl = <span className="warn">확인 실패 ({status.reason})</span>;

  let usageEl;
  if (usage?.hasData) {
    const { limit, remaining, reset } = usage;
    const used = limit != null && remaining != null ? limit - remaining : null;
    let resetEl = null;
    if (reset) {
      const ms = reset.getTime() - Date.now();
      const h = Math.max(0, Math.floor(ms / 3600000));
      const m = Math.max(0, Math.round((ms % 3600000) / 60000));
      resetEl = <> · 초기화: <b>{fmtKST(reset)}</b> (약 {h}시간 {m}분 후, 한국시간)</>;
    }
    usageEl = (
      <span>
        남은 횟수 <b>{remaining ?? '?'}</b>{limit != null ? ` / ${limit}` : ''}
        {used != null ? ` (사용 ${used})` : ''}{resetEl}
      </span>
    );
  } else {
    usageEl = (
      <span className="muted small">
        이미지를 생성하면 남은 사용량이 표시됩니다(HF 제공 시). 정확한 사용량:{' '}
        <a href="https://huggingface.co/settings/billing" target="_blank" rel="noreferrer">설정 → Billing</a>
      </span>
    );
  }

  return (
    <div className="usage">
      <div className="usage-row">
        <span className="ul">🤗 Hugging Face 사용량</span>
        {statusEl}
        <span className="muted">· 모드: {mode === 'public' ? '무료 공용' : '내 토큰'}</span>
        <button className="link" onClick={onRefresh}>새로고침</button>
      </div>
      <div className="usage-row">{usageEl}</div>
    </div>
  );
}

function Collection({ progress, onUndo }) {
  const history = progress.history || [];
  const byLevel = useMemo(() => {
    const m = { 1: [], 2: [], 3: [], 4: [], 5: [] };
    for (const s of CURRICULUM) if (progress.completed?.[s.id]) m[s.level].push({ ...s, date: progress.completed[s.id].date });
    return m;
  }, [progress]);

  if (history.length === 0) {
    return <main className="layout single"><div className="empty">아직 만든 동화가 없어요. <b>만들기</b> 탭에서 첫 영어 동화 릴스를 만들어 보세요! 📖</div></main>;
  }
  return (
    <main className="layout single">
      <div className="panel">
        <h2 className="coltitle">📒 쌓인 영어 학습 모음</h2>
        <p className="muted">매일 한 문장씩 동화로 익히면 자연스러운 문장 구성으로 이어집니다.</p>
        {[1, 2, 3, 4, 5].map((lv) =>
          byLevel[lv].length ? (
            <div className="levelgroup" key={lv}>
              <h3>{LEVEL_TITLES[lv]} <span className="muted">({byLevel[lv].length}/{COUNT_PER_LEVEL[lv]})</span></h3>
              <ul className="sentlist">
                {byLevel[lv].map((s) => (
                  <li key={s.id}>
                    <span className="sid">#{s.index}</span>
                    <span className="sen"><b>{s.en}</b> <span className="muted">— {s.ko}</span></span>
                    <span className="sdate">{s.date}</span>
                    <button className="link danger" onClick={() => onUndo(s.id)}>되돌리기</button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}
      </div>
    </main>
  );
}
