(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const key = energyStudyRecordKey;
  const symbols = ['①','②','③','④'];
  let topics, all, byId, state, advanceTimer;
  const two = value => String(value).padStart(2, '0');
  const sessionKey = () => state.mode === 'review' ? 'review' : 'study-' + state.scope;
  const session = () => state.sessions[sessionKey()];
  const question = () => state.mode === 'notebook' ? undefined : byId.get(session().ids[session().at]);
  const accepted = (q, i) => q.answers.includes(i);
  const undecided = (q, i) => q.choices[i].assessment === '△';
  const answerLabel = q => q.provisional ? '예상 정답' : '정답';
  const answerNumbers = q => q.answers.map(i => symbols[i]).join(' / ');
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function button(text, className, handle) {
    const node = el('button', text, className);
    node.type = 'button';
    node.addEventListener('click', handle);
    return node;
  }
  function save() {
    try { localStorage.setItem(key, JSON.stringify(state)); }
    catch { $('storage-note').hidden = false; }
  }
  function idsFor(scope) {
    return all.filter(q => scope === 'all' || scope === 'random' || String(q.topic.number) === scope).map(q => q.id);
  }
  function shuffled(ids) {
    const order = [...ids];
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }
  function makeSession(ids) { return {ids, at:0, picks:{}}; }
  function ensureSession() {
    if (state.mode === 'notebook' || session()) return;
    let ids = idsFor(state.scope);
    if (state.mode === 'review') ids = Object.keys(state.missed);
    else if (state.scope === 'random') ids = shuffled(ids);
    state.sessions[sessionKey()] = makeSession(ids);
  }
  function load() {
    state = {scope:'all', mode:'study', filter:'all', missed:{}, wrongPicks:{}, sessions:{}};
    let old;
    try { old = JSON.parse(localStorage.getItem(key)); } catch {}
    if (!old || typeof old !== 'object') { ensureSession(); return; }
    const scopes = ['all', 'random', ...topics.map(t => String(t.number))];
    if (scopes.includes(old.scope)) state.scope = old.scope;
    if (old.mode === 'review' || old.mode === 'notebook') state.mode = old.mode;
    if (['pending','resolved'].includes(old.filter)) state.filter = old.filter;
    for (const q of all) {
      const pick = old.wrongPicks?.[q.id];
      if (old.missed?.[q.id] === true) {
        state.missed[q.id] = true;
        state.wrongPicks[q.id] = null;
      }
      if (pick === null || (Number.isInteger(pick) && q.choices[pick] && !accepted(q,pick) && !undecided(q,pick))) state.wrongPicks[q.id] = pick;
    }
    for (const id of [...scopes.map(s => 'study-' + s), 'review']) {
      const saved = old.sessions?.[id];
      if (!saved || !Array.isArray(saved.ids)) continue;
      const savedOrder = [...new Set(saved.ids.filter(qid => byId.has(qid)))];
      let ids = id === 'review' ? savedOrder : idsFor(id.slice(6));
      if (id === 'study-random') ids = [...savedOrder, ...shuffled(ids.filter(qid => !savedOrder.includes(qid)))];
      const restored = makeSession(ids);
      for (const qid of ids) {
        const pick = saved.picks?.[qid];
        const q = byId.get(qid);
        if (!old.wrongPicks && id === 'review' && !(qid in state.wrongPicks)) state.wrongPicks[qid] = null;
        if (Number.isInteger(pick) && q.choices[pick]) {
          restored.picks[qid] = pick;
          if (!old.wrongPicks && !accepted(q,pick) && !undecided(q,pick)) state.wrongPicks[qid] = pick;
        }
      }
      restored.at = Number.isInteger(saved.at) ? Math.max(0, Math.min(ids.length, saved.at)) : 0;
      state.sessions[id] = restored;
    }
    ensureSession();
  }
  function restoreProgress() {
    if (!state) return;
    clearTimeout(advanceTimer);
    if ($('reader').open) $('reader').close();
    load();
    render();
  }
  window.addEventListener('storage', event => {
    if (event.newValue === null && (event.key === key || event.key === null)) restoreProgress();
  });
  window.addEventListener('pageshow', event => { if (event.persisted) restoreProgress(); });

  function go(mode, scope) {
    clearTimeout(advanceTimer);
    state.mode = mode;
    state.scope = scope;
    ensureSession(); save(); render(true);
  }
  function startReview(ids) {
    if (!ids.length) return;
    state.sessions.review = makeSession(ids);
    go('review', state.scope);
  }
  function shuffleAll() {
    const run = state.sessions['study-random'];
    if (run) {
      const answered = run.ids.filter(id => id in run.picks);
      const remaining = run.ids.filter(id => !(id in run.picks));
      if (remaining.length) {
        run.ids = [...answered, ...shuffled(remaining)];
        run.at = answered.length;
      } else {
        state.sessions['study-random'] = makeSession(shuffled(run.ids));
      }
    }
    go('study', 'random');
  }
  function restartDeck() {
    const ids = session().ids;
    const random = state.mode === 'study' && state.scope === 'random';
    state.sessions[sessionKey()] = makeSession(random ? shuffled(ids) : ids);
    go(state.mode, state.scope);
  }
  function move(delta) {
    clearTimeout(advanceTimer);
    const s = session();
    s.at = Math.max(0, Math.min(s.ids.length, s.at + delta));
    save(); render(true);
  }
  function choose(index) {
    const s = session(), q = question();
    if (!q || s.picks[q.id] !== undefined || $('reader').open) return;
    s.picks[q.id] = index;
    const right = accepted(q, index);
    if (right) delete state.missed[q.id];
    else if (!undecided(q,index)) {
      state.missed[q.id] = true;
      state.wrongPicks[q.id] = index;
    }
    save(); render();
    $('announcements').textContent = $('feedback-head').textContent;
    if (right) {
      clearTimeout(advanceTimer);
      advanceTimer = setTimeout(() => {
        if (session() === s && question() === q && !$('reader').open) move(1);
      }, 760);
    } else {
      $('feedback-head').tabIndex = -1;
      $('feedback-head').focus({preventScroll:true});
      $('feedback').scrollIntoView({block:'nearest'});
    }
  }
  function retry() {
    clearTimeout(advanceTimer);
    delete session().picks[question().id];
    save(); render(true);
  }
  function topicNav() {
    const items = [{value:'all', idx:'☰', name:'전체 주제', count:all.length},
      ...topics.map(t => ({value:String(t.number),idx:two(t.number),name:t.title,count:t.questions.length}))];
    const placeholder = el('option','오답노트 / 주제 선택');
    placeholder.value = ''; placeholder.disabled = true; placeholder.hidden = true; $('topic-picker').append(placeholder);
    for (const t of items) {
      const item = button('', 'topic', () => go('study',t.value));
      item.dataset.scope = t.value;
      item.append(el('span',t.idx,'idx'),el('span',t.name),el('span',String(t.count),'qty'));
      $('topics').append(item);
      const option = el('option', t.value === 'all' ? '전체 주제' : t.idx + '. ' + t.name);
      option.value=t.value; $('topic-picker').append(option);
    }
    const random = el('option','전체 주제 무작위');
    random.value = 'random'; $('topic-picker').append(random);
  }
  function notebookQuestions() {
    return all.filter(q => q.id in state.wrongPicks &&
      (state.filter === 'all' || Boolean(state.missed[q.id]) === (state.filter === 'pending')));
  }
  function renderNotebook() {
    const questions = notebookQuestions();
    $('mistake-filter').value = state.filter;
    $('review-list').disabled = !questions.length;
    $('review-list').textContent = questions.length ? '목록 ' + questions.length + '문제 다시 풀기' : '목록 다시 풀기';
    $('notebook-empty').hidden = !!questions.length;
    $('notebook-empty').textContent = {all:'틀린 문제가 생기면 여기에 모입니다.',pending:'복습할 문제가 없습니다.',resolved:'틀렸던 문제를 다시 맞히면 여기에 모입니다.'}[state.filter];
    $('mistake-list').replaceChildren(...questions.map(q => {
      const row = el('li');
      const status = state.missed[q.id] ? '복습할 문제' : '다시 맞힌 문제';
      row.append(el('span','주제 ' + two(q.topic.number) + ' ' + q.topic.title + ' / ' + q.number + '번 / ' + status,'mistake-meta'),el('h3',q.prompt));
      const pick = state.wrongPicks[q.id];
      if (Number.isInteger(pick)) row.append(el('p','내가 고른 오답  ' + symbols[pick] + ' ' + q.choices[pick].text,'mistake-pick'));
      const actions = el('div',undefined,'mistake-actions');
      actions.append(button('이 문제 다시 풀기','action subtle',()=>startReview([q.id])),button('해설과 정답 근거','action subtle',()=>explain(q,pick,'지난 오답')));
      row.append(actions);
      return row;
    }));
  }
  function render(focus = false) {
    const review = state.mode === 'review', notebook = state.mode === 'notebook';
    const count = Object.keys(state.missed).length;
    const history = Object.keys(state.wrongPicks).length;
    const random = state.mode === 'study' && state.scope === 'random';
    const scope = {all:'전체 주제',random:'전체 주제 무작위'}[state.scope] || topics.find(t => String(t.number) === state.scope).title;
    $('miss-count').textContent = history;
    $('review-mode').setAttribute('aria-pressed', String(review || notebook));
    $('study-mode').setAttribute('aria-pressed', String(state.mode === 'study'));
    $('page-title').textContent = notebook ? '오답노트' : review ? '오답 복습' : '카드 학습';
    $('scope-name').textContent = notebook ? '전체 ' + history + '개 / 복습할 문제 ' + count + '개' : review ? '틀린 문제' : scope;
    $('topic-picker').value = state.mode === 'study' ? state.scope : '';
    for (const node of $('topics').children) node.setAttribute('aria-pressed',String(state.mode === 'study' && node.dataset.scope === state.scope));
    $('deck-tools').hidden = false;
    $('shuffle-all').textContent = random ? '남은 문제 다시 섞기' : '전체 문제 섞기';
    $('shuffle-all').disabled = false;
    $('restart-deck').hidden = notebook;
    $('notebook').hidden = !notebook;
    if (notebook) {
      for (const id of ['card','card-nav','progress-wrap','end']) $(id).hidden = true;
      renderNotebook();
      if (focus) $('page-title').focus({preventScroll:true});
      return;
    }
    const s = session(), q = question();
    const done = Object.keys(s.picks).length;
    $('restart-deck').disabled = !s.ids.length;
    if (random) $('shuffle-all').disabled = s.ids.length - done < 2;
    $('progress').max = s.ids.length || 1; $('progress').value = done;
    $('progress-now').textContent = done; $('progress-total').textContent = s.ids.length;
    $('progress-wrap').hidden = !s.ids.length;
    $('card').hidden = !q; $('card-nav').hidden = !q; $('end').hidden = !!q;
    if (!q) {
      $('end-title').textContent = s.ids.length ? '학습을 마쳤습니다' : '복습할 오답이 없습니다';
      const correct = s.ids.filter(id => accepted(byId.get(id), s.picks[id])).length;
      const pending = s.ids.filter(id => s.picks[id] !== undefined && undecided(byId.get(id), s.picks[id])).length;
      $('end-text').textContent = s.ids.length ? s.ids.length + '문제 중 정답 ' + correct + '개, 오답 ' + (done - correct - pending) + '개' + (pending ? ', 판단 보류 ' + pending + '개' : '') + '.' : '카드 학습에서 틀린 문제를 여기에 모아 둡니다.';
      const actions = $('end-actions'); actions.replaceChildren();
      if (count) actions.append(button('남은 오답 ' + count + '개 복습','action primary',()=>startReview(Object.keys(state.missed))));
      if (review || history) actions.append(button('오답노트 보기','action subtle',()=>go('notebook',state.scope)));
      if (s.ids.length) actions.append(button('마지막 카드 보기','action subtle',()=>move(-1)));
      if (focus) $('end-title').focus({preventScroll:true});
      return;
    }
    const picked=s.picks[q.id], answered=picked!==undefined;
    $('card').dataset.question=q.id;
    $('topic-no').textContent='주제 '+two(q.topic.number);
    $('topic-label').textContent=q.topic.title;
    $('uncertain').hidden=!q.provisional;
    $('uncertain').textContent=q.needsCheck?'추가 확인 문항':'해설집 예상 답안';
    $('qnum').textContent='Q.'+two(q.number);
    $('question').textContent=q.prompt;
    $('choices').replaceChildren(...q.choices.map((option, index) => {
      const node=button('','choice',()=>choose(index));
      node.append(el('span',String(index+1),'choice-number'),el('span',option.text));
      node.disabled=answered;
      if (answered) {
        let label;
        if (accepted(q,index)) {node.classList.add('is-right');label=answerLabel(q);}
        else if (index===picked && undecided(q,index)) {node.classList.add('is-neutral');label='확인 필요';}
        else if (index===picked) {node.classList.add('is-wrong');label='선택한 답';}
        if (label) node.append(el('span',label,'verdict'));
      }
      return node;
    }));
    $('feedback').hidden=!answered;
    $('try-again').hidden=!answered; $('next').hidden=!answered;
    $('next').textContent=s.at+1===s.ids.length?'결과 보기 →':'다음 문제 →';
    if (answered) {
      const right=accepted(q,picked), neutral=undecided(q,picked);
      $('feedback-head').textContent=right ? (q.provisional?'해설집의 예상 답안과 일치합니다.':'정답입니다.') : neutral ? '이 선지는 판단을 보류합니다.' : (q.provisional?'해설집의 예상 답안은 ':'정답은 ')+answerNumbers(q)+'입니다.';
      $('feedback-body').textContent=q.choices[picked].explanation;
    }
    $('previous').disabled=s.at===0;
    $('card-position').textContent=(s.at+1)+' / '+s.ids.length+' 카드';
    if (focus) {
      $('question').focus({preventScroll:true});
      if ($('study').getBoundingClientRect().top < -64) $('study').scrollIntoView({block:'start'});
    }
  }
  function openReader(title, meta) {
    clearTimeout(advanceTimer);
    $('reader-title').textContent=title; $('reader-meta').textContent=meta;
    const content=$('reader-content');content.replaceChildren();
    $('reader').showModal(); $('reader').scrollTop=0;
    return content;
  }
  function explain(q, picked, pickLabel = '내 선택') {
    if (!q) return;
    const meta = '주제 ' + two(q.topic.number) + ' / ' + q.topic.title + ' / ' + q.number + '번';
    const body = openReader(q.prompt, meta);
    const overview = el('section', undefined, 'answer-overview');
    overview.append(el('h3', answerLabel(q), 'answer-caption'));
    for (const i of q.answers) {
      overview.append(el('p', symbols[i] + ' ' + q.choices[i].text, 'answer-text'));
    }
    overview.append(el('h3', '정답 근거', 'basis-heading'), el('p', q.basis, 'answer-basis'));

    const sources = el('details', undefined, 'evidence-sources');
    const refs = el('ul');
    for (const ref of q.references) refs.append(el('li', ref));
    refs.append(el('li', '사용자 제공 퀴즈 해설집, 주제 ' + q.topic.number + ' ' + q.number + '번.'));
    if (q.revised) refs.append(el('li', '추가 강의자료 대조표, 주제 ' + q.topic.number + ' ' + q.number + '번.'));
    for (const ref of q.links) {
      const item = el('li'), link = el('a', ref.title);
      link.href = ref.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      item.append(link);
      refs.append(item);
    }
    sources.append(el('summary', '자료 출처 ' + refs.childElementCount + '개'), refs);
    overview.append(sources);

    const list = el('ol', undefined, 'choice-notes');
    list.setAttribute('role', 'list');
    q.choices.forEach((choice, i) => {
      const item = el('li');
      const heading = el('h4', undefined, 'note-heading');
      heading.append(el('span', symbols[i], 'note-number'), el('span', choice.text));
      const isAnswer = accepted(q, i);
      const verdict = isAnswer ? answerLabel(q) : undecided(q, i) ? '판단 보류' : '';
      const labels = [verdict, i === picked ? pickLabel : ''].filter(Boolean);
      if (labels.length) {
        const label = el('span', labels.join(' / '), 'note-label');
        if (isAnswer) label.classList.add('right-note');
        heading.append(label);
      }
      item.append(heading, el('p', choice.explanation, 'note-text'));
      list.append(item);
    });
    body.append(overview, el('h3', '선지별 해설', 'notes-heading'), list);
  }
  function sources() {
    const body=openReader('학습 자료','에너지와 지속가능 경영의 기초');
    body.append(el('h3','문제와 해설'),el('p','사용자 제공 자료인 주제 1~10 문제집, 전체 퀴즈 해설집, 추가 강의자료 대조표를 사용했습니다. 문구와 선지 순서는 문제집을 따르고, 정답과 근거에는 대조표의 수정 내용을 반영했습니다.'),
      el('h3','강의자료 찾기'),el('p','해설에서 강의를 인용할 때는 주제 번호, 자료 제목과 PDF 쪽수를 함께 표시합니다. 자료 출처를 펼치면 파일명을 확인할 수 있습니다. 쪽수는 PDF의 첫 페이지를 1쪽으로 셉니다.'),
      el('h3','채점 기준'),el('p','공식 채점 결과가 제공되지 않아 추가 확인이 필요한 선지는 판단을 보류하고 오답 수에서 제외합니다.'),
      el('h3','학습 기록'),el('p','진도와 오답은 현재 브라우저에 저장됩니다. 해설 열람만으로는 풀이 기록이 바뀌지 않습니다.'),
      el('h3','디자인'));
    const link=el('a','서울대학교 UI 가이드, 배경색상 활용 A ↗');
    link.href='https://identity.snu.ac.kr/color/2/1';link.target='_blank';link.rel='noopener noreferrer';body.append(link);
  }
  $('close-reader').onclick=()=>$('reader').close();
  $('reader').addEventListener('click',event=>{
    if(event.target!==$('reader')) return;
    const r=$('reader').getBoundingClientRect();
    if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) $('reader').close();
  });
  $('source-info').onclick=sources;
  $('show-explanation').onclick=()=>{
    const q = question();
    if (q) explain(q, session().picks[q.id]);
  };
  document.querySelector('.brand').addEventListener('click',event=>{
    if (!state || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();go('study','all');
  });
  $('study-mode').onclick=()=>{if(state) go('study',state.scope);};
  $('review-mode').onclick=()=>{if(state) go('notebook',state.scope);};
  $('shuffle-all').onclick=shuffleAll;
  $('restart-deck').onclick=restartDeck;
  $('mistake-filter').onchange=e=>{state.filter=e.target.value; save(); renderNotebook();};
  $('review-list').onclick=()=>startReview(notebookQuestions().map(q=>q.id));
  $('topic-picker').onchange=e=>go('study',e.target.value);
  $('try-again').onclick=retry; $('previous').onclick=()=>move(-1); $('next').onclick=()=>move(1);
  document.addEventListener('keydown',e=>{
    if(!state || !question() || $('reader').open || e.repeat || e.isComposing || e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || e.target.closest('input,select,textarea,[contenteditable=true]')) return;
    if(/^[1-4]$/.test(e.key)){ e.preventDefault(); choose(Number(e.key)-1); }
  });
  document.addEventListener('pointermove', event=>{
    const item=event.target.closest?.('.choice:not(:disabled),.action.subtle');
    if (!item || event.pointerType==='touch') return;
    const rect=item.getBoundingClientRect();
    item.style.setProperty('--x',(event.clientX-rect.left)+'px');item.style.setProperty('--y',(event.clientY-rect.top)+'px');
  });
  async function start() {
    try {
      const res=await fetch('questions.json'); if(!res.ok) throw Error('bank');
      topics=await res.json();
      all=topics.flatMap(t=>t.questions.map(q=>({...q,topic:{title:t.title,number:t.number}})));
      byId=new Map(all.map(q=>[q.id,q]));
      load();topicNav();render();$('loading').hidden=true;
    } catch {
      $('loading').replaceChildren(el('p','문제를 불러오지 못했습니다.'),button('다시 불러오기','action subtle',()=>location.reload()));
    }
  }
  start();
})();
