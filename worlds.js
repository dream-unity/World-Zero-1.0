// Paired situations share a setting. The user responds to each before seeing a reading.
// No journal data is embedded here. Only an explicit save adds a lesson to Flashcards.
function pair(title, scene, a, b, question, readingA, readingB, open, lesson, cue, action, exception, tag) {
  return {title, scene, details:[a,b], question, readings:[readingA,readingB], open, lesson, cue, action, exception, tag};
}

const worlds = [
  {name:'Connection', tag:'Reciprocity', cases:[
    pair('An invitation',
      'You invite someone for coffee on Thursday. They reply warmly.',
      '“I can’t make Thursday.”', '“I can’t make Thursday. Would Saturday work?”',
      'How would you respond? What would you leave undecided?',
      'I can accept the reply gracefully. I have enough information to stop proposing dates.',
      'I can check whether Saturday works for me. There is now a plan we can make together.',
      'How they feel about me, and why Thursday didn’t work.',
      'I can respect an answer without knowing every reason behind it.',
      'An invitation receives an uncertain reply.',
      'Look for a step we are both taking before investing in another plan.',
      'A clear refusal closes the invitation. I do not need to look for a hidden signal.', 'Uncertainty'),
    pair('The reading group',
      'Three people agree to start a reading group with you. At the end of the month, the next meeting still has no date.',
      'You have arranged every meeting so far.', 'Everyone has taken a turn arranging meetings.',
      'Would you arrange the next one? Why?',
      'I could ask whether someone else wants to host and allow the group to pause if nobody volunteers.',
      'Taking another turn could be a fair contribution to a shared routine.',
      'Whether a quiet month says anything about how much the others value me.',
      'Look at how effort is shared across time before interpreting one quiet moment.',
      'I feel responsible for keeping a group going.',
      'Check the recent pattern and ask for the contribution I need.',
      'I may be happy to organise alone when I chose that role freely.', 'Effort'),
    pair('The repair',
      'A collaborator missed a deadline and has apologised. You are considering another project together.',
      'They promise to do better.', 'They propose weekly check-ins and send their first draft early.',
      'How much responsibility would you share this time?',
      'I can appreciate the apology and start with a small, reversible commitment.',
      'A concrete change gives me a reason to try the new process and see how it holds up.',
      'Whether the next project will go perfectly.',
      'An apology can repair goodwill while repeated choices rebuild trust.',
      'I need to decide how much to entrust to someone after a missed commitment.',
      'Choose a first step proportionate to the change I have seen.',
      'I can still decline if the possible cost is too high.', 'Trust')
  ]},
  {name:'Purpose', tag:'Purpose', cases:[
    pair('A new café',
      'The food is excellent. The room is so loud that conversation is difficult.',
      'You came to try the food.', 'You came to find a quiet place to catch up with a friend.',
      'Would you return for the same reason?',
      'I can enjoy the meal and come back when I want to try a different dish.',
      'I can recommend the food and choose somewhere quieter for this particular conversation.',
      'Whether the café deserves a single overall verdict.',
      'A place can serve one purpose beautifully while making another difficult.',
      'I am carrying a judgment from one situation into another.',
      'Name the purpose and check which part of the experience actually matters to it.',
      'Some conditions, such as a barrier to access, may matter across many purposes.', 'Environment'),
    pair('An open afternoon',
      'You spend two hours wandering through a library and discover an unexpected book. You leave without writing a page.',
      'You reserved the afternoon to explore an unfamiliar field.', 'You reserved the afternoon to finish a draft due tomorrow.',
      'What did you gain, and what would you do next?',
      'I can note the question the book opened up and follow it while my curiosity is fresh.',
      'I can keep the title for later, then protect the time still available for the draft.',
      'How valuable the book might eventually become.',
      'I can preserve a discovery and still honour the commitment it interrupted.',
      'Something interesting appears during a planned task.',
      'Decide whether to follow it now or capture it for a time I choose.',
      'Exploration itself may be the task I set out to do.', 'Curiosity'),
    pair('The long way home',
      'You can walk home along a river. It takes twenty minutes longer than the usual route.',
      'You promised to call a friend in ten minutes and have no reception on the river path.',
      'You promised to call a friend in an hour and have no reception on the river path.',
      'Which way would you go? What might you be protecting?',
      'I can protect the agreed call time by taking the usual route, or contact my friend before changing the plan.',
      'If the walk leaves time for the call, I can give myself the extra time outside.',
      'Whether taking the quicker route is always more productive.',
      'An unhurried choice can fit a commitment when I check the actual constraint.',
      'A pleasant detour competes with a plan.',
      'Check what I promised and how much time is genuinely available.',
      'I can also renegotiate a shared plan if the other person agrees.', 'Time')
  ]},
  {name:'Debate', tag:'Inquiry', cases:[
    pair('A clearer theory',
      'Someone restates your idea with striking precision. They offer no new evidence or objections.',
      'You asked them to help you express the idea.', 'You asked them to find the strongest objection to the idea.',
      'What has the conversation achieved? What would you ask next?',
      'I can check that the clearer wording preserves my meaning, then use it as a starting point.',
      'I can ask for a competing explanation and an observation that would distinguish the two.',
      'Whether the idea is true. A clearer formulation alone cannot settle that.',
      'The value of a reply depends on the work I asked it to do.',
      'A discussion feels productive because my idea sounds clearer.',
      'Check whether I wanted clarification, evidence or a genuine challenge.',
      'A request for clarification may be complete without an argument.', 'Purpose'),
    pair('Two reports',
      'Two reviewers independently write that a new practice routine improves performance. Both cite convincing numbers.',
      'Their numbers come from the same class.', 'Their numbers come from two different classes.',
      'How much would the second report change your confidence?',
      'A second analysis might expose an error, but the same observations still come from one group.',
      'A similar result in another class adds information. I would still check how each class was selected.',
      'Whether the routine would help a new learner in a different setting.',
      'When claims agree, check how many independent observations sit behind them.',
      'Several voices repeat the same conclusion.',
      'Trace the evidence back to its sources before changing my confidence.',
      'Fresh analysis of old observations can still reveal an important mistake.', 'Evidence'),
    pair('One exception',
      'A friend describes a successful project completed without a written plan. You have previously stated a view about planning.',
      '“Every successful project starts with a written plan.”', '“A written plan often helps a team complete a project.”',
      'Would this example make you revise your claim?',
      'If the account fits my definition of success, a single exception defeats the word “every”.',
      'One example can suggest a limit worth exploring. I still need comparisons to judge how often planning helps.',
      'Which features of a project make a written plan useful.',
      'The strength of a claim determines what counts as a counterexample.',
      'An exception seems to undermine a principle I use.',
      'Ask whether the principle claims certainty, a tendency or a possibility.',
      'Even an unusual exception can change a choice if the consequences matter enough.', 'Precision')
  ]},
  {name:'Courage', tag:'Courage', cases:[
    pair('The open mic',
      'You perform a new poem for the first time. The audience is quiet and you feel exposed.',
      'The host asked everyone to save applause until the end.', 'The host made no request about applause.',
      'What can you learn from the silence? Would you perform again?',
      'The silence fits the format. I can give myself credit for finishing the poem.',
      'The silence has several explanations. I can still value the attempt and ask a listener for specific feedback.',
      'What each listener privately thought of the performance.',
      'I can evaluate the courage of an attempt separately from the response it receives.',
      'I feel exposed after trying something in public.',
      'Name the part I chose to practise, then seek useful feedback if I want it.',
      'I can learn from clear feedback without making it a verdict on my worth.', 'Approval'),
    pair('A difficult question',
      'You notice a gap in a group proposal. Speaking about it makes you nervous.',
      'The group is still deciding between approaches.', 'The group has decided and asks for help spotting implementation risks.',
      'How would you raise the concern?',
      'I could ask which option best addresses the gap while there is still time to compare them.',
      'I could describe the risk and offer a small test before the team commits more effort.',
      'Whether the group will agree with me.',
      'I can preserve the point I need to make while adapting how I raise it.',
      'I hesitate to name a concern in a group.',
      'Ask what decision is still open and make the concern useful to it.',
      'A serious concern may justify reopening a decision that appeared settled.', 'Communication'),
    pair('A shared recording',
      'You are keen to publish the first episode of a podcast you recorded with a friend. You feel nervous about being heard.',
      'Your friend has approved this cut for publication.', 'Your friend has asked to review this cut before publication.',
      'What is the next step you can take with integrity?',
      'I can decide whether I am ready to release the approved episode, even if I still feel nervous.',
      'I can send the cut for review and wait. Publishing now would override a choice that belongs to both of us.',
      'How listeners will respond.',
      'Acting through my own discomfort and respecting someone else’s boundary can coexist.',
      'I want to push through hesitation on a shared project.',
      'Separate my own fear from decisions that require someone else’s agreement.',
      'I can take a private preparatory step while waiting for agreement.', 'Boundaries')
  ]},
  {name:'Uncertainty', tag:'Uncertainty', cases:[
    pair('A train connection',
      'Your train is delayed. A later service will definitely get you there. The platform display is still updating.',
      'You are meeting a friend who is happy to wait.', 'You are meeting a friend who has only fifteen minutes before leaving town.',
      'Would you wait for better information? What would you do first?',
      'I can send an update and wait for a more reliable estimate.',
      'I can contact my friend now to discuss a different meeting point or a call while there is still time.',
      'The exact length of the delay.',
      'I can make a useful decision before resolving uncertainty if waiting would close an option.',
      'I am waiting for certainty as a decision window narrows.',
      'Identify a reversible step that preserves the options I care about.',
      'If waiting is inexpensive and better information is imminent, I can wait.', 'Timing'),
    pair('A surprising score',
      'A timed exercise goes unusually well after you change your study routine.',
      'You have practised these exact questions before.', 'These questions are new to you.',
      'What does this tell you about the new routine?',
      'Familiarity could explain the result. I can try a fresh set before drawing a broad conclusion.',
      'The result is encouraging evidence of transfer. I would still compare more than one session.',
      'How much of the change the routine itself caused.',
      'A result is more informative when I can distinguish improvement from familiarity.',
      'One encouraging result tempts me to settle on an explanation.',
      'Try a comparable task with one possible explanation removed.',
      'If the goal is to remember these exact items, familiarity is part of success.', 'Learning'),
    pair('The empty room',
      'You arrive at a workshop and find the room empty. You start to wonder whether the organiser forgot to tell you something.',
      'Your ticket shows a start time ten minutes from now.', 'Your ticket shows a start time an hour ago.',
      'What would you check before settling on an explanation?',
      'I can check the room number and wait until the scheduled start before assuming a change.',
      'I can check for an updated venue or contact the organiser now. Waiting here may cost the rest of the session.',
      'The organiser’s intentions.',
      'Timing can change the cost of waiting without revealing anyone’s motives.',
      'An unexpected absence starts to feel personal.',
      'Check one concrete detail that could change my next step.',
      'If I already have the information needed to act, I can stop investigating.', 'Interpretation')
  ]},
  {name:'Release', tag:'Attention', cases:[
    pair('The unfinished song',
      'You have listened to the same recording five times tonight. You are considering one more listen.',
      'You can name a transition you want to test.', 'You cannot name anything you would test differently.',
      'What would make another listen worth your attention?',
      'I can try one change at that transition, compare it with the original, then stop.',
      'I can close the recording and return with fresh ears if a question emerges.',
      'Whether a better version of the song is possible.',
      'Before repeating a review, ask what new distinction it could reveal.',
      'I feel drawn to repeat an analysis that is no longer changing.',
      'Name one test or release the question for now.',
      'I can choose to listen simply because I enjoy the music.', 'Reflection'),
    pair('A message revisited',
      'You have already replied to a difficult message. Later, you find yourself rereading the exchange.',
      'A new message changes the date you agreed on.', 'There has been no new message.',
      'What still needs your attention?',
      'I can confirm the new date without reopening every disagreement.',
      'I can check whether I owe any action. If I have done my part, I can let the unanswered parts remain open.',
      'Whether the other person sees events exactly as I do.',
      'I can attend to a new fact without reliving an entire exchange.',
      'A past conversation keeps pulling at my attention.',
      'Identify what changed, respond to what matters and leave the rest open.',
      'A new insight of my own may also warrant a repair or clarification.', 'Closure'),
    pair('The old route',
      'You have taken a familiar detour for months because the direct path was closed. Today you reach the fork again.',
      'The closure sign is still in place.', 'A new sign confirms the path has reopened.',
      'What would you keep from your previous experience?',
      'I can take the detour. The original constraint is still present.',
      'I can compare the two routes afresh. The detour might still be the more enjoyable walk.',
      'Which route I will prefer tomorrow.',
      'Preserve the reason for an old choice so I can recognise when that reason changes.',
      'I am about to repeat a familiar response automatically.',
      'Check whether the condition that made it useful still holds.',
      'A habit may now serve another purpose worth keeping.', 'Habit')
  ]}
];

