/* Prompting: add one part at a time and see the real recorded answer change. The checks are counted from the answer in code. */
(function(){
const{$,$$,ic,esc,v,steps,code,press,src,table,fmt,TK}=B;
const RV='"Ordered biryani at 8, came at 9:40. Cold. The packing was good though."';
/* the exact words that were sent, in the order they were tried. The task always goes last */
const P=['Write a reply to this review: '+RV,'You are the owner of a small biryani shop in Chennai. ','Your kitchen was short of staff that night. You can offer 20% off the next order. ','Keep it under 40 words, warm, no excuses, one paragraph. ','Example of our style: "Hi Arun, that is not the dosa we are proud of. Your next one is on us. Meena". Sign as Selvam. '];
const NM=['Task','Role','Context','Format','Example'],WHY=['What you want done','Who the model should be','Facts it cannot know','Length, tone and shape','One sample to copy'],K=['chat','rules','docs','rules','skill'];
const full=l=>P.slice(1,l+1).join('')+P[0],ans=l=>REC['pr'+l];
const NOTE=['With only a task, it does not know who is writing or to whom. So it writes a long company email and leaves a blank for you to fill.',
'Now it speaks for the shop, but it knows nothing about that night. It promises a <b>free biryani</b> that nobody agreed to. When a fact is missing, a model often makes one up.',
'The 20% off is real now, because you told it. It is still a long email, and it still has a blank for the name.',
'Short at last, though 40 words is not under 40. Models are poor at counting words, so count in code. You also said no excuses, and it blames the kitchen staffing. It does not know your name, so it left a blank.',
'The best one so far, and it has a real mistake. The customer is not Arun. <b>That name came from your example.</b> A model copies the style of an example, and sometimes its facts too.'];
/* the first three recordings reached their limit of 170 tokens, so those answers were longer in full */
const CUT=3;
/* the checks. Each one reads the answer text and nothing else */
const words=t=>t.trim().split(/\s+/).length;
const CH=t=>{const n=words(t),p=t.trim().split(/\n\s*\n/).length,bl=t.match(/\[[^\]]+\]/g)||[],nm=['Arun','Meena'].filter(x=>new RegExp(`\\b${x}\\b`).test(t));return[
['Under 40 words',n<40,`${n} words`],['One paragraph',p===1,p===1?'1 paragraph':`${p} paragraphs`],['Offers the 20% off',/20\s?%/.test(t),/20\s?%/.test(t)?'found':'not there'],['Signed by Selvam',/\bSelvam\b/.test(t),/\bSelvam\b/.test(t)?'found':'not there'],['No blanks left to fill',!bl.length,bl.length?esc(bl.join(' ')):'none left'],['No name copied from the example',!nm.length,nm.length?nm.join(', '):'none']]};

/* weak prompts to fix. parts: [name, what to add or '' when it is not needed, why] */
const FIX=[
['Email','Write an email about leave.',[['Context','To my manager Revathi. I need leave on 14 and 15 August for my sister\'s wedding in Madurai. Farhan will take my calls.','Without this it must invent the dates, the reason and the name.'],['Format','Under 80 words, polite, with a subject line.','Otherwise you get a page.'],['Role','','You are the one writing, and any leave email sounds the same. A role changes little here.'],['Example','','It has seen many leave emails. An example helps when your style is unusual.']]],
['SQL','Write SQL for top customers.',[['Clear task','Show the 5 customers with the highest total amount in the last 30 days.','Top by what, how many, and over which days? It would have to guess.'],['Context','MySQL 8. Table orders(id, customer_id, city, amount, created_at). amount is in rupees.','It cannot see your tables. Without the names it invents them, and the query fails.'],['Format','Reply with only the query. No explanation.','Then you can paste it, or a program can run it.'],['Role','','"You are a SQL expert" adds little once the table is there. The column names do the work.']]],
['Chapter notes','Summarise this chapter.',[['Context','I am in class 12 and my exam is on Friday. The chapter is between <chapter> and </chapter>.','A summary for a child and one for an exam are different. The marks show where the chapter starts and stops.'],['Clear task','Use only the chapter. If something is not in it, say so.','This stops it from mixing in other things it has read.'],['Format','10 points of one line each, then 3 questions that may come in the exam.','You get something you can revise from.'],['Role','','Telling it who you are helps more here than telling it who it is.']]],
['Resume line','Improve my resume line: I worked on sales data.',[['Context','What I did: cleaned 2 years of sales data in pandas and built a Power BI page. The report now takes 3 hours, not 2 days. The job is data analyst, fresher.','It cannot know what you did. If you do not say, it makes up numbers, and you will be asked about them in the interview.'],['Format','One line, under 25 words, start with a verb. Add nothing that I did not say.','The last part protects you from invented facts.'],['Example','Style: "Built a stock sheet in Excel that cut missed orders by 30%."','It shows the shape: verb, work, result. Check that the 30% does not leak into your line.'],['Role','','A recruiter role is fine, but it cannot supply the missing facts.']]],
['Product text','Write a description for our mango pickle.',[['Context','300 g jar, Avakaya style, made in Guntur with sesame oil, no added colour, ₹180. Buyers are families ordering on a phone.','Now it can write about this pickle, not any pickle.'],['Format','40 to 50 words in simple English. Do not use words like best or world class.','Product text by a model is often too long and full of praise.'],['Example','Style: "Lime pickle, 300 g. Cut by hand, salted for 20 days, then mixed with roasted chilli. Good with curd rice."','One line from your own shop sets the tone better than ten adjectives.'],['Role','','The example already shows how you write. A role adds little after that.']]]];
const PR={blank:['Start empty',['','','','','']],
study:['Explain a topic',['You are a patient maths teacher in a Chennai college.','I am in my first year. I know averages but not calculus.','Under 120 words. One small example with numbers. End with one question for me.','Style: "Think of marks in a class of five..."','Explain standard deviation.']],
order:['Complaint to a shop',['','I bought a mixer from Kumaran Stores, Trichy on 3 March for ₹2,450. It stopped working in 9 days. I have the bill.','Under 70 words, polite but firm. Ask for a new one by Saturday.','','Write a WhatsApp message to the shop.']],
plan:['Plan my week',['','I work 9 to 6, Monday to Saturday. My exam in Python is on 20 June. I can study 1 hour on weekdays and 4 hours on Sunday.','A table with day, topic and minutes. No other words.','','Make a study plan for one week on lists, functions and files.']]};
const TAG=['role','context','format','example','task'];
const marks=x=>`<span class="pm-new">${x}</span>`;

const html=()=>B.lesson('prompt',{h:'Prompting',say:'A prompt is everything you send to the model. Selvam runs a biryani shop and wants a reply to one review. Add the parts one by one and read how the answer changes.',
dev:B.phone(B.chatUI('chatgpt',{title:'ChatGPT',ph:'Ask anything',hello:'What can I help with?'})),
work:`<h3>Build the prompt</h3><div class="pm-bl" id="pmb"></div><p class="pm-hint" id="pmh"></p><p id="pmn" role="status"></p>
<h3 id="pmct"></h3><ul class="pm-ck" id="pmc"></ul>${src('live','The checks are counted from the answer now, in your browser.')}
<div id="pmw"></div><div id="pma"></div><div id="pmx"></div><div id="pmy"></div>`,
f:[['What it is','The text a model reads before it answers. It can hold a task, a role, facts, a format and examples.'],['How it works','The model only continues from what it can see. Each part you add rules out answers you do not want.'],['Where it is used','In every chat, and in every program that calls a model. There the prompt is written once and sent thousands of times.']]})
+B.split('Build your own','Fill only the parts that help. Three good ones beat five weak ones. The tags are optional: they show the model where each part starts and stops, which helps when you paste long text.',
`<div class="ops">${Object.entries(PR).map(([k,p])=>`<button data-pp="${k}">${p[0]}</button>`).join('')}</div>${[['Role','Who should it be?'],['Context','What can it not know?'],['Format','How long, what tone, what shape?'],['Example','One sample in your style'],['Task','What do you want?']].map(([t,h],i)=>`<label class="f"><small>${t}: ${h}</small><textarea class="num pm-ta" rows="2" data-pf="${i}"></textarea></label>`).join('')}<label class="sw pm-sw"><input type="checkbox" id="pmtg">Put tags around each part</label>`,
`<div id="pmbw"></div><div class="pm-out" id="pmbo"></div><div class="pm-run"><button class="b1" id="pmgo">Run it on Gemini</button><p class="note" id="pmgs" role="status">Copy it into any chat app, or save your own key below and run it here.</p></div><div id="pmga"></div>${B.live.box()}`)
+B.split('Fix a weak prompt','Each of these is too thin. Two or three parts would fix it, and one or two would not help. Press the ones you think are missing.',
`<div class="ops">${FIX.map((f,i)=>`<button data-fx="${i}">${f[0]}</button>`).join('')}</div><p class="say pm-q">What is missing?</p><div class="ops" id="pmfp"></div><p class="say" id="pmfs" role="status"></p>`,
`<div class="pm-2"><div><small>Weak</small><p class="pm-pr" id="pmf0"></p></div><div><small>Yours now</small><p class="pm-pr" id="pmf1"></p></div></div><p class="note" id="pmfn"></p><ul class="pm-ck" id="pmfw"></ul>`)
+B.split('System prompt and user prompt','A chat app sends two kinds of text. The system prompt is written once by the person who builds the app: role, rules and format. The user prompt is what the customer types. The model has no memory of its own, so the app sends the system prompt and the whole chat again every time.',
`<label class="f"><small>System prompt</small><textarea class="num pm-ta" rows="4" id="pmsy">You answer customers of Selvam Biryani, Chennai. Open 11 am to 10 pm, closed on Monday. Reply in under 30 words. If you do not know, say so and give the shop number.</textarea></label><div class="ops"><button data-sy="add">${ic('plus')}Next customer message</button><button data-sy="clr">Start again</button></div>${src('demo')}`,
`<div class="pm-ms" id="pmsm"></div><div id="pmsw"></div><div id="pmss"></div>${code(`from google import genai
from google.genai import types

client = genai.Client()

SYSTEM = """You answer customers of Selvam Biryani.
Open 11 am to 10 pm, closed on Monday.
Reply in under 30 words."""

chat = client.chats.create(
    model="gemini-flash-latest",
    config=types.GenerateContentConfig(
        system_instruction=SYSTEM))

print(chat.send_message("Open today?").text)
print(chat.send_message("Parcel for 10?").text)`,'The same thing in Python')}`)
+B.uses('Keep in mind',[['Say what a good answer looks like','Ask yourself how you would check it. Length, tone, names, numbers. Then write those checks into the prompt.'],['Missing facts get invented','A model rarely stops to ask. If it needs a date, a price or a name, give it, or tell it to ask you first.'],['Examples are strong','They fix the style faster than a page of rules. Use made-up names in them, and check that nothing leaks into the answer.']])
+B.quizBox('Five short questions on what you saw above.');

function run(el){
 let lv=0,rn=0;const C=B.chat($('.phone',el),{stop:()=>rn++,state:()=>lv,back:s=>{if(s!==null)set(s,true)},send:async(t,C)=>{const same=[0,1,2,3,4].find(l=>full(l)===t.trim());if(same!==undefined)return set(same);const me=++rn;C.say('me',esc(t));if(B.live.key()){const d=C.dots();try{const r=await B.live.ask(t);if(me!==rn)return;d.remove();C.say('bot',B.md(r)+src('live','A live answer from Gemini, with your key.'))}catch(e){if(me!==rn)return;d.remove();C.say('sys',esc(e.message))}return}
   C.say('sys','This phone plays five recorded answers to one review. Add the next part of the prompt, or write your own prompt further down and run it with your key.')},chip:i=>i===0&&lv<4?set(lv+1):i===0?set(3):set(0)});
 const cmp=()=>$('#pma',el).innerHTML=`<h3>All five answers, side by side</h3>`+table(['Prompt','Tokens in','Words out','Checks'],[0,1,2,3,4].map(i=>{const n=`<span class="pm-nw">${i?'+ ':''}${NM[i]}</span>`,w=words(ans(i));return[i===lv?`<b>${n}</b>`:n,fmt(TK.count(full(i)),0),i<CUT?`${w} or more`:w,`${CH(ans(i)).filter(c=>c[1]).length} of 6`]}));
 const full=l=>[1,2,3,4].filter(i=>i<=l).map(i=>P[i].trim()+' ').join('')+P[0].trim();
 async function set(l,only){if(!only)C.clear();lv=l;const my=++rn,t=ans(l),ck=CH(t),good=ck.filter(c=>c[1]).length;
  /* panel */
  $('#pmb',el).innerHTML=[0,1,2,3,4].map(i=>`<button data-lv="${i}" class="pm-b pm-${K[i]}" aria-pressed="${i<=l}" ${i>l+1?'disabled':''}><i></i><span><b>${NM[i]}</b><small>${WHY[i]}</small></span><em>${esc(P[i].trim())}</em>${ic(i<=l?(i?'x':'check'):'plus')}</button>`).join('');
  $('#pmh',el).textContent=l<4?`Next: add the ${NM[l+1].toLowerCase()}. The parts go in this order because the five answers were recorded in this order.`:'All five parts are in. Press one to take it out again, with the ones after it.';
  $('#pmn',el).innerHTML=NOTE[l];$('#pmct',el).textContent=`${good} of ${ck.length} checks pass`;
  $('#pmc',el).innerHTML=ck.map(([w,ok,x])=>`<li class="${ok?'pm-ok':'pm-no'}">${ic(ok?'circle-check':'circle-x')}<span>${w}</span><b>${x}${l<CUT&&/ words$/.test(x)?' or more':''}</b></li>`).join('');
  B.win($('#pmw',el),{parts:[...[1,2,3,4].filter(i=>i<=l).map(i=>({k:K[i],name:NM[i],text:P[i]})),{k:'chat',name:'Task, with the review',text:P[0]},{k:'answer',name:'Its own answer',text:t}],note:'The model reads the prompt first, then its own answer as it grows. Press a line to read the text.'});
  cmp();
  $('#pmx',el).innerHTML=l===4?`<div class="pm-fix"><h3>How to stop the leak</h3><p>Write the example with a blank, and say where names may come from. Or give two or three examples with different names, so the name is clearly the part that changes.</p><pre tabindex="0">Example of our style: "Hi, that is not the dosa we are proud of. Your next one is on us." Use a customer name only if the review gives one. Sign as Selvam.</pre>${src('demo','This fix is written for the lesson. It was not part of the recorded run.')}</div>`:'';
  $('#pmy',el).innerHTML=code(`from google import genai\n\nclient = genai.Client()\n\nparts = [\n${[1,2,3,4].filter(i=>i<=l).map(i=>`    ${P[i].includes('"')?`'${P[i].trim()}'`:`"${P[i].trim()}"`},   # ${NM[i].toLowerCase()}\n`).join('')}    "Write a reply to this review: " + review,\n]\nr = client.models.generate_content(\n    model="gemini-flash-latest",\n    contents=" ".join(parts))\n\nprint(r.text)\nprint(len(r.text.split()) < 40)   # check it in code`);
  /* phone */
  C.chips(l<4?[`Add the ${NM[l+1].toLowerCase()}`,...(l?['Only the task']:[])]:['Take out the example','Only the task']);if(only)return;
  C.say('me',[1,2,3,4].filter(i=>i<=l).map(i=>i===l?marks(esc(P[i].trim())):esc(P[i].trim())).join(' ')+(l?' ':'')+esc(P[0]),full(l));
  const d=C.dots();await B.wait(500);if(my!==rn)return;d.remove();
  const cut=l<CUT;let b=C.say('bot','');const n=TK.count(t),st=Math.max(2,Math.round(n/45));
  if(!B.quiet())for(let k=st;k<n;k+=st){b.innerHTML=B.md(t.slice(0,Math.ceil(t.length*k/n)));C.down();await B.wait(34);if(my!==rn)return}
  b.innerHTML=B.md(t).replace(/(\[[^\]]+\])/g,'<mark class="pm-bad">$1</mark>').replace(/\bArun\b/,'<mark class="pm-bad">Arun</mark>').replace('kitchen staffing','<mark class="pm-bad">kitchen staffing</mark>').replace('complimentary biryani','<mark class="pm-bad">complimentary biryani</mark>')+(cut?'<span class="pm-cut">The recording stops here, at 170 tokens.</span>':'')+src('rec');C.down();if(l<3)$('.ch-s',el).scrollTop=b.offsetTop-90}

 /* your own prompt */
 const F=[...PR.study[1]];const own=()=>{const tg=$('#pmtg',el).checked;return F.map((x,i)=>x.trim()&&(tg?`<${TAG[i]}>\n${x.trim()}\n</${TAG[i]}>`:x.trim())).filter(Boolean).join(tg?'\n':'\n\n')};
 function build(){const t=own();B.win($('#pmbw',el),{title:'Your prompt',parts:F.map((x,i)=>({k:['rules','docs','rules','skill','chat'][i],name:['Role','Context','Format','Example','Task'][i],text:x.trim()})),note:$('#pmtg',el).checked?`With the tags it is ${fmt(TK.count(t),0)} tokens.`:F[4].trim()?'':'There is no task yet. The model would have to guess what you want.'});$('#pmbo',el).innerHTML=code(t||'Fill in a part on the left.','Your whole prompt')}
 const preset=k=>{press(el,'pp',k);PR[k][1].forEach((x,i)=>{F[i]=x;$(`[data-pf="${i}"]`,el).value=x});build()};
 async function live(){const s=$('#pmgs',el),t=own();if(!t){s.textContent='Fill in at least the task first.';return}if(!B.live.key()){s.textContent='No key is saved yet. Open the box below, paste your Gemini key and save it. Without a key you can still copy the prompt into any chat app.';$('.key',el).open=true;return}
  const b=$('#pmgo',el);b.disabled=true;s.textContent='Gemini is writing.';try{const r=await B.live.ask(t),n=words(r);$('#pmga',el).innerHTML=`<div class="pm-ans">${B.md(r)}</div>${src('live',`A live answer from Gemini, with your key. ${n} words.`)}`;s.textContent='Change one part and run it again. Change only one at a time, so you know what helped.'}catch(e){s.textContent='Gemini did not answer: '+e.message}b.disabled=false}

 /* fix a weak prompt */
 let fi=0;const got=FIX.map(()=>new Set());function fix(k){const[nm,weak,parts]=FIX[fi],g=got[fi],need=parts.filter(p=>p[1]),have=parts.filter(p=>p[1]&&g.has(p[0]));press(el,'fx',fi);
  $('#pmfp',el).innerHTML=parts.map(p=>[p,p[0].length+p[0].charCodeAt(2)]).sort((a,b)=>a[1]-b[1]).map(([p])=>`<button data-fa="${p[0]}" aria-pressed="${g.has(p[0])&&!!p[1]}">${p[0]}</button>`).join('');
  const strong=[weak,...have.map(p=>p[1])].join(' '),done=have.length===need.length;$('#pmf0',el).textContent=weak;$('#pmf1',el).innerHTML=esc(weak)+have.map(p=>' '+marks(esc(p[1]))).join('');
  $('#pmfn',el).innerHTML=`${v(TK.count(weak),'a',0)} tokens before, ${v(TK.count(strong),done?'r':'b',0)} tokens now. ${done?'That is ready to send. The extra tokens cost far less than asking three more times.':`${need.length-have.length} more to find.`}`;
  $('#pmfw',el).innerHTML=have.map(p=>`<li class="pm-ok pm-wd">${ic('circle-check')}<span><b>${p[0]}.</b> ${p[2]}</span></li>`).join('');
  const p=parts.find(p=>p[0]===k);$('#pmfs',el).textContent=p?(p[1]?(done?'You found them all. Try the next one.':'Yes. It is in the prompt now.'):`Not needed here. ${p[2]}`):''}

 /* system and user */
 const MSG=[['Are you open today? It is Monday.','Sorry, we are closed on Monday. We open tomorrow at 11 am.'],['Ok. Can I get a parcel for 10 people tomorrow?','Yes, we can pack for 10. Please call the shop before 10 am to book it.'],['Do you have egg biryani?','I am not sure about egg biryani. Please call the shop and ask.'],['What time do you close?','We close at 10 pm.']];let mi=1;
 function sys(){const s=$('#pmsy',el).value.trim(),L=MSG.slice(0,mi),last=L[mi-1][0],hist=L.slice(0,-1).map(m=>`Customer: ${m[0]}\nShop: ${m[1]}`).join('\n'),cs=TK.count(s),tot=L.reduce((a,_,i)=>a+cs+TK.count(MSG.slice(0,i).map(m=>`Customer: ${m[0]}\nShop: ${m[1]}`).join('\n'))+TK.count(L[i][0]),0);
  $('#pmsm',el).innerHTML=L.map((m,i)=>`<p class="pm-u">${esc(m[0])}</p><p class="pm-s">${esc(m[1])}</p>`).join('');
  B.win($('#pmsw',el),{title:`What is sent with message ${mi}`,parts:[{k:'rules',name:'System prompt',text:s},{k:'memory',name:'The chat so far',text:hist},{k:'chat',name:'User prompt',text:last}]});
  $('#pmss',el).innerHTML=steps([['The system prompt was sent again',`${mi} × ${cs} = ${v(mi*cs,'a',0)} tokens`,mi>1?'Once with each message. Many companies charge less for a part that repeats, which is called prompt caching.':''],['All tokens read so far',`${v(tot,'r',0)} tokens`,'The chat is also sent again, so each message costs more than the last one.']]);$('[data-sy=add]',el).disabled=mi>=MSG.length}

 el.addEventListener('input',e=>{const t=e.target;if(t.dataset.pf){F[+t.dataset.pf]=t.value;press(el,'pp','');build()}if(t.id==='pmtg')build();if(t.id==='pmsy')sys()});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.lv!==undefined){const i=+d.lv;set(i===0?0:i<=lv?i-1:i);$(`[data-lv="${Math.min(i,4)}"]`,el)?.focus({preventScroll:true})}
  if(d.pp)preset(d.pp);if(b.id==='pmgo')live();if(d.fx){fi=+d.fx;fix()}if(d.fa){got[fi].add(d.fa);fix(d.fa)}
  if(d.sy){mi=d.sy==='add'?Math.min(MSG.length,mi+1):1;sys()}});
 B.live.wire(el);set(0);preset('study');fix();sys();TK.load();
 const tk=()=>{build();fix();sys();cmp()};addEventListener('tokens',tk);
 B.pick(el,[
 {q:'With only a role added, the reply promised a free biryani. Why?',o:['The role told it to be generous','It had no facts about what the shop can offer, so it made one up','The review asked for a free biryani'],a:1,why:'A role sets the voice. It does not supply facts. Context does.'},
 {q:'The last reply began with "Hi Arun". Where did Arun come from?',o:['From the review','From an earlier customer that the model remembers','From the example in the prompt'],a:2,why:'Everything in the prompt can leak into the answer, examples too.'},
 {q:'You want a query from the model and it keeps inventing column names. What should you add?',o:['The table name and its columns','A role: "You are a SQL expert"','"Please be careful"'],a:0,why:'It cannot see your database. The names are the missing fact.'},
 {q:'Your app must always reply in under 30 words. Where does that rule go?',o:['In each customer\'s message','In the system prompt','In the last answer'],a:1,why:'The system prompt is yours and goes with every request. The customer does not need to know the rule.'},
 {q:'You changed the role, the format and the example together, and the answer got better. What do you know?',o:['All three helped','The example helped most','Not which one helped'],a:2,why:'Change one part at a time and compare. That is what you did on the phone above.'}]);
 return()=>removeEventListener('tokens',tk)}
LAB.prompt={name:'Prompting',html,run};
})();
