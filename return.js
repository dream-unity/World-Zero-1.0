import {queue,day} from './core.js'
import {responses,phases,milestones,deferApplication,forecast,promptAt,finish,titleFor,unpack,createCard,bridge} from './evolution.js'
import {mountVoice} from './voice.js'
import {examples} from './examples.js'

export function returns(api){
 const {db,dialog,format,esc,btn,field,link,commit,render,close,icon}=api
 const lookup=id=>db.lessons.find(l=>l.id===id)
 function review(id){
  const due=queue(db),first=db.lessons.filter(l=>!l.archived).sort((a,b)=>a.due.localeCompare(b.due))[0]
  const batch=id?[lookup(id)]:due.length?due:first?[first]:[]
  if(!batch[0])return sample(0)
  const ids=batch.filter(l=>!l.archived).map(l=>l.id)
  if(ids.length)session(ids)
 }
 function sample(i){if(examples[i])session([],createCard(examples[i]),true)}
 function trial(card,fromDeck=false){session([],createCard(card),false,fromDeck)}
 function session(ids,example=null,keep=false,fromDeck=false){
  let pos=0
  const demo=!!example
  function present(){
   const l=example||lookup(ids[pos])
   if(!l||l.archived)return close()
   const c=unpack(l),scheduled=l.phase??0,early=l.due>day()
   let phase=scheduled,choice=null,answers=[],step=0
   const title=titleFor(l)
   const take=()=>answers.map(a=>a?.trim()).filter(Boolean).join('\n\n')
   const footer=`<div class="between study-foot"><span class="small muted">${demo?'Preview · Nothing saved':early?'Extra practice · Due '+format(l.due):`Card ${pos+1} of ${ids.length}`}</span>
    <div class="row">${!demo&&pos+1<ids.length?'<button class="link" data-skip>Skip</button>':''}${link('Let go','close')}</div></div>`
   function pane(label,html,foot=true){
    const r=dialog(label,`<div class="study stack phase-${phase}">
    <div class="study-line"><span class="eyebrow">${phases[phase]}</span>
     <div aria-label="Stage ${phase+1} of 6" class="moons">${phases.map((_,i)=>`<i class="${i===phase?'now':i<phase?'past':''}"></i>`).join('')}</div>
    </div>${html}${foot?footer:''}</div>`)
    const skip=r.querySelector('[data-skip]')
    if(skip)skip.onclick=()=>{pos++;present()}
    return r
   }
   function change(to){phase=to;choice=null;answers=[];step=0;ask()}
   function ask(){
    const opening=promptAt(l,phase)
    const hasChoices=phase===0&&c.branches.length>0
    const branch=choice===null?null:c.branches[choice]
    const steps=[opening]
    if(branch)steps.push({quote:branch.choice,question:branch.question})
    if(phase===0&&c.followup)steps.push({question:c.followup})
    if(phase===0&&c.personal)steps.push({question:c.personal})
    const {quote,question,scene}=steps[step]
    const choose=step===0&&hasChoices
    const more=step<steps.length-1
    const cue=phase>0&&(c.scene||c.quote||l.voice)
    const r=pane(title,`
     ${step===0?`<div class="study-sky" aria-hidden="true"><i></i></div>`:''}
     ${quote?`<p class="echo">${esc(quote)}</p>`:''}
     ${scene?`<p class="pre scene">${esc(scene)}</p>`:''}
     ${phase===0&&step===0&&c.quote?`<p class="echo">${esc(c.quote)}</p>`:''}
     ${phase===0&&step===0?'<div data-voice></div>':''}
     <h3 class="study-question pre">${esc(question)}</h3>
     ${cue?`<details><summary>Bring back the original moment</summary><p class="pre">${esc(c.scene)}</p>${c.quote?`<p class="echo">${esc(c.quote)}</p>`:''}<div data-voice></div></details>`:''}
     ${choose?`<div class="branch-list">${c.branches.map((b,i)=>`<button class="option" data-branch="${i}"><span>${esc(b.choice)}</span>${icon('arrow')}</button>`).join('')}</div>
      <button class="link" data-own>Answer in my own words</button>`:field('Your answer · Optional','answer',answers[step]||'','Answer silently or write a line…',2,'maxlength="4000"')}
     <div class="row">${step?'<button class="btn" data-prev>Back</button>':''}
       ${choose?'':`<button class="btn primary" id="reveal">${more?'Go deeper':phase===5?'Meet my earlier self':'Turn the card over'} ${icon('arrow')}</button>`}
     </div>`)
    const voice=r.querySelector('[data-voice]')
    if(voice)api.onClose(mountVoice(voice,l,api))
    const stash=()=>{const input=r.querySelector('[name=answer]');if(input)answers[step]=input.value}
    if(step)r.querySelector('[data-prev]').onclick=()=>{stash();step--;ask()}
    if(choose){
     r.querySelectorAll('[data-branch]').forEach(b=>b.onclick=()=>{
      const i=Number(b.dataset.branch)
      if(choice!==i)answers=[]
      choice=i;step=1;ask()
     })
     r.querySelector('[data-own]').onclick=()=>{
      if(choice!==-1)answers=[]
      choice=-1
      const list=r.querySelector('.branch-list')
      list.outerHTML=field('Your answer · Optional','answer',answers[0]||'','Stay with what matters to you…',2,'maxlength="4000"')
      r.querySelector('[data-own]').outerHTML=`<div class="row"><button class="btn" data-custom-back>Choices</button><button class="btn primary" id="reveal">${more?'Go deeper':'Turn the card over'}</button></div>`
      r.querySelector('[data-custom-back]').onclick=ask
      r.querySelector('#reveal').onclick=()=>{stash();if(more){step++;ask()}else reveal()}
      r.querySelector('[name=answer]').focus()
     }
    }else{
     r.querySelector('#reveal').onclick=()=>{stash();if(more){step++;ask()}else reveal()}
    }
   }
   function reveal(){
    const text=take(),prior=[...l.reviews].reverse().find(v=>v.answer||v.reflection)
    const first=l.revisions[0]
    const earliest=l.reviews.find(v=>v.answer||v.reflection)
    const lived=[...l.events].reverse().find(event=>event.level>=0&&event.note)
    const showEvent=lived&&![prior?.answer,prior?.reflection].includes(lived.note)&&[4,5].includes(phase)
    const bridgeText=bridge(l)
    const r=pane(phase===5?'Then and now':'Turn the card over',`
     ${text?`<div><div class="tiny">Your words today</div><p class="echo pre">${esc(text)}</p></div>`:''}
     <div><div class="eyebrow">${demo?'One possible lesson':'The lesson you kept'}</div><h3 class="study-question">${esc(l.text)}</h3></div>
     ${phase===5&&first?`<div><div class="tiny">Your first version</div><p class="pre">${esc(first.text)}</p></div>`:''}
     ${phase===5&&earliest&&earliest!==prior?`<div><div class="tiny">Your first response · ${format(earliest.date)}</div><p class="pre echo">${esc(earliest.answer||earliest.reflection)}</p></div>`:''}
     ${showEvent?`<div><div class="tiny">From a real choice · ${format(lived.date)}</div><p class="pre echo">${esc(lived.note)}</p></div>`:''}
     ${prior?`<div><div class="tiny">Your words · ${format(prior.date)}</div><p class="pre echo">${esc(prior.reflection||prior.answer)}</p></div>`:''}
     ${bridgeText?`<p class="muted">${esc(bridgeText)}</p>`:''}
     ${phase===5?'<p>Where would you disagree with your earlier self? What did they understand that you still need?</p>':''}
     ${directions(c,esc)}
     <div class="row">
      <button class="btn" data-prev>Back</button>
      ${demo?keep?'<button class="btn primary" id="keep">Keep this card</button>':btn(fromDeck?'Finish preview':'Back to proposals','close','primary'):
      '<button class="btn primary" data-respond>How did this land? '+icon('arrow')+'</button>'}
     </div>
     ${phase!==1?'<button class="link" data-challenge>Challenge this lesson →</button>':''}
     ${demo?`<div class="tiny">Try another encounter</div>${stageLinks(phase)}`:''}`)
    r.querySelector('[data-prev]').onclick=ask
    if(demo){
     if(keep)r.querySelector('#keep').onclick=()=>{
      const prior=db.lessons.find(x=>x.text===l.text)
      if(prior){api.openLesson(prior.id);return api.toast('This lesson is already in your deck.')}
      if(commit(d=>d.lessons.unshift(l))){render();api.openLesson(l.id)}
     }
     r.querySelectorAll('[data-preview-stage]').forEach(b=>b.onclick=()=>change(Number(b.dataset.previewStage)))
    }else r.querySelector('[data-respond]').onclick=respond
    const challenge=r.querySelector('[data-challenge]')
    if(challenge)challenge.onclick=()=>{
     if(demo)return change(1)
     const box=pane('A serious objection',`<h3 class="study-question">${esc(promptAt(l,1).question)}</h3>
       ${field('Does your lesson survive? · Optional','counter',answers[4]||'','What would change your mind?',3,'maxlength="4000"')}
       <div class="row"><button class="btn" data-prev>Back</button><button class="btn primary" data-respond>Consider my response</button></div>`)
     const stash=()=>{answers[4]=box.querySelector('textarea').value}
     box.querySelector('[data-prev]').onclick=()=>{stash();reveal()}
     box.querySelector('[data-respond]').onclick=()=>{stash();respond()}
    }
   }
   let grade='',reflection=''
   function respond(){
    const r=pane('What changed for you?',`
     <p class="muted small">Choose the closest description. You can leave this open. There’s no score.</p>
     <div class="ratings">${responses.map(([key,label])=>`<button class="option" data-grade="${key}" aria-pressed="false">${label}</button>`).join('')}</div>
     <div data-reflect class="stack" hidden></div>
     <div class="row"><button class="btn" data-prev>Back</button>${phase===4?'<button class="link" data-later>No opportunity yet</button>':''}</div>`)
    const panel=r.querySelector('[data-reflect]')
    const buttons=[...r.querySelectorAll('[data-grade]')]
    function select(key){
     if(key!==grade)reflection=''
     grade=key
     buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.grade===key)))
     const next=forecast(l,key)
     panel.innerHTML=field((phase===5?'Write back to your earlier self. ':'')+responses.find(v=>v[0]===key)[2]+' · Optional','reflection',reflection,'One line for your future self…',2,'maxlength="4000"')+
      `<div class="between"><p class="small muted">Next · ${phases[next.phase]} · ${format(next.due)}</p>
       <button id="save-return" class="btn primary">Save response</button></div>`
     panel.hidden=false
     panel.querySelector('textarea').oninput=e=>reflection=e.target.value
     panel.querySelector('#save-return').onclick=save
     panel.scrollIntoView({block:'nearest'})
    }
    buttons.forEach(b=>b.onclick=()=>select(b.dataset.grade))
    if(grade)select(grade)
    r.querySelector('[data-prev]').onclick=reveal
    const later=r.querySelector('[data-later]')
    if(later)later.onclick=()=>{
     if(!commit(d=>deferApplication(d.lessons.find(x=>x.id===l.id))))return
     close();render();api.toast('No opportunity recorded. Check again on '+format(lookup(l.id).due)+'.')
    }
   }
   function save(){
    const answer=take()
    const branch=c.branches[choice]
    const prompts=[promptAt(l,phase).question]
    if(phase===0)prompts.push(branch?.question,c.followup,c.personal)
    if(answers[4])prompts.push(promptAt(l,1).question)
    const detail={grade,answer,reflection:reflection.trim(),choice:branch?.choice||'',question:prompts.filter(Boolean).join('\n\n')}
    if(!commit(d=>finish(d.lessons.find(x=>x.id===l.id),detail)))return
    render()
    const item=lookup(l.id),revision=['changed','disagree'].includes(grade)
    const r=dialog('Return to zero',`<div class="study done stack">
     <div class="study-sky" aria-hidden="true"><i></i></div>
     <div class="eyebrow">Response saved</div>
     <h3 class="study-question">${revision?'What would you keep, change or let go?':'What will you give your attention to now?'}</h3>
     <p class="muted">Next · ${phases[item.phase]} · ${format(item.due)}</p>
     ${revision?`<div class="row"><button class="btn primary" data-debate>Prepare ChatGPT debate</button>${btn('Revise card','reviseCard:'+l.id)}${link('Archive','archive:'+l.id)}</div>`:
      `<div>${link('Set a real-world intention →','intent:'+l.id)}</div>`}
     <div class="row">${pos+1<ids.length?`<button class="btn primary" data-next>Next card ${icon('arrow')}</button>`:''}${btn('Done','close',revision||pos+1<ids.length?'':'primary')}</div></div>`)
    if(revision)r.querySelector('[data-debate]').onclick=()=>api.debate(l.id,reflection||answer)
    if(pos+1<ids.length)r.querySelector('[data-next]').onclick=()=>{pos++;present()}
   }
   ask()
  }
  present()
 }
 return {trial,review,commands:{sample,review}}
}

export function directions(c,esc){
 return `<div class="directions">
  <div><b>0</b><div><div class="tiny">Leave open</div>${esc(c.zero||'What can you leave undecided?')}</div></div>
  <div><b>1</b><div><div class="tiny">Choose</div>${esc(c.one||'What do you want to do next?')}</div></div>
 </div>`
}
function stageLinks(phase){
 return `<div class="tabs">${phases.map((s,i)=>`<button data-preview-stage="${i}" aria-pressed="${phase===i}">Day ${milestones[i]} · ${s}</button>`).join('')}</div>`
}