// Ask for transfer in a new domain without assuming that the same choice still fits.
const transfer = {
  'An invitation':'A magazine declines an article but asks to see your next one. What would you do with that invitation?',
  'The reading group':'One teammate had a very quiet week. How far back would you look before changing how the team divides work?',
  'The repair':'A service you stopped using says its delays are fixed. What small test would give you useful evidence?',
  'A new café':'A fast-paced class frustrated you as a beginner. Would you revisit it for revision?',
  'An open afternoon':'An unexpected conversation interrupts a planned walk. Which part of your original intention still matters?',
  'The long way home':'A friend offers a spare concert ticket on a busy evening. What would you check before answering?',
  'A clearer theory':'A colleague praises the clarity of your proposal. What question about the plan is still untested?',
  'Two reports':'Three travel guides recommend the same route using identical wording. How much evidence do you have?',
  'One exception':'A normally reliable train is late today. Which conclusion about future journeys would go too far?',
  'The open mic':'You speak a new language to a stranger who responds in English. What part of your attempt would you still value?',
  'A difficult question':'You disagree with the destination on a group trip already booked. Which decision is still open?',
  'A shared recording':'You are ready to show a group photograph at an exhibition. What is yours to decide?',
  'A train connection':'You can hold a room for a gathering while people check their calendars. When is it worth waiting?',
  'A surprising score':'An audience loves your second talk on a familiar topic. How would you test your speaking skills on a new subject?',
  'The empty room':'A shared document is blank when you open it. What would you check before assuming the work was missed?',
  'The unfinished song':'You have rewritten the same paragraph five times. What would make a sixth pass worthwhile?',
  'A message revisited':'An old project reopens with a changed deadline. What needs revisiting and what can remain settled?',
  'The old route':'You still follow a study timetable designed for an earlier exam. What is it doing for you now?'
};

