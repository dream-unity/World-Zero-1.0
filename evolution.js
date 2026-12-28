// Every card is also a journal lesson. Legacy lessons enter at their next due
// date and keep their old review and check-in history.
import {day,after,makeLesson,recordEvent} from './core.js'
export const phases = ['Recollection','Opposition','Reversal','Transfer','Application','Maturation']
export const milestones = [1,3,7,14,30,90]
export const responses = [
 ['mind','I remember this intellectually','What has the idea left out of the experience?'],
 ['felt','I feel what this means again','What could this feeling help you notice?'],
 ['seen','I recognised this in my life','What gave it away in the moment?'],
 ['acted','I acted differently because of it','What happened after you chose differently?'],
 ['changed','My understanding has evolved','What would you say differently now?'],
 ['disagree','I no longer agree with this','What makes the earlier lesson difficult to defend?']
]
export function unpack(l){
 return {...l.card, lesson:l.text,scene:l.cue,one:l.action,objection:l.exception,branches:l.card?.branches||[]}
}
function fields({lesson,scene='',one='',objection='',...card}){
 return {text:lesson.trim(),cue:scene,action:one,exception:objection,card}
}
export function createCard(card){
 const data=fields(card)
 return {...makeLesson(data),card:data.card,phase:0}
}
export function revise(l,card,today=day()){
 const next=fields(card)
 if(['text','cue','action','exception'].every(k=>l[k]===next[k]) && JSON.stringify(l.card)===JSON.stringify(next.card))return
 l.revisions.push({date:today,text:l.text,cue:l.cue,action:l.action,exception:l.exception,card:l.card})
 Object.assign(l,next,{phase:0,due:today,stage:-1,level:0})
}
export function titleFor(l){
 return l.card?.title||l.tags[0]||'A moment to return to'
}
export function promptAt(l,i){
 const c=unpack(l)
 const prompts=[
  c.question||'Before you explain it, what did you notice? What mattered to you in that moment?',
  c.objection||'Imagine someone you respect thinks this lesson could hurt you. In what situation would they have a good case?',
  c.reversal||'Imagine getting the opposite outcome. What would you still choose for yourself, and what would you change?',
  c.transfer||'A close friend faces a similar choice in a completely different part of life. Which detail would change your advice?',
  c.application||'Think of the last time you could have used this. What did you notice in time to change your next move?',
  c.maturation||'What have you lived through since then that the person who formed this lesson couldn’t yet understand?'
 ]
 let line=prompts[i]
 if(i===4&&c.application)line+='\n\nHas anything like this happened since your last review? What did you actually do?'
 if(i===1 && !line.includes('?'))line+=' What weight would you give this objection?'
 return {scene:i===0?c.scene:'',question:line}
}
export function forecast(l,grade,today=day()){
 const phase=l.phase??0
 if(grade==='disagree')return {phase:1,due:after(1,today)}
 if(grade==='changed')return {phase:5,due:after(1,today)}
 if(l.due>today)return {phase,due:l.due}
 if(phase===5)return {phase:grade==='acted'?5:grade==='seen'?4:grade==='felt'?3:1,due:after({mind:7,felt:14,seen:30,acted:90}[grade],today)}
 // Six first encounters follow a calendar, not a score. A late return doesn't
 // pile up overdue cards. Early practice never consumes a scheduled encounter.
 return {phase:phase+1,due:after(milestones[phase+1]-milestones[phase],today)}
}
export function deferApplication(l,today=day()){
 if(l.phase!==4)throw Error('Only a real-world check-in can wait for an opportunity')
 recordEvent(l,-1,'','',today)
 if(l.due<=today)l.due=after(3,today)
}
export function finish(l,{grade,answer='',reflection='',choice='',question=''},today=day()){
 const rating=responses.find(([key])=>key===grade)
 if(!rating)throw Error('Unknown response')
 const phase=l.phase??0
 const next=forecast(l,grade,today)
 l.reviews.push({kind:phases[phase],date:today,grade:rating[1],response:grade,answer,reflection,choice,question,then:l.text})
 Object.assign(l,next)
 if(grade==='seen'||grade==='acted'){
  l.level=grade==='seen'?3:5
  l.events.push({date:today,level:l.level,note:reflection||answer,source:''})
 }
 if(grade==='disagree'||grade==='changed')l.level=7
}
// Appears only AFTER unaided reflection. It refers to the last personal
// response and carries its unresolved question into the next encounter.
export function bridge(l){
 const r=l.reviews.at(-1)
 if (!r?.response)return ''
 return {
  mind:'Last time the words came easily. Where does your experience resist them?',
  felt:'Does this still make sense now, even if the feeling has faded?',
  seen:'You recognised a moment like this. What could you do one breath earlier?',
  acted:'You tried another way. What did the consequences teach you?',
  changed:'Which part of the earlier insight deserves to survive your revision?',
  disagree:'You challenged this lesson. What is the strongest part of it that you can still defend?'
 }[r.response]||''
}
