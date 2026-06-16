import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ART_STYLES, MUSIC_MOODS, DEFAULTS, byId } from './data/concepts.js';
import { CURRICULUM, LEVEL_TITLES, COUNT_PER_LEVEL, TOTAL_COUNT, getById } from './data/curriculum.js';
import { usingFirebase, loadProgress, nextSentence, markDone, undoDone, subscribeAuth, signInGoogle, signOutUser, selectSession } from './firebase/store.js';
import { buildStory, buildVideoStory } from './engine/story.js';
import { generateStoryImages, checkToken, onUsage, getLastUsage } from './engine/imagegen.js';
import { generateStoryClips } from './engine/videoProviders.js';
import { generateStoryVideo, playStoryPreview, drawStoryStill } from './engine/videoFactory.js';
import { generateClipReel } from './engine/clipFactory.js';
import {
  PROVIDER_INFO, MODE_PROVIDERS, getMode, setMode, getMyToken, setMyToken, hasToken, hasPublic,
} from './engine/tokens.js';

const todayStr = () => new Date().toISOString().slice(0, 10);
const fmtKST = (d) =>
  new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(d);

export default function App() {
  const [authUser, setAuthUser] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [progress, setProgress] = useState({ completed: {}, history: [] });
  const [options, setOptions] = useState(DEFAULTS);
  const [selectedId, setSelectedId] = useState(null);
  const [tab, setTab] = useState('make');
  const [topMode, setTopMode] = useState(() => { try { return localStorage.getItem('studio_mode') || 'image'; } catch { return 'image'; } });

  const [story, setStory] = useState(null);
  const [images, setImages] = useState([]);
  const [phase, setPhase] = useState('idle');
  const [previewing, setPreviewing] = useState(false);
  const [pct, setPct] = useState(0);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState(null);

  const [showToken, setShowToken] = useState(false);
  const [tokenMode, setTokenModeState] = useState(getMode());
  const [tokenFields, setTokenFields] = useState({});
  const [tokenTick, setTokenTick] = useState(0);
  const [hfStatus, setHfStatus] = useState(null);
  const [usage, setUsage] = useState(getLastUsage());

  const canvasRef = useRef(null);
  const stopPreviewRef = useRef(null);

  const setOpt = (k, v) => setOptions((o) => ({ ...o, [k]: v }));
  const generating = phase === 'generatingImages' || phase === 'recording';
  const providers = MODE_PROVIDERS[topMode];

  const next = useMemo(() => nextSentence(progress), [progress]);
  const sentence = useMemo(() => getById(selectedId) || next.sentence || CURRICULUM[0], [selectedId, next.sentence]);
  const artSuffix = byId(ART_STYLES, options.artStyle).suffix;

  useEffect(() => {
    selectSession(null);
    loadProgress().then(setProgress).catch(() => {});
    const unsub = subscribeAuth(async (u) => {
      setAuthUser(u);
      selectSession(u);
      try { setProgress(await loadProgress()); } catch (e) { console.warn(e); }
    });
    return unsub;
  }, []);

  async function handleLogin() {
    setAuthBusy(true);
    try { await signInGoogle(); } catch (e) { alert('로그인 실패: ' + (e?.message || e)); } finally { setAuthBusy(false); }
  }
  async function handleLogout() {
    setAuthBusy(true);
    try { await signOutUser(); } catch (e) { console.warn(e); } finally { setAuthBusy(false); }
  }
  useEffect(() => onUsage(setUsage), []);

  async function recheckHf() { setHfStatus('checking'); setHfStatus(await checkToken()); }
  useEffect(() => { recheckHf(); /* eslint-disable-next-line */ }, [tokenMode, tokenTick, topMode]);

  useEffect(() => {
    if (!canvasRef.current || previewing || generating) return;
    if (story) drawStoryStill({ canvas: canvasRef.current, story, images });
  }, [story, images, previewing, generating]);

  function resetStory() {
    stopPreviewRef.current?.();
    setPreviewing(false);
    setStory(null); setImages([]); setResult(null); setPhase('idle'); setStatus('');
  }
  useEffect(() => { resetStory(); /* eslint-disable-next-line */ }, [selectedId, topMode]);

  function switchMode(m) {
    setTopMode(m);
    try { localStorage.setItem('studio_mode', m); } catch { /* ignore */ }
  }

  function chooseTokenMode(m) { setMode(m); setTokenModeState(m); setTokenTick((t) => t + 1); }
  function saveProvToken(p) {
    setMyToken(p, tokenFields[p] || '');
    setTokenFields((f) => ({ ...f, [p]: '' }));
    if (getMode() !== 'mine') { setMode('mine'); setTokenModeState('mine'); }
    setTokenTick((t) => t + 1);
    setStatus(`✅ ${PROVIDER_INFO[p].label} 토큰 저장됨.`);
  }

  function rollStory() {
    stopPreviewRef.current?.();
    setPreviewing(false);
    const s = topMode === 'image' ? buildStory(sentence, Date.now()) : buildVideoStory(sentence, Date.now());
    setStory(s);
    setImages(new Array(s.pages.length).fill(null));
    setResult(null);
    setPhase('storyReady');
    setStatus(topMode === 'image'
      ? '이야기가 준비됐어요! 🎬 만들기를 누르면 이미지를 그려 영상으로 만듭니다.'
      : '이야기가 준비됐어요! 🎬 만들기를 누르면 Kling→Veo→zsky 순으로 클립을 만들어 이어붙입니다.');
  }

  async function handleMake() {
    if (!story || generating) return;
    const anyToken = providers.some((p) => hasToken(p));
    if (!anyToken) { setShowToken(true); setStatus('🔑 먼저 토큰을 설정해 주세요.'); return; }
    stopPreviewRef.current?.();
    setPreviewing(false);
    setResult(null); setPct(0);

    try {
      if (topMode === 'image') {
        setPhase('generatingImages');
        const n = story.pages.length;
        const imgs = await generateStoryImages(story, artSuffix, {
          onProgress: (i, total) => { setStatus(`🖼️ 귀여운 이미지 그리는 중... ${Math.min(i + 1, total)}/${total}`); setPct((i / total) * 0.7); },
          onImage: (i, img) => setImages((prev) => { const a = [...prev]; a[i] = img; return a; }),
        });
        setImages(imgs);
        setPhase('recording');
        const res = await generateStoryVideo({ canvas: canvasRef.current, story, images: imgs, music: options.music, onProgress: (p) => setPct(0.7 + p * 0.3), onStatus: setStatus });
        finishResult(res);
      } else {
        setPhase('generatingImages');
        const clips = await generateStoryClips(story, artSuffix, {
          onProgress: (i, total) => setPct((i / total) * 0.7),
          onTry: (i, p) => setStatus(`🎬 ${i + 1}번째 장면 — ${PROVIDER_INFO[p].label} 시도 중...`),
        });
        setPhase('recording');
        const res = await generateClipReel({ canvas: canvasRef.current, story, clips, music: options.music, onProgress: (p) => setPct(0.7 + p * 0.3), onStatus: setStatus });
        finishResult(res);
      }
    } catch (e) {
      console.error(e);
      if (e.code === 'ALL_FAILED') setStatus('⛔ ' + e.message);
      else if (e.code === 'NO_TOKEN' || e.code === 'BAD_TOKEN') { setShowToken(true); setStatus(e.code === 'BAD_TOKEN' ? '⚠️ 토큰이 올바르지 않아요.' : '🔑 토큰을 설정해 주세요.'); }
      else setStatus('⚠️ 오류: ' + (e?.message || e));
      setPhase('storyReady');
      recheckHf();
    }
  }
  async function finishResult(res) {
    setResult({ ...res, sentence });
    setProgress(await markDone(sentence, { ext: res.ext, kind: topMode }));
    setPhase('done');
    setStatus('✅ 완성! 아래에서 미리보고 다운로드하세요.');
    recheckHf();
  }

  function handlePreview() {
    if (previewing) { stopPreviewRef.current?.(); setPreviewing(false); return; }
    if (!story) return;
    setResult(null);
    setPreviewing(true);
    stopPreviewRef.current = playStoryPreview({ canvas: canvasRef.current, story, images, narration: options.narration, onDone: () => setPreviewing(false) });
  }

  async function handleUndo(id) { setProgress(await undoDone(id)); }

  const done = progress.completed || {};
  const completedCount = Object.keys(done).length;
  const fileName = result ? `english_${topMode === 'video' ? 'video' : 'story'}_${result.sentence.id}_${todayStr()}.${result.ext}` : '';
  const providerConfigured = (p) => { void tokenTick; return hasToken(p); };
  const activeTokenOk = topMode === 'image' ? !!(hfStatus && hfStatus !== 'checking' && hfStatus.ok) : providers.some(providerConfigured);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">📖 영어 동화 공장 <span className="muted">English Story Factory</span></div>
        <div className="userbox">
          <button className={activeTokenOk ? 'link ok' : 'link warn'} onClick={() => setShowToken((s) => !s)}>🔑 토큰 {activeTokenOk ? '연결됨' : '설정'}</button>
          {usingFirebase ? (
            authUser ? (
              <>
                <span className="welcome">환영해요 {authUser.name}! 🎉</span>
                <button className="btn login" onClick={handleLogout} disabled={authBusy}>로그아웃</button>
              </>
            ) : (
              <button className="btn login" onClick={handleLogin} disabled={authBusy}>{authBusy ? '로그인 중…' : '🔐 Google 로그인'}</button>
            )
          ) : (
            <span className="muted small">게스트 · 로컬 저장</span>
          )}
        </div>
      </header>

      {/* 최상단: 제작 방식 분리 */}
      <div className="modeswitch">
        <button className={topMode === 'image' ? 'on' : ''} onClick={() => switchMode('image')}>🤗 허깅페이스 기반 동화 제작 <small>사진</small></button>
        <button className={topMode === 'video' ? 'on' : ''} onClick={() => switchMode('video')}>🎬 영상 기반 동화 제작 <small>클립</small></button>
      </div>

      {showToken && (
        <div className="tokenbox">
          <b>🔑 토큰 — {topMode === 'image' ? '사진(Hugging Face)' : '영상(Kling → Veo → zsky)'}</b>
          <div className="seg">
            <button className={tokenMode === 'public' ? 'on' : ''} onClick={() => chooseTokenMode('public')}>🆓 공용 토큰 (운영자 · Secrets)</button>
            <button className={tokenMode === 'mine' ? 'on' : ''} onClick={() => chooseTokenMode('mine')}>🔑 내 토큰 넣기</button>
          </div>
          {tokenMode === 'public' ? (
            <p className="small muted">
              공용 토큰은 GitHub Actions Secrets({providers.map((p) => PROVIDER_INFO[p].secret).join(', ')})로 빌드 시 주입됩니다.
              {providers.every((p) => !hasPublic(p)) ? ' (현재 이 모드의 공용 토큰이 비어 있어 “내 토큰”을 쓰세요.)' : ''}
            </p>
          ) : (
            <>
              <p className="small muted">각 제공자 콘솔에서 발급한 토큰을 넣으세요. 이 브라우저에만 저장됩니다.</p>
              {providers.map((p) => (
                <div className="tokenrow" key={p}>
                  <span className="provlabel">{PROVIDER_INFO[p].label}{PROVIDER_INFO[p].console && <> <a href={PROVIDER_INFO[p].console} target="_blank" rel="noreferrer">↗</a></>}</span>
                  <input className="select" type="password" placeholder={getMyToken(p) ? '저장됨 — 교체하려면 입력' : '토큰 입력'} value={tokenFields[p] || ''} onChange={(e) => setTokenFields((f) => ({ ...f, [p]: e.target.value }))} />
                  <button className="btn primary" onClick={() => saveProvToken(p)}>저장</button>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      <nav className="tabs">
        <button className={tab === 'make' ? 'tab on' : 'tab'} onClick={() => setTab('make')}>🎬 만들기</button>
        <button className={tab === 'collection' ? 'tab on' : 'tab'} onClick={() => setTab('collection')}>📒 학습 모음 ({completedCount}/{TOTAL_COUNT})</button>
      </nav>

      {tab === 'make' ? (
        <main className="layout">
          <section className="panel options">
            <div className="reco">
              <div className="reco-title">오늘의 진행 상황</div>
              <p className="reco-msg">{next.message}</p>
              <div className="levelbars">
                {[1, 2, 3, 4, 5].map((lv) => {
                  const total = COUNT_PER_LEVEL[lv]; const d = next.perLevelDone[lv] || 0;
                  return (
                    <div className="levelbar" key={lv}>
                      <span className="lv">L{lv}</span>
                      <div className="bar"><i style={{ width: `${(d / total) * 100}%` }} /></div>
                      <span className="cnt">{d}/{total}</span>
                    </div>
                  );
                })}
              </div>
              {next.sentence && <button className="btn ghost full" onClick={() => setSelectedId(next.sentence.id)}>👉 추천 문장으로 (오늘은 여기부터!)</button>}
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

            <Field label={topMode === 'image' ? '② 그림 스타일' : '② 영상 스타일'}>
              <Chips items={ART_STYLES} value={options.artStyle} onPick={(v) => setOpt('artStyle', v)} />
            </Field>
            <Field label="③ 배경 음악"><Chips items={MUSIC_MOODS} value={options.music} onPick={(v) => setOpt('music', v)} /></Field>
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
                <div className="storymeta">{topMode === 'video' ? '🎬' : '📄'} {story.pages.length}{topMode === 'video' ? '클립' : '장면'} · ⏱️ 약 {Math.round(story.duration)}초</div>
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
              <button className="btn" onClick={handlePreview} disabled={!story || generating}>{previewing ? '⏹ 정지' : '▶ 미리보기'}</button>
              <button className="btn primary" onClick={handleMake} disabled={!story || generating}>
                {phase === 'generatingImages' ? `${topMode === 'video' ? '🎬' : '🖼️'} ${Math.round(pct * 100)}%` : phase === 'recording' ? `🎬 ${Math.round(pct * 100)}%` : '🎬 만들기'}
              </button>
            </div>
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
                <p className="hint">세로 1080×1920 · 유튜브 쇼츠 & 인스타 릴스용.{result.ext === 'webm' && ' (이 브라우저는 WebM 저장 — MP4 변환은 README 참고)'}</p>
              </div>
            )}
          </section>
        </main>
      ) : (
        <Collection progress={progress} onUndo={handleUndo} />
      )}

      <UsagePanel topMode={topMode} hfStatus={hfStatus} usage={usage} tokenMode={tokenMode} providerConfigured={providerConfigured} onRefresh={recheckHf} />

      <footer className="foot">무료 모드 · 사진=Hugging Face / 영상=Kling·Veo·zsky · 토큰=Actions Secrets · 자세한 건 <code>README.md</code></footer>
    </div>
  );
}

function Field({ label, children }) { return <div className="field"><div className="field-label">{label}</div>{children}</div>; }
function Chips({ items, value, onPick }) {
  return <div className="chips">{items.map((it) => <button key={it.id} className={value === it.id ? 'chip on' : 'chip'} onClick={() => onPick(it.id)}>{it.label}</button>)}</div>;
}

function UsagePanel({ topMode, hfStatus, usage, tokenMode, providerConfigured, onRefresh }) {
  if (topMode === 'video') {
    const order = MODE_PROVIDERS.video;
    return (
      <div className="usage">
        <div className="usage-row">
          <span className="ul">🎬 영상 제공자 (좌→우 순서로 시도)</span>
          <span className="muted">· 모드: {tokenMode === 'public' ? '공용(Secrets)' : '내 토큰'}</span>
        </div>
        <div className="usage-row">
          {order.map((p, i) => (
            <span key={p}>{i > 0 ? ' → ' : ''}{PROVIDER_INFO[p].label} {providerConfigured(p) ? '✅' : '⬜'}</span>
          ))}
        </div>
        <div className="usage-row"><span className="muted small">설정된 제공자부터 시도하고, 사용량이 차면 다음으로 넘어갑니다. 세 곳 모두 차면 종료됩니다. (영상 어댑터는 키 연동 대기 — README “영상 제공자 연동” 참고)</span></div>
      </div>
    );
  }
  // image: HF
  let statusEl;
  if (hfStatus === 'checking' || hfStatus == null) statusEl = <span className="muted">확인 중…</span>;
  else if (hfStatus.ok) statusEl = <span className="ok">토큰 유효 ✅ {hfStatus.name ? `(${hfStatus.name})` : ''}</span>;
  else if (hfStatus.reason === 'invalid') statusEl = <span className="warn">토큰 무효 ❌ (재발급 필요)</span>;
  else if (hfStatus.reason === 'no_token') statusEl = <span className="warn">토큰 없음 ⚠️</span>;
  else statusEl = <span className="warn">확인 실패 ({hfStatus.reason})</span>;

  let usageEl;
  if (usage?.hasData) {
    const { limit, remaining, reset } = usage;
    const used = limit != null && remaining != null ? limit - remaining : null;
    let resetEl = null;
    if (reset) {
      const ms = reset.getTime() - Date.now();
      const h = Math.max(0, Math.floor(ms / 3600000)); const m = Math.max(0, Math.round((ms % 3600000) / 60000));
      resetEl = <> · 초기화: <b>{fmtKST(reset)}</b> (약 {h}시간 {m}분 후, 한국시간)</>;
    }
    usageEl = <span>남은 횟수 <b>{remaining ?? '?'}</b>{limit != null ? ` / ${limit}` : ''}{used != null ? ` (사용 ${used})` : ''}{resetEl}</span>;
  } else {
    usageEl = <span className="muted small">이미지를 생성하면 남은 사용량이 표시됩니다(HF 제공 시). 정확한 사용량: <a href="https://huggingface.co/settings/billing" target="_blank" rel="noreferrer">설정 → Billing</a></span>;
  }
  return (
    <div className="usage">
      <div className="usage-row">
        <span className="ul">🤗 Hugging Face 사용량</span>{statusEl}
        <span className="muted">· 모드: {tokenMode === 'public' ? '공용(Secrets)' : '내 토큰'}</span>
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
  if (history.length === 0) return <main className="layout single"><div className="empty">아직 만든 동화가 없어요. <b>만들기</b> 탭에서 첫 영어 동화를 만들어 보세요! 📖</div></main>;
  return (
    <main className="layout single">
      <div className="panel">
        <h2 className="coltitle">📒 쌓인 영어 학습 모음</h2>
        <p className="muted">매일 한 문장씩 동화로 익히면 자연스러운 문장 구성으로 이어집니다.</p>
        {[1, 2, 3, 4, 5].map((lv) => byLevel[lv].length ? (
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
        ) : null)}
      </div>
    </main>
  );
}