// In-memory drafts let the learner switch worlds without sharing answers with the site.
const drafts = new Map();
const chosen = worlds.map(() => 0);
let current = 0;
export function resetWorlds(){drafts.clear();chosen.fill(0);current=0}
const keyFor = (w,c) => w + '/' + c;
function draftFor(w,c) {
  const key = keyFor(w,c);
  if (!drafts.has(key)) {
    const {lesson, cue, action, exception} = worlds[w].cases[c];
    drafts.set(key, {step:0, seen:false, answers:['',''], silent:[false,false],
      edit:{text:lesson,cue,action,exception}, saved:false, expanded:false, application:''});
  }
  return drafts.get(key);
}

// A small orbital illustration helps distinguish worlds without relying on colour alone.
function orbit(index) {
  const angles = [-26, 16, 52, -55, 81, 0];
  const contour = Array.from({length:5}, (_,i) =>
    '<ellipse cx="26" cy="26" rx="'+(3+i*3)+'" ry="15.5"/>').join('');
  return `<svg aria-hidden="true" class="ww-orbit" viewBox="0 0 52 52" width="46" height="46" fill="none" stroke="currentColor">
    <g transform="rotate(${angles[index]} 26 26)">
      <circle cx="26" cy="26" r="15.7" fill="currentColor" fill-opacity=".08"/>
      <g stroke-width=".65" opacity=".62">${contour}</g>
      <ellipse cx="26" cy="26" rx="24" ry="${4+index}" stroke-width="1.15"/>
      <circle cx="5" cy="${24-index/2}" r="2" fill="currentColor" stroke="none"/>
    </g></svg>`;
}

