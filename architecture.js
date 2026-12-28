// A relationship is shared only when its name matches. Source links are kept
// distinct from named relationships so a lesson need not apply to every detail.
const clean = v => String(v ?? '').trim().replace(/\s+/g, ' ');
const key = v => clean(v).normalize('NFKC').toLowerCase();
const unique = xs => [...new Set(xs)];
const count = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');
const eventTitle = e => clean(e.title) || clean(e.body).slice(0, 80) || 'Untitled experience';
const lessonTitle = l => clean(l.text) || clean(l.action) || 'Untitled lesson';

function relationships(events, lessons) {
  const index = new Map();
  const eventIndex = new Map(events.map(e => [e.id, e]));
  function get(label) {
    const k = key(label);
    if (!index.has(k)) index.set(k, {key:k, name:clean(label), experiences:new Map(), lessons:new Map()});
    return index.get(k);
  }
  for (const e of events) for (const r of e.relations || []) {
    if (!key(r.name)) continue;
    const t = get(r.name);
    if (!t.experiences.has(e.id)) t.experiences.set(e.id, {e, rows:[]});
    t.experiences.get(e.id).rows.push(r);
  }
  for (const l of lessons) for (const tag of l.tags || []) {
    if (!key(tag)) continue;
    const t = get(tag);
    t.lessons.set(l.id, {l, direct:true});
    for (const id of l.sources || []) {
      if (eventIndex.has(id) && !t.experiences.has(id)) t.experiences.set(id, {e:eventIndex.get(id), rows:[]});
    }
  }
  for (const l of lessons) {
    if ((l.tags || []).some(key)) continue;
    for (const id of l.sources || []) {
      for (const r of eventIndex.get(id)?.relations || []) {
        if (key(r.name)) get(r.name).lessons.set(l.id, {l, direct:false});
      }
    }
  }
  for (const t of index.values()) {
    t.events = [...t.experiences.values()].sort((a,b) => Number(!!b.rows.length)-Number(!!a.rows.length));
    t.items = [...t.lessons.values()].sort((a,b) => Number(b.direct)-Number(a.direct));
    t.named = t.events.filter(v => v.rows.length);
    t.directions = unique(t.named.flatMap(v => v.rows.map(r => clean(r.direction))).filter(Boolean));
    const others = new Map();
    const groups = [...t.named.map(({e}) => (e.relations || []).map(r => r.name)),
      ...t.items.filter(v => v.direct).map(({l}) => l.tags || [])];
    for (const labels of groups) for (const k of unique(labels.map(key))) {
      if (k && k !== t.key) others.set(k, (others.get(k) || 0) + 1);
    }
    t.related = [...others.keys()].sort((a,b) => others.get(b)-others.get(a));
  }
  return [...index.values()].sort((a,b) => b.named.length-a.named.length ||
    b.items.length-a.items.length || a.name.localeCompare(b.name));
}

const symbols = {
  map:'<circle cx="5" cy="7" r="2.5"/><circle cx="19" cy="5" r="2.5"/><circle cx="13" cy="18" r="3"/><path d="m6.5 9 5 6.5m3-0.5 3.5-8"/>',
  list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',
  next:'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  back:'<path d="M19 12H5m6-6-6 6 6 6"/>',
  plus:'<path d="M5 12h14M12 5v14"/>'
};
const icon = name => '<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + symbols[name] + '</svg>';

