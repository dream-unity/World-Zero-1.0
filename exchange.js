import {prompt,debatePrompt,pack,parseTransfer,inputLimit,fieldLimits,choiceLimit,branchLimit} from './transfer.js'
import {unpack,createCard,revise,titleFor} from './evolution.js'
import {day} from './core.js'
import {aiAvailability,suggestAI,suggest} from './guide.js'
import {examples} from './examples.js'

const captions={
 title:'Card title',lesson:'Lesson in your own words',scene:'Moment or emotional cue',question:'Opening question',
 followup:'A deeper question',personal:'Bring the question home',objection:'A serious objection',reversal:'The opposite outcome',
 transfer:'A different part of life',application:'A choice in the real world',maturation:'A question for your future self',
 zero:'0 · What can stay open?',one:'1 · What will you choose?',quote:'Original words',source:'Conversation or source'
}
const normal=s=>s.normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'')
const chat=`<a href="https://chatgpt.com/" class="btn" target="_blank" rel="noopener noreferrer">Open ChatGPT ↗</a>`
export function exchange(api){
 const {db,dialog,esc,field,heading,btn,link,commit,toast,icon,render,close}=api
 const find=id=>db.lessons.find(l=>l.id===id)
 let draft='',target='',selection=null
 function reset(){draft='';target='';selection=null}
 function copyButton(label){return `<button class="btn primary" data-copy>${icon('copy')}${label}</button>`}
 function bindCopy(root,text,done){
  const b=root.querySelector('[data-copy]')
  b.onclick=async()=>{
   try{
    await navigator.clipboard.writeText(text)
    if(!b.isConnected)return
    b.textContent='Copied ✓';toast(done)
   }catch{
    if(!b.isConnected)return
    let box=root.querySelector('[data-manual]')
    if(!box){
     box=document.createElement('textarea')
     box.rows=5;box.readOnly=true;box.dataset.manual='';box.setAttribute('aria-label','Copy this text')
     b.parentElement.after(box)
    }
    box.value=text;box.focus();box.select();toast('Text selected. Use Copy on your device.')
   }
  }
 }
 function converse(root){
  root.innerHTML=heading('01 · Converse','Start with a conversation.','Stay with a question until something shifts. You can use any existing chat.')+`
   <div class="exchange-grid">
    <section class="panel stack"><div class="eyebrow">At the end of your debate</div>
     <h2>What’s worth keeping?</h2>
     <p>Copy the prompt below into that conversation. It asks ChatGPT for up to three cards in your own language, with room for disagreement. Some conversations may yield none.</p>
     <div class="actions">${copyButton('Copy extraction prompt')}${chat}</div>
     <details><summary>Read the prompt</summary><p class="pre small muted">${esc(prompt)}</p></details>
     <hr><p>Copy the reply or save its file. Open Distil here to choose what enters your deck.</p>
     <div>${btn('Import lessons','distil','','arrow')}</div>
    </section>
    <section class="panel stack"><div class="eyebrow">Already have a card?</div>
     <h2>Open it to debate.</h2>
     <p>Ask for the strongest case against your current view. Bring a revision back to the same card and keep its history.</p>
     ${db.lessons.length?`<label class="field">Your card<select id="debate-select">${db.lessons.map(l=>`<option value="${l.id}">${esc(l.card?.title||l.text.slice(0,85))}</option>`).join('')}</select></label>
     <div><button class="btn" id="debate-start">Prepare debate</button></div>`:`<div>${link('Try a fictional example →','sample:0')}</div>`}
     <hr><p class="small muted">Zero World cannot read your chats. Nothing is sent to ChatGPT when you open it. You choose what you paste.</p>
    </section>
   </div>`
  bindCopy(root,prompt,'Paste into the conversation you want to distil.')
  const b=root.querySelector('#debate-start')
  if(b)b.onclick=()=>debate(root.querySelector('#debate-select').value)
 }
 function debate(id,answer=''){
  const l=find(id);if(!l)return
  const text=debatePrompt(unpack(l),answer)
  const r=dialog('Reopen the debate',`<p>Check the text below before sharing it. Paste it into ChatGPT to begin a debate. Ask for a revised card when you’re ready.</p>
   <textarea data-manual readonly rows="7" aria-label="Debate prompt">${esc(text)}</textarea>
   <div class="row">${copyButton('Copy debate prompt')}${chat}</div>
   <hr><p class="muted small">Bring back one card. You’ll see its changes before saving a new version.</p>
   ${btn('Import a revision','revision:'+id)}`)
  bindCopy(r,text,'Paste into your chat. Return here with one revised card.')
 }
 function exportCard(id){
  const l=find(id);if(!l)return
  let text
  try{text=pack([unpack(l)])}catch{return toast('This card exceeds the transfer limits. Save a full backup in Settings.')}
  const r=dialog('Export one card',`<p>This file includes the card’s text, source and prompts. Keep it private. Recordings and history stay here.</p>
   <textarea readonly data-manual rows="5" aria-label="Card text">${esc(text)}</textarea>
   <div class="row">${copyButton('Copy card')}<button class="btn" id="download">Download JSON</button></div>`)
  bindCopy(r,text,'Card copied. Paste it into Distil on your other device.')
  r.querySelector('#download').onclick=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
   a.download='Zero-World-card-'+day()+'.json';a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
 }
 function editCard(card,onSave,onBack,editing=false){
  const f=k=>field(captions[k],k,card[k]||'','',k==='title'||k==='source'?0:k==='lesson'?3:2,`maxlength="${Math.max(fieldLimits[k],card[k]?.length||0)}"`)
  const extra=keys=>keys.map(f).join('')
  const r=dialog(editing?'Revise card':'Edit proposed card',`
   ${extra(['title','lesson','scene','question'])}
   <details><summary>Choices and follow-up questions</summary><div class="stack">
    <div class="stack" data-branches></div><button class="btn" id="add-branch">+ Add a choice</button>
    ${f('followup')}${f('personal')}
   </div></details>
   <details><summary>Five later reviews</summary><div class="stack">${extra(['objection','reversal','transfer','application','maturation'])}</div></details>
   <details><summary>0, 1 and the original conversation</summary><div class="stack">${extra(['zero','one','quote','source'])}</div></details>
   <p class="muted small">Only the lesson is required. Empty review questions use general prompts.${editing?' Revising the card keeps its history and restarts its reviews.':''}</p>
   <div class="actions"><button id="save-card" class="btn primary">${editing?'Save revision':'Use edits'}</button><button class="btn" data-cancel>Cancel</button></div>`)
  const choices=r.querySelector('[data-branches]'),add=r.querySelector('#add-branch')
  function row({choice='',question=''}={}){
   const block=document.createElement('div')
   block.className='panel stack'
   block.innerHTML=field('Possible answer','choice',choice,'',0,`maxlength="${choiceLimit}"`)+field('If chosen, ask…','branch',question,'',2,`maxlength="${fieldLimits.question}"`)+'<button type="button" class="link danger">Remove choice</button>'
   choices.append(block)
   block.querySelector('button').onclick=()=>{block.remove();add.disabled=false}
   add.disabled=choices.children.length>=branchLimit
  }
  card.branches.forEach(row)
  add.onclick=()=>{row();choices.lastChild.querySelector('input').focus()}
  r.querySelector('[data-cancel]').onclick=onBack
  r.querySelector('#save-card').onclick=()=>{
   const values=Object.fromEntries(Object.keys(captions).map(k=>[k,r.querySelector(`[name="${k}"]`).value.trim()]))
   if(!values.lesson)return toast('Add a lesson to keep.')
   values.branches=[...choices.children].map(block=>({choice:block.querySelector('input').value.trim(),question:block.querySelector('textarea').value.trim()})).filter(x=>x.choice||x.question)
   if(values.branches.some(x=>!x.choice||!x.question))return toast('Give each choice both an answer and a question.')
   onSave(values)
  }
 }
 function reviseCard(id){
  const l=find(id)
  if(l)editCard(unpack(l),card=>{
   if(commit(d=>revise(d.lessons.find(x=>x.id===id),card))){render();api.openLesson(id)}
  },()=>api.openLesson(id),true)
 }
 function revision(id){
  if(!find(id))return
  if(draft||selection){
   api.confirmAction('Start a separate import?','This discards the unsaved import in Distil. Saved cards stay unchanged.','Continue',()=>{reset();revision(id)})
   return
  }
  target=id;api.go('distil')
 }
 function preview(cards){
  // A short sentence pasted on its own needs a cue for a future return.
  // Draw the title from its words, without inventing personal circumstances.
  cards=cards.map(card=>{
   if(target||card.title||card.scene||card.question||card.branches.length)return card
   const terms=card.lesson.match(/[\p{L}]{4,}/gu)||[]
   const cue=[...new Set(terms.filter(w=>!/^(will|from|what|when|think|that|with|have|should|this|they|your|want|need|could|would|which|then|before|after|every|into|more|there|being|also|myself|because|choose)$/i.test(w)))].sort((a,b)=>b.length-a.length)[0]
   return {...card,title:cue?cue.slice(0,80):'A line to remember',question:'Bring back a time this mattered to you. What did you hope would happen? Which part was yours to choose?'}
  })
  if(!cards.length)return toast('No cards proposed. It’s fine to let a conversation stand on its own.')
  if(target&&cards.length!==1)return toast('Choose just one card for a revision, or switch to adding new cards.')
  const seen=new Set(db.lessons.map(x=>normal(x.text)))
  selection=cards.map(card=>{
   const key=normal(card.lesson),selected=!!target||!seen.has(key)
   seen.add(key)
   return {card,selected}
  })
  render();window.scrollTo(0,0)
 }
 function distil(root){
  if(target&&!find(target))reset()
  if(selection){approve(root);return}
  const current=target&&find(target)
  root.innerHTML=heading('02 · Distil',current?'Import a revision.':'Bring a lesson home.',current?'Revise one card while preserving its earlier versions.':'Paste the reply from your conversation, a single lesson or a card file.')+`
  <div class="exchange-grid">
   <section class="panel stack" id="drop">
    ${current?`<div class="between"><h3>${esc(titleFor(current))}</h3><button class="link" data-exit>Switch to new cards</button></div>`:''}
    <label class="field">From your conversation<textarea rows="6" autocomplete="off" spellcheck="false" id="paste" placeholder="Paste your ChatGPT reply here…">${esc(draft)}</textarea></label>
    <div class="between"><div class="row"><button class="btn" id="clipboard">${icon('copy')}Paste</button>
     <button class="btn" id="choose-file">${icon('upload')}Open file</button><input type="file" hidden accept=".json,.txt,.md,application/json,text/plain,text/markdown"></div>
     <button id="wipe" class="link" type="button">Clear</button></div>
    <p class="danger small" role="alert" hidden></p>
    <button class="btn primary" id="preview">Preview cards ${icon('arrow')}</button>
    <p class="small muted">Check every proposal before saving. Nothing is uploaded. Unsaved imports clear when you close or reload this page.</p>
   </section>
   <aside class="panel stack">
    <div class="eyebrow">ChatGPT → Zero World</div><h2>Still in the conversation?</h2>
    <p>Paste this prompt into your chat. Bring the resulting cards back here.</p>
    <div class="row">${copyButton('Copy extraction prompt')}${link('How it works','converse')}</div>
    <hr>
    <details><summary>Have a raw conversation instead?</summary>
     <div class="stack"><p class="muted small">Paste an excerpt above. Find a few possible turning points on this device using word patterns. Review the exact lines or use the ChatGPT prompt for a full interpretation.</p>
      <button id="extract-lines" class="btn">Find lines to keep</button><div id="local-ai"></div>
     </div>
    </details>
    <div>${link('Try importing the three examples','samples')}</div>
   </aside>
  </div>`
  const $=s=>root.querySelector(s),box=$('#paste'),error=$('[role=alert]'),file=$('input[type=file]'),drop=$('#drop')
  function fail(s){error.hidden=false;error.textContent=s;error.scrollIntoView({block:'nearest'})}
  const sync=()=>{draft=box.value;error.hidden=true}
  const put=value=>{box.value=value;sync()}
  box.oninput=sync
  $('#wipe').onclick=()=>{put('');box.focus()}
  if(current)$('[data-exit]').onclick=()=>{target='';render()}
  function inspect(){
   sync()
   try{ preview(parseTransfer(draft)) }catch(e){fail(e.message)}
  }
  $('#preview').onclick=inspect
  $('#clipboard').onclick=async()=>{
   const start=box.value
   try{
    const s=await navigator.clipboard.readText()
    if(!box.isConnected||start!==box.value)return
    if(!s.trim())return fail('The clipboard has no text. Copy your reply or open a file.')
    put(s);inspect()
   }catch{if(box.isConnected){box.focus();fail('Press and hold in the text box to paste, or use Ctrl / ⌘ + V.')}}
  }
  async function read(f){
   if(!f)return
   const start=box.value
   if(f.size>4*inputLimit)return fail('The file is too large. Choose only the extracted cards.')
   try{
    const s=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer())
    if(!box.isConnected||start!==box.value||file.files[0]&&file.files[0]!==f)return
    if(s.length>inputLimit)return fail('This file is too long. Choose a shorter extract.')
    put(s);inspect()
   }catch{fail('Use a UTF-8 JSON, Markdown or text file.')}
  }
  file.onchange=()=>read(file.files[0])
  $('#choose-file').onclick=()=>{file.value='';file.click()}
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
  drop.ondragleave=()=>drop.classList.remove('drag')
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');file.value='';read(e.dataTransfer.files[0])}
  bindCopy(root,prompt,'Paste into the conversation you want to distil.')
  $('#extract-lines').onclick=()=>excerpts(box.value)
  aiAvailability().then(state=>{
   if(!box.isConnected||state==='unavailable')return
   $('#local-ai').innerHTML=`<button class="link">${state==='available'?'Suggest a card with on-device AI':'Try on-device AI · may download a large model'}</button>`
   $('#local-ai button').onclick=async e=>{
    const b=e.currentTarget,value=box.value
    b.disabled=true
    try{
     const a=await suggestAI(value,'compress')
     if(box.isConnected&&value===box.value)preview(parseTransfer(JSON.stringify({lesson:a.lesson,question:a.question,objection:a.exception,scene:a.cue,one:a.action,source:'On-device AI suggestion'})))
    }catch(e){if(b.isConnected)fail(e.message)}finally{b.disabled=false}
   }
  })
 }

 function excerpts(text){
  if(!text.trim()||text.length>inputLimit)return toast('Paste a conversation excerpt of up to 512,000 characters.')
  const lines=[...new Set(text.split(/\n+|(?<=[.!?])\s+/u).map(s=>s.trim()).filter(s=>s.length>=16&&s.length<=600))]
  const score=s=>4*Number(/\b(realise[ds]?|realize[ds]?|instead|understand|used to|learnt|learned|no longer|what changed|even if|still choose)\b/i.test(s))+2*Number(/\b(I|my|feel|felt|wanted|wonder|yet|but)\b/i.test(s))+Number(s.length>35)
  const best=lines.map((s,i)=>({s,i,score:score(s)})).filter(x=>x.score>=2).sort((a,b)=>b.score-a.score||b.i-a.i).slice(0,6)
  if(!best.length)return toast('No clear turning point found. Select a line yourself or use the conversation prompt.')
  const r=dialog('Which words matter?',`<p>Check who said each line. Choose one to turn into a draft with a suggested question and objection.</p>
   ${best.map(({s},i)=>`<button class="option" data-line="${i}">${esc(s)}</button>`).join('')}`)
  r.querySelectorAll('[data-line]').forEach(b=>b.onclick=()=>{
   const lesson=best[b.dataset.line].s
   const card=parseTransfer(JSON.stringify({lesson,question:suggest(lesson,'investigate').question,objection:suggest(lesson,'challenge').question,source:'Selected excerpt'}))[0]
   close();preview([card])
  })
 }
 function differences(before,after){
  return [...Object.keys(captions),'branches'].map(k=>{
   const value=c=>k==='branches'?c.branches.map(b=>b.choice+' → '+b.question).join('\n'):c[k]||''
   const old=value(before),next=value(after)
   if(old===next)return ''
   return `<div class="panel"><div class="tiny">${captions[k]||'Choices'}</div><p class="pre muted">Earlier · ${esc(old||'Empty')}</p><p class="pre">Proposed · ${esc(next||'Empty')}</p></div>`
  }).join('')
 }
 function approve(root){
  const current=target&&find(target)
  const seen=new Set(db.lessons.filter(l=>l.id!==target).map(l=>normal(l.text)))
  root.innerHTML=heading('02 · Distil',current?'Compare versions.':'What belongs in your deck?',current?'Your earlier card and answers will remain in its history.':'Keep the parts that feel true. You can edit every question and try the card before you decide.')+`
  <div class="stack approvals">
   ${selection.length===1&&db.lessons.length?`<label class="field">Save as<select id="destination"><option value="">A new card</option>${db.lessons.map(l=>`<option value="${l.id}" ${target===l.id?'selected':''}>Revision · ${esc(l.card?.title||l.text.slice(0,90))}</option>`).join('')}</select></label>`:''}
   ${current?`<div class="panel stack"><div class="tiny">Current lesson</div><p>${esc(current.text)}</p><p class="small muted">This replaces the card’s text and questions, including fields left blank. Your earlier versions, reviews, voice note and connections remain.</p>
    <details><summary>Compare each change</summary>${differences(unpack(current),selection[0].card)||'The card text is unchanged.'}</details></div>`:''}
   ${selection.map((item,i)=>{
    const c=item.card,key=normal(c.lesson),duplicate=seen.has(key)
    seen.add(key)
    if(duplicate)item.selected=false
    return `<article class="panel stack" data-proposal="${i}">
     <div class="between"><label class="check"><input type="checkbox" data-check ${duplicate?'disabled':item.selected?'checked':''}>
      ${duplicate?'Duplicate lesson · edit to add':current?'Use this revision':'Keep this card'}</label>
      <div class="row"><button class="link" data-test>Try card</button><button class="btn" data-edit>${icon('pen')}Edit</button></div></div>
     ${c.title?`<h2>${esc(c.title)}</h2>`:''}
     ${c.question?`<p class="muted">${esc(c.question)}</p>`:''}
     <p class="lead-line">${esc(c.lesson)}</p>
     ${c.quote?`<blockquote class="echo">${esc(c.quote)}</blockquote>`:''}
     <details><summary>See full card${c.branches.length?' · '+c.branches.length+' choices':''}</summary>
     <div class="stack">${Object.keys(captions).filter(k=>!['title','lesson','quote','question'].includes(k)&&c[k]).map(k=>`<div><div class="tiny">${captions[k]}</div><p class="pre">${esc(c[k])}</p></div>`).join('')}
     ${c.branches.map(b=>`<p>${esc(b.choice)} → ${esc(b.question)}</p>`).join('')}</div></details>
    </article>`
   }).join('')}
   <div class="between approval-actions"><button class="link" data-back>Back</button><button class="btn primary" id="add-cards"></button>
    <button class="link danger" data-discard>Discard</button></div>
  </div>`
  const destination=root.querySelector('#destination')
  if(destination)destination.onchange=()=>{target=destination.value;selection[0].selected=true;render()}
  const add=root.querySelector('#add-cards')
  function counts(){
   const n=selection.filter(x=>x.selected).length
   add.disabled=!n
   add.textContent=current?'Save revision':n?'Add '+n+' card'+(n===1?'':'s'):'Select a card'
  }
  counts()
  root.querySelectorAll('[data-proposal]').forEach(block=>{
   const index=Number(block.dataset.proposal),item=selection[index]
   block.querySelector('[data-check]').onchange=e=>{item.selected=e.target.checked;counts()}
   block.querySelector('[data-test]').onclick=()=>api.trial(item.card)
   block.querySelector('[data-edit]').onclick=()=>editCard(item.card,card=>{
    item.card=card;item.selected=true;close();render()
    root.querySelectorAll('[data-proposal]')[index]?.scrollIntoView({block:'nearest'})
   },close)
  })
  root.querySelector('[data-back]').onclick=()=>{selection=null;render()}
  root.querySelector('[data-discard]').onclick=()=>{reset();render()}
  add.onclick=()=>{
   const cards=selection.filter(x=>x.selected).map(x=>x.card)
   if(!cards.length)return
   if(current&&!differences(unpack(current),cards[0]))return toast('No changes to save. Edit the card or go back.')
   const list=current?[current]:cards.map(createCard)
   if(!commit(d=>{
    if(current)revise(d.lessons.find(l=>l.id===current.id),cards[0])
    else d.lessons.unshift(...list)
   }))return
   reset();render()
   const first=list[0].id
   dialog(current?'Revision saved':'In your deck',`<h2>${esc(titleFor(find(first)))}</h2>
    <p>${current?'Your earlier version is in the card history.':list.length===1?'Your card is ready for its first return.':list.length+' cards are ready for their first return.'}</p>
    <div class="row">${find(first).archived?'':btn('Begin now','review:'+first,'primary','arrow')}${btn('Open card','lesson:'+first)}${btn('View deck','wisdom')}</div>`)
  }
 }
 function samples(){
  if(selection||target){api.go('distil');return toast('Finish or discard the current import first.')}
  preview(parseTransfer(pack(examples)))
  if(location.hash!=='#distil')api.go('distil')
 }
 return {distil,converse,reset,debate,commands:{debate,exportCard,reviseCard,revision,samples}}
}
