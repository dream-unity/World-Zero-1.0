import {day,queue,makeLesson,assertDB,fresh} from './core.js'
import {icon,illustration} from './icons.js'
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
const nav={return:'Return',experiences:'Experiences',wisdom:'Wisdom',worlds:'Worlds',architecture:'Architecture',generate:'Generate'}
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
const api={db,format,icon,esc,btn,sq,field,link,heading,dialog,commit,toast,replace:next=>{if(!replace(next))return false;resetWorlds();return true},saveLesson,go,render,close,confirmAction,chips,
 onClose(fn){cleanup=fn},get original(){return locked?raw:null}}
const j=journal(api),p=practice(api)
Object.assign(api,j,p)
function chrome(){
 const count=queue(db).length
 const items=mobile=>Object.keys(nav).map(k=>`<a class="nav-item" href="#${k}" ${page()===k?'aria-current="page"':''}>${icon(k)}${mobile&&k==='architecture'?'Map':mobile&&k==='experiences'?'Journal':nav[k]}${!mobile&&k==='wisdom'&&count?`<span class="count">${count}</span>`:''}</a>`).join('')
 $('#sidebar').innerHTML=`${brand}<nav aria-label="Sections">${items(false)}</nav><footer><button class="nav-item" data-cmd="help">${icon('guide')}How it works</button><button class="nav-item" data-cmd="settings">${icon('settings')}Settings</button><div class="local">${icon('lock')}${ephemeral?'Session only':'Stored on this device'}</div></footer>`
 $('#dock').innerHTML=items(true)
 $('#head').innerHTML=`${brand}<div class="date">${icon('calendar')}${format(day(),true)}</div><div class="row">${sq('search','search','Search everything')}${sq('guide','help','How it works').replace('square','square mobile')}${sq('settings','settings','Settings and backups').replace('square','square mobile')}${page()!=='return'?btn('Capture','capture','desktop','plus'):''}</div>`
}
const prompts=['What surprised you today, and what did it change?','What did you assume today that you could leave open?','What felt valuable, even though it didn’t go to plan?','Where did you notice an old pattern a little earlier?','Which purpose shaped what you noticed today?','What would you like to experience again, and why?','What are you still carrying that has already taught you enough?']
let lastDay=day(), lake=null
let index=Number(day().replaceAll('-',''))%prompts.length,dispose
function home(){
 const due=queue(db).length
 const cards=[
 ['Review wisdom',due?`${due} lesson${due===1?'':'s'} due for review`:db.lessons.some(l=>!l.archived)?'Practise ahead of schedule':'Try a starter lesson','review','#9ae2cd'],
 ['Explore a world','See how one detail changes a choice','worlds','#c1b5fd'],
 ['Set an intention','Choose a response for next time','intention','#f2b787']
 ]
 const pending=db.intentions.filter(t=>!t.done&&t.check&&t.check<=day())
 main.innerHTML=`<section class="hero"><canvas aria-hidden="true"></canvas><div class="hero-copy">
 <div class="eyebrow">${icon('spark')}Daily reflection</div><h1>Return to <em>zero.</em></h1>
 <p>What happened today that you want to learn from?</p>
 <div class="actions">${btn(db.draft?'Resume experience':'Capture experience','capture','primary',db.draft?'pen':'plus')}${btn('Pause','pause','subtle','pause')}</div></div></section>
 ${pending.length?`<div class="between panel section"><span>${pending.length} intention${pending.length>1?'s are':' is'} ready to revisit.</span>${link('Check in →','generate')}</div>`:''}
 <section class="section"><div class="between"><h2>Today’s practice</h2></div><div class="tiles">${cards.map(([title,description,cmd,tint],i)=>`<button class="panel tile" data-cmd="${cmd}" style="--tint:${tint}">${illustration(i)}${icon('diagonal')}<strong>${title}</strong><span>${description}</span></button>`).join('')}</div></section>
 <section class="section"><div class="between"><h2>Reflection prompt</h2>${sq('refresh','shuffle','Another reflection prompt')}</div>
 <div class="panel prompt"><span class="prompt-icon">${icon('pen')}</span><div class="ask" id="prompt" aria-live="polite">${esc(prompts[index])}</div>${btn('Reflect','reflect','','arrow')}</div></section>
 ${db.experiences.length?`<section class="section"><div class="between"><h2>Recent experiences</h2>${link('View all →','experiences')}</div><div class="stack">${db.experiences.slice(0,3).map(j.eventRow).join('')}</div></section>`:''}`
 const canvas=main.querySelector('canvas')
 if(lake)canvas.replaceWith(lake);else lake=canvas
 dispose=paintLake(lake)
}
function render(){
 dispose?.();dispose=null;main.innerHTML='';chrome()
 const route=page()
 document.title=nav[route]+' · Zero World 1.0'
 if(route==='return')home()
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
 dialog('How Zero World works',`<p>Start with an experience or try a practice world. Use <b>0</b> to leave space for what you don’t know and <b>1</b> to choose a direction. You can do both at once.</p>
 ${[['Experiences','Write or dictate a moment. Sort observations from interpretations, then trace what shaped the experience and what it shaped in you.'],['Wisdom','Save a lesson in your own words. Review it through ten kinds of questions. Recall and real-world use are tracked separately.'],['Worlds','Respond to two fictional situations. Change one detail and see whether your reasoning changes.'],['Architecture','Use the same relationship names across entries to connect experiences and test generalisations.'],['Generate','Create an if–then intention. Check in when an opportunity occurs. Review what happened and revise your lesson.']].map(([t,s])=>`<div><h3>${t}</h3><p class="muted">${s}</p></div>`).join('')}
 <hr><p class="small muted">Entries stay in this browser’s site storage. Use Settings to export a backup before changing devices or clearing site data. The optional system dictation service may process audio remotely.</p><div class="actions">${btn('Capture experience','capture','primary')}${btn('Explore Worlds','worlds')}</div>`)
}
function search(){
 const r=dialog('Search everything',`<input type="search" aria-label="Search journal" placeholder="Search experiences, lessons and intentions"><div class="stack" id="found"></div>`)
 const input=r.querySelector('input'),out=r.querySelector('#found')
 const update=()=>{
  const term=input.value.toLowerCase().trim()
  const list=[...db.lessons.map(l=>[l,'Wisdom',l.text,'lesson']),...db.experiences.map(e=>[e,'Experience',e.title,'event']),...db.intentions.map(t=>[t,'Intention',t.action,'plan']),...db.resets.map(e=>[e,'Reflection',e.keep||e.release,'reset'])]
  out.innerHTML=list.filter(([o])=>JSON.stringify(o).toLowerCase().includes(term)).map(([o,label,t,action])=>`<button class="option" data-cmd="${action}:${o.id}"><span><small class="eyebrow">${label}</small><br>${esc(t.slice(0,150))}</span></button>`).join('')||'<p class="muted">No entries found.</p>'
 }
 input.oninput=update;update();input.focus()
}
const commands={...p.commands,...j.commands,help,close,search,pause,settings:()=>settings(api),
 reflect:()=>j.capture(prompts[index]),shuffle:()=>{index=(index+1)%prompts.length;$('#prompt').textContent=prompts[index]}}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-cmd]')
 if(!el)return
 const [cmd,id]=el.dataset.cmd.split(':')
 if(Object.hasOwn(nav,cmd))go(cmd)
 else if(Object.hasOwn(commands,cmd))commands[cmd](id)
})
document.addEventListener('keydown',e=>{if(!modal.open&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();search()}})
window.addEventListener('hashchange',()=>{if(modal.open)close();render();window.scrollTo(0,0);main.focus({preventScroll:true})})
function refreshDay(){
 if(day()===lastDay||modal.open||!['return','wisdom','generate'].includes(page()))return
 lastDay=day();index=Number(lastDay.replaceAll('-',''))%prompts.length;render()
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay()})
setInterval(refreshDay,60000)
render()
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
