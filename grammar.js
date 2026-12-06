// 달쌤 학습 앱 · 영어 어법 OX (개념 카드 → 문장 OX). 데이터: grammar.json
// 학생 기록은 프로필 안의 gr 칸에만 저장한다(단어 기록과 분리, 서버 SQL 변경 없음).
(() => {
const D = window.DAL;
const { app, esc } = D;
let G = null, loading = null; // grammar.json
const st = document.createElement('style');
st.textContent = `
.gsent{font:500 19px/1.6 "Source Serif 4",Georgia,serif;margin:6px 0 4px}
.gsent .ghl{text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px;color:var(--acc);font-weight:700}
.gctx{font:400 15px/1.55 "Source Serif 4",Georgia,serif;color:var(--mute);margin:0 0 8px}
.gox{margin-top:16px}.gox .btn{font:900 28px "Noto Sans KR",sans-serif;min-height:64px}
.gox .gx{background:var(--ng)}
.gfix{font-weight:700;color:var(--ok)}
.gsrc{display:block;font-size:12px;color:var(--mute);margin-top:6px}
.gcard ol{margin:8px 0 0;padding-left:20px}.gcard li{margin:6px 0}
.glist{list-style:none;margin:0;padding:0}.glist li{padding:12px 0;border-bottom:1px solid var(--line)}.glist li:last-child{border-bottom:0}
.glist .gsent{font-size:16px}.glist .gwhy{font-size:14px;margin-top:4px}
.glist.hide .gwhy{display:none}.glist.hide li.show .gwhy{display:block}
.gst{font:400 15px/1.95 "Source Serif 4",Georgia,serif;margin-top:10px;padding-top:8px;border-top:1px dashed var(--line);color:var(--ink)}
.gstl{display:block;font:700 12px "Noto Sans KR",sans-serif;color:var(--mute);margin-bottom:2px}
.gS,.gV{font-weight:700;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}
.gS{color:var(--acc)}.gV{color:var(--ng)}
.gS sup,.gV sup{font:900 10px "Noto Sans KR",sans-serif;margin-right:2px;display:inline-block;text-decoration:none}
.gM{color:var(--mute)}
.hub .btn{margin-top:12px}.hub h2{margin:0}
.hubrow{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
`;
document.head.appendChild(st);

function load(){
  if(G) return Promise.resolve(G);
  if(!loading) loading = fetch('grammar.json', {cache:'no-cache'}).then(r => { if(!r.ok) throw 0; return r.json(); }).then(d => (G = d)).catch(e => { loading = null; throw e; });
  return loading;
}
function gp(){ const p = D.prof(); if(!p) return null; if(!p.gr) p.gr = {gv:1, next:1, srs:{}, wb:{}, log:{}, rlog:{}, results:{}, session:null}; return p.gr; }
const T = () => D.today();
const DAYS = () => G.days.length;
const back = () => '<button class="back" id="gbk">← 어법 홈</button>';
function bindBack(){ const b = app.querySelector('#gbk'); if(b) b.onclick = () => { scrollTo(0,0); home(); }; }

function sentHtml(id, val){ const x = G.items[id];
  return `${x.ctx ? `<p class="gctx">${esc(x.ctx)}</p>` : ''}<p class="gsent">${esc(x.pre)} <span class="ghl">${esc(val ?? x.hl)}</span> ${esc(x.post)}</p>`; }
// 문장 구조: [S 주어] [V 동사] «수식어» 표시를 화면용으로 바꿈 (X 문장은 고친 형태 기준)
function structHtml(x){ if(x.si == null || !G.structs || G.structs[x.si] == null) return '';
  const h = esc(G.structs[x.si]).replace(/\[S /g, '<span class="gS"><sup>S</sup>').replace(/\[V /g, '<span class="gV"><sup>V</sup>').replace(/\]/g, '</span>').replace(/«/g, '<span class="gM">(').replace(/»/g, ')</span>');
  return `<div class="gst"><span class="gstl">구조 · 주어(S) 동사(V), 괄호는 꾸미는 말</span>${h}</div>`; }
function answerHtml(id){ const x = G.items[id];
  return `${x.ans === 'O' ? '<b>정답: O</b> 맞는 표현이에요.' : `<b>정답: X</b> → <span class="gfix">${esc(x.fix)}</span>`}<div class="gwhy">${esc(x.why)}</div>${structHtml(x)}<span class="gsrc">${esc(x.src)}</span>`; }

/* ---------- 기록 ---------- */
function apply(g, id, ok, inToday, off){
  const t = T(), s = g.srs[id] || {w:0, c:0, last:-1, due:0}; s.seen = t;
  if(ok){ s.c++; s.last = 1; s.due = t + (s.c >= 2 ? D.CHECK_NEXT : D.CHECK_FIRST); if(inToday) s.r = (s.r||0) + 1; }
  else { s.w++; s.last = 0; s.r = 0; s.due = t + 1; if(!off){ const e = g.wb[id] || [0,0]; e[0]++; e[1] = t; g.wb[id] = e; } }
  g.srs[id] = s;
}
function reviewable(g, id){ const s = g.srs[id], t = T();
  if(g.wb[id] && !(s && (s.r||0) >= D.GRAD)) return true;
  return !!(s && s.last === 1 && s.due <= t); }
function todayList(g){ const t = T(), A = [], F = [], C = [];
  for(const id of new Set([...Object.keys(g.wb), ...Object.keys(g.srs)])){ if(!G.items[id]) continue;
    const s = g.srs[id]; if(s && (s.seen||0) >= t) continue; if(!reviewable(g, id)) continue;
    if(g.wb[id] && !(s && (s.r||0) >= D.GRAD)) (s && s.last === 0 ? A : F).push(id); else C.push(id); }
  return [...D.shuffle(A), ...D.shuffle(F), ...D.shuffle(C)]; }

/* ---------- 과목 선택 홈에 보일 요약 ---------- */
function summary(p){
  const g = p && p.gr; if(!G) return null;
  const next = g ? g.next : 1, n = DAYS();
  return { next, days:n, done: Math.min(next-1, n), review: g ? todayList(g).length : 0, session: g && g.session ? g.session.day : null };
}

/* ---------- 어법 홈 ---------- */
async function home(){
  scrollTo(0,0);
  if(!G){ app.innerHTML = '<div class="card"><p class="mute" style="margin:0">어법 문제를 불러오는 중…</p></div>';
    try{ await load(); }catch(e){ app.innerHTML = '<button class="back" id="hb">← 과목 선택</button><div class="card"><h2>어법 문제를 불러오지 못했어요</h2><p class="mute">인터넷 연결을 확인하고 다시 시도해 주세요.</p></div>'; app.querySelector('#hb').onclick = D.screenHub; return; } }
  const g = gp(); if(!g) return D.screenHub();
  const n = DAYS(), fin = g.next > n, s = g.session, doneT = g.log[T()] || 0;
  const solved = Object.keys(g.srs).length, rq = todayList(g).length, rdone = g.rlog[T()] || 0;
  const cta = s ? `<button class="btn" id="go">Day ${s.day} 이어서 하기</button>` : fin ? '<p><b>전체 Day 완주!</b> 정말 고생 많았어요.</p>' : `<button class="btn" id="go">Day ${g.next} 시작 · ${esc(G.days[g.next-1].title)}</button>`;
  const rs = g.rsession && g.rsession.date === T() && g.rsession.pos < g.rsession.q.length;
  app.innerHTML = `<button class="back" id="hb">← 과목 선택</button><div class="card pop" id="ghome">
    <p class="mute" style="margin:0">영어 어법 · 개념별 OX</p>
    <h1>${fin ? '완주' : 'Day ' + (s ? s.day : g.next)}<span class="mute" style="font-size:18px;font-weight:500"> / ${n}</span></h1>
    <div class="bar"><i style="width:${Math.round(Math.min(g.next-1, n)/n*100)}%"></i></div>
    <div class="stats"><div class="stat"><b>${solved}</b><small>푼 문장</small></div><div class="stat"><b>${Object.keys(g.wb).length}</b><small>즐겨찾기</small></div><div class="stat"><b>${doneT}</b><small>오늘 완료</small></div></div>
    ${cta}</div>
    <div class="card"><h2>오늘의 복습</h2>${rs ? `<p class="mute">진행 중 · ${g.rsession.pos} / ${g.rsession.q.length}</p><button class="btn" id="rv">이어서 하기</button>`
      : rq ? `<p class="mute">틀린 문장과 다시 확인할 문장 ${rq}개</p><button class="btn" id="rv">복습 시작</button>`
      : `<p class="mute" style="margin:0">${rdone ? `오늘 ${rdone}개 복습 완료 ✓` : '지금은 복습할 문장이 없어요.'}</p>`}</div>
    <div class="row" style="margin-top:14px"><button class="btn ghost" id="fv">★ 즐겨찾기 · ${Object.keys(g.wb).length}개</button><button class="btn ghost" id="hp">사용 방법</button></div>
    <div class="card"><h2>지난 Day 보기</h2><p class="mute" style="margin:0">끝낸 Day를 누르면 문장과 정답을 다시 보고 재시험할 수 있어요.</p>
    <div class="days">${G.days.map((d,k)=>k+1).map(d=>`<button class="day ${d<g.next?'done':''} ${d===g.next?'next':''}" data-d="${d}" ${d<g.next?'':'disabled'}>${d}</button>`).join('')}</div></div>`;
  app.querySelector('#hb').onclick = D.screenHub;
  const go = app.querySelector('#go'); if(go) go.onclick = () => { if(!g.session) startDay(g); s && s.phase === 'quiz' ? quiz('day') : cardScreen(); };
  const rv = app.querySelector('#rv'); if(rv) rv.onclick = startToday;
  app.querySelector('#fv').onclick = favList; app.querySelector('#hp').onclick = help;
  app.querySelectorAll('.day.done').forEach(b => b.onclick = () => dayView(+b.dataset.d));
}

/* ---------- Day: 개념 카드 → OX ---------- */
function startDay(g){ const d = G.days[g.next-1]; g.session = {day: g.next, q: d.items.slice(), pos: 0, ans: [], phase: 'card'}; D.save(); }
function groupOf(day){ const d = G.days[day-1]; return G.groups.find(x => x.key === d.group); }
function cardScreen(){
  const g = gp(), s = g.session; if(!s) return home(); scrollTo(0,0);
  const d = G.days[s.day-1], gr = groupOf(s.day);
  app.innerHTML = `${back()}<div class="card pop gcard"><p class="mute" style="margin:0">Day ${s.day} · 개념</p><h1>${esc(d.title)}</h1>
    <ol>${gr.card.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
    <p class="mute" style="margin-top:14px">문장마다 밑줄 친 부분이 어법상 맞으면 O, 틀리면 X를 누르세요. ${s.q.length}문제예요.</p>
    <button class="btn" id="go">문제 풀기</button></div>`;
  bindBack(); app.querySelector('#go').onclick = () => { s.phase = 'quiz'; D.save(); quiz('day'); };
}

// kind: day(Day 본문) · today(오늘의 복습) · free(재시험·즐겨찾기 테스트·틀린 문장 다시)
function sess(kind){ const g = gp(); return kind === 'day' ? g.session : kind === 'today' ? g.rsession : g.fsession; }
function quiz(kind){
  const g = gp(), s = sess(kind); if(!s) return home();
  if(kind === 'today' && s.date !== T()){ g.rsession = null; D.save(); return home(); }
  if(kind === 'today') while(s.pos < s.q.length && !reviewable(g, s.q[s.pos])) s.pos++; // 즐겨찾기를 끈 문장은 건너뜀
  if(s.pos >= s.q.length) return finish(kind);
  scrollTo(0,0);
  const id = s.q[s.pos], label = kind === 'day' ? `Day ${s.day}` : kind === 'today' ? '오늘의 복습' : s.title;
  app.innerHTML = `${back()}<div class="qtop"><span>${esc(label)}</span><span>${s.pos+1} / ${s.q.length}</span></div>
    <div class="card pop" style="margin-top:8px">${sentHtml(id)}
    <p class="hint">밑줄 친 부분이 어법상 맞으면 O, 틀리면 X</p>
    <div class="row gox"><button class="btn" data-a="O" aria-label="맞다">O</button><button class="btn gx" data-a="X" aria-label="틀리다">X</button></div></div>`;
  bindBack();
  app.querySelectorAll('.gox .btn').forEach(b => b.onclick = () => {
    const x = G.items[id], ok = b.dataset.a === x.ans;
    s.ans.push([id, ok ? 1 : 0]); s.pos++;
    apply(g, id, ok, kind === 'today');
    if(kind === 'today') g.rlog[T()] = (g.rlog[T()]||0) + 1;
    D.save(); feedback(kind, id, ok);
  });
}
function feedback(kind, id, ok){
  const s = sess(kind), g = gp();
  app.innerHTML = `${back()}<div class="qtop"><span></span><span>${s.pos} / ${s.q.length}</span></div>
    <div class="card pop" style="margin-top:8px">${sentHtml(id)}
    <div class="fb ${ok ? 'ok' : 'ng'}"><strong>${ok ? '정답!' : '틀렸어요'}</strong>${answerHtml(id)}</div>
    <div class="qhead" style="justify-content:space-between;align-items:center"><button class="spill${g.wb[id] ? ' on' : ''}" id="sp">${g.wb[id] ? '★ 즐겨찾기됨' : '☆ 즐겨찾기'}</button></div>
    <button class="btn" id="nx" style="margin-top:12px">${s.pos >= s.q.length ? '결과 보기' : '다음'}</button></div>`;
  bindBack();
  const sp = app.querySelector('#sp');
  sp.onclick = () => { if(g.wb[id]) delete g.wb[id]; else g.wb[id] = [0, T()]; D.save(); const on = !!g.wb[id]; sp.classList.toggle('on', on); sp.textContent = on ? '★ 즐겨찾기됨' : '☆ 즐겨찾기'; };
  const nx = app.querySelector('#nx'); nx.onclick = () => quiz(kind); nx.focus();
}
function finish(kind){
  const g = gp(), s = sess(kind);
  const ok = s.ans.filter(a => a[1]).length, wrong = s.ans.filter(a => !a[1]).map(a => a[0]);
  if(kind === 'day'){
    g.results[s.day] = {day: s.day, date: T(), ok, n: s.ans.length, wrong};
    g.log[T()] = (g.log[T()]||0) + 1;
    g.next = Math.max(g.next, s.day + 1); g.session = null;
  } else if(kind === 'today') g.rsession = null; else g.fsession = null;
  D.save();
  resultScreen(kind === 'day' ? `Day ${s.day} 결과` : kind === 'today' ? '오늘의 복습 결과' : s.title + ' 결과', ok, s.ans.length, wrong);
}
function resultScreen(title, ok, n, wrong){
  scrollTo(0,0);
  app.innerHTML = `${back()}<div class="card pop"><div class="res-head"><h2 style="margin:0">${esc(title)}</h2><span class="big">${ok}<span class="mute" style="font-size:18px;font-weight:500"> / ${n}</span></span></div>
    ${wrong.length ? `<p class="mute">틀린 문장 ${wrong.length}개는 즐겨찾기에 넣어 뒀어요. 오늘의 복습에 다시 나와요.</p><button class="btn" id="rt">틀린 문장 다시 풀기</button>` : '<p><b>전부 맞혔어요!</b></p>'}
    <button class="btn ghost" id="hm" style="margin-top:10px">어법 홈으로</button></div>
    ${wrong.length ? `<div class="card"><h2>틀린 문장</h2><ul class="glist">${wrong.map(id => `<li>${sentHtml(id)}<div class="gwhy">${answerHtml(id)}</div></li>`).join('')}</ul></div>` : ''}`;
  bindBack(); app.querySelector('#hm').onclick = home;
  const rt = app.querySelector('#rt'); if(rt) rt.onclick = () => startFree('틀린 문장 다시', wrong);
}
function startFree(title, ids){ const g = gp(); g.fsession = {title, q: D.shuffle(ids.slice()), pos: 0, ans: []}; D.save(); quiz('free'); }
function startToday(){
  const g = gp(), t = T();
  if(!(g.rsession && g.rsession.date === t && g.rsession.pos < g.rsession.q.length)){ const q = todayList(g); if(!q.length) return home(); g.rsession = {date: t, q, pos: 0, ans: []}; D.save(); }
  quiz('today');
}

/* ---------- 지난 Day · 즐겨찾기 ---------- */
function dayView(day){
  const g = gp(), d = G.days[day-1], r = g.results[day]; scrollTo(0,0);
  const wrong = new Set(r ? r.wrong : []);
  app.innerHTML = `${back()}<div class="card pop gcard"><p class="mute" style="margin:0">Day ${day}${r ? ` · ${r.ok}/${r.n} 맞힘` : ''}</p><h1>${esc(d.title)}</h1>
    <ol>${groupOf(day).card.map(l => `<li>${esc(l)}</li>`).join('')}</ol>
    <button class="btn" id="re" style="margin-top:12px">${g.fsession && g.fsession.day === day ? '재시험 이어서 하기' : '재시험 보기'}</button></div>
    <div class="card"><div class="hubrow"><h2>문장 ${d.items.length}개</h2><button class="mini" id="hd">정답 가리기</button></div>
    <ul class="glist" id="gl">${d.items.map(id => `<li data-i="${id}">${wrong.has(id) ? '<span class="cnt">틀림</span>' : ''}${sentHtml(id)}<div class="gwhy">${answerHtml(id)}</div></li>`).join('')}</ul></div>`;
  bindBack();
  app.querySelector('#re').onclick = () => { if(!(g.fsession && g.fsession.day === day)){ g.fsession = {title: `Day ${day} 재시험`, day, q: D.shuffle(d.items.slice()), pos: 0, ans: []}; D.save(); } quiz('free'); };
  hideToggle();
}
function hideToggle(){ const gl = app.querySelector('#gl'), hd = app.querySelector('#hd'); if(!gl) return;
  gl.querySelectorAll('li').forEach(li => li.onclick = () => li.classList.toggle('show'));
  hd.onclick = () => { const on = gl.classList.toggle('hide'); hd.textContent = on ? '정답 보이기' : '정답 가리기'; gl.querySelectorAll('li').forEach(li => li.classList.remove('show')); }; }
function favList(){
  const g = gp(); scrollTo(0,0);
  const ids = Object.keys(g.wb).filter(id => G.items[id]).sort((a,b) => (g.wb[b][1]-g.wb[a][1]) || (g.wb[b][0]-g.wb[a][0]));
  app.innerHTML = `${back()}<div class="card pop"><h1>즐겨찾기 ${ids.length}개</h1><p class="mute">틀린 문장은 자동으로 들어와요. ☆를 누르면 빠져요.</p>
    ${ids.length ? `<button class="btn" id="ft">즐겨찾기 전체 테스트</button>` : ''}</div>
    ${ids.length ? `<div class="card"><div class="hubrow"><h2>문장</h2><button class="mini" id="hd">정답 가리기</button></div><ul class="glist" id="gl">${ids.map(id => `<li data-i="${id}"><div class="hubrow"><span class="cnt">${g.wb[id][0] ? g.wb[id][0] + '번 틀림' : '직접 추가'}</span><button class="star on" data-s="${id}" aria-label="즐겨찾기">★</button></div>${sentHtml(id)}<div class="gwhy">${answerHtml(id)}</div></li>`).join('')}</ul></div>` : '<div class="card"><p style="margin:0"><b>아직 즐겨찾기한 문장이 없어요.</b></p></div>'}`;
  bindBack();
  const ft = app.querySelector('#ft'); if(ft) ft.onclick = () => startFree('즐겨찾기 테스트', ids);
  app.querySelectorAll('.star').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.s; if(g.wb[id]) delete g.wb[id]; else g.wb[id] = [0, T()]; D.save(); const on = !!g.wb[id]; b.classList.toggle('on', on); b.textContent = on ? '★' : '☆'; });
  hideToggle();
}
function help(){
  scrollTo(0,0);
  app.innerHTML = `${back()}<div class="card pop help"><h1>어법 사용 방법</h1>
  <p class="mute">수능·모의고사 기출 어법 문장 ${Object.keys(G.items).length.toLocaleString()}개를 개념별 ${DAYS()} Day로 나눴어요.</p>
  <h2>1. Day 흐름</h2><ul><li>개념 카드로 판단 순서를 확인해요.</li><li>문장마다 밑줄 친 부분이 어법상 맞으면 O, 틀리면 X를 눌러요.</li><li>누르자마자 정답, 이유, 고친 형태가 나와요.</li><li>답 아래 '구조'에는 주어(S)와 동사(V)가 표시되고, 꾸미는 말은 괄호로 묶여 있어요. 틀린 문장은 고친 형태로 보여 줘요.</li><li>회색 문장은 판단에 필요한 앞 문장이에요.</li></ul>
  <h2>2. 틀린 문장</h2><ul><li>틀린 문장은 자동으로 즐겨찾기에 들어가요.</li><li>결과 화면에서 틀린 문장만 바로 다시 풀 수 있어요.</li></ul>
  <h2>3. 오늘의 복습</h2><ul><li>즐겨찾기 문장이 매일 나와요. 오늘의 복습에서 3번 연속 맞히면 매일 복습에서는 빠져요.</li><li>맞힌 문장은 14일 뒤, 그다음엔 30일 뒤에 한 번씩 다시 확인해요.</li></ul>
  <h2>4. 하루 공부량</h2><ul><li>Day 수 제한은 없어요. 중간에 나가도 '이어서 하기'로 계속할 수 있어요.</li></ul></div>`;
  bindBack();
}

/* ---------- 두 기기 기록 합치기 (mergeP에서 호출) ---------- */
function merge(a, b){
  if(!b) return a; if(!a) return b;
  const o = JSON.parse(JSON.stringify(a));
  o.next = Math.max(a.next||1, b.next||1);
  for(const [k,v] of Object.entries(b.srs||{})){ const x = o.srs[k]; if(!x || (v.w+v.c) > (x.w+x.c) || ((v.w+v.c) === (x.w+x.c) && (v.seen||0) > (x.seen||0))) o.srs[k] = v; }
  for(const f of ['log','rlog']){ o[f] = o[f]||{}; for(const [k,v] of Object.entries(b[f]||{})) o[f][k] = Math.max(o[f][k]||0, v); }
  o.results = o.results||{}; for(const [k,v] of Object.entries(b.results||{})) if(!o.results[k]) o.results[k] = v;
  o.wb = o.wb||{}; for(const [k,v] of Object.entries(b.wb||{})){ const x = o.wb[k]; o.wb[k] = x ? [Math.max(x[0],v[0]), Math.max(x[1],v[1])] : v; }
  if(o.session && o.session.day < o.next) o.session = null;
  return o;
}
window.DALG = { load, home, summary, merge, get data(){ return G; } };
})();