export function renderArchitecture(root, api) {
  const esc = text => api.esc(String(text ?? ''));
  const events = [...api.db.experiences].sort((a,b) => String(b.date || '').localeCompare(String(a.date || '')));
  const lessons = api.db.lessons.filter(l => !l.archived);
  const threads = relationships(events, lessons);
  let active = 0, node = 'hub', mode = 'map', test = 0, example = -1;
  root.innerHTML = `<section class="zwarch">
    <div class="eyebrow">Patterns across experiences</div>
    <h1>Architecture</h1>
    <p class="zwarch-intro">Follow one relationship across experiences. See where a lesson holds and where it might change.</p>
    <div class="zwarch-body"></div></section>`;
  const el = root.querySelector('.zwarch-body');
  const btn = (cmd, label, css = '', attrs = '') =>
    `<button type="button" class="${css}" data-za="${cmd}" ${attrs}>${label}</button>`;
  const line = (label, value) => clean(value) ? `<div class="zwarch-entry"><div class="zwarch-k">${label}</div><p>${esc(value)}</p></div>` : '';
  const chips = list => list.map(s => `<span class="zwarch-tag">${esc(s)}</span>`).join('');
  const selected = (a,b) => a === b ? ' selected' : '';
  const pressed = v => 'aria-pressed="' + String(v) + '"';
  const names = threads.map(t => t.key);
  function prettyDate(e) {
    if (!e.date) return '';
    const d = /^\d{4}-\d\d-\d\d$/.test(e.date) ? new Date(e.date+'T12:00:00') : new Date(e.date);
    return Number.isNaN(+d) ? clean(e.date) : d.toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
  }
  function empty() {
    const existing = events.length || lessons.length;
    el.innerHTML = `<div class="panel zwarch-empty">
      <div class="zwarch-orb">${icon('map')}</div>
      <h2>${existing ? 'Give a relationship a name' : 'Start with one experience'}</h2>
      <p>${existing ? 'Name a relationship in an experience or add a tag to a lesson. Use the same name again to connect the two here.' : 'Write down what happened and name one relationship that shaped it. When the same relationship appears again, you can compare the two moments here.'}</p>
      ${existing ? btn('latest', events.length ? 'Open latest experience' : 'Open a lesson','btn primary') : btn('capture',icon('plus') + ' Capture an experience','btn primary')}
      ${existing ? btn('capture','New experience','btn') : btn('new','Create a lesson','btn')}
      </div>`;
  }
  function toolbar() {
    return `<div class="zwarch-tools">
      <label class="zwarch-picker"><span class="zwarch-k">Relationship</span>
        <select data-za-select="thread" aria-label="Choose a relationship">
        ${threads.map((r,i) => `<option value="${i}"${selected(i,active)}>${esc(r.name)}</option>`).join('')}</select>
      </label>
      <div class="zwarch-switch">
        ${btn('map',icon('map')+' Map','',pressed(mode==='map'))}
        ${btn('list',icon('list')+' List','',pressed(mode==='list'))}
      </div>
      </div>`;
  }
  function relatedToNode(t, type, i) {
    if (node==='hub' || node[0]===type) return false;
    const event = type==='e' ? t.events[i].e : t.events[+node.slice(1)].e;
    const lesson = type==='l' ? t.items[i].l : t.items[+node.slice(1)].l;
    return (lesson.sources || []).includes(event.id);
  }
  function map(t, mobile) {
    const edges = [], nodes = [];
    const max = mobile ? 2 : 4;
    for (const type of ['e','l']) {
      const left = type==='e', values = left ? t.events : t.items;
      const n = Math.min(max,values.length);
      if (!n) nodes.push(btn(left?'capture':'new',icon('plus')+(left?' Experience':' Lesson'), 'zwarch-add zwarch-'+type));
      const indexes=Array.from({length:n},(_,i)=>i);
      const chosen=node[0]===type ? +node.slice(1) : -1;
      if (chosen>=n) indexes[n-1]=chosen;
      for (let order=0;order<n;order++) {
        const i=indexes[order];
        const v = values[i], id = type+i, isSelected = node===id, linked = relatedToNode(t,type,i);
        const label = left ? eventTitle(v.e) : lessonTitle(v.l);
        const direct = left ? !!v.rows.length : v.direct;
        const pos = n===1 ? 50 : mobile ? 25+order*50 : 50 + (order-(n-1)/2)*(n===2 ? 44 : n===3 ? 33 : 25);
        const x = mobile ? pos : left ? 26 : 74, y = mobile ? (left?23:77) : pos;
        const d = mobile ? `M${x} ${y} C${x} ${left?34:66} 50 ${left?32:68} 50 50` :
          `M${x} ${y} C${left?38:62} ${y} ${left?37:63} 50 50 50`;
        edges.push(`<path d="${d}" class="zwarch-${type} ${isSelected||linked?'is-lit':''}" ${direct?'':'stroke-dasharray="4 6"'} vector-effect="non-scaling-stroke"/>`);
        const sub = !direct ? 'Source link' : left ? prettyDate(v.e) : '';
        nodes.push(btn(id,`<span>${esc(label)}</span>${sub?`<small>${esc(sub)}</small>`:''}<i aria-hidden="true"></i>`,
          'zwarch-node zwarch-'+type+(linked?' is-linked':''),
          `${pressed(isSelected)} style="left:${x}%;top:${y}%" title="${esc(label)}" aria-label="${left?'Experience':'Lesson'} · ${esc(label)}"`));
      }
    }
    return `<div class="zwarch-map ${mobile?'zwarch-vert':'zwarch-wide'}">
      <svg aria-hidden="true" class="zwarch-lines" viewBox="0 0 100 100" preserveAspectRatio="none">${edges.join('')}</svg>
      ${btn('hub','<span>'+esc(t.name)+'</span>','zwarch-hub',pressed(node==='hub')+' title="'+esc(t.name)+'"')}
      ${nodes.join('')}</div>`;
  }
  function network(t) {
    const list = mode==='list';
    const record = (v, i, type) => {
      const title = v.e ? eventTitle(v.e) : lessonTitle(v.l);
      const sub = v.e ? [prettyDate(v.e),v.rows.length ? '' : 'Source link'].filter(Boolean).join(' · ') : v.direct ? '' : 'Source link';
      return btn(type+i,`<span>${esc(title)}</span>${sub?`<small>${esc(sub)}</small>`:''}`, 'zwarch-row zwarch-'+type,pressed(node===type+i));
    };
    const title = (name,n,type) => `<div class="zwarch-k zwarch-${type}"><i></i>${name} · ${n}</div>`;
    const all = t.events.length + t.items.length;
    const limit = Math.max(t.events.length,t.items.length);
    const hasIndirect = t.items.some(v=>!v.direct) || t.events.some(v=>!v.rows.length);
    return `<div class="zwarch-network">
      <div class="zwarch-legend">${title('Experiences',t.events.length,'e')}${title('Lessons',t.items.length,'l')}</div>
      ${list ? `<div class="zwarch-list">
        <div>${t.events.map((v,i)=>record(v,i,'e')).join('') || btn('capture','Add an experience','btn')}</div>
        <div>${t.items.map((v,i)=>record(v,i,'l')).join('') || btn('new','Create a lesson','btn')}</div></div>`
        : map(t,false)+map(t,true)}
      <div class="zwarch-foot">
        ${hasIndirect ? '<span>Source links connect records without a matching name.</span>' : '<span>Select a node to inspect its connections.</span>'}
        ${!list && limit>2 ? btn('list','View all '+all+' '+icon('next'),'zwarch-link '+(limit<=4?'zwarch-only-small':'')) : ''}
      </div></div>`;
  }
  function detail(t) {
    const links = t.related.slice(0,6).map(k => {
      const i=names.indexOf(k);
      return i<0 ? '' : btn('rel'+i,esc(threads[i].name),'zwarch-tag');
    }).join('');
    if (node==='hub') {
      const n=t.named.length, direct=t.items.filter(i=>i.direct).length;
      const summary = (n ? 'Named in '+count(n,'experience') : 'No experience names this relationship yet') +
        (direct ? (n ? ' and tagged in ' : '. Tagged in ')+count(direct,'lesson') : '')+'.';
      return `<div class="zwarch-k">Relationship</div><h2>${esc(t.name)}</h2>
        <p>${summary}</p>
        ${t.directions.length ? `<div class="zwarch-entry"><div class="zwarch-k">Directions chosen</div><div class="zwarch-tags">${chips(t.directions)}</div></div>` : ''}
        ${links ? `<div class="zwarch-entry"><div class="zwarch-k">Also named alongside it</div><div class="zwarch-tags">${links}</div></div>` : ''}
        ${!t.items.length ? btn('new','Create a lesson '+icon('next'),'zwarch-link') :
          !t.events.length ? btn('capture','Capture an experience '+icon('next'),'zwarch-link') : ''}
        ${n>1 && t.directions.length>1 ? '<p class="zwarch-hint">You chose different directions. What changed between these experiences?</p>' : ''}`;
    }
    const i = +node.slice(1);
    const back = btn('hub',icon('back')+esc(t.name),'zwarch-link zwarch-back');
    if (node[0]==='e') {
      const {e,rows} = t.events[i];
      const linked = t.items.map(({l},j) => (l.sources||[]).includes(e.id) ? btn('l'+j,esc(lessonTitle(l)),'zwarch-sub') : '').join('');
      return `${back}<div class="zwarch-k">Experience ${prettyDate(e) ? '· '+esc(prettyDate(e)) : ''}</div>
        <h2>${esc(eventTitle(e))}</h2>${btn('open-event','Open experience '+icon('next'),'zwarch-link')}
        ${rows.map(r => line('Before',r.before)+line('What formed',r.formed)+line('Next',r.next)+line('Direction',r.direction)).join('') || line('Account',e.body)}
        ${!rows.length ? '<p>This is a source for a lesson tagged with this relationship.</p>' : ''}
        ${linked ? '<div class="zwarch-k">Lessons from this experience</div>'+linked : ''}`;
    }
    const {l,direct} = t.items[i];
    const sources = t.events.map(({e},j) => (l.sources||[]).includes(e.id) ? btn('e'+j,esc(eventTitle(e)),'zwarch-sub') : '').join('');
    const intentions = api.db.intentions.filter(it=>it.lessonId===l.id);
    return `${back}<div class="zwarch-k zwarch-l">Lesson</div><h2>${esc(lessonTitle(l))}</h2>
      ${btn('open-lesson','Open lesson '+icon('next'),'zwarch-link')}
      ${!direct?'<p>Linked through its source. This lesson has no relationship tag.</p>':''}
      ${line('Cue',l.cue)}${line('Response',l.action)}${line('Exception',l.exception)}
      ${intentions.map(it=>line('Intention',[it.cue,it.action].filter(Boolean).join(' → '))).join('')}
      ${sources?'<div class="zwarch-k">Source experiences</div>'+sources:''}`;
  }
  function chooseExample() {
    const t=threads[active], l=t.items[test]?.l;
    example = -1;
    if (!l) return;
    const fresh = e => !(l.sources||[]).includes(e.id);
    const named = e => !!t.experiences.get(e.id)?.rows.length;
    for (const match of [e=>fresh(e)&&named(e),fresh,named,()=>true]) {
      example = events.findIndex(match);
      if (example>=0) break;
    }
  }
  function compare(t) {
    if (!t.items.length || !events.length) return '';
    const l=t.items[test].l, e=events[example], source=(l.sources||[]).includes(e.id);
    const rows = t.experiences.get(e.id)?.rows || [];
    const fields = rows.map(r=>line('Before',r.before)+line('What formed',r.formed)+line('Next',r.next)+line('Direction',r.direction)).join('');
    const prompt = source ? 'What detail would have to change for this response to stop helping?' :
      'Would this response still help here? Which detail changes your decision?';
    const options = events.map((event,i) => {
      const desc = [eventTitle(event),prettyDate(event),(l.sources||[]).includes(event.id)?'Source':t.experiences.get(event.id)?.rows.length?t.name:''].filter(Boolean);
      return `<option value="${i}"${selected(example,i)}>${esc(desc.join(' · '))}</option>`;
    }).join('');
    return `<div class="panel zwarch-compare">
      <div class="zwarch-k">Look for a counterexample</div>
      <h2>Where does this lesson stop applying?</h2>
      <div class="zwarch-pair">
        <div><label><span class="zwarch-k zwarch-l">Lesson</span>
          <select data-za-select="lesson">${t.items.map(({l:it},i) => `<option value="${i}"${selected(test,i)}>${esc(lessonTitle(it))}</option>`).join('')}</select></label>
          <p class="zwarch-quote">${esc(lessonTitle(l))}</p>
          ${line('When',l.cue)}${line('Try',l.action)}${line('Exception',l.exception)}
          ${btn('test-lesson','Open lesson '+icon('next'),'zwarch-link')}</div>
        <div><label><span class="zwarch-k">${source?'Source experience':rows.length?'Same relationship':'Other experience'}</span>
          <select aria-label="Compare with an experience" data-za-select="example">${options}</select></label>
          <p class="zwarch-quote">${esc(eventTitle(e))}</p>
          ${fields || line('Account',e.body)}
          ${btn('test-event','Open experience '+icon('next'),'zwarch-link')}</div>
      </div>
      <div class="zwarch-question">${prompt} <span>If you find an exception, add it to the lesson.</span></div>
    </div>`;
  }
  function draw() {
    const t = threads[active];
    el.innerHTML = toolbar()+`<div class="panel zwarch-stage">${network(t)}
      <aside class="zwarch-detail" aria-live="polite">${detail(t)}</aside>
      </div><div class="zwarch-comparison">${compare(t)}</div>`;
  }
  function selectThread(i) {
    active=i; test=0; node='hub'; chooseExample(); draw();
    el.querySelector('[data-za-select="thread"]').focus({preventScroll:true});
    const bar=el.querySelector('.zwarch-tools');
    if (bar.getBoundingClientRect().top<0) bar.scrollIntoView({block:'nearest'});
  }
  el.addEventListener('change', ev => {
    const k=ev.target.dataset.zaSelect;
    if (!k) return;
    const i=+ev.target.value;
    if (k==='thread') return selectThread(i);
    if (k==='lesson') {test=i; chooseExample();}
    if (k==='example') example=i;
    el.querySelector('.zwarch-comparison').innerHTML=compare(threads[active]);
    el.querySelector('[data-za-select="'+k+'"]').focus({preventScroll:true});
  });
  el.addEventListener('click', ev => {
    const command=ev.target.closest('[data-za]')?.dataset.za;
    if (!command) return;
    const t=threads[active], i=+node.slice(1);
    if (command==='capture') return api.capture();
    if (command==='latest') return events.length ? api.openExperience(events[0].id) : api.openLesson(lessons[0].id);
    if (command==='new') return api.newLesson();
    if (command==='open-event') return api.openExperience(t.events[i].e.id);
    if (command==='open-lesson') return api.openLesson(t.items[i].l.id);
    if (command==='test-lesson') return api.openLesson(t.items[test].l.id);
    if (command==='test-event') return api.openExperience(events[example].id);
    if (command.startsWith('rel')) return selectThread(+command.slice(3));
    if (command==='map'||command==='list') mode=command;
    else {
      node=command;
      if (node[0]==='l') { test=+node.slice(1); chooseExample(); }
      if (node[0]==='e') example=events.findIndex(e=>e.id===t.events[+node.slice(1)].e.id);
    }
    const offset=el.querySelector('.zwarch-list')?.scrollTop;
    draw();
    if (offset && mode==='list') el.querySelector('.zwarch-list').scrollTop=offset;
    const focus=[...el.querySelectorAll('[data-za="'+command+'"]')].find(e=>e.getClientRects().length);
    focus?.focus({preventScroll:true});
    const side=el.querySelector('.zwarch-detail');
    if (command!==mode && side.getBoundingClientRect().top > window.innerHeight - 155) side.scrollIntoView({block:'start'});
    else if (command===mode && el.querySelector('.zwarch-tools').getBoundingClientRect().top<0) el.querySelector('.zwarch-tools').scrollIntoView({block:'nearest'});
  });
  if (threads.length) {chooseExample(); draw();}
  else empty();
}
