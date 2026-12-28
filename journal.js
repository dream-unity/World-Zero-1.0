import {labels,day,uid,directions} from './core.js'
import {suggest,suggestAI,aiAvailability} from './guide.js'

const hint={observed:'What could a witness have seen or heard?',felt:'What did you feel in your body or emotions?',inferred:'What meaning did you give it?',imagined:'What else did you picture?',wanted:'What did you hope would happen?',unknown:'What can you leave unresolved?'}
const relation=(name='')=>({name,before:'',formed:'',direction:'Explore',next:''})
export function journal(api){
 const {db,esc,format,toast,dialog,close,btn,field,heading,icon,link,commit,render,confirmAction,chips}=api
 const find=id=>db.experiences.find(e=>e.id===id)
 const eventRow=e=>`<button class="panel entry" data-cmd="event:${e.id}"><div><small class="tiny">${format(e.date)}</small><strong>${esc(e.title)}</strong><div class="muted cut">${esc(e.body)}</div>${e.relations.length?`<div style="margin-top:12px">${chips(e.relations.map(r=>r.name))}</div>`:''}</div>${icon('arrow')}</button>`
 function experiences(root){
  root.innerHTML=heading('Journal','Experiences','Trace what brought you here and what the moment left with you.',btn(db.draft?'Resume draft':'Capture experience','capture','primary','plus'))+
  '<div class="stack" id="entries"></div>'
  const list=root.querySelector('#entries')
  if(db.draft)list.innerHTML+=`<button class="panel entry" data-cmd="capture"><div><small class="eyebrow">In progress</small><strong>${esc(db.draft.title||db.draft.body.slice(0,80)||'Continue writing')}</strong></div>${icon('pen')}</button>`
  if(!db.experiences.length&&!db.draft)list.innerHTML+=`<div class="panel empty">${icon('experiences')}<h2>Start with one moment</h2><p>Write what happened, even if the lesson is still unclear. A sentence is enough.</p><div class="row">${btn('Write an entry','capture')}${link('Try a fictional example','example')}</div></div>`
  list.innerHTML+=db.experiences.map(eventRow).join('')
  if(db.resets.length)list.innerHTML+=`<h2>Pause reflections</h2>`+db.resets.map(e=>`<button class="entry panel" data-cmd="reset:${e.id}"><div><div class="tiny">${format(e.date)}</div><strong>${esc((e.keep||e.release).slice(0,100))}</strong></div>${icon('arrow')}</button>`).join('')
 }
 function reset(id){
  const e=db.resets.find(t=>t.id===id)
  if(!e)return
  dialog('A pause · '+format(e.date),`<div class="eyebrow">Keep</div><p class="pre">${esc(e.keep||'—')}</p><div class="eyebrow">Release</div><p class="pre">${esc(e.release||'—')}</p><div class="actions">${btn('Done','close','primary')}${btn('Delete','removeReset:'+id,'danger')}</div>`)
 }
 function removeReset(id){
  confirmAction('Remove this reflection?','It will be removed from this browser.','Remove',()=>{
   if(commit(d=>d.resets=d.resets.filter(t=>t.id!==id))){close();render()}
  },()=>reset(id))
 }
 function capture(prompt='',id='',example=false){
  if(db.draft&&id&&db.draft.id!==id){
   dialog('Another entry is in progress',`<p>Finish or discard the current draft before editing a different entry.</p>${btn('Resume draft','capture','primary')}`)
   return
  }
  const existing=db.draft||find(id)
  const e=existing?structuredClone(existing):{id:uid(),date:day(),title:'',body:'',release:'',relations:[],...Object.fromEntries(Object.keys(labels).map(k=>[k,'']))}
  if(example&&!existing){
   e.title='A change of plans · Example'
   e.body='I arrived early for lunch. My friend cancelled. I felt disappointed. I assumed the afternoon was wasted. I wanted a good conversation. I still enjoyed trying a new dish.'
  }
  let step=0,mode='investigate',saveTimer,model=null,stopVoice=()=>{},warned=false
  const r=dialog(find(e.id)?'Edit experience':'Capture experience','')
  const saveDraft=()=>{
   clearTimeout(saveTimer)
   if(!e.title&&!e.body&&!db.draft&&!e.relations.length)return
   if(!e.date){warned=true;const node=r.querySelector('.saved');if(node)node.textContent='Choose a date to save';return false}
   const ok=commit(d=>d.draft=structuredClone(e))
   const node=r.querySelector('.saved')
   if(node)node.textContent=ok?'Draft saved':'Draft not saved'
   if(!ok)warned=true
   return ok
  }
  function finish(){
   stopVoice();clearTimeout(saveTimer)
   if(!e.body.trim()){step=0;draw();toast('Add a few words about the experience.');return}
   if(!e.date){step=0;draw();toast('Choose a date.');return}
   if(e.relations.some(rel=>!rel.name.trim()&&(rel.before||rel.formed||rel.next))){step=2;draw();toast('Name the relationship before saving.');return}
   const saved={...e,title:e.title.trim()||e.body.trim().split(/[.!?\\n]/)[0].slice(0,70)||'A moment',relations:e.relations.filter(rel=>rel.name.trim()).map(rel=>({...rel,name:rel.name.trim()}))}
   if(commit(d=>{d.draft=null;d.experiences=[saved,...d.experiences.filter(o=>o.id!==e.id)]})){
    clearTimeout(saveTimer);window.removeEventListener('pagehide',saveDraft);api.onClose(null);close();render();openExperience(e.id,true)
   }
  }
  function discard(){
   if(commit(d=>d.draft=null)){clearTimeout(saveTimer);window.removeEventListener('pagehide',saveDraft);api.onClose(null);close();render();toast('Draft discarded.')}
  }
  function leave(){stopVoice();clearTimeout(saveTimer);window.removeEventListener('pagehide',saveDraft);if(r.dataset.changed==='1'){saveDraft();render()}}
  api.onClose(leave)
  window.addEventListener('pagehide',saveDraft)
  const dirty=()=>{
   r.dataset.changed='1';clearTimeout(saveTimer)
   const node=r.querySelector('.saved')
   if(node)node.textContent='Saving…'
   saveTimer=setTimeout(saveDraft,350)
  }
  r.oninput=({target:t})=>{
   if(!t.name)return
   if(t.dataset.i!==undefined)e.relations[Number(t.dataset.i)][t.name]=t.value
   else if(Object.hasOwn(e,t.name))e[t.name]=t.value
   if(t.name==='body')model=null
   dirty()
  }
  function draw(){
   stopVoice()
   const draft=suggest(e.body,mode,e.relations[0]?.name||'')
   const content=model||draft
   r.innerHTML=`<div class="between"><div class="eyebrow">${['01 · Listen','02 · Differentiate','03 · Relationships'][step]}</div><span class="saved">${warned?'Check storage':db.draft?'Draft saved':''}</span></div>`+
   [()=>`${prompt&&!existing?`<h3>${esc(prompt)}</h3>`:''}
    ${field('What happened?','body',e.body,'Write freely. You can make sense of it later.',6)}
    <div id="voice" class="row"></div>
    <div class="grid2">${field('Title · Optional','title',e.title,'Use the first sentence')}${field('Date','date',e.date,'',0,'type="date"')}</div>
    <p class="small muted">Drafts save in this browser. Continue to explore the experience or save your account as it is.</p>`,
    ()=>`<div class="tabs">${['investigate','develop','challenge','compress'].map(m=>`<button data-mode="${m}" aria-pressed="${mode===m}">${m[0].toUpperCase()+m.slice(1)}</button>`).join('')}</div>
     <div class="panel stack"><small class="eyebrow">${model?'On-device AI':'Local guide'}</small><h3>${esc(content.question)}</h3><p class="muted">${esc(content.detail)}</p>
     ${mode==='compress'?`<p>${esc(content.lesson)}</p>`:''}
     <div id="model"></div></div>
     <details><summary>Read your original account</summary><p class="pre">${esc(e.body)}</p></details>
     <p class="muted small">Separate what you know from what you made of it. All six fields are optional. Suggested excerpts can be wrong.</p>
     <button class="btn" id="extract">Suggest excerpts for blank fields</button>
     <div class="grid2">${Object.keys(labels).map(k=>field(labels[k],k,e[k],hint[k],3)).join('')}</div>`,
    ()=>`<h3>What shaped this experience?</h3><p class="muted">Name each relationship you want to explore. Reuse a name to connect experiences on your map.</p>
     <div class="tabs">${[...new Set([...draft.tags,...db.experiences.flatMap(o=>o.relations.map(q=>q.name)),...db.lessons.flatMap(l=>l.tags),'Time','Purpose','People','Food','Attention','Uncertainty'])].filter(n=>!e.relations.some(o=>o.name.toLowerCase()===n.toLowerCase())).slice(0,10).map(t=>`<button data-tag="${esc(t)}">+ ${esc(t)}</button>`).join('')}</div>
     ${e.relations.map((o,i)=>{
      const f=(label,k,placeholder,n)=>field(label,k,o[k],placeholder,n,'data-i="'+i+'"')
      return `<div class="panel stack" id="relation-${i}"><div class="between"><div class="eyebrow">Relationship ${i+1}</div><button class="link danger" data-remove="${i}">Remove</button></div>
      ${f('Relationship with','name','e.g. Uncertainty',0)}
      ${f('Before','before','What led you into this experience?',2)}
      ${f('After','formed','What changed in you?',2)}
      <label class="field">Direction<select name="direction" data-i="${i}">${directions.map(k=>`<option ${k===o.direction?'selected':''}>${k}</option>`).join('')}</select></label>
      ${f('Next','next','How do you want to relate to this in future?',2)}</div>`
     }).join('')}<button class="btn" data-tag="">+ Another relationship</button>
     ${field('Return to 0 · What can you release?','release',e.release,'What no longer needs your attention?',2)}`][step]()+`
     <div class="actions">${step?'<button class="btn" id="back">Back</button>':''}
     ${step<2?`<button class="btn primary" id="next">${step===0?'Reflect':'Map relationships'} ${icon('arrow')}</button>`:''}
     <button class="btn ${step===2?'primary':''}" id="save">${step===2?'Save experience':'Save now'}</button></div>
     <details><summary>Discard draft</summary><button id="discard" class="btn danger">Confirm discard</button></details>`
   const q=s=>r.querySelector(s)
   q('#save').onclick=finish;q('#discard').onclick=discard
   if(q('#back'))q('#back').onclick=()=>{step--;draw()}
   if(q('#next'))q('#next').onclick=()=>{
    stopVoice()
    if(!e.body.trim())return toast('Write a few words first.')
    if(!e.date)return toast('Choose a date.')
    saveDraft();step++;draw()
   }
   if(step===0)stopVoice=voice(q('#voice'),q('[name=body]'))
   if(step===1){
    q('#extract').onclick=()=>{
     let count=0
     for(const [k,v] of Object.entries(draft.fields))if(v&&!e[k].trim()){e[k]=v;q('[name='+k+']').value=v;count++}
     if(count)dirty()
     toast(count?'Review the suggested excerpts before saving.':'No new excerpts found. Add your own distinctions.')
    }
    r.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;model=null;draw()})
    const ai=q('#model')
    aiAvailability().then(av=>{
     if(!ai.isConnected||av==='unavailable')return
     ai.innerHTML='<button class="link">'+(model?'Use local guide':av==='available'?'Ask on-device AI':'Load on-device AI · may download a large model')+'</button>'
     ai.firstChild.onclick=async()=>{
      if(model){model=null;draw();return}
      ai.textContent='Preparing on-device reflection…'
      try{
       const value=await suggestAI(e.body,mode,e.relations[0]?.name||'')
       if(ai.isConnected){model=value;draw()}
      }catch(error){if(ai.isConnected)ai.textContent=error.message}
     }
    })
   }
   r.querySelectorAll('[data-tag]').forEach(b=>b.onclick=()=>{
    e.relations.push(relation(b.dataset.tag));draw();dirty()
    q('#relation-'+(e.relations.length-1)).scrollIntoView({block:'start'})
    r.closest('dialog').scrollTop-=85
   })
   r.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{e.relations.splice(Number(b.dataset.remove),1);draw();dirty()})
   r.closest('dialog').scrollTop=0
  }
  draw()
  if(example&&!existing)dirty()
 }
 function openExperience(id,justSaved=false){
  const e=find(id);if(!e)return
  const own=db.lessons.filter(l=>l.sources.includes(id))
  const related=db.lessons.filter(l=>!l.archived&&!own.includes(l)&&e.relations.some(o=>l.tags.some(t=>t.toLowerCase()===o.name.toLowerCase())))
  const r=dialog(e.title,`<div class="between"><div class="eyebrow">${justSaved?'Saved · ':''}${format(e.date)}</div>${link('Edit','editEvent:'+id)}</div>
    <p class="pre">${esc(e.body)}</p>
    ${Object.keys(labels).map(k=>e[k]?`<div><div class="tiny">${labels[k]}</div><p class="pre">${esc(e[k])}</p></div>`:'').join('')}
    ${e.relations.map(o=>`<div class="panel stack"><div class="between"><h3>${esc(o.name)}</h3><span class="chip">${esc(o.direction)}</span></div>
     ${['before','formed','next'].map((k,i)=>o[k]?`<div><small class="muted">${['Before','After','Next'][i]}</small><p class="pre">${esc(o[k])}</p></div>`:'').join('')}</div>`).join('')}
    ${e.release?`<div><div class="eyebrow">Release</div><p class="pre">${esc(e.release)}</p></div>`:''}
    <hr><h3>What will you take forward?</h3>
    <div class="row">${btn('Create lesson','from:'+id,'primary','spark')}${btn('Set intention','aim:'+id)}${btn('Done','close')}</div>
    ${own.length?'<div class="tiny">Connected lessons</div>'+own.map(l=>`<button class="option" data-cmd="lesson:${l.id}">${esc(l.text)}</button>`).join(''):''}
    ${related.length?'<div class="tiny">Shared relationships · Check in</div>'+related.map(l=>`<button class="option" data-log="${l.id}">${esc(l.text)}</button>`).join(''):''}
    <details><summary>Did a past lesson apply?</summary><div class="stack">${db.lessons.filter(l=>!l.archived).map(l=>`<button class="option" data-log="${l.id}">${esc(l.text)}</button>`).join('')||'<p>Create a lesson first.</p>'}</div></details>
    ${link('Delete experience','deleteEvent:'+id)}`)
  r.querySelectorAll('[data-log]').forEach(b=>b.onclick=()=>api.log(b.dataset.log,id))
 }
 function deleteEvent(id){
  confirmAction('Delete this experience?','This removes the account and its links. Lessons, intentions and check-in notes stay in your journal.','Delete experience',()=>{
   if(commit(d=>{
    d.experiences=d.experiences.filter(e=>e.id!==id)
    if(d.draft?.id===id)d.draft=null
    d.lessons.forEach(l=>{l.sources=l.sources.filter(s=>s!==id);l.events.forEach(e=>{if(e.source===id)e.source=''})})
   })){close();render();toast('Experience deleted.')}
  },()=>openExperience(id))
 }
 return {capture,openExperience,experiences,eventRow,commands:{capture:()=>capture(),example:()=>capture('','',true),event:openExperience,editEvent:id=>capture('',id),deleteEvent,reset,removeReset,from:id=>api.newLesson(find(id)),aim:id=>api.intention('',null,find(id)?.relations[0]?.next||'')}}
}
function voice(box,area){
 const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!Recognition){box.innerHTML='<p class="small muted">For voice input, use the microphone on your keyboard.</p>';return ()=>{}}
 box.innerHTML='<button class="btn">Dictate</button><small class="muted">Your browser may process speech online.</small>'
 const b=box.firstChild
 let rec=null,partial='',manuallyStopped=false
 const write=text=>{if(text.trim()){area.value=(area.value+' '+text.trim()).trimStart();area.dispatchEvent(new Event('input',{bubbles:true}))}}
 function stop(){
  manuallyStopped=true
  if(rec){rec.onresult=rec.onend=rec.onerror=null;rec.abort();rec=null;box.lastChild.textContent='Your browser may process speech online.'}
  write(partial);partial='';b.textContent='Dictate';area.readOnly=false
 }
 b.onclick=()=>{
  if(rec)return stop()
  manuallyStopped=false
  rec=new Recognition();rec.lang='en-AU';rec.continuous=true;rec.interimResults=true
  rec.onresult=event=>{
   partial=''
   for(let k=event.resultIndex;k<event.results.length;k++){
    const item=event.results[k]
    if(item.isFinal)write(item[0].transcript)
    else partial+=item[0].transcript
   }
   box.lastChild.textContent=partial||'Listening…'
  }
  rec.onerror=()=>{stop();box.lastChild.textContent='Dictation stopped. You can keep typing or use your keyboard mic.'}
  rec.onend=()=>{if(!manuallyStopped)stop()}
  try{rec.start();area.readOnly=true;b.textContent='Stop listening';box.lastChild.textContent='Listening…'}
  catch{stop();box.lastChild.textContent='Dictation unavailable. Use your keyboard mic.'}
 }
 return stop
}
