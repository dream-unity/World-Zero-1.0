import {exchange} from './exchange.js'
import {returns} from './return.js'
import {examples} from './examples.js'
import {phases,titleFor} from './evolution.js'
import {day,queue,makeLesson,assertDB,fresh} from './core.js'
import {icon} from './icons.js'
import {paintLake} from './landscape.js'
import {renderWorlds,resetWorlds} from './worlds.js'
import {renderArchitecture} from './architecture.js'
import {journal} from './journal.js'
import {practice} from './practice.js'
import {settings} from './settings.js'

const $=s=>document.querySelector(s)
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const key='zw.life.1',db=fresh(),modal=$('#modal'),main=$('#content'),message=$('#toast')
let raw=null, ephemeral=false, locked=false
const status=text=>{$('#status').hidden=!text;$('#status').textContent=text}
try{
 raw=localStorage.getItem(key)
 if(raw!==null) Object.assign(db,assertDB(JSON.parse(raw)))
 else {localStorage.setItem(key+'.test','1');localStorage.removeItem(key+'.test')}
}catch(e){
 if(raw!==null){locked=true;status('Your saved journal could not be read. Writing is paused to protect the original. Use Settings to export the original data.')}
 else{ephemeral=true;status('Storage is blocked. Your entries will be lost when this page closes. Export your work in Settings.')}
}
let timer
function toast(s){
 clearTimeout(timer)
 ;(modal.open?modal:document.body).append(message)
 message.textContent=s;message.hidden=false
 timer=setTimeout(()=>message.hidden=true,3600)
}
function replace(next){
 if(locked){toast('Writing is paused. Export your data and reload.');return false}
 try{
  if(!ephemeral&&localStorage.getItem(key)!==raw){
   status('Your journal changed in another tab. Reload before making further changes.');toast('Another tab saved changes. Copy your unsaved text and reload.');return false
  }
  next.revision=db.revision+1
  const data=JSON.stringify(assertDB(next))
  if(!ephemeral)localStorage.setItem(key,data)
  raw=data;Object.assign(db,next);return true
 }catch(e){console.warn(e.name);toast('Could not save. Check the date and available browser storage. Your previous data is intact.');return false}
}
function commit(change){const next=structuredClone(db);change(next);return replace(next)}
window.addEventListener('storage',e=>{
 if((e.key===key||e.key===null)&&localStorage.getItem(key)!==raw)
  status('Another tab changed this journal. Reload before saving to see those changes.')
})
const primary={return:'Return',converse:'Converse',distil:'Distil',wisdom:'Flashcards',more:'More'}
const tools={experiences:'Experiences',worlds:'Worlds',architecture:'Architecture',generate:'Generate'}
const nav={...primary,...tools}
const brand=`<a class="brand" href="#return"><img src="./mark.svg" alt="">Zero World<sup>1.0</sup></a>`
const btn=(label,cmd,cls='',i='')=>`<button type="button" class="btn ${cls}" data-cmd="${cmd}">${i?icon(i):''}${label}</button>`
const sq=(i,cmd,label)=>`<button type="button" class="square" data-cmd="${cmd}" aria-label="${label}" title="${label}">${icon(i)}</button>`
const link=(label,cmd)=>`<button class="link" type="button" data-cmd="${cmd}">${label}</button>`
const field=(label,name,value='',placeholder='',rows=0,props='')=>`<label class="field">${label}${rows?`<textarea rows="${rows}" name="${name}" placeholder="${esc(placeholder)}" ${props}>${esc(value)}</textarea>`:`<input name="${name}" value="${esc(value)}" placeholder="${esc(placeholder)}" ${props}>`}</label>`
const format=(date,full=false)=>new Date(date+'T12:00:00').toLocaleDateString('en-AU',full?{weekday:'long',day:'numeric',month:'long',year:'numeric'}:{day:'numeric',month:'short',year:'numeric'})
const heading=(label,title,subtitle,actions='')=>`<div class="between page-head"><div><div class="eyebrow">${label}</div><h1>${title}</h1><p>${subtitle}</p></div><div class="row">${actions}</div></div>`
const chips=tags=>`<div class="row">${tags.filter(Boolean).map(t=>`<span class="chip">${esc(t)}</span>`).join('')}</div>`
let cleanup=null
function cleanupModal(){
 if(cleanup){const f=cleanup;cleanup=null;f()}
 message.hidden=true;document.body.append(message)
}
function close(){cleanupModal();modal.close();modal.replaceChildren()}
modal.addEventListener('cancel',e=>{e.preventDefault();close()})
function dialog(title,html){
 cleanupModal()
 modal.innerHTML=`<div class="modalhead"><h2 id="modal-title">${esc(title)}</h2>${sq('close','close','Close')}</div><div class="stack" id="dialog-body">${html}</div>`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0;modal.querySelector('[data-cmd=close]').focus({preventScroll:true})
 return $('#dialog-body')
}
function confirmAction(title,detail,label,fn,cancel=close){
 const r=dialog(title,`<p>${esc(detail)}</p><div class="actions"><button class="btn danger" id="confirm">${esc(label)}</button><button class="btn" id="cancel">Cancel</button></div>`)
 r.querySelector('#confirm').onclick=fn;r.querySelector('#cancel').onclick=cancel
}
function saveLesson(data){if(!data.text?.trim())return false;const l=makeLesson(data);if(!commit(d=>d.lessons.unshift(l)))return false;chrome();return l}
const page=()=>Object.keys(nav).includes(location.hash.slice(1))?location.hash.slice(1):'return'
function go(route){if(modal.open)close();if(location.hash==='#'+route)render();else location.hash=route}
const api={db,format,icon,esc,btn,sq,field,link,heading,dialog,commit,toast,replace:next=>{if(!replace(next))return false;resetWorlds();x.reset();return true},saveLesson,go,render,close,confirmAction,chips,
 onClose(fn){cleanup=fn},get original(){return locked?raw:null}}
