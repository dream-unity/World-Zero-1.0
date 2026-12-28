import {validVoice} from './voice.js'
export const intervals=[1,3,7,14,30,90,180]
export const levels=[
 'Still making sense of it','Understand it in principle','Recognised it afterwards',
 'Noticed it as it happened','Anticipated it before acting','Applied it deliberately',
 'Applied it in a different setting','Found a reason to revise it'
]
export const directions=['Explore','Retain','Strengthen','Weaken','Redirect','Release','Suspend']
export const labels={observed:'Observed',felt:'Felt',inferred:'Inferred',imagined:'Imagined',wanted:'Wanted',unknown:'Still unknown'}
export const uid=()=>crypto.randomUUID()
export function day(d=new Date()){
 return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export function after(n,date=day()){
 const d=new Date(date+'T12:00:00')
 d.setDate(d.getDate()+n);return day(d)
}
export function tagsOf(raw){
 const names=new Map()
 for(const s of (Array.isArray(raw)?raw:raw.split(','))){
  const v=s.trim().replace(/\s+/g,' ')
  if(v&&!names.has(v.toLowerCase()))names.set(v.toLowerCase(),v)
 }
 return [...names.values()]
}
export function fresh(){
 return {format:'zero-world/1',revision:0,experiences:[],lessons:[],intentions:[],resets:[],draft:null}
}
export function makeLesson({text,cue='',action='',exception='',tags=[],sources=[]}){
 return {id:uid(),text:text.trim(),cue,action,exception,tags:tagsOf(tags),sources:[...new Set(sources)],level:0,
  stage:-1,archived:false,due:day(),date:day(),revisions:[],reviews:[],events:[]}
}
export function plan(l,grade,today=day()){
 if(!['again','hard','good','easy'].includes(grade)) throw Error('Unknown review')
 let stage=grade==='again'?0:grade==='hard'?Math.max(0,l.stage-1):Math.min(intervals.length-1,l.stage+(grade==='easy'?2:1))
 // Repeated early practice cannot double-advance the same interval.
 if(l.due>today&&['good','easy'].includes(grade))return {stage:l.stage,due:l.due}
 return {stage,due:after(intervals[stage],today)}
}
export function queue(db,today=day()){
 return db.lessons.filter(l=>!l.archived&&l.due<=today).sort((a,b)=>a.due.localeCompare(b.due)||a.level-b.level)
}
export function recordEvent(l,level,note,source='',today=day()){
 if(!Number.isInteger(level)||level< -1||level>7)throw Error('Choose a level')
 l.events.push({date:today,level,note,source})
 if(level===-1)return
 l.level=level
 if(level===7||level<2){l.due=today;l.stage=-1;l.phase=level===7?1:0}
 else if(level<4)l.due=[l.due,after(1,today)].sort()[0]
}
export const types=['Recollection','Reconstruction','Differentiation','Counterfactual','Perspective','Contradiction','Transfer','Simulation','Generation','Release']
export function promptFor(l,i){
 const cue=l.cue||l.tags.join(' · ')||'a choice you faced'
 const lines=[
  'What did you want to remember when this comes up?',
  'What usually leads up to this moment? Which earlier choice could change it?',
  'What would you observe directly? Which part would be your interpretation?',
  'If your original purpose were reversed, what would you choose instead?',
  'How might another person understand this moment? What remains unknowable?',
  'Find a case where applying the lesson would lead you astray. What changed?',
  'Imagine this pattern at work, in a friendship or while learning. What carries over?',
  'Picture the first ten seconds. What will you notice, say or do?',
  'What small experience could you arrange this week to test your understanding?',
  'Which uncertainty can stay open? What is still worth carrying forward?'
 ]
 return {kind:types[i],cue,question:lines[i]}
}
export function assertDB(db){
 const fail=()=>{throw Error('This is not a compatible Zero World backup. Your current data is unchanged.')}
 const obj=o=>o && typeof o==='object'&&!Array.isArray(o)
 const strings=(o,keys)=>{if(!obj(o)||keys.some(k=>typeof o[k]!=='string'))fail()}
 const arr=a=>{if(!Array.isArray(a)) fail();return a}
 const date=d=>{if(!/^\d{4}-\d\d-\d\d$/.test(d)||day(new Date(d+'T12:00:00'))!==d)fail()}
 const num=(k,min,max)=>{if(!Number.isInteger(k)||k<min||k>max)fail()}
 const refs=a=>{if(arr(a).some(k=>typeof k!=='string'))fail()}
 const ident=id=>{if(typeof id!=='string'||!/^[\w-]{1,80}$/.test(id))fail()}
 if(!obj(db)||db.format!=='zero-world/1'||!Number.isSafeInteger(db.revision))fail()
 const ids=new Set()
 for (const group of ['experiences','lessons','intentions','resets']){
  for (const e of arr(db[group])){
   if(!obj(e)||ids.has(e.id))fail()
   ident(e.id);ids.add(e.id);date(e.date)
  }
 }
 const checkExperience=e=>{
  strings(e,['title','body','release',...Object.keys(labels)])
  ident(e.id);date(e.date)
  arr(e.relations).forEach(r=>{strings(r,['name','before','formed','next','direction']);if(!directions.includes(r.direction))fail()})
 }
 db.experiences.forEach(checkExperience)
 if(db.draft!==null)checkExperience(db.draft)
 for(const l of db.lessons){
  if(l.voice!==undefined&&!validVoice(l.voice))fail()
  if(l.phase!==undefined)num(l.phase,0,5)
  const checkCard=c=>{
   if(c===undefined)return
   if(!obj(c))fail()
   for(const k of ['title','question','reversal','transfer','application','maturation','zero','quote','source','followup','personal']){
    if(c[k]!==undefined&&typeof c[k]!=='string')fail()
   }
   if(c.branches!==undefined){
    if(arr(c.branches).length>6)fail()
    c.branches.forEach(b=>strings(b,['choice','question']))
   }
  }
  checkCard(l.card)
  strings(l,['text','cue','action','exception']);refs(l.tags);arr(l.sources).forEach(ident)
  date(l.due);num(l.stage,-1,6);num(l.level,0,7)
  if(typeof l.archived!=='boolean')fail()
  arr(l.revisions).forEach(r=>{strings(r,['text']);date(r.date);checkCard(r.card);for(const k of ['cue','action','exception'])if(r[k]!==undefined&&typeof r[k]!=='string')fail()})
  arr(l.events).forEach(e=>{strings(e,['note','source']);num(e.level,-1,7);date(e.date)})
  arr(l.reviews).forEach(r=>{strings(r,['answer','kind','grade']);date(r.date)
   for(const k of ['reflection','choice','question','then','response'])if(r[k]!==undefined&&typeof r[k]!=='string')fail()})
 }
 for(const p of db.intentions){
  strings(p,['cue','action','lessonId','check','result'])
  if(p.lessonId)ident(p.lessonId)
  if(p.check)date(p.check)
  if(typeof p.done!=='boolean')fail()
 }
 for(const r of db.resets)strings(r,['keep','release'])
 return db
}