export function renderWorlds(root, api) {
  const esc = api.esc;
  function paint(refocus=false) {
    const w = current, c = chosen[w], subject = worlds[w], test = subject.cases[c];
    const state = draftFor(w,c), i = state.step;
    const field = (key,title,rows=2) => `<label class="ww-field">${title}
      <textarea data-edit="${key}" rows="${rows}" maxlength="1200" ${state.saved?'readonly':''}>${esc(state.edit[key])}</textarea></label>`;
    const seen = n => worlds[n].cases.reduce((count,_,j) => count+Number(!!drafts.get(keyFor(n,j))?.seen),0);
    const picks = (list, active, title) => list.map((v,j) =>
      `<option value="${j}" ${active===j?'selected':''}>${esc(v[title])}</option>`).join('');
    const valid = () => !!(state.answers[i]?.trim() || state.silent[i]);
    const chooser = `<label class="ww-select ww-compact">World
      <select data-world-picker>${picks(worlds,w,'name')}</select></label>
      <label class="ww-select">Setting
      <select data-setting>${picks(subject.cases,c,'title')}</select></label>`;
    const menu = worlds.map((v,j) => `<button type="button" class="ww-pick" data-pick="${j}" aria-pressed="${j===w}">
      ${orbit(j)}<span>${v.name}</span><small aria-label="${seen(j)} of ${v.cases.length} compared">${seen(j)} / ${v.cases.length}</small></button>`).join('');
    const exercise = () => `<div class="ww-scene">
        <h2 id="ww-question">${esc(test.scene)}</h2>
        <div class="ww-detail">${esc(test.details[i])}</div>
      </div>
      <label class="ww-field" for="ww-answer">${i===0?esc(test.question):'What, if anything, changes in your response? Why?'}</label>
      <textarea id="ww-answer" rows="3" maxlength="2500" placeholder="Write your thoughts here…">${esc(state.answers[i])}</textarea>
      <label class="ww-silent"><input type="checkbox" data-silent ${state.silent[i]?'checked':''}> I answered in my head</label>
      <div class="ww-actions">
        ${i?'<button type="button" class="btn" data-back>Back</button>':''}
        <button type="button" class="btn primary" data-forward ${valid()?'':'disabled'}>${i?'Compare responses':'Change one detail'} <span aria-hidden="true">→</span></button>
      </div>`;
    const compare = () => `<div class="ww-compare">
        <div class="ww-kicker">One possible reading</div>
        <h2 id="ww-question">${esc(test.scene)}</h2>
        <div class="ww-both">${test.readings.map((reading,j)=>`<div>
          <div class="ww-signal">${esc(test.details[j])}</div>
          ${state.answers[j].trim()?`<div class="ww-own"><span>Your response</span>${esc(state.answers[j].trim())}</div>`:''}
          <p>${esc(reading)}</p></div>`).join('')}</div>
        <div class="ww-open"><span aria-hidden="true">0</span><div><strong>Leave open</strong>${esc(test.open)}</div></div>
        <div class="ww-open"><span aria-hidden="true">1</span><div><strong>Take forward</strong>${esc(test.lesson)}</div></div>
        <div class="ww-application">
          <div class="ww-kicker">Try it elsewhere</div>
          <label class="ww-field" for="ww-transfer">${esc(transfer[test.title])}</label>
          <textarea id="ww-transfer" rows="2" maxlength="1500" placeholder="Optional practice note…">${esc(state.application)}</textarea>
        </div>
        <details class="ww-editor" ${state.expanded?'open':''}>
          <summary>${state.saved?'Saved to Flashcards':'Adapt this lesson and save'}</summary>
          <form>
            ${field('text','My lesson',3)}${field('cue','When I notice…')}${field('action','I will…')}${field('exception','Where this may change')}
            <div class="ww-tags">${[subject.tag,test.tag].map(t=>`<span>${esc(t)}</span>`).join('')}</div>
            ${state.saved?'':`<button class="btn primary" type="submit">Save to Flashcards</button>`}
          </form>
        </details>
      </div>
      <div class="ww-actions"><button type="button" class="btn" data-back>Back</button>
        <button type="button" class="btn primary" data-transfer>${c+1<subject.cases.length?'Try another setting':'Next world'} <span aria-hidden="true">→</span></button>
      </div>`;
    root.innerHTML=`<section class="ww-root" aria-label="Scenario practice">
      <div class="eyebrow">Perspective practice</div><h1>Worlds</h1>
      <p class="muted ww-intro">One situation, one detail changed. Decide what you would do in each version before comparing them.</p>
      <div class="ww-layout">
        <aside class="ww-menu panel" aria-label="Choose a world"><div class="ww-kicker">Choose a world</div>${menu}</aside>
        <div class="ww-work panel">
          <div class="ww-top"><div class="ww-context">${orbit(w)}<span>${subject.name}</span></div>${chooser}</div>
          <div class="ww-steps" aria-label="Practice progress">${['First scene','One change','Compare'].map((v,j)=>
            `<span ${i===j?'aria-current="step"':''} class="${i>j?'ww-past':''}">${v}</span>`).join('')}</div>
          <div class="ww-body" tabindex="-1" aria-labelledby="ww-question">${i<2?exercise():compare()}</div>
        </div>
      </div>
      <p class="ww-note muted">Practice notes last while this page stays open. Only lessons you save go into Flashcards.</p>
    </section>`;
    const scope = root.querySelector('.ww-root');
    const find = s => scope.querySelector(s);
    function move(world,setting) {
      current=world;
      if (setting!==undefined) chosen[world]=setting;
      paint(true);
    }
    scope.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>move(+b.dataset.pick));
    find('[data-world-picker]').onchange=e=>move(+e.target.value);
    find('[data-setting]').onchange=e=>move(w,+e.target.value);
    if (i>0) find('[data-back]').onclick=()=>{state.step--;paint(true)};
    if (i<2) {
      const advance = find('[data-forward]');
      find('#ww-answer').oninput=e=>{state.answers[i]=e.target.value;advance.disabled=!valid()};
      find('[data-silent]').onchange=e=>{state.silent[i]=e.target.checked;advance.disabled=!valid()};
      advance.onclick=()=>{
        if(!valid()) return;
        state.step++;
        if (state.step===2) state.seen=true;
        paint(true);
      };
    } else {
      const editor=find('details'), form=find('form');
      find('#ww-transfer').oninput=e=>{state.application=e.target.value};
      editor.ontoggle=()=>{state.expanded=editor.open};
      scope.querySelectorAll('[data-edit]').forEach(el=>el.oninput=()=>{
        state.edit[el.dataset.edit]=el.value;
        el.setCustomValidity('');
      });
      form.onsubmit=e=>{
        e.preventDefault();
        if(state.saved) return;
        const text=state.edit.text.trim();
        if(!text) {
          const el=find('[data-edit="text"]');
          el.setCustomValidity('Give the lesson a few words before saving.');el.reportValidity();return;
        }
        const saved=api.saveLesson({...state.edit,text,tags:[subject.tag,test.tag]});
        if(!saved) return;
        state.saved=true;
        state.expanded=false;
        if (root.contains(scope)) paint(true);
        api.toast('Lesson saved to Flashcards');
      };
      find('[data-transfer]').onclick=()=>c+1<subject.cases.length?move(w,c+1):move((w+1)%worlds.length,0);
    }
    if(refocus) {
      const body=find('.ww-body');
      body.focus({preventScroll:true});
      const rect=find('.ww-work').getBoundingClientRect();
      if(rect.top<0 || rect.top>window.innerHeight*.45) find('.ww-work').scrollIntoView({block:'start'});
    }
  }
  paint();
}
