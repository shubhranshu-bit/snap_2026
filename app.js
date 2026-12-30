/* SNAP 2026 Mock Test Series — single-page app (no backend; progress stored in this browser) */
(function () {
  'use strict';
  const SECTIONAL_MIN = { GE: 8, QA: 22, ALR: 20, EMV: 10 };            // practice mode only (sums to 60)
  const BENCH = { GE: 8.5, QA: 14.5, ALR: 16.5, EMV: 9 };               // 2026 good-attempt midpoints (Tests 1 & 2 analyses)
  const N_MOCKS = 10;
  const LET = ['A', 'B', 'C', 'D', 'E'];
  /* XAT previous-year papers use ids 101+ and their own pattern */
  const N_XAT = 7;
  const XAT_MIN = { VALR: 55, DM: 45, QADI: 70 };                       // practice mode split of the 170 minutes
  const XAT_GOOD = { VALR: 14.5, DM: 13.5, QADI: 17.5 };                // XAT 2026 good-attempt midpoints (MBAUniverse analysis)
  const N_QS = 3, QS_MIN = 60;                                          // XAT Quant sectionals use ids 201+
  const isQ = id => +id > 200;
  const isX = id => +id > 100 && +id <= 200;
  const validId = id => (id >= 1 && id <= N_MOCKS) || (id > 100 && id <= 100 + N_XAT) || (id > 200 && id <= 200 + N_QS);
  const nameOf = id => isQ(id) ? 'XAT Quant Sectional ' + (id - 200) : isX(id) ? 'XAT PYQ Paper ' + (id - 100) : 'Full Mock ' + id;
  const maxOf = id => isQ(id) ? 28 : isX(id) ? 75 : 60;
  const totalMs = id => (isQ(id) ? QS_MIN : isX(id) ? 170 : 60) * 60000;
  const secMin = id => isX(id) ? XAT_MIN : SECTIONAL_MIN;
  const TAB = { GE: 'General English', QA: 'Quant, DI & DS', ALR: 'Logical Reasoning', EMV: 'EMV', VALR: 'Verbal & Logical', DM: 'Decision Making', QADI: 'Quant & DI' };
  
  const $app = document.getElementById('app');
  const MEM = {};
  let storageOK = true;
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); } catch (e) { storageOK = false; }
  const LS = {
    get(k, d) { try { const v = storageOK ? localStorage.getItem(k) : MEM[k]; return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { const s = JSON.stringify(v); MEM[k] = s; if (storageOK) { try { localStorage.setItem(k, s); } catch (e) { storageOK = false; } } },
    del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch (e) {} }
  };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = ms => { ms = Math.max(0, Math.round(ms / 1000)); const h = Math.floor(ms / 3600), m = Math.floor(ms % 3600 / 60), s = ms % 60; return (h ? String(h).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0'); };
  const mins = ms => (ms / 60000).toFixed(1) + ' min';
  function toast(msg, t) { const el = document.getElementById('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toast._t); toast._t = setTimeout(() => el.hidden = true, t || 2600); }

  /* ---------------- data loading ---------------- */
  window.MOCKS = window.MOCKS || {};
  function loadMock(id) {
    return new Promise((res, rej) => {
      if (window.MOCKS[id]) return res(window.MOCKS[id]);
      const s = document.createElement('script'); s.src = 'data/mock' + id + '.js?v=8';
      s.onload = () => window.MOCKS[id] ? res(window.MOCKS[id]) : rej(new Error('Mock not found'));
      s.onerror = () => { s.remove(); rej(new Error('Could not load mock ' + id + '. Check your connection and try again.')); }; document.head.appendChild(s);
    });
  }
  const attemptsOf = id => LS.get('snap26_attempts', {})[id] || [];
  function saveAttempt(id, a) { const all = LS.get('snap26_attempts', {}); (all[id] = all[id] || []).push(a); LS.set('snap26_attempts', all); return all[id].length - 1; }
  const liveKey = id => 'snap26_live_' + id;

  /* ---------------- router ---------------- */
  let stopTimer = null;
  function route() {
    if (stopTimer) { stopTimer(); stopTimer = null; }
    document.body.style.overflow = ''; document.getElementById('toast').hidden = true; document.querySelectorAll('.modal-bg').forEach(x => x.remove());
    const h = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
    window.scrollTo(0, 0);
    if (h[0] === 'instructions') return instructions(+h[1]);
    if (h[0] === 'test') return test(+h[1]);
    if (h[0] === 'result') return result(+h[1], +h[2]);
    if (h[0] === 'solutions') return solutions(+h[1], +h[2]);
    if (h[0] === 'dashboard') return dashboard();
    return home();
  }
  window.addEventListener('hashchange', route);

  function nav() {
    return `<div class="nav"><div class="wrap"><a class="logo" href="#/">MBA<span>·</span>Mock Series</a>
      <div><a class="navlink" href="#/">All mocks</a><a class="navlink" href="#/dashboard">My performance</a></div></div></div>`;
  }
  const foot = () => `<footer class="wrap">Independent practice mocks built on the SNAP 2026 pattern and the difficulty trends reported after Test 1 (13 Dec) and Test 2 (19 Dec). XAT PYQ papers are rewritten from XAT 2020–2026, and the XAT Quant sectionals are newly written; neither are official XLRI papers. Not affiliated with Symbiosis International (Deemed University) or XLRI. Your attempts are saved only in this browser.</footer>`;

  /* ---------------- home ---------------- */
  function home() {
    const cards = [];
    for (let i = 1; i <= N_MOCKS; i++) {
      const at = attemptsOf(i), live = LS.get(liveKey(i), null), last = at[at.length - 1];
      let status = '<span class="pill">Not attempted</span>', btns = `<a class="btn" href="#/instructions/${i}">Start mock</a>`;
      if (live) { status = '<span class="pill" style="background:#fff4e0;color:#8a5a10">In progress</span>'; btns = `<a class="btn accent" href="#/test/${i}">Resume</a>`; }
      else if (last) {
        status = `<span class="score">${last.score.toFixed(2)} / 60</span> <span class="muted small">· ${at.length} attempt${at.length > 1 ? 's' : ''}</span>`;
        btns = `<a class="btn ghost" href="#/result/${i}/${at.length - 1}">Analysis</a><a class="btn ghost" href="#/solutions/${i}/${at.length - 1}">Solutions</a><a class="btn" href="#/instructions/${i}">Retake</a>`;
      }
      cards.push(`<div class="mock"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Full Mock ${i}</h3><span class="muted small">${i >= 3 ? '<span class="pill" style="background:#fde8e1;color:#a8391a;margin-right:6px">Harder level</span>' : ''}60 Qs · 60 min</span></div>
        <div class="meta">GE 10 · QA-DI-DS 20 · ALR 20 · EMV 10</div><div>${status}</div><div class="row">${btns}</div></div>`);
    }
    const xc = [];
    for (let i = 101; i <= 100 + N_XAT; i++) {
      const at = attemptsOf(i), live = LS.get(liveKey(i), null), last = at[at.length - 1];
      let status = '<span class="pill">Not attempted</span>', btns = `<a class="btn" href="#/instructions/${i}">Start paper</a>`;
      if (live) { status = '<span class="pill" style="background:#fff4e0;color:#8a5a10">In progress</span>'; btns = `<a class="btn accent" href="#/test/${i}">Resume</a>`; }
      else if (last) {
        status = `<span class="score">${last.score.toFixed(2)} / 75</span> <span class="muted small">· ${at.length} attempt${at.length > 1 ? 's' : ''}</span>`;
        btns = `<a class="btn ghost" href="#/result/${i}/${at.length - 1}">Analysis</a><a class="btn ghost" href="#/solutions/${i}/${at.length - 1}">Solutions</a><a class="btn" href="#/instructions/${i}">Retake</a>`;
      }
      xc.push(`<div class="mock"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>${nameOf(i)}</h3><span class="muted small">75 Qs · 170 min</span></div>
        <div class="meta">Verbal 26 · Decision Making 21 · Quant &amp; DI 28</div><div>${status}</div><div class="row">${btns}</div></div>`);
    }
    const qc = [];
    for (let i = 201; i <= 200 + N_QS; i++) {
      const at = attemptsOf(i), live = LS.get(liveKey(i), null), last = at[at.length - 1];
      let status = '<span class="pill">Not attempted</span>', btns = `<a class="btn" href="#/instructions/${i}">Start sectional</a>`;
      if (live) { status = '<span class="pill" style="background:#fff4e0;color:#8a5a10">In progress</span>'; btns = `<a class="btn accent" href="#/test/${i}">Resume</a>`; }
      else if (last) {
        status = `<span class="score">${last.score.toFixed(2)} / 28</span> <span class="muted small">· ${at.length} attempt${at.length > 1 ? 's' : ''}</span>`;
        btns = `<a class="btn ghost" href="#/result/${i}/${at.length - 1}">Analysis</a><a class="btn ghost" href="#/solutions/${i}/${at.length - 1}">Solutions</a><a class="btn" href="#/instructions/${i}">Retake</a>`;
      }
      qc.push(`<div class="mock"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><h3>${nameOf(i)}</h3><span class="muted small">28 Qs · ${QS_MIN} min</span></div>
        <div class="meta">Quant 19 · Data Interpretation 9 (3 sets)</div><div>${status}</div><div class="row">${btns}</div></div>`);
    }
    const qsBlock = `<div class="section-title"><h2>XAT Quant sectionals</h2><span class="muted small">New questions, XAT level</span></div>
      <p class="small muted" style="margin:-4px 0 12px">Three timed tests of only the Quant &amp; DI section, with 28 questions each. All 84 questions are newly written and do not repeat the previous-year papers below. XAT has no separate time for this section; ${QS_MIN} minutes is a practice target that leaves you 110 for the rest of Part 1.</p>
      <div class="mockgrid">${qc.join('')}</div>`;
    const xatBlock = qsBlock + `<div class="section-title"><h2>XAT previous-year questions</h2><span class="muted small">XAT 2020–2026, mixed</span></div>
      <p class="small muted" style="margin:-4px 0 12px">Seven years of XAT Part 1 (2020 to 2026) shuffled into seven full papers of equal difficulty: 525 questions, 75 for each year. After you submit, every solution names the year it comes from, and the analysis shows how you did on each year's questions. Most Quant problems are past ones in new words. Chart-based DI sets, passages and caselets are newly written on the same themes, and each solution tells you which kind it is.</p>
      <div class="mockgrid">${xc.join('')}</div>`;
    $app.innerHTML = nav() + `<div class="wrap" style="padding-bottom:26px">${xatBlock}</div>
    <section class="hero"><div class="wrap">
      <span class="pill" style="background:#ffb38a;color:#4a1d05">New 2026 pattern</span>
      <h1 style="margin-top:12px">SNAP 2026 Full-Length Mock Test Series</h1>
      <p>10 full mocks built on this year's new four-section paper, set to the difficulty reported after Test 1 (13 Dec) and Test 2 (19 Dec): easy English and EMV, easy-to-moderate reasoning, and a tougher, calculation-heavy Quant section.</p>
      <div class="pattern">
        <div><b>10</b><small>General English</small></div><div><b>20</b><small>Quant, DI &amp; DS</small></div>
        <div><b>20</b><small>Analytical &amp; Logical Reasoning</small></div><div><b>10</b><small>Ethics, Morality &amp; Values</small></div>
      </div>
      <div class="facts"><span>60 minutes total</span><span>+1 correct · −0.25 wrong</span><span>No sectional time limit (official mode)</span><span>Optional sectional-timer practice mode</span><span>Instant analysis &amp; solutions</span></div>
    </div></section>
    <div class="wrap">
      ${storageOK ? '' : '<div class="band b3" style="margin-top:18px">Your browser is blocking storage (private mode?). Mocks work, but results are lost when you close this tab.</div>'}${(() => { const al = LS.get('snap26_attempts', {}); const xs = Object.keys(al).filter(k => +k <= 100).flatMap(k => al[k]); if (!xs.length) return ''; const best = Math.max(...xs.map(a => a.score)); const avg = xs.reduce((s, a) => s + a.score, 0) / xs.length; return `<a class="card" href="#/dashboard" style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;text-decoration:none;color:inherit;gap:12px;flex-wrap:wrap"><div><b style="font-family:var(--head)">Your overall performance</b><div class="small muted">${xs.length} attempt${xs.length > 1 ? 's' : ''} · average ${avg.toFixed(2)} · best ${best.toFixed(2)} / 60</div></div><span class="btn">Open dashboard →</span></a>`; })()}<div class="section-title"><h2>SNAP 2026 mocks</h2><span class="muted small">Progress is saved in this browser</span></div>
      <div class="mockgrid">${cards.join('')}</div>
      <div class="section-title"><h2>What Tests 1 &amp; 2 looked like</h2><span class="muted small">Compiled from student-feedback analyses</span></div>
      <div class="insight">
        <div class="card"><h3>General English</h3><p class="lvl easy">Easy</p><p class="small muted">About 6–8 double or triple sentence fillers, plus one or two vocabulary, grammar (voice, parts of speech), idiom, proverb or figure-of-speech questions. Good attempts: 8–10.</p></div>
        <div class="card"><h3>Quant, DI &amp; DS</h3><p class="lvl hard">Moderate to tough</p><p class="small muted">Arithmetic-heavy (7–9 questions): TSD, pipes, SI/CI, percentages, mixtures. Also algebra and logs, geometry, P&amp;C and probability, number system, and one DI question. Good attempts: 14–15.</p></div>
        <div class="card"><h3>Logical Reasoning</h3><p class="lvl mod">Easy to moderate</p><p class="small muted">Critical reasoning (5–6), series (3–4), binary logic, coding, analogy, syllogism, clock, calendar, arrangement, blood relations, directions. Good attempts: 15–18.</p></div>
        <div class="card"><h3>EMV</h3><p class="lvl easy">Very easy</p><p class="small muted">Situational 'what should you do' questions on bribery, gifts, conflicts of interest, confidentiality, IP, harassment and academic integrity, plus a few 'should NOT do' questions. Good attempts: 9–10.</p></div>
      </div>
    </div>` + foot();
  }

  /* ---------------- instructions ---------------- */
  function instructions(id) {
    if (!validId(id)) return home(); const X = isX(id), Z = isQ(id), SM = secMin(id);
    const live = LS.get(liveKey(id), null);
    if (live) { location.hash = '#/test/' + id; return; }
    const savedName = LS.get('snap26_name', '');
    let mode = 'official';
    $app.innerHTML = nav() + `<div class="wrap"><div class="card instr">
      <h2>${nameOf(id)} · General Instructions</h2>
      <p class="muted">Please read the instructions carefully before starting.</p>
      <ol>
        ${Z ? '<li>This sectional has <b>28 multiple-choice questions</b> with five options each: 19 Quant questions followed by 3 Data Interpretation sets of 3 questions.</li><li>No calculator is allowed in XAT, so do not use one here.</li>' : X ? '<li>The paper has <b>75 multiple-choice questions</b> with five options each: Verbal &amp; Logical Ability (26), Decision Making (21) and Quantitative Ability &amp; DI (28). It covers Part 1 of XAT. The separate 10-minute GK part is not included.</li>' : '<li>The test has <b>60 multiple-choice questions</b> in four sections: General English (10), Quantitative, DI &amp; DS (20), Analytical &amp; Logical Reasoning (20) and Ethics, Morality &amp; Values (10).</li>'}
        <li>Total duration is <b>${Z ? QS_MIN : X ? 170 : 60} minutes</b>. The countdown timer at the top shows the time left. The test is submitted automatically when it reaches zero.</li>
        <li>Each correct answer earns <b>+1</b> and each wrong answer costs <b>−0.25</b>. ${X || Z ? 'You may leave <b>8 questions</b> blank. Each blank after that costs <b>−0.10</b>.' : 'Unanswered questions score 0.'}</li>
        <li>Click an option, then click <b>Save &amp; Next</b> to save it. If you move to another question without saving, your selection is <b>not</b> recorded, just as in the real exam.</li>
        <li><b>Mark for Review &amp; Next</b> saves the selected option and flags the question. Questions that are answered and marked for review <b>are evaluated</b>.</li>
        <li>${Z ? 'Use the question palette to move freely between questions.' : 'Use the section tabs and the question palette to move freely between questions (in official mode).'}</li>
      </ol>
      <div class="legend">
        <div><span class="q nv">1</span> Not visited</div><div><span class="q na">2</span> Not answered</div>
        <div><span class="q an">3</span> Answered</div><div><span class="q mr">4</span> Marked for review</div>
        <div><span class="q am">5</span> Answered &amp; marked (will be evaluated)</div>
      </div>
      ${Z ? '<div style="height:18px"></div>' : `<h3 style="margin-top:18px">Choose timing mode</h3>
      <div class="modes">
        <div class="mode sel" data-m="official"><h4>Official ${X ? 'XAT' : 'SNAP'} mode</h4><div class="small muted">One ${X ? 170 : 60}-minute timer and no sectional time limit, ${X ? 'as in XAT Part 1' : 'exactly like SNAP 2026'}. Attempt sections in any order and switch freely. Time spent per section is still tracked.</div></div>
        <div class="mode" data-m="sectional"><h4>Sectional-timer practice</h4><div class="small muted">Fixed time per section: ${Object.keys(SM).map(k => k + ' ' + SM[k]).join(' · ')} minutes. Sections open in order and lock when their time ends. Use this to build time discipline.</div></div>
      </div>`}
      <label class="small muted" for="nm">Candidate name</label><br><input id="nm" type="text" value="${esc(savedName)}" placeholder="Your name" maxlength="40">
      <p style="margin-top:16px"><label><input type="checkbox" id="agree"> I have read and understood the instructions.</label></p>
      <button class="btn green" id="go" disabled>I am ready to begin</button>
    </div></div>` + foot();
    document.querySelectorAll('.mode').forEach(el => el.onclick = () => { document.querySelectorAll('.mode').forEach(x => x.classList.remove('sel')); el.classList.add('sel'); mode = el.dataset.m; });
    const agree = document.getElementById('agree'), go = document.getElementById('go');
    agree.onchange = () => go.disabled = !agree.checked;
    go.onclick = async () => {
      const name = document.getElementById('nm').value.trim() || 'Candidate'; LS.set('snap26_name', name);
      go.disabled = true; go.textContent = 'Loading…';
      try { const m = await loadMock(id); startTest(m, name, mode); } catch (e) { toast(e.message); go.disabled = false; go.textContent = 'I am ready to begin'; }
    };
  }

  function startTest(m, name, mode) {
    const now = Date.now();
    const st = {
      mockId: m.id, name, mode, startedAt: now, endAt: now + totalMs(m.id), sec: 0, q: 0,
      ans: m.sections.map(s => s.questions.map(() => null)),
      status: m.sections.map(s => s.questions.map(() => 'nv')),
      qTime: m.sections.map(s => s.questions.map(() => 0)),
      secTime: m.sections.map(() => 0),
      secEnd: null, last: now
    };
    if (mode === 'sectional') { st.secEnd = now + secMin(m.id)[m.sections[0].short] * 60000; }
    st.status[0][0] = 'na';
    LS.set(liveKey(m.id), st);
    location.hash = '#/test/' + m.id;
  }

  /* ---------------- test ---------------- */
  async function test(id) {
    const st = LS.get(liveKey(id), null);
    if (!st) { location.hash = '#/instructions/' + id; return; }
    let m; try { m = await loadMock(id); } catch (e) { $app.innerHTML = nav() + '<div class="wrap"><p>Could not load the mock. Please refresh.</p></div>'; return; }
    let pending = st.ans[st.sec][st.q];
    const save = () => LS.set(liveKey(id), st);
    const S = () => m.sections[st.sec];
    const Qo = () => S().questions[st.q];

    $app.innerHTML = `<div class="exam">
      <div class="ex-top"><div class="title">${id > 100 ? '' : 'SNAP 2026 · '}${nameOf(id)}${isQ(id) ? '' : ` <span class="pill" style="margin-left:6px">${st.mode === 'official' ? 'Official mode' : 'Sectional timers'}</span>`}</div>
        <div style="display:flex;gap:10px;align-items:center"><span class="small" style="color:#cfe0f3">Time left</span><span class="timer" id="tm">--:--</span>
        <button class="btn ghost paltoggle" id="pt" style="padding:6px 10px;background:#fff">☰ Palette</button></div></div>
      <div class="ex-sub"><div class="tabs" id="tabs"></div><div class="sectime" id="sct"></div></div>
      <div class="ex-body">
        <div class="ex-main"><div class="ex-q" id="qa"></div>
          <div class="ex-actions"><div class="grp"><button class="btn ghost" id="mr">Mark for Review &amp; Next</button><button class="btn ghost" id="cl">Clear Response</button></div>
          <div class="grp"><button class="btn ghost" id="pv">← Previous</button><button class="btn green" id="sn">Save &amp; Next</button></div></div></div>
        <aside class="ex-side" id="side">
          <div class="cand"><div class="avatar">${esc(st.name.charAt(0).toUpperCase())}</div><div style="flex:1"><b>${esc(st.name)}</b><div class="small muted">${nameOf(id)}</div></div><button class="btn ghost paltoggle" id="pc" style="padding:4px 10px">✕</button></div>
          <div class="counts" id="cnt"></div><div class="pal-title" id="pal-t"></div><div class="palette" id="pal"></div>
          <div class="side-foot"><button class="btn accent" id="sub">Submit Test</button></div>
        </aside></div></div>`;
    document.body.style.overflow = 'hidden';
    const $ = i => document.getElementById(i);

    function locked(si) { return st.mode === 'sectional' && si !== st.sec; }
    function accrue() { const now = Date.now(), d = Math.max(0, Math.min(now - st.last, 5000)); st.qTime[st.sec][st.q] += d; st.secTime[st.sec] += d; st.last = now; }
    function go(si, qi) {
      if (si !== st.sec && locked(si)) { toast('In sectional mode, sections open in order.'); return; }
      accrue();
      if (st.status[st.sec][st.q] === 'nv') st.status[st.sec][st.q] = 'na';
      st.sec = si; st.q = qi; pending = st.ans[si][qi];
      if (st.status[si][qi] === 'nv') st.status[si][qi] = 'na';
      save(); render(); $('side').classList.remove('open');
    }
    function next() {
      if (st.q < S().questions.length - 1) go(st.sec, st.q + 1);
      else if (st.mode === 'official' && st.sec < m.sections.length - 1) go(st.sec + 1, 0);
      else { render(); toast(st.mode === 'sectional' ? 'Last question of this section. Review or wait for the section timer.' : 'This is the last question. Review or submit.'); }
    }
    function renderSetBlock(set) {
      if (!set) return '';
      let html = `<div class="dir"><b>${esc(set.title)}</b>\n${esc(set.text)}`;
      if (set.table) html += '<table class="data">' + set.table.map((r, i) => '<tr>' + r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('') + '</tr>').join('') + '</table>';
      if (set.image) html += `<img src="${esc(set.image)}" alt="Chart for this set">`;
      return html + '</div>';
    }
    function render() {
      const sec = S(), q = Qo();
      $('tabs').innerHTML = m.sections.map((s, i) => {
        const a = st.status[i].filter(x => x === 'an' || x === 'am').length;
        return `<button class="tab ${i === st.sec ? 'on' : ''} ${locked(i) ? 'locked' : ''}" data-s="${i}">${esc(TAB[s.short])}<small>${a}/${s.questions.length}</small></button>`;
      }).join('');
      $('tabs').querySelectorAll('.tab').forEach(b => b.onclick = () => go(+b.dataset.s, 0));
      $('qa').innerHTML = `<div class="qhead"><span>Question ${st.q + 1} of ${sec.questions.length} · ${esc(sec.name)}</span><span class="marks">+1 / −0.25</span></div>
        ${renderSetBlock(q.set)}<div class="qtext">${esc(q.text)}</div>
        <div class="opts">${q.opts.map((o, i) => `<div class="opt ${pending === i ? 'sel' : ''}" data-i="${i}" role="radio" aria-checked="${pending === i}" tabindex="0"><span class="let">${LET[i]}</span><span>${esc(o)}</span></div>`).join('')}</div>`;
      $('qa').scrollTop = 0;
      $('qa').querySelectorAll('.opt').forEach(el => el.onclick = () => { pending = +el.dataset.i; $('qa').querySelectorAll('.opt').forEach(x => { x.classList.toggle('sel', +x.dataset.i === pending); x.querySelector('.let'); }); });
      const stt = st.status[st.sec], c = k => stt.filter(x => x === k).length;
      $('cnt').innerHTML = `<div><span class="q an">${c('an')}</span>Answered</div><div><span class="q na">${c('na')}</span>Not answered</div>
        <div><span class="q nv">${c('nv')}</span>Not visited</div><div><span class="q mr">${c('mr')}</span>Marked</div><div style="grid-column:span 2"><span class="q am">${c('am')}</span>Answered &amp; marked</div>`;
      $('pal-t').textContent = sec.name;
      $('pal').innerHTML = sec.questions.map((_, i) => `<button class="q ${stt[i]} ${i === st.q ? 'cur' : ''}" data-q="${i}">${i + 1}</button>`).join('');
      $('pal').querySelectorAll('.q').forEach(b => b.onclick = () => go(st.sec, +b.dataset.q));
      $('pv').disabled = st.q === 0 && (st.sec === 0 || st.mode === 'sectional');
    }
    $('sn').onclick = () => { st.ans[st.sec][st.q] = pending; st.status[st.sec][st.q] = pending == null ? 'na' : 'an'; save(); next(); };
    $('mr').onclick = () => { st.ans[st.sec][st.q] = pending; st.status[st.sec][st.q] = pending == null ? 'mr' : 'am'; save(); next(); };
    $('cl').onclick = () => { pending = null; st.ans[st.sec][st.q] = null; st.status[st.sec][st.q] = 'na'; save(); render(); };
    $('pv').onclick = () => { if (st.q > 0) go(st.sec, st.q - 1); else if (st.sec > 0 && st.mode === 'official') go(st.sec - 1, m.sections[st.sec - 1].questions.length - 1); };
    $('pt').onclick = () => $('side').classList.toggle('open');
    $('pc').onclick = () => $('side').classList.remove('open');
    $('sub').onclick = () => confirmSubmit(false);

    function summaryTable() {
      return `<table><tr><th>Section</th><th>Answered</th><th>Not answered</th><th>Marked</th><th>Ans. &amp; marked</th><th>Not visited</th></tr>` +
        m.sections.map((s, i) => { const a = st.status[i], c = k => a.filter(x => x === k).length; return `<tr><td style="text-align:left">${esc(s.name)}</td><td>${c('an')}</td><td>${c('na')}</td><td>${c('mr')}</td><td>${c('am')}</td><td>${c('nv')}</td></tr>`; }).join('') + '</table>';
    }
    function confirmSubmit(auto) {
      if (document.querySelector('.modal-bg')) return;
      const bg = document.createElement('div'); bg.className = 'modal-bg';
      bg.innerHTML = `<div class="modal"><h3>${auto ? 'Time is up' : 'Submit the test?'}</h3>${summaryTable()}
        <p class="small muted">${auto ? 'Your responses have been submitted automatically.' : 'You cannot change your answers after submitting.'}</p>
        <div class="row">${auto ? '' : '<button class="btn ghost" id="no">Back to test</button>'}<button class="btn accent" id="yes">${auto ? 'View analysis' : 'Yes, submit'}</button></div></div>`;
      document.body.appendChild(bg);
      if (!auto) bg.querySelector('#no').onclick = () => bg.remove();
      bg.querySelector('#yes').onclick = () => { bg.remove(); finish(); };
    }
    let finished = false;
    function finish() {
      if (finished) return; finished = true; accrue();
      const r = evaluate(m, st.ans);
      const idx = saveAttempt(id, { name: st.name, mode: st.mode, at: Date.now(), dur: Math.min(totalMs(id), Date.now() - st.startedAt), ans: st.ans, status: st.status, qTime: st.qTime, secTime: st.secTime, score: r.score });
      LS.del(liveKey(id)); document.body.style.overflow = '';
      location.hash = `#/result/${id}/${idx}`;
    }
    let warned5 = false;
    function tick() {
      const now = Date.now();
      accrue();
      let left = st.endAt - now;
      if (st.mode === 'sectional') {
        const sl = st.secEnd - now;
        if (sl <= 0) {
          if (st.sec < m.sections.length - 1) {
            if (st.status[st.sec][st.q] === 'nv') st.status[st.sec][st.q] = 'na';
            st.sec++; st.q = 0; pending = st.ans[st.sec][0]; st.status[st.sec][0] = st.status[st.sec][0] === 'nv' ? 'na' : st.status[st.sec][0];
            st.secEnd = st.secEnd + secMin(id)[m.sections[st.sec].short] * 60000; save(); render();
            toast('Section time over. Moving to ' + m.sections[st.sec].name, 3500);
          } else { left = 0; }
        }
        $('sct').innerHTML = `Section time left: <b>${fmt(Math.max(0, st.secEnd - now))}</b>`;
        left = Math.min(left, st.sec === m.sections.length - 1 ? st.secEnd - now : left);
      } else {
        $('sct').innerHTML = isQ(id) ? '' : `Time in this section: <b>${fmt(st.secTime[st.sec])}</b>`;
      }
      const tm = $('tm'); if (!tm) return;
      tm.textContent = fmt(left); tm.classList.toggle('low', left < 5 * 60000);
      if (!warned5 && left < 5 * 60000 && left > 0) { warned5 = true; toast('5 minutes remaining'); }
      if (now - (tick._s || 0) > 4000) { tick._s = now; save(); }
      if (left <= 0) { clearInterval(iv); document.querySelectorAll('.modal-bg').forEach(x => x.remove()); save(); if (!finished) { toast('Time is up. Your test has been submitted.', 4000); finish(); } }
    }
    render();
    const iv = setInterval(tick, 1000); tick();
    const onHide = () => { accrue(); save(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('beforeunload', onHide);
    stopTimer = () => { clearInterval(iv); document.removeEventListener('visibilitychange', onHide); window.removeEventListener('beforeunload', onHide); };
  }

  /* ---------------- evaluation ---------------- */
  function evaluate(m, ans) {
    const sec = m.sections.map((s, i) => {
      let c = 0, w = 0, u = 0;
      s.questions.forEach((q, j) => { const a = ans[i][j]; if (a == null) u++; else if (a === q.ans) c++; else w++; });
      return { name: s.name, short: s.short, n: s.questions.length, c, w, u, score: c - 0.25 * w };
    });
    const t = sec.reduce((o, s) => ({ c: o.c + s.c, w: o.w + s.w, u: o.u + s.u }), { c: 0, w: 0, u: 0 });
    const pen = m.exam ? Math.max(0, t.u - 8) * 0.1 : 0;                // XAT: −0.10 for each blank after 8
    return { sec, ...t, pen, score: Math.round((t.c - 0.25 * t.w - pen) * 100) / 100 };
  }
  function band(score) {
    if (score >= 45) return ['b1', 'Excellent. Early 2026 analyses estimate scores of about 45+ for the SIBM Pune / SCMHRD range.'];
    if (score >= 40) return ['b2', 'Very good. Around the 41+ range estimated for SIIB Pune / SIBM Bengaluru.'];
    if (score >= 30) return ['b3', 'Decent. Around the 30+ range estimated for SIOM Nashik and other SIU institutes. Push accuracy in Quant and LR.'];
    return ['b4', 'Below most estimated cut-offs. Revise the weak topics below and retake the mock.'];
  }

  /* ---------------- result ---------------- */
  async function result(id, idx) {
    const at = attemptsOf(id)[idx]; if (!at) return home();
    let m; try { m = await loadMock(id); } catch (e) { $app.innerHTML = nav() + '<div class="wrap"><p>Could not load this mock. Check your connection and refresh.</p></div>'; return; } const r = evaluate(m, at.ans);
    const att = r.c + r.w, acc = att ? Math.round(100 * r.c / att) : 0;
    const Z = isQ(id), X = isX(id) || Z, [bc, bt] = X ? ['', ''] : band(r.score), G = X ? XAT_GOOD : BENCH;
    const lv = {}; if (Z) m.sections.forEach((s, i) => s.questions.forEach((q, j) => { const t = lv[q.level] = lv[q.level] || { n: 0, c: 0, w: 0, time: 0 }; t.n++; t.time += at.qTime[i][j]; const a = at.ans[i][j]; if (a != null) (a === q.ans ? t.c++ : t.w++); }));
    const yrs = {}; if (isX(id)) m.sections.forEach((s, i) => s.questions.forEach((q, j) => { const y = yrs[q.year] = yrs[q.year] || { n: 0, c: 0, w: 0 }; y.n++; const a = at.ans[i][j]; if (a != null) (a === q.ans ? y.c++ : y.w++); }));
    // topic analysis
    const topics = {};
    m.sections.forEach((s, i) => s.questions.forEach((q, j) => {
      const k = s.short + '|' + q.grp;
      const t = topics[k] = topics[k] || { sec: s.short, name: q.grp, n: 0, c: 0, w: 0, time: 0 };
      t.n++; t.time += at.qTime[i][j]; const a = at.ans[i][j]; if (a != null) (a === q.ans ? t.c++ : t.w++);
    }));
    const tlist = Object.values(topics).sort((a, b) => (a.c - a.n) - (b.c - b.n));
    const slow = [];
    m.sections.forEach((s, i) => s.questions.forEach((q, j) => { if (at.qTime[i][j] > (X ? 240000 : 120000)) slow.push({ s: s.short, i, j, t: at.qTime[i][j], ok: at.ans[i][j] === q.ans }); }));
    slow.sort((a, b) => b.t - a.t);
    $app.innerHTML = nav() + `<section class="res-hero"><div class="wrap">
      <span class="pill" style="background:#ffffff22;color:#fff">${nameOf(id)} · attempt ${idx + 1}${Z ? '' : at.mode === 'official' ? ' · Official mode' : ' · Sectional timers'}</span>
      <h1 style="margin-top:10px">Score: ${r.score.toFixed(2)} / ${maxOf(id)}</h1>
      <div class="kpis">
        <div class="kpi"><b>${att}</b><small>Attempted</small></div><div class="kpi"><b>${r.c}</b><small>Correct (+${r.c})</small></div>
        <div class="kpi"><b>${r.w}</b><small>Wrong (−${(r.w * 0.25).toFixed(2)})</small></div><div class="kpi"><b>${r.u}</b><small>Unattempted${r.pen ? ' (−' + r.pen.toFixed(2) + ')' : ''}</small></div>
        <div class="kpi"><b>${acc}%</b><small>Accuracy</small></div><div class="kpi"><b>${fmt(at.dur)}</b><small>Time used</small></div>
      </div></div></section>
    <div class="wrap">
      ${Z ? `<div class="card" style="margin-top:18px"><h3>Performance by difficulty</h3><p class="small muted">In XAT, secure the moderate questions first and choose the difficult ones carefully.</p><div style="overflow-x:auto"><table class="tbl"><tr><th>Level</th><th>Qs</th><th>Correct</th><th>Wrong</th><th>Left</th><th>Avg time</th></tr>${['M', 'D'].filter(k => lv[k]).map(k => { const t = lv[k]; return `<tr><td><b>${{ M: 'Moderate', D: 'Difficult' }[k]}</b></td><td>${t.n}</td><td style="color:var(--green)">${t.c}</td><td style="color:var(--red)">${t.w}</td><td>${t.n - t.c - t.w}</td><td>${Math.round(t.time / t.n / 1000)}s</td></tr>`; }).join('')}</table></div></div>` : X ? `<div class="card" style="margin-top:18px"><h3>Performance by XAT year</h3><p class="small muted">Which year's questions you got right in this paper.</p><div style="overflow-x:auto"><table class="tbl"><tr><th>Paper</th><th>Qs</th><th>Correct</th><th>Wrong</th><th>Left</th><th>Correct %</th></tr>${Object.keys(yrs).sort().reverse().map(y => { const t = yrs[y]; return `<tr><td><b>XAT ${y}</b></td><td>${t.n}</td><td style="color:var(--green)">${t.c}</td><td style="color:var(--red)">${t.w}</td><td>${t.n - t.c - t.w}</td><td>${Math.round(100 * t.c / t.n)}%</td></tr>`; }).join('')}</table></div></div>` : `<div class="band ${bc}" style="margin-top:18px">${bt} <span class="small" style="font-weight:400">(Indicative only, based on coaching institutes' early analyses, not official cut-offs.)</span></div>`}
      <div class="grid2">
        <div class="card"><h3>Section-wise performance</h3><table class="tbl"><tr><th>Section</th><th>Score</th><th>Attempted</th><th>Correct</th><th>Wrong</th><th>Accuracy</th><th>Time</th></tr>
          ${r.sec.map((s, i) => { const a = s.c + s.w; return `<tr><td>${esc(s.name)}</td><td><b>${s.score.toFixed(2)}</b>/${s.n}</td><td>${a}</td><td style="color:var(--green)">${s.c}</td><td style="color:var(--red)">${s.w}</td><td>${a ? Math.round(100 * s.c / a) : 0}%</td><td>${mins(at.secTime[i])}</td></tr>`; }).join('')}
          <tr style="font-weight:700"><td>Total</td><td>${r.score.toFixed(2)}/${maxOf(id)}</td><td>${att}</td><td>${r.c}</td><td>${r.w}</td><td>${acc}%</td><td>${mins(at.dur)}</td></tr></table></div>
        <div class="card"><h3>You vs 2026 'good attempts'</h3><p class="small muted">The bar shows your ${X ? 'attempted questions' : 'correct answers'}. The orange line is the midpoint of the good-attempt ranges reported ${X ? 'after XAT 2026' : 'after Tests 1 &amp; 2'}.</p>
          ${r.sec.map(s => `<div class="bench"><span>${esc(TAB[s.short])}</span><div class="bar"><i style="width:${100 * (X ? s.c + s.w : s.c) / s.n}%"></i><u style="left:${100 * G[s.short] / s.n}%"></u></div><span class="small">${X ? s.c + s.w : s.c} / ${G[s.short]}</span></div>`).join('')}
          <div style="display:flex;gap:10px;margin-top:18px;flex-wrap:wrap"><a class="btn" href="#/solutions/${id}/${idx}">View solutions</a><a class="btn ghost" href="#/instructions/${id}">Retake</a><a class="btn ghost" href="#/">All mocks</a></div></div>
      </div>
      <div class="grid2">
        <div class="card"><h3>Topic-wise accuracy</h3><table class="tbl"><tr><th>Topic</th><th>Section</th><th>Qs</th><th>Correct</th><th>Wrong</th><th>Avg time</th></tr>
          ${tlist.map(t => `<tr><td>${esc(t.name)}</td><td><span class="chip">${t.sec}</span></td><td>${t.n}</td><td style="color:var(--green)">${t.c}</td><td style="color:var(--red)">${t.w}</td><td>${Math.round(t.time / t.n / 1000)}s</td></tr>`).join('')}</table></div>
        <div class="card"><h3>Time sinks</h3><p class="small muted">${X ? 'Questions where you spent more than 4 minutes. In XAT, the average budget is a little over 2 minutes per question.' : 'Questions where you spent more than 2 minutes. In SNAP, one minute per question is the budget.'}</p>
          ${slow.length ? '<div class="chips">' + slow.slice(0, 15).map(x => `<a class="chip" style="text-decoration:none;background:${x.ok ? '#e3f6ec' : '#fdeaea'}" href="#/solutions/${id}/${idx}?s=${x.i}&q=${x.j}">${x.s} Q${x.j + 1} · ${Math.round(x.t / 1000)}s</a>`).join('') + '</div>' : '<p>None. Good pacing!</p>'}
          <h3 style="margin-top:18px">All attempts of this mock</h3>
          <table class="tbl"><tr><th>#</th><th>Date</th><th>Mode</th><th>Score</th></tr>${attemptsOf(id).map((a, k) => `<tr><td>${k + 1}</td><td>${new Date(a.at).toLocaleDateString()}</td><td>${a.mode === 'official' ? 'Official' : 'Sectional'}</td><td><a href="#/result/${id}/${k}">${a.score.toFixed(2)}</a></td></tr>`).join('')}</table></div>
      </div></div>` + foot();
  }

  /* ---------------- solutions ---------------- */
  async function solutions(id, idx) {
    const at = attemptsOf(id)[idx]; if (!at) return home();
    let m; try { m = await loadMock(id); } catch (e) { $app.innerHTML = nav() + '<div class="wrap"><p>Could not load this mock. Check your connection and refresh.</p></div>'; return; }
    const qs = new URLSearchParams((location.hash.split('?')[1] || ''));
    let si = +(qs.get('s') || 0), qi = +(qs.get('q') || 0), filter = 'all';
    const verdict = (i, j) => { const a = at.ans[i][j], q = m.sections[i].questions[j]; return a == null ? 's' : a === q.ans ? 'c' : 'w'; };
    $app.innerHTML = nav() + `<div class="wrap"><div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;flex-wrap:wrap;gap:10px">
      <h2 style="margin:0">Solutions · ${nameOf(id)}</h2><div style="display:flex;gap:8px"><a class="btn ghost" href="#/result/${id}/${idx}">← Analysis</a><a class="btn" href="#/">All mocks</a></div></div>
      <div class="sol-layout"><div class="card" id="sq"></div><div><div class="card"><div class="filters" id="sf"></div><div class="filters" id="ss"></div><div class="navgrid" id="sg"></div>
      <p class="small muted" style="margin-top:12px"><span class="chip s-c">correct</span> <span class="chip s-w">wrong</span> <span class="chip s-s">skipped</span></p></div></div></div></div>` + foot();
    const $ = i => document.getElementById(i);
    function visible() { return m.sections[si].questions.map((_, j) => j).filter(j => filter === 'all' || verdict(si, j) === filter || (filter === 'm' && /mr|am/.test(at.status[si][j]))); }
    function draw() {
      const sec = m.sections[si], q = sec.questions[qi], a = at.ans[si][qi], v = verdict(si, qi);
      const vt = { c: 'Correct · +1', w: 'Wrong · −0.25', s: 'Not attempted · 0' }[v];
      let set = '';
      if (q.set) { set = `<div class="dir"><b>${esc(q.set.title)}</b>\n${esc(q.set.text)}`; if (q.set.table) set += '<table class="data">' + q.set.table.map((r, i) => '<tr>' + r.map(c => i ? `<td>${esc(c)}</td>` : `<th>${esc(c)}</th>`).join('') + '</tr>').join('') + '</table>'; if (q.set.image) set += `<img src="${esc(q.set.image)}" alt="Chart">`; set += '</div>'; }
      $('sq').innerHTML = `<div class="qhead"><span>${esc(sec.name)} · Q${qi + 1}</span><span class="verdict ${v}">${vt}</span></div>
        <div class="small muted" style="margin-bottom:10px">${esc(q.topic)} · ${{ E: 'Easy', M: 'Moderate', D: 'Difficult' }[q.level]} · Your time: ${Math.round(at.qTime[si][qi] / 1000)}s</div>
        ${set}<div class="qtext">${esc(q.text)}</div>
        <div class="opts">${q.opts.map((o, i) => `<div class="opt ${i === q.ans ? 'correct' : ''} ${i === a && a !== q.ans ? 'wrong' : ''}"><span class="let">${LET[i]}</span><span>${esc(o)}${i === q.ans ? ' <b style="color:var(--green)">✓ Correct answer</b>' : ''}${i === a && a !== q.ans ? ' <b style="color:var(--red)">✗ Your answer</b>' : ''}${i === a && a === q.ans ? ' <b style="color:var(--green)">(your answer)</b>' : ''}</span></div>`).join('')}</div>
        <div class="explain"><h4>Solution</h4><div style="white-space:pre-line">${esc(q.sol)}</div>${q.year ? `<div class="pyq"><b>${q.src === 'same' ? 'From' : 'Based on'} XAT ${q.year}</b><span>${q.src === 'same' ? 'Same problem, reworded' : 'Same question type and theme, with new text'}</span></div>` : ''}</div>
        <div style="display:flex;justify-content:space-between;margin-top:16px"><button class="btn ghost" id="sp">← Previous</button><button class="btn" id="sx">Next →</button></div>`;
      const vis = visible(), pos = vis.indexOf(qi);
      $('sp').onclick = () => { if (pos > 0) { qi = vis[pos - 1]; draw(); } else if (si > 0) { si--; qi = Math.max(0, visible().slice(-1)[0] || 0); draw(); } };
      $('sx').onclick = () => { if (pos >= 0 && pos < vis.length - 1) { qi = vis[pos + 1]; draw(); } else if (si < m.sections.length - 1) { si++; const v2 = visible(); qi = v2.length ? v2[0] : 0; draw(); } };
      const cnt = k => m.sections[si].questions.filter((_, j) => verdict(si, j) === k).length;
      $('sf').innerHTML = [['all', 'All'], ['c', 'Correct ' + cnt('c')], ['w', 'Wrong ' + cnt('w')], ['s', 'Skipped ' + cnt('s')], ['m', 'Marked']].map(([k, t]) => `<button class="${filter === k ? 'on' : ''}" data-f="${k}">${t}</button>`).join('');
      $('sf').querySelectorAll('button').forEach(b => b.onclick = () => { filter = b.dataset.f; const v2 = visible(); if (v2.length) qi = v2[0]; draw(); });
      $('ss').innerHTML = m.sections.map((s, i) => `<button class="${i === si ? 'on' : ''}" data-s="${i}">${s.short}</button>`).join('');
      $('ss').querySelectorAll('button').forEach(b => b.onclick = () => { si = +b.dataset.s; const v2 = visible(); qi = v2.length ? v2[0] : 0; draw(); });
      $('sg').innerHTML = m.sections[si].questions.map((_, j) => `<button class="q s-${verdict(si, j)} ${j === qi ? 'cur' : ''}" data-j="${j}" ${visible().includes(j) ? '' : 'style="opacity:.3"'}>${j + 1}</button>`).join('');
      $('sg').querySelectorAll('button').forEach(b => b.onclick = () => { qi = +b.dataset.j; draw(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    }
    draw();
  }


  /* ---------------- overall dashboard ---------------- */
  function allAttempts() {
    const all = LS.get('snap26_attempts', {}), out = [];
    Object.keys(all).forEach(id => (all[id] || []).forEach((a, k) => out.push(Object.assign({ mock: +id, idx: k }, a))));
    return out.sort((x, y) => x.at - y.at);
  }
  function trendSVG(pts) {
    const W = 720, H = 220, P = 34, max = 60;
    const x = i => P + (pts.length === 1 ? (W - 2 * P) / 2 : i * (W - 2 * P) / (pts.length - 1));
    const y = v => H - P - Math.max(0, v) / max * (H - 2 * P);
    const grid = [0, 15, 30, 45, 60].map(v => `<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" stroke="#e3e8ee"/><text x="${P - 8}" y="${y(v) + 4}" font-size="11" text-anchor="end" fill="#5b6776">${v}</text>`).join('');
    const bench = `<line x1="${P}" x2="${W - P}" y1="${y(45)}" y2="${y(45)}" stroke="#e8692c" stroke-dasharray="5 4"/><text x="${P + 6}" y="${y(45) - 6}" font-size="11" text-anchor="start" fill="#e8692c">45+: top-institute range (indicative)</text>`;
    const line = pts.length > 1 ? `<polyline fill="none" stroke="#1f5a96" stroke-width="2.5" points="${pts.map((p, i) => x(i) + ',' + y(p.score)).join(' ')}"/>` : '';
    const dots = pts.map((p, i) => `<a href="#/result/${p.mock}/${p.idx}"><circle cx="${x(i)}" cy="${y(p.score)}" r="5" fill="#1f5a96"><title>Mock ${p.mock}: ${p.score.toFixed(2)}</title></circle><text x="${x(i)}" y="${y(p.score) - 10}" font-size="11" text-anchor="middle" fill="#16202c">${p.score.toFixed(1)}</text><text x="${x(i)}" y="${H - 12}" font-size="10" text-anchor="middle" fill="#5b6776">M${p.mock}</text></a>`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" role="img" aria-label="Score trend">${grid}${bench}${line}${dots}</svg>`;
  }
  async function xatPanel(xa) {
    if (!xa.length) return '';
    const M = {}; for (const id of new Set(xa.map(a => a.mock))) { try { M[id] = await loadMock(id); } catch (e) {} }
    const yrs = {}, tp = {}, rows = xa.filter(a => M[a.mock]);
    rows.forEach(a => { a.r = evaluate(M[a.mock], a.ans); M[a.mock].sections.forEach((s, i) => s.questions.forEach((q, j) => {
      const ok = a.ans[i][j] === q.ans ? 1 : 0, y = yrs[q.year] = yrs[q.year] || { n: 0, c: 0 }, t = tp[s.short + '|' + q.grp] = tp[s.short + '|' + q.grp] || { sec: s.short, name: q.grp, n: 0, c: 0 };
      y.n++; y.c += ok; t.n++; t.c += ok; })); });
    const weak = Object.values(tp).sort((x, y) => x.c / x.n - y.c / y.n).slice(0, 6);
    return `<div class="card" style="margin-top:18px"><h3>XAT PYQ papers</h3><div style="overflow-x:auto"><table class="tbl"><tr><th>Date</th><th>Paper</th><th>Score</th><th>VALR</th><th>DM</th><th>QADI</th><th></th></tr>${rows.slice().reverse().map(a => `<tr><td>${new Date(a.at).toLocaleDateString()}</td><td>Paper ${a.mock - 100}</td><td><b>${a.r.score.toFixed(2)}</b>/75</td>${a.r.sec.map(s => `<td>${s.score.toFixed(2)}</td>`).join('')}<td><a href="#/result/${a.mock}/${a.idx}">Analysis</a> · <a href="#/solutions/${a.mock}/${a.idx}">Solutions</a></td></tr>`).join('')}</table></div>
      <h3 style="margin-top:18px">Correct by XAT year</h3><div class="chips">${Object.keys(yrs).sort().reverse().map(y => `<span class="chip">XAT ${y} · ${yrs[y].c}/${yrs[y].n}</span>`).join('')}</div>
      <h3 style="margin-top:18px">Focus next on</h3><div class="chips">${weak.map(t => `<span class="chip" style="background:#fdeaea">${esc(t.name)} (${t.sec}) · ${t.c}/${t.n}</span>`).join('')}</div></div>`;
  }
  async function quantPanel(qa) {
    if (!qa.length) return '';
    const M = {}; for (const id of new Set(qa.map(a => a.mock))) { try { M[id] = await loadMock(id); } catch (e) {} }
    const tp = {}, rows = qa.filter(a => M[a.mock]);
    rows.forEach(a => { a.r = evaluate(M[a.mock], a.ans); M[a.mock].sections.forEach((s, i) => s.questions.forEach((q, j) => { const t = tp[q.grp] = tp[q.grp] || { name: q.grp, n: 0, c: 0 }; t.n++; t.c += a.ans[i][j] === q.ans ? 1 : 0; })); });
    const tl = Object.values(tp).sort((x, y) => x.c / x.n - y.c / y.n);
    return `<div class="card" style="margin-top:18px"><h3>XAT Quant sectionals</h3><div style="overflow-x:auto"><table class="tbl"><tr><th>Date</th><th>Test</th><th>Score</th><th>Correct</th><th>Wrong</th><th>Time</th><th></th></tr>${rows.slice().reverse().map(a => `<tr><td>${new Date(a.at).toLocaleDateString()}</td><td>Sectional ${a.mock - 200}</td><td><b>${a.r.score.toFixed(2)}</b>/28</td><td style="color:var(--green)">${a.r.c}</td><td style="color:var(--red)">${a.r.w}</td><td>${mins(a.dur)}</td><td><a href="#/result/${a.mock}/${a.idx}">Analysis</a> · <a href="#/solutions/${a.mock}/${a.idx}">Solutions</a></td></tr>`).join('')}</table></div>
      <h3 style="margin-top:18px">Correct by topic, weakest first</h3><div class="chips">${tl.map(t => `<span class="chip"${t.c / t.n < 0.5 ? ' style="background:#fdeaea"' : ''}>${esc(t.name)} · ${t.c}/${t.n}</span>`).join('')}</div></div>`;
  }
  async function dashboard() {
    const every = allAttempts(), at = every.filter(a => a.mock <= 100), xa = every.filter(a => isX(a.mock));
    const xp = await quantPanel(every.filter(a => isQ(a.mock))) + await xatPanel(xa);
    if (!at.length) {
      $app.innerHTML = nav() + `<div class="wrap">${xp}<div class="card" style="margin-top:28px;text-align:center;padding:40px"><h2>No ${xp ? 'SNAP ' : ''}attempts yet</h2><p class="muted">Take any full mock. Your scores, section trends and weak topics will build up here automatically.</p><a class="btn" href="#/instructions/1">Start Mock 1</a>
        <p class="small muted" style="margin-top:22px">Moving from another device? <label for="rs" style="color:var(--brand2);text-decoration:underline;cursor:pointer">Restore a backup file</label><input type="file" id="rs" accept=".json,application/json" hidden></p></div></div>` + foot();
      bindRestore(); return;
    }
    $app.innerHTML = nav() + '<div class="wrap"><p style="margin-top:28px">Loading your performance…</p></div>';
    const ids = [...new Set(at.map(a => a.mock))]; const mocks = {};
    for (const id of ids) { try { mocks[id] = await loadMock(id); } catch (e) {} }
    const rows = at.filter(a => mocks[a.mock]).map(a => Object.assign(a, { r: evaluate(mocks[a.mock], a.ans) }));
    const n = rows.length, best = Math.max(...rows.map(a => a.r.score)), avg = rows.reduce((s, a) => s + a.r.score, 0) / n;
    const last = rows[n - 1], first = rows[0];
    const att = rows.reduce((s, a) => s + a.r.c + a.r.w, 0), cor = rows.reduce((s, a) => s + a.r.c, 0);
    const secNames = { GE: 'General English', QA: 'Quant, DI & DS', ALR: 'Logical Reasoning', EMV: 'EMV' };
    const sec = ['GE', 'QA', 'ALR', 'EMV'].map((k, i) => {
      let c = 0, w = 0, t = 0, q = 0;
      rows.forEach(a => { const s = a.r.sec[i]; c += s.c; w += s.w; t += a.secTime[i] || 0; q += s.n; });
      return { k, c: c / n, w: w / n, acc: c + w ? Math.round(100 * c / (c + w)) : 0, time: t / n, n: q / n, score: (c - 0.25 * w) / n };
    });
    const topics = {};
    rows.forEach(a => mocks[a.mock].sections.forEach((s, i) => s.questions.forEach((q, j) => {
      const key = s.short + '|' + q.grp, t = topics[key] = topics[key] || { sec: s.short, name: q.grp, n: 0, c: 0, w: 0, time: 0 };
      t.n++; t.time += (a.qTime[i] || [])[j] || 0; const x = a.ans[i][j]; if (x != null) (x === q.ans ? t.c++ : t.w++);
    })));
    const tl = Object.values(topics).map(t => Object.assign(t, { acc: t.c + t.w ? t.c / (t.c + t.w) : 0, cov: (t.c + t.w) / t.n, eff: t.c / t.n }));
    const weak = tl.filter(t => t.n >= 2).sort((x, y) => x.eff - y.eff).slice(0, 6);
    const strong = tl.filter(t => t.n >= 2).sort((x, y) => y.eff - x.eff).slice(0, 6);
    const done = new Set(ids).size;
    const delta = n > 1 ? last.r.score - first.r.score : 0;
    $app.innerHTML = nav() + `<section class="res-hero"><div class="wrap">
      <span class="pill" style="background:#ffffff22;color:#fff">Overall performance · SNAP mocks</span>
      <h1 style="margin-top:10px">Average ${avg.toFixed(2)} / 60 · best ${best.toFixed(2)}</h1>
      <div class="kpis">
        <div class="kpi"><b>${done}/10</b><small>Mocks taken</small></div><div class="kpi"><b>${n}</b><small>Total attempts</small></div>
        <div class="kpi"><b>${last.r.score.toFixed(2)}</b><small>Latest score</small></div><div class="kpi"><b>${delta >= 0 ? '+' : ''}${delta.toFixed(2)}</b><small>Change since first</small></div>
        <div class="kpi"><b>${att ? Math.round(100 * cor / att) : 0}%</b><small>Overall accuracy</small></div><div class="kpi"><b>${(att / n).toFixed(1)}</b><small>Avg attempts / test</small></div>
      </div></div></section>
    <div class="wrap">${xp}
      <div class="card" style="margin-top:18px"><h3>Score trend</h3><p class="small muted">Every attempt in the order you took it. Click a point for that test's analysis.</p>${trendSVG(rows.map(a => ({ score: a.r.score, mock: a.mock, idx: a.idx })))}</div>
      <div class="grid2">
        <div class="card"><h3>Section averages</h3><table class="tbl"><tr><th>Section</th><th>Avg score</th><th>Avg correct</th><th>Avg wrong</th><th>Accuracy</th><th>Avg time</th></tr>
          ${sec.map(s => `<tr><td>${secNames[s.k]}</td><td><b>${s.score.toFixed(2)}</b>/${s.n}</td><td style="color:var(--green)">${s.c.toFixed(1)}</td><td style="color:var(--red)">${s.w.toFixed(1)}</td><td>${s.acc}%</td><td>${mins(s.time)}</td></tr>`).join('')}</table>
          <h3 style="margin-top:18px">Average correct vs 2026 good attempts</h3>
          ${sec.map(s => `<div class="bench"><span>${secNames[s.k]}</span><div class="bar"><i style="width:${100 * s.c / s.n}%"></i><u style="left:${100 * BENCH[s.k] / s.n}%"></u></div><span class="small">${s.c.toFixed(1)} / ${BENCH[s.k]}</span></div>`).join('')}</div>
        <div class="card"><h3>Focus next on</h3><p class="small muted">Topics where you score the least per question, across all attempts.</p>
          <table class="tbl"><tr><th>Topic</th><th>Sec</th><th>Correct / Qs</th><th>Accuracy</th></tr>${weak.map(t => `<tr><td>${esc(t.name)}</td><td><span class="chip">${t.sec}</span></td><td>${t.c}/${t.n}</td><td>${Math.round(100 * t.acc)}%</td></tr>`).join('')}</table>
          <h3 style="margin-top:18px">Your strengths</h3>
          <div class="chips">${strong.map(t => `<span class="chip" style="background:#e3f6ec">${esc(t.name)} · ${t.c}/${t.n}</span>`).join('')}</div></div>
      </div>
      <div class="card" style="margin-top:16px"><h3>All attempts</h3><div class="scroll" style="overflow-x:auto"><table class="tbl"><tr><th>Date</th><th>Mock</th><th>Mode</th><th>Score</th><th>GE</th><th>QA</th><th>ALR</th><th>EMV</th><th>Accuracy</th><th></th></tr>
        ${rows.slice().reverse().map(a => { const t = a.r.c + a.r.w; return `<tr><td>${new Date(a.at).toLocaleDateString()}</td><td>Mock ${a.mock}</td><td>${a.mode === 'official' ? 'Official' : 'Sectional'}</td><td><b>${a.r.score.toFixed(2)}</b></td>${a.r.sec.map(s => `<td>${s.score.toFixed(2)}</td>`).join('')}<td>${t ? Math.round(100 * a.r.c / t) : 0}%</td><td><a href="#/result/${a.mock}/${a.idx}">Analysis</a> · <a href="#/solutions/${a.mock}/${a.idx}">Solutions</a></td></tr>`; }).join('')}</table></div></div>
      <div class="card" style="margin-top:16px"><h3>Back up your results</h3><p class="small muted">Results live only in this browser. Download a backup to move them to another device or browser, then restore it there.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn ghost" id="bk">Download backup</button><label class="btn ghost" for="rs">Restore backup</label><input type="file" id="rs" accept=".json,application/json" hidden></div></div>
    </div>` + foot();
    document.getElementById('bk').onclick = () => {
      const blob = new Blob([JSON.stringify({ v: 1, attempts: LS.get('snap26_attempts', {}) })], { type: 'application/json' });
      const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'snap2026-results.json'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000);
    };
    bindRestore();
  }
  function bindRestore() {
    document.getElementById('rs').onchange = e => {
      const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
      rd.onload = () => { try {
        const d = JSON.parse(rd.result); if (!d || typeof d.attempts !== 'object') throw 0;
        const cur = LS.get('snap26_attempts', {});
        Object.keys(d.attempts).forEach(id => { const have = new Set((cur[id] || []).map(a => a.at)); cur[id] = (cur[id] || []).concat(d.attempts[id].filter(a => a && a.ans && !have.has(a.at))).sort((x, y) => x.at - y.at); });
        LS.set('snap26_attempts', cur); toast('Backup restored'); dashboard();
      } catch (err) { toast('That file is not a valid backup'); } };
      rd.readAsText(f);
    };
  }

  route();
})();
