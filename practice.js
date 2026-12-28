import {queue,levels,day,uid,after,types,plan,recordEvent,tagsOf,promptFor,makeLesson} from './core.js'
import {suggest,suggestAI,aiAvailability} from './guide.js'

export function practice(api){
 const {db,esc,btn,field,commit,render,dialog,toast,heading,format,chips,close,link,icon,confirmAction,go}=api
 const get=id=>db.lessons.find(l=>l.id===id)
 const exp=id=>db.experiences.find(e=>e.id===id)
 const isDue=l=>!l.archived&&l.due<=day()
 const countLabel=l=>l.archived?'Archived':isDue(l)?'Due now':'Due '+format(l.due)
 const badge=l=>`<span class="chip ${isDue(l)?'due':''}">${countLabel(l)}</span>`
 function wisdom(root){
  const due=queue(db)
  root.innerHTML=heading('Practice','Wisdom','Rehearse a lesson, try it in life, then decide whether it still holds.',btn('New lesson','newLesson','primary','plus'))+
   `<div class="stack">
   <div class="panel between"><div><h2>${due.length?due.length+' due for review':db.lessons.some(l=>!l.archived)?'Reviews complete':'Start your collection'}</h2>
   <p class="muted">${due.length?'Recall and application are tracked separately.':db.lessons.some(l=>!l.archived)?'Next review on '+format(db.lessons.filter(l=>!l.archived).map(l=>l.due).sort()[0])+'.':'Explore a practice question or add a lesson of your own.'}</p></div>
   ${btn(due.length?'Start review':db.lessons.some(l=>!l.archived)?'Practise early':'Try a starter lesson','review','','arrow')}</div>
   ${db.lessons.length?`<div class="tabs" id="filters">${['Current','Due','Applied','Needs revision','Archived'].map((s,i)=>`<button data-filter="${i}" aria-pressed="${i===0}">${s}</button>`).join('')}</div>
   <div id="lessonlist" class="stack"></div>`:`<div class="panel empty"><div class="eyebrow">From experience to judgment</div><h3>When would your lesson change?</h3>
   <p>Add a cue, a possible action and an exception. You’ll practise the choice without having to replay the original story.</p>
   ${link('Find a lesson in Worlds →','worlds')}</div>`}</div>`
  if(!db.lessons.length)return
  const show=idx=>{
   root.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.filter)===idx)))
   const list=db.lessons.filter(l=>[!l.archived,isDue(l),!l.archived&&[5,6].includes(l.level),!l.archived&&l.level===7,l.archived][idx])
   root.querySelector('#lessonlist').innerHTML=list.map(l=>`<button class="panel entry" data-cmd="lesson:${l.id}"><div>
   <div class="between">${badge(l)}<small class="muted">${l.reviews.length} reviews · ${l.events.length} check-ins</small></div>
   <strong style="margin:14px 0">${esc(l.text)}</strong>
   ${chips(l.tags)}${l.events.length?`<div class="muted" style="margin-top:9px">${l.events.some(e=>e.level>=0)?esc(levels[l.level]):'No opportunity yet'}</div>`:''}
   </div>${icon('arrow')}</button>`).join('')||'<p class="muted">No lessons in this group yet.</p>'
  }
  root.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>show(Number(b.dataset.filter)));show(0)
 }
 function newLesson(source=null,id='',seed=null){
  const old=get(id)
  const focus=source?.relations.map(r=>r.name).join(', ')||''
  const proposal=source?suggest(source.body,'compress',focus):null
  const data=old||seed||proposal||{}
  const names=old?.tags||(focus?source.relations.map(r=>r.name):data.tags||[])
  const r=dialog(old?'Revise lesson':'Create lesson',`
    ${source?`<div><small class="eyebrow">From ${esc(source.title)}</small><p class="muted small">These are editable suggestions. Keep only what fits your experience.</p></div>
    <div id="refine"></div>`:''}
    ${field('What do you want to remember?','text',data.text||data.lesson,'Put one useful distinction in your own words.',3)}
    ${field('When might it matter?','cue',data.cue,'I notice…',2)}
    ${field('What could you do?','action',data.action,'Pause, ask or try something different…',2)}
    ${field('When would this change?','exception',data.exception,'A limit or counterexample',2)}
    ${field('Relationships · Separate with commas','tags',names.join(', '),'Uncertainty, time, courage')}
    ${db.experiences.length?`<details><summary>Connect experiences</summary>${db.experiences.map(e=>`<label class="check"><input type="checkbox" value="${e.id}" name="sources" ${old?.sources.includes(e.id)||source?.id===e.id?'checked':''}>${esc(e.title)}</label>`).join('')}</details>`:''}
    <label class="check"><input type="checkbox" id="intend">Create an intention from this lesson</label>
    <div class="actions"><button id="save" class="btn primary">Save lesson</button>${btn('Cancel','close')}</div>`)
  const value=k=>r.querySelector('[name='+k+']').value.trim()
  if(source)aiAvailability().then(state=>{
   if(state==='unavailable'||!r.isConnected)return
   const box=r.querySelector('#refine')
   box.innerHTML=`<button class="link">${state==='available'?'Suggest another version using on-device AI':'Load on-device AI for another draft · large download possible'}</button>`
   box.firstChild.onclick=async()=>{
    box.textContent='Preparing an alternative…'
    try{
     const alt=await suggestAI(source.body,'compress',focus)
     if(!r.isConnected)return
     box.innerHTML=`<div class="panel stack"><p>${esc(alt.lesson)}</p><p class="muted">If ${esc(alt.cue)}, I can ${esc(alt.action)}.</p><p>${esc(alt.exception)}</p><button class="btn">Use these four suggestions</button></div>`
     box.querySelector('button').onclick=()=>{for(const k of ['text','cue','action','exception'])r.querySelector('[name='+k+']').value=alt[k==='text'?'lesson':k];box.textContent='Please review the draft before saving.'}
    }catch(e){box.textContent=e.message}
   }
  })
  r.querySelector('#save').onclick=()=>{
   const text=value('text')
   if(!text)return toast('Write a lesson first.')
   const values={text,cue:value('cue'),action:value('action'),exception:value('exception'),tags:tagsOf(value('tags')),sources:[...r.querySelectorAll('[name=sources]:checked')].map(n=>n.value)}
   const start=r.querySelector('#intend').checked
   let saved
   if(old){
    if(!commit(d=>{
     const l=d.lessons.find(o=>o.id===id)
     if(['text','cue','action','exception'].some(k=>l[k]!==values[k])){
      l.revisions.push({date:day(),text:l.text,cue:l.cue,action:l.action,exception:l.exception})
      l.stage=-1;l.due=day();l.level=0
     }
     Object.assign(l,values)
    }))return
    saved=get(id)
   }else saved=api.saveLesson(values)
   if(!saved)return
   close();render();if(start)intention(saved.id);else openLesson(saved.id)
  }
 }
 function openLesson(id){
  const l=get(id);if(!l)return
  const evidence=l.events.filter(o=>o.level>=0)
  dialog('Lesson',`<div class="between">${badge(l)}${link('Revise','edit:'+id)}</div>
   <h2>${esc(l.text)}</h2>${chips(l.tags)}
   ${[['Cue',l.cue],['Action',l.action],['Exception',l.exception]].map(([s,v])=>v?`<div><div class="tiny">${s}</div><p class="pre">${esc(v)}</p></div>`:'').join('')}
   ${!l.archived?`<div class="row">${btn('Practise','review:'+id,'primary')}${btn('Log application','log:'+id)}${btn('Set intention','intent:'+id)}</div>`:''}
   <hr><div class="grid2"><div><div class="tiny">Recall</div><p>${l.reviews.length} reviews</p></div><div><div class="tiny">Real-world use</div><p>${evidence.length?esc(levels[l.level]):'No opportunity recorded'}</p></div></div>
   ${l.sources.length?`<details><summary>Source experiences (${l.sources.length})</summary>${l.sources.map(s=>exp(s)?link(esc(exp(s).title),'event:'+s):'').join('')}</details>`:''}
   ${l.events.length?`<details><summary>Application history</summary>${[...l.events].reverse().map(t=>`<p class="muted small">${format(t.date)} · ${t.level===-1?'No opportunity yet':levels[t.level]}</p><p class="pre">${esc(t.note)}</p><br>`).join('')}</details>`:''}
   ${l.reviews.length?`<details><summary>Review history</summary>${[...l.reviews].reverse().map(t=>`<p class="muted small">${format(t.date)} · ${esc(t.kind)} · ${esc(t.grade)}</p><p class="pre">${esc(t.answer)}</p><br>`).join('')}</details>`:''}
   ${l.revisions.length?`<details><summary>Earlier versions</summary>${[...l.revisions].reverse().map(t=>`<p class="muted small">${format(t.date)}</p><p>${esc(t.text)}</p><p class="muted">${[t.cue,t.action,t.exception].filter(Boolean).map(esc).join(' · ')}</p><br>`).join('')}</details>`:''}
   <div class="between">${link(l.archived?'Restore to practice':'Archive lesson','archive:'+id)}${link('Delete lesson','remove:'+id)}</div>`)
 }
 function archive(id){
  if(commit(d=>{const l=d.lessons.find(o=>o.id===id);l.archived=!l.archived})){close();render();toast(get(id).archived?'Lesson archived.':'Lesson restored.')}
 }
 function remove(id){
  confirmAction('Delete this lesson?','Its revisions, reviews and check-ins will also be deleted. Experiences and intentions will remain.','Delete lesson',()=>{
   if(commit(d=>{d.lessons=d.lessons.filter(l=>l.id!==id);d.intentions.forEach(t=>{if(t.lessonId===id)t.lessonId=''})})){close();render();toast('Lesson deleted.')}
  },()=>openLesson(id))
 }
 function log(id,source='',planId='',result=''){
  const l=get(id);if(!l)return
  let level=null
  const r=dialog('Log application',`<h3>${esc(l.text)}</h3><p class="muted">What happened at the point of choice? Choose the closest description. These are observations, not a test score.</p>
   <div class="stack" style="gap:6px">${[...levels,'No opportunity yet'].map((s,i)=>`<button class="option" data-level="${i===8?-1:i}" aria-pressed="false"><b>${i===8?'–':i}</b>${s}</button>`).join('')}</div>
   ${field('What changed, or what got in the way?','note',result,'Optional',3)}
   ${source?`<p class="muted small">A recorded opportunity links this lesson to ${esc(exp(source)?.title)}.</p>`:''}
   <button id="save" class="btn primary">Save check-in</button>`)
  r.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>{
   level=Number(b.dataset.level)
   r.querySelectorAll('[data-level]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
   r.querySelector('#save').textContent=level===7?'Save and revise lesson':level===-1&&planId?'Keep intention open':'Save check-in'
  })
  r.querySelector('#save').onclick=()=>{
   if(level===null)return toast('Choose the closest description.')
   const note=r.querySelector('[name=note]').value.trim()
   if(commit(d=>{
    const item=d.lessons.find(o=>o.id===id)
    recordEvent(item,level,note,level===-1?'':source)
    if(level!==-1&&source&&!item.sources.includes(source))item.sources.push(source)
    if(planId){
     const t=d.intentions.find(o=>o.id===planId)
     if(level===-1)t.check=after(3)
     else {t.done=true;t.result=note}
    }
   })){
    close();render()
    if(level===7)newLesson(null,id)
    else toast(level===-1?'No penalty. Your previous integration level is unchanged.':'Application recorded.')
   }
  }
 }
 function review(id){
  if(document.querySelector('dialog').open)close()
  const active=db.lessons.filter(l=>!l.archived).sort((a,b)=>a.due.localeCompare(b.due))
  const starter=!active.length
  const sample=makeLesson({text:'I can value part of an experience without letting it decide the meaning of the whole.',cue:'One awkward conversation dominates my memory of a day I otherwise enjoyed.',action:'Name two parts of the day and judge each against its own purpose.',exception:'A single serious event may deserve priority.',tags:['Attention','Purpose']})
  const batch=id?[get(id)]:starter?[sample]:queue(db).length?queue(db):active
  let pos=0,seen=0
  function show(){
   if(pos>=batch.length){
    const r=dialog('Practice complete',`<h2>${seen} ${seen===1?'lesson':'lessons'} reviewed</h2><p class="muted">If a real opportunity comes up, use Log application to record what changed. You can let the rest go for now.</p><div class="row">${btn('View wisdom','wisdom','primary')}${btn('Pause','pause')}${btn('Done','close')}</div>`)
    return
   }
   const l=batch[pos]
   let type=starter?2:l.reviews.length%types.length,answer=''
   function question(){
    const card=promptFor(l,type)
    const r=dialog(starter?'Starter practice':`Review ${pos+1} of ${batch.length}`,`
     <div class="between"><div class="eyebrow">${starter?'Fictional example':isDue(l)?'Due now':'Early practice'}</div>
     <select aria-label="Question type" id="kind" style="width:auto;max-width:100%;font-size:14px">${types.map((t,i)=>`<option value="${i}" ${type===i?'selected':''}>${t}</option>`).join('')}</select></div>
     <div class="panel stack"><h3>${esc(card.cue)}</h3><p>${esc(card.question)}</p></div>
     ${field('Your response · Optional','answer',answer,'Think it through or write your response…',3)}
     <div class="row"><button class="btn primary" id="reveal">Reveal lesson</button>${starter?'':'<button class="btn" id="skip">Skip</button>'}</div>`)
    r.querySelector('#kind').onchange=evt=>{type=Number(evt.target.value);answer=r.querySelector('textarea').value;question()}
    if(!starter)r.querySelector('#skip').onclick=()=>{pos++;show()}
    r.querySelector('#reveal').onclick=()=>{answer=r.querySelector('textarea').value.trim();reveal(card)}
   }
   function reveal(card){
    const r=dialog('Compare your response',`
     <div class="tiny">${esc(card.kind)}</div><p>${esc(card.question)}</p>
     ${answer?`<div class="panel"><small class="muted">Your response</small><p class="pre">${esc(answer)}</p></div>`:''}
     <h2>${esc(l.text)}</h2>
     ${l.action?`<div><div class="eyebrow">A possible action</div>${esc(l.action)}</div>`:''}
     ${l.exception?`<div><div class="eyebrow">When it changes</div>${esc(l.exception)}</div>`:''}
     ${starter?`<div class="row"><button class="btn primary" id="keep">Make this lesson mine</button>${btn('Explore Worlds','worlds')}${btn('Done','close')}</div>`:`
     <hr><p>How readily did the lesson come to mind?</p>
     <div class="grades">${['Again','Hard','Good','Easy'].map(g=>`<button class="btn" data-grade="${g}">${g}<small>${format(plan(l,g.toLowerCase()).due).split(' ').slice(0,2).join(' ')}</small></button>`).join('')}</div>
     <p class="small muted">Your rating schedules recall. Record actual use separately in Wisdom.${isDue(l)?'':' Early success keeps the scheduled date.'}</p>
     ${link('This lesson needs revision','edit:'+l.id)}`}`)
    if(starter){r.querySelector('#keep').onclick=()=>newLesson(null,'',sample);return}
    r.querySelectorAll('[data-grade]').forEach(b=>b.onclick=()=>{
     const grade=b.dataset.grade
     if(commit(d=>{
      const item=d.lessons.find(o=>o.id===l.id)
      Object.assign(item,plan(item,grade.toLowerCase()))
      item.reviews.push({grade,kind:card.kind,answer,date:day()})
     })){pos++;seen++;render();show()}
    })
   }
   question()
  }
  show()
 }
 function generate(root){
  const sorted=[...db.intentions].sort((a,b)=>Number(a.done)-Number(b.done)||(a.check||'z').localeCompare(b.check||'z'))
  root.innerHTML=heading('1 · Direction','Generate','Choose an experience to create or a cue to notice.',btn('Set intention','intention','primary','plus'))+
   `<div class="stack">${sorted.map(t=>`<button class="panel entry" data-cmd="plan:${t.id}"><div>
    <span class="chip ${!t.done&&t.check&&t.check<=day()?'due':''}">${t.done?'Completed':t.check?'Check in · '+format(t.check):'Next opportunity'}</span>
    <strong style="margin-top:12px">If ${esc(t.cue)}, I can ${esc(t.action)}.</strong>
    ${t.result?`<span class="muted">${esc(t.result)}</span>`:''}</div>${icon('arrow')}</button>`).join('')||
    `<div class="empty panel"><div class="eyebrow">Example</div><h2>If I notice I’m rushing to a conclusion, I can name a second explanation.</h2><p>What would give you a chance to practise that choice?</p><div class="row">${btn('Use this example','sampleIntent')}${link('Choose a lesson →','wisdom')}</div></div>`}</div>`
 }
 function intention(lessonId='',edit=null,action=''){
  const l=get(lessonId)
  const r=dialog(edit?'Edit intention':'Set an intention',`
   <label class="field">Related lesson · Optional<select id="related"><option value="">Independent intention</option>${db.lessons.filter(o=>!o.archived||o.id===lessonId).map(o=>`<option value="${o.id}" ${lessonId===o.id?'selected':''}>${esc(o.text.slice(0,80))}</option>`).join('')}</select></label>
   ${field('If…','cue',edit?.cue||l?.cue,'I notice a familiar situation',2)}
   ${field('I can…','action',edit?.action||action||l?.action,'Choose one specific action',2)}
   ${field('Check-in date · Optional','check',edit?edit.check:after(3),'',0,'type="date"')}
   <p class="muted small">Zero World will show the check-in when you next open it on or after this date. Leave it blank to wait for an opportunity.</p>
   <button id="save" class="btn primary">Save intention</button>`)
  const input=k=>r.querySelector('[name='+k+']')
  const select=r.querySelector('#related')
  select.onchange=()=>{
   const chosen=get(select.value)
   if(chosen){
    if(!input('cue').value||input('cue').value===get(lessonId)?.cue)input('cue').value=chosen.cue
    if(!input('action').value||input('action').value===get(lessonId)?.action)input('action').value=chosen.action
   }
   lessonId=select.value
  }
  r.querySelector('#save').onclick=()=>{
   const cue=input('cue').value.trim(),act=input('action').value.trim().replace(/[.]$/,'')
   if(!cue||!act)return toast('Add both a cue and an action.')
   const t={id:edit?.id||uid(),date:edit?.date||day(),cue,action:act,lessonId:select.value,check:input('check').value,done:false,result:''}
   if(commit(d=>d.intentions=[t,...d.intentions.filter(o=>o.id!==t.id)])){close();go('generate');toast('Intention saved.')}
  }
 }
 function openPlan(id){
  const t=db.intentions.find(o=>o.id===id)
  if(!t)return
  const l=get(t.lessonId)
  const r=dialog(t.done?'Completed intention':'Check in',`
   <h3>If ${esc(t.cue)}, I can ${esc(t.action)}.</h3>
   ${l?link('Linked lesson · '+esc(l.text),'lesson:'+l.id):''}
   ${t.done?`<p class="pre">${esc(t.result||'Completed without a note.')}</p>
   <button class="btn primary" id="repeat">Try again</button>`:`
    ${field('What happened?','result',t.result,'What did you notice, choose or learn?',3)}
    <div class="row"><button class="btn primary" id="record">${l?'Log application':'Complete intention'}</button><button class="btn" id="later">No opportunity yet</button></div>
    <button class="link" id="edit">Edit intention</button>`}
   <button class="link danger" id="delete">Delete intention</button>`)
  if(t.done)r.querySelector('#repeat').onclick=()=>intention(t.lessonId,{cue:t.cue,action:t.action,check:after(3)})
  else{
   r.querySelector('#edit').onclick=()=>intention(t.lessonId,t)
   r.querySelector('#record').onclick=()=>{
    const result=r.querySelector('textarea').value.trim()
    if(l)return log(l.id,'',id,result)
    if(commit(d=>Object.assign(d.intentions.find(o=>o.id===id),{done:true,result}))){close();render();toast('Intention completed.')}
   }
   r.querySelector('#later').onclick=()=>{
    if(commit(d=>{
     d.intentions.find(o=>o.id===id).check=after(3)
     if(l)recordEvent(d.lessons.find(o=>o.id===l.id),-1,'')
    })){close();render();toast('Check-in moved three days ahead.')}
   }
  }
  r.querySelector('#delete').onclick=()=>confirmAction('Delete intention?','Any linked lesson and its previous check-ins will remain.','Delete',()=>{
   if(commit(d=>d.intentions=d.intentions.filter(o=>o.id!==id))){close();render()}
  },()=>openPlan(id))
 }
 return {wisdom,openLesson,newLesson,log,generate,intention,commands:{newLesson:()=>newLesson(),edit:id=>newLesson(null,id),lesson:openLesson,review,log,archive,remove,plan:openPlan,intention:()=>intention(),intent:id=>intention(id),sampleIntent:()=>intention('',{cue:'I notice I’m rushing to a conclusion',action:'name a second explanation',check:after(3)})}}
}
