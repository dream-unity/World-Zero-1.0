import test from 'node:test'
import assert from 'node:assert/strict'
import {after,assertDB,fresh,makeLesson,queue} from './core.js'
import {examples} from './examples.js'
import {pack,parseTransfer} from './transfer.js'
import {createCard,unpack,revise,forecast,finish,phases,milestones,bridge,promptAt,responses} from './evolution.js'
import {restore,backup} from './settings.js'
test('six dated questions, unaided before reveal, repeat and adapt after day 90',()=>{
 for(const card of examples){
  const l=createCard(card),db=fresh()
  db.lessons.push(l)
  const start='2028-02-27'
  l.due=start
  for(let i=0;i<6;i++){
   const date=after(milestones[i]-1,start)
   assert.equal(l.due,date)
   assert.equal(l.phase,i)
   assert.equal(queue(db,date)[0],l)
   const front=promptAt(l,i)
   assert.ok(front.question && !JSON.stringify(front).includes(l.text))
   if(i)assert.equal(front.scene,'')
   finish(l,{grade:'mind',answer:'my thought '+i,question:front.question},date)
   assert.equal(l.reviews.at(-1).kind,phases[i])
   assertDB(db)
   assert.deepEqual(queue(db,date),[])
   assert.deepEqual(forecast(l,'felt',date),{phase:l.phase,due:l.due})
  }
  assert.equal(l.phase,1)
  assert.equal(l.due,after(96,start))
  assert.equal(l.events.length,0)
  assert.deepEqual(parseTransfer(pack([unpack(l)])),[card])
 }
})
test('emotional responses are distinct, no evidence of application is inferred from recall or feeling',()=>{
 const bridges=new Set()
 for(const [grade] of responses){
  const l=createCard(examples[1])
  finish(l,{grade,answer:'before',reflection:'after'})
  bridges.add(bridge(l))
  assert.equal(l.events.length,['seen','acted'].includes(grade)?1:0)
  if(grade==='disagree'||grade==='changed'){
   assert.equal(l.level,7)
   assert.equal(l.due,after(1))
   assert.equal(l.phase,grade==='changed'?5:1)
  }
 }
 assert.equal(bridges.size,6)
})
test('a new version keeps the original lesson, answers, dates and sources under one ID',async()=>{
 const db=fresh(),l=createCard(examples[0])
 db.lessons.push(l)
 const id=l.id,old=l.text
 finish(l,{grade:'acted',answer:'A changed choice'})
 revise(l,{...unpack(l),lesson:'A better lesson'})
 assert.equal(l.id,id)
 assert.equal(l.reviews[0].then,old)
 assert.equal(l.revisions[0].text,old)
 assert.equal(l.phase,0)
 assert.equal(l.due,db.lessons[0].date)
 assert.deepEqual(await restore(await backup(db,'test-passphrase'),'test-passphrase'),db)
 for(const bad of [{phase:6},{card:{branches:"wrong"}},{card:{title:[]}}]){
  assert.throws(()=>assertDB({...db,lessons:[{...l,...bad}]}))
 }
})
test('existing cards remain usable without overwriting the journal',()=>{
 const l=makeLesson({text:'Past insight',sources:['abc']})
 l.reviews.push({kind:'Perspective',grade:'Hard',answer:'Originally',date:l.date})
 const db=fresh()
 db.lessons.push(l)
 finish(l,{grade:'felt',answer:'Another thought'})
 assert.equal(l.phase,1)
 assert.equal(l.reviews[0].grade,'Hard')
 assert.equal(l.reviews[1].kind,phases[0])
 assert.deepEqual(l.sources,['abc'])
 assertDB(db)
})

test('an opportunity can wait without losing the earlier observation',async()=>{
 const {deferApplication}=await import('./evolution.js')
 const l=createCard(examples[2])
 l.level=3
 assert.throws(()=>deferApplication(l))
 l.phase=4
 deferApplication(l)
 assert.equal(l.level,3)
 assert.equal(l.phase,4)
 assert.equal(l.due,after(3))
 assert.equal(l.events[0].level,-1)
})