const j=journal(api),p=practice(api),x=exchange(api),study=returns(api)
Object.assign(api,j,p,x,study)
function chrome(){
 const count=queue(db).length
 const items=mobile=>Object.keys(primary).map(k=>`<a class="nav-item" href="#${k}" ${(page()===k||k==='more'&&Object.hasOwn(tools,page()))?'aria-current="page"':''}>${icon(k)}${mobile&&k==='wisdom'?'Cards':nav[k]}${!mobile&&k==='wisdom'&&count?`<span class="count">${count}</span>`:''}</a>`).join('')
 $('#sidebar').innerHTML=`${brand}<nav aria-label="Sections">${items(false)}</nav><footer><button class="nav-item" data-cmd="help">${icon('guide')}How it works</button><button class="nav-item" data-cmd="settings">${icon('settings')}Settings</button><div class="local">${icon('lock')}${ephemeral?'Session only':'Stored on this device'}</div></footer>`
 $('#dock').innerHTML=items(true)
 $('#head').innerHTML=`${brand}<div class="date">${icon('calendar')}${format(day(),true)}</div><div class="row">${sq('search','search','Search everything')}${sq('guide','help','How it works').replace('square','square mobile')}${sq('settings','settings','Settings and backups').replace('square','square mobile')}${page()!=='distil'&&page()!=='return'?btn('Import lessons','distil','desktop','upload'):''}</div>`
}
let lastDay=day(),lake=null,dispose
function more(){
 main.innerHTML=heading('Other practices','More','A place for longer reflections, experiments and intentions.')+`<div class="grid2">
 ${Object.entries(tools).map(([key,title],i)=>`<button class="panel entry" data-cmd="${key}">${icon(key)}<div><strong>${title}</strong><span class="muted">${['Write or dictate a moment in your journal.','Test a choice in two versions of a story.','Trace connections between your experiences.','Choose an action and arrange a check-in.'][i]}</span></div>${icon('arrow')}</button>`).join('')}
 </div><div class="actions section">${btn(db.draft?'Resume entry':'Capture experience','capture','','plus')}${btn('Pause','pause','','pause')}${btn('Settings and backups','settings','','settings')}</div>`
}
function home(){
 const due=queue(db)
 const active=db.lessons.filter(l=>!l.archived).sort((a,b)=>a.due.localeCompare(b.due))
 const pending=db.intentions.filter(t=>!t.done&&t.check&&t.check<=day())
 const next=due[0]||active[0]
 const count=due.length
 main.innerHTML=`<section class="hero"><canvas aria-hidden="true"></canvas><div class="hero-copy">
 <div class="eyebrow">${icon('spark')}${count?count+' card'+(count>1?'s':'')+' due today':next?'Your next return · '+format(next.due):'Flashcards from conversations'}</div><h1>Return to <em>zero.</em></h1>
 <p>${next?esc(titleFor(next).slice(0,74))+' · '+phases[next.phase??0]:'What did you discover in a conversation that you want to carry into your life?'}</p>
 <div class="actions">${btn(count?'Start review':next?'Practise early':'Try a flashcard','review','primary','arrow')}${btn('Import lessons','distil','subtle','upload')}</div></div></section>
 ${pending.length?`<div class="between panel section"><span>${pending.length} intention${pending.length>1?'s are':' is'} ready to revisit.</span>${link('Check in →','generate')}</div>`:''}
 ${next?`<section class="section"><div class="between"><h2>In your deck</h2>${link('View all →','wisdom')}</div><div class="stack">
  ${active.slice(0,3).map(l=>`<button class="entry panel" data-cmd="review:${l.id}"><div><div class="tiny">${phases[l.phase??0]} · ${l.due<=day()?'Due today':format(l.due)}</div><strong>${esc(titleFor(l))}</strong>${l.card?.question?`<span class="cut muted">${esc((l.phase??0)===0?l.card.question:l.card.source)}</span>`:''}</div>${icon('arrow')}</button>`).join('')}
 </div></section>`:''}
 <section class="section"><div class="between"><h2>${next?'From a conversation':'Bring your own lessons'}</h2></div>
 <div class="panel prompt"><span class="prompt-icon">${icon('converse')}</span><div class="ask"><small class="eyebrow">Converse · Distil · Return</small>Turn a ChatGPT debate into cards that change with you.</div>${btn('Get the prompt','converse','','arrow')}</div></section>
 <section class="section"><div class="between"><h2>Try a story</h2>${link('Choose examples →','samples')}</div>
 <div class="tiles">${examples.map((c,i)=>`<button class="panel tale" data-cmd="sample:${i}"><div class="study-sky art-${i}" aria-hidden="true"><i></i></div><div class="between"><strong>${esc(c.title)}</strong>${icon('arrow')}</div><p class="muted">${esc(['A walk home after hearing no.','An artist with nothing left to prove.','A small pleasure by the kitchen sink.'][i])}</p></button>`).join('')}</div></section>
 <div class="between section">${link(db.draft?'Resume experience':'Capture experience','capture')}${link('Take a pause','pause')}</div>`
 const canvas=main.querySelector('canvas')
 if(lake)canvas.replaceWith(lake);else lake=canvas
 dispose=paintLake(lake)
}
function render(){
 dispose?.();dispose=null;main.innerHTML='';chrome()
 const route=page()
 document.title=nav[route]+' · Zero World 1.0'
 if(route==='return')home()
 if(route==='converse')x.converse(main)
 if(route==='distil')x.distil(main)
 if(route==='more')more()
 if(route==='experiences')j.experiences(main)
 if(route==='wisdom')p.wisdom(main)
 if(route==='generate')p.generate(main)
 if(route==='architecture'||route==='worlds'){
  const node=document.createElement('div');main.append(node)
  const cleanup=(route==='architecture'?renderArchitecture:renderWorlds)(node,api)
  if(typeof cleanup==='function')dispose=cleanup
 }
}
function pause(){
 const r=dialog('Return to zero',`<div class="zen" aria-hidden="true">0</div><p>Let your attention settle. You can leave a question open and still choose your next step.</p>
 ${field('What will you keep?','keep','','A distinction, an insight or a question',2)}
 ${field('What are you ready to release?','release','','An expectation, a story or a demand for certainty',2)}
 <p class="small muted">Save this reflection in Experiences or let it go without recording it.</p>
 <div class="actions"><button class="btn primary" id="save-reset">Save reflection</button>${btn('Let go','close')}</div>`)
 r.querySelector('#save-reset').onclick=()=>{
  const keep=r.querySelector('[name=keep]').value.trim(),release=r.querySelector('[name=release]').value.trim()
  if(!keep&&!release)return toast('Write a thought or choose Let go.')
  if(commit(d=>d.resets.unshift({id:crypto.randomUUID(),date:day(),keep,release}))){close();render();toast('Reflection saved in Experiences.')}
 }
}
function help(){
 dialog('How Zero World works',`<h3>0 · What can stay open?</h3><p>Let uncertainty remain where it belongs. Keep the part of the experience that taught you something.</p>
 <h3>1 · What will you choose?</h3><p>Take one deliberate step. That step can be a pause. Ask whether the outcome you released still directs what you choose.</p>
 <hr>${[['Converse','In a ChatGPT conversation, paste the extraction prompt. It asks for up to three lessons worth revisiting.'],['Distil','Paste the response or open the card file, try each proposal and approve only what you want to keep.'],['Return','Face a moment, a serious objection, the opposite outcome, a new context, a real choice and your former self. The usual days are 1, 3, 7, 14, 30 and 90.'],['Flashcards','Open any card to record a voice note, review its history or challenge the idea. You can disagree, revise or retire it. There is no score for feeling strongly.'],['More','Your journal, fictional Worlds, map and intentions are all still here.']].map(([t,s])=>`<div><h3>${t}</h3><p class="muted">${s}</p></div>`).join('')}
 <hr><p class="small muted">Entries stay in this browser. Back up in Settings before changing devices. Opening ChatGPT sends no card data. System dictation in Experiences can use a remote speech service.</p>
 <div class="actions">${btn('Get the prompt','converse','primary')}${btn('Import lessons','distil')}</div>`)
}
function search(){
 const r=dialog('Search everything',`<input type="search" aria-label="Search journal" placeholder="Search experiences, lessons and intentions"><div class="stack" id="found"></div>`)
 const input=r.querySelector('input'),out=r.querySelector('#found')
 const update=()=>{
  const term=input.value.toLowerCase().trim()
  const list=[...db.lessons.map(l=>[l,'Wisdom',l.text,'lesson']),...db.experiences.map(e=>[e,'Experience',e.title,'event']),...db.intentions.map(t=>[t,'Intention',t.action,'plan']),...db.resets.map(e=>[e,'Reflection',e.keep||e.release,'reset'])]
  out.innerHTML=list.filter(([o])=>JSON.stringify({...o,voice:undefined}).toLowerCase().includes(term)).map(([o,label,t,action])=>`<button class="option" data-cmd="${action}:${o.id}"><span><small class="eyebrow">${label}</small><br>${esc(t.slice(0,150))}</span></button>`).join('')||'<p class="muted">No entries found.</p>'
 }
 input.oninput=update;update();input.focus()
}
const commands={...p.commands,...j.commands,...x.commands,...study.commands,help,close,search,pause,settings:()=>settings(api)}
api.commands=commands
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-cmd]')
 if(!el)return
 const [cmd,id]=el.dataset.cmd.split(':')
 if(Object.hasOwn(nav,cmd))go(cmd)
 else if(Object.hasOwn(commands,cmd))commands[cmd](id)
})
document.addEventListener('keydown',e=>{if(!modal.open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search()}})
function route(){
 if(modal.open)close()
 const hash=location.hash
 if(hash==='#walk-home'||hash==='#examples')history.replaceState(null,'',hash==='#examples'?'#distil':'#return')
 render();window.scrollTo(0,0);main.focus({preventScroll:true})
 if(hash==='#walk-home')commands.sample(0)
 if(hash==='#examples')commands.samples()
}
window.addEventListener('hashchange',route)
function refreshDay(){
 if(day()===lastDay||modal.open||!['return','wisdom','generate'].includes(page()))return
 lastDay=day();render()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()})
setInterval(refreshDay,60000)
route()
async function installOffline(){
 const workers=navigator.serviceWorker
 const current=await workers.register('./sw.js',{scope:'./'})
 // Retire only the previous installation of this app. Leave the root
 // worker, other apps, and the journal in origin storage untouched.
 if(current.scope!==new URL('/zero-world-1.0/',location.origin).href)return
 const previous=new URL('/world-zero-1.0/',location.origin)
 const old=await workers.getRegistration(previous.href)
 if(old?.scope===previous.href && old.active?.scriptURL===new URL('sw.js',previous).href){
  await old.unregister()
  // The HTTP cache is separate from Cache Storage. Revalidate the two
  // former document URLs once so an old bookmark sees the site's 404.
  await Promise.allSettled([previous,new URL('index.html',previous)].map(url=>
   fetch(url,{cache:'reload',redirect:'error',referrerPolicy:'no-referrer'})))

 }
 if('caches' in window)await caches.delete('zero-world-shell-1.0.0-r1')
}
if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname))){
 installOffline().catch(()=>status('Offline installation unavailable. Your journal still works while the page is open.'))
}
