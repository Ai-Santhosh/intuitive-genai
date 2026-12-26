/* Better prompting: four ways to fix a prompt that keeps failing, each with a real before and after, and code that checks the answer. */
(function(){
const{$,$$,ic,esc,v,steps,code,ops,press,src,bars,fmt,pct,inr,TK,rnd}=B;
const MSG='"Hi, this is Farhan. 2 packets of milk were missing from order 48213, please refund to UPI"',QN='A shop sells pens at 3 for ₹20. I buy 12 pens, then return 3 and get their money back. Then I pay ₹15 for a notebook. How much did I spend in total?';
/* the exact words that were sent. n is the most tokens the answer was allowed */
const T={
few:{w:'Few-shot',i:'copy',lab:['No examples','Three examples'],n:[90,8],p:['Label this message: "Rider was polite but the milk leaked everywhere"','Label each message with one word: PRAISE, COMPLAINT or MIXED.\n"Super fast, thank you" -> PRAISE\n"Never came" -> COMPLAINT\n"Late, but the rider called me" -> MIXED\n"Rider was polite but the milk leaked everywhere" ->'],
 say:['The task says "label", but not which labels. So the model describes the message instead. A program cannot count that.','Three solved examples show the labels and the shape. This is called few-shot prompting. With no example it is zero-shot.']},
cot:{w:'Step by step',i:'footprints',lab:['Only the number','Step by step'],n:[12,220],p:[QN+' Reply with only the number.',QN+' Work step by step in short lines, then give the final answer.'],
 say:['We allowed 12 tokens, which is plenty for a number. The model used them all to say that it needs to think. The sum has four steps, and it had no room to do them.','Each line it writes becomes something it can read for the next line. It even slips on the returned pens, sees it, and corrects itself. The last line is right.']},
json:{w:'JSON output',i:'code',lab:['Get the details','Reply with only JSON'],n:[120,90],p:['Get the details from this message: '+MSG,'Get the details from this message. Reply with only JSON, no other words, with the keys name, order_id (number), item, quantity (number), wants. '+MSG],
 say:['Nice for a person, useless for a program. The next answer may use other words, another order or another smiley.','JSON is text in a fixed shape that every programming language can read. Name the keys and say which ones are numbers.']},
ctx:{w:'Context',i:'layers'}};
const KEY={few:'fs',cot:'cot',json:'js'},LAB3=['PRAISE','COMPLAINT','MIXED'];
const SCH={name:'text',order_id:'number',item:'text',quantity:'number',wants:'text'};
/* read JSON and compare it with the wanted shape */
const check=s=>{let o;try{o=JSON.parse(s)}catch(e){return{err:e.message,rows:[],ok:false}}if(o===null||typeof o!=='object'||Array.isArray(o))return{err:'',rows:[['It is one object with keys',false,Array.isArray(o)?'a list':'a single value']],ok:false};
 const rows=Object.entries(SCH).map(([k,t])=>{const x=o[k],has=k in o,ok=has&&(t==='number'?Number.isInteger(x):typeof x==='string'&&x!=='');return[`${k} is a ${t==='number'?'whole number':'text'}`,ok,has?JSON.stringify(x):'missing']}),ex=Object.keys(o).filter(k=>!(k in SCH));if(ex.length)rows.push(['No extra keys',false,ex.join(', ')]);return{o,err:'',rows,ok:rows.every(r=>r[1])}};
const list=l=>`<ul class="pt-ck">${l.map(([w,ok,x])=>`<li class="${ok?'pt-ok':'pt-no'}">${ic(ok?'circle-check':'circle-x')}<span>${esc(w)}</span><b>${esc(x)}</b></li>`).join('')}</ul>`;

/* nine pieces that a help desk could put in the window. Long ones are built here so that their token counts are real */
const ASK='My order 48213 took 52 minutes and two packs of curd were missing. What do I get back, and when?';
const RULES='You are the help desk of QuickBasket. Answer in two short sentences. Use only what is given below. If it is not there, say so.';
const ITEMS='Milk 1 L 68,Curd 400 g 42,Bananas 6 48,Apples 1 kg 210,Bread 50,Eggs 12 96,Potato chips 30,Dark chocolate 120,Tomatoes 1 kg 44,Onions 1 kg 38,Basmati rice 5 kg 640,Toor dal 1 kg 168,Sugar 1 kg 48,Salt 1 kg 28,Tea 250 g 145,Coffee 200 g 190,Paneer 200 g 95,Butter 100 g 60,Ghee 500 ml 340,Coconut oil 1 L 265,Idli batter 1 kg 75,Murukku 200 g 65,Mixture 200 g 70,Soap 4 pack 160,Shampoo 180 ml 150,Toothpaste 150 g 98'.split(',');
const PC=[
['ord','Order 48213',1,'Order 48213, customer Kavya, paid by UPI. Placed 7:04 pm, delivered 7:56 pm, 52 minutes. Items: Milk 1 L x 1 at ₹68, Curd 400 g x 2 at ₹42 each, Bread x 1 at ₹50. Rider note: curd not in the bag.'],
['late','Late order rule, 2026',1,'Handbook 2026, delivery time: if an order takes more than 45 minutes, the customer gets a ₹50 coupon.'],
['miss','Missing items and refunds, 2026',1,'Handbook 2026, missing items: the full price of a missing item is refunded. A refund goes back to the same card or UPI account within 3 to 5 working days.'],
['old','Late order rule, 2023',0,'Handbook 2023, delivery time: if an order takes more than 30 minutes, the customer gets a ₹100 coupon.'],
['price','Full price list',0,ITEMS.map((x,i)=>`P${101+i} ${x.replace(/ (\d+)$/,', ₹$1')}, in stock`).join('\n')],
['gps','Rider location log',0,Array.from({length:14},(_,i)=>`19:${String(20+i*2).padStart(2,'0')} lat ${(13.04+i*.0013).toFixed(4)} lon ${(80.23+i*.0009).toFixed(4)} speed ${[0,18,22,0,9][i%5]}`).join('\n')],
['chat','Last month\'s chat with Kavya',0,'Kavya: Do you have idli batter today? Help desk: Yes, 1 kg for ₹75. Kavya: Is it fresh? Help desk: It is made every morning. Kavya: Ok, I will order in the evening. Help desk: Sure. Anything else? Kavya: Do you deliver on Pongal? Help desk: Yes, from 7 am to 12 noon. Kavya: Thank you. Happy Pongal. Help desk: Happy Pongal to you and your family.'],
['about','About the company',0,'QuickBasket began in 2019 with one small store in Velachery, Chennai. Today it has 41 stores in four cities and 900 riders. The company believes in fresh food, fair pay and short waits. In 2024 it opened its first training centre for riders in Guindy.'],
['gold','Gold membership terms',0,'Gold costs ₹99 for 3 months. Members get free delivery on every order and 5% off fruit and vegetables. Gold does not remove the night fee.']];
const LIM=1000;

const NEG=[['Do not write long answers.','Answer in 2 sentences, at most 40 words.','"Long" means different things to different readers. A number does not.'],['Do not be rude.','Thank the customer once, then give the next step.','Now it knows what polite looks like in your shop.'],['Do not make things up.','Use only the notes below. If the answer is not there, reply "I do not know".','It gives the model something true to say when it is stuck.'],['Do not use difficult words.','Write for a class 8 student. Explain any new word in brackets.','A clear reader in mind picks the words for you.'],['Do not talk about other shops.','If they ask about another shop, say: "I can only help with QuickBasket orders."','A ready reply works better than a ban.']];
const RSN={chat:['A chat model','Answer straight away','A customer paid ₹1,240 for 3 items and returns one that cost ₹310. A coupon took 10% off the bill.\n\nStep 1: find the discount on the returned item.\nStep 2: take it away from ₹310.\nStep 3: give the refund on the last line as "Refund: ₹".','A normal chat model starts the answer at once. The steps you write are the only plan it has, so they help.'],
goal:['A reasoning model','Thinks first, then answers','A customer paid ₹1,240 for 3 items and returns one that cost ₹310. A coupon took 10% off the bill.\n\nGoal: a fair refund that treats the coupon correctly.\nRule: never refund more than was paid for the item.\nLast line: "Refund: ₹".','A reasoning model has been trained to write its own steps before it answers. Give it the goal, the limits and the shape of the answer. Your own steps can push it onto a worse path, and "think step by step" adds little.']};
const CP=['Get the details from this message. Reply with only JSON, with the keys name, order_id, item, quantity, wants.','No model needed. A few lines of code look up the price and apply the refund rule.','Write a reply to this customer in under 30 words. Use these facts and no others.'];
const rng=(id,l,min,max,st,x,u='')=>`<div class="rng"><label for="${id}">${l}<b id="${id}v">${x}${u}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${st}" value="${x}"></div>`;

const html=()=>B.lesson('prompt2',{h:'Better prompting',say:'The prompt is clear, and the answer still fails. There are four common fixes. See each one before and after, and let code decide if the answer is good.',
dev:B.phone(B.chatUI('chatgpt',{title:'ChatGPT',hello:'What can I help with?'})),
work:`<div id="ptt">${ops(Object.entries(T).map(([k,t])=>[k,t.w,t.i]),'few','tb')}</div><div class="pt-body" id="ptb"></div>`,
f:[['What it is','A small set of habits: show examples, give room to think, fix the shape of the answer, and choose what goes into the window.'],['How it works','The model copies patterns it can see and builds on words it has already written. These habits put the right pattern and the right facts there.'],['Where it is used','In programs that call a model thousands of times, where one odd answer in a hundred is a real problem.']]})
+B.split('Break the JSON','A program must never trust an answer without a check. This is the recorded one. Break it, and see what the program would do next.',
`<label class="f"><small>The model's reply</small><textarea class="num pt-ed" id="pje" rows="8" spellcheck="false"></textarea></label><div class="ops">${[['q','Drop a quote'],['c','Extra comma'],['t','Words around it'],['w','Number in words'],['m','Key missing'],['r','Undo']].map(([k,w])=>`<button data-bj="${k}">${w}</button>`).join('')}</div><label class="sw pt-sw"><input type="checkbox" id="pjx">First cut away everything outside { and }</label>${src('live')}`,
`<h3 id="pjh" role="status"></h3><div id="pjr"></div><div id="pjt"></div>${code(`from google import genai
from google.genai import types
from pydantic import BaseModel

class Ticket(BaseModel):
    name: str
    order_id: int
    item: str
    quantity: int
    wants: str

client = genai.Client()
r = client.models.generate_content(
    model="gemini-flash-latest",
    contents="Get the details from this message: " + message,
    config=types.GenerateContentConfig(
        response_mime_type="application/json",
        response_schema=Ticket))

t = r.parsed            # a Ticket, already checked
print(t.order_id, t.quantity)   # 48213 2`,'Let the API hold the shape')}<p class="note">With a schema, the API only allows next words that fit the shape. The shape is then safe, unless the answer is cut off by a token limit. The values can still be wrong, so check those too.</p>`)
+B.split('Ask five times, take the majority','The same prompt can give different answers when the temperature is above 0. If most of them agree, that answer is more likely to be right. This is called self-consistency.',
`${rng('pvp','One answer is right',30,99,1,70,'%')}<div class="pt-gap"></div>${rng('pvn','How many answers',1,15,2,5)}<div class="ops"><button data-vo="1">Ask once more</button><button data-vo="500">Ask 500 rounds</button></div><div class="pt-vt" id="pvb"></div><p class="say" id="pvs" role="status"></p>${src('live','Votes are drawn at random in your browser with the chance you set. No model is running.')}`,
`<div id="pvo"></div><h3>More answers, same chance for each</h3><div id="pvc"></div><p class="note" id="pvw"></p>`)
+B.split('One big prompt, or three small ones','A long prompt that reads, decides and writes often misses one of the three. Split it. The answer of one step goes into the next, and you can check in between. This is called prompt chaining.',
`<ol class="pt-ch">${['Read','Decide','Write'].map((w,i)=>`<li><b>${w}</b><p>${CP[i]}</p></li>`).join('')}</ol><div class="ops"><button data-cr="ok">${ic('play')}Run the chain</button><button data-cr="bad">Run it with a bad first step</button></div>`,
`<div id="pcl"></div><h3>Small errors multiply</h3><div class="fs">${['Read','Decide','Write'].map((w,i)=>B.field(`${w}, right in 100`,[95,99,96][i],i?i===1?'b':'':'a',`data-cp="${i}"`)).join('')}</div><label class="sw"><input type="checkbox" id="pcx">Check each step and retry it once</label><div id="pcs"></div>`)
+B.split('Say what to do','A ban tells the model what to avoid and leaves everything else open. Say what you want instead. Press a line to see it turned around.',
`<div class="pt-ng" id="png">${NEG.map((n,i)=>`<button data-ng="${i}" aria-expanded="false"><span>${n[0]}</span></button>`).join('')}</div>`,
`<h3>Reasoning models: give the goal</h3><p>Some models think in writing before they answer. The same job needs a different prompt for them.</p>${ops([['chat','Chat model'],['goal','Reasoning model']],'chat','rs')}<pre class="pt-pr" id="prp" tabindex="0"></pre><p class="note" id="prn"></p>${src('demo')}`)
+B.uses('Keep in mind',[['Fix the cause','Wrong shape: show examples or set a schema. Wrong sum: give it room to think, or let code do it. Wrong fact: put the fact in the window.'],['Keep a list of failures','Save every message that went wrong. Run the new prompt on all of them before you use it, so one fix does not break another.'],['Every fix has a price','Examples and steps add tokens to every call. Five answers cost five times as much. Use them where a mistake costs more.']])
+B.quizBox('Five problems you will meet at work. Pick the best first fix.');

function run(el){
 let tab='few',sd=0,rn=0,stopAt=false;const on=new Set(['price','ord','late']);
 const C=B.chat($('.phone',el),{stop:()=>rn++,state:()=>({tab,sd}),back:s=>{if(s){({tab,sd}=s);panel();C.chips(tab==='ctx'?['Ask with these pieces']:T[tab].lab)}},send:async(t,C)=>{if(tab!=='ctx'){const same=T[tab].p.findIndex(p=>p.trim()===t.trim());if(same>=0)return show(same)};const me=++rn;C.say('me',esc(t));if(B.live.key()){const d=C.dots();try{const r=await B.live.ask(t);if(me!==rn)return;d.remove();C.say('bot',B.md(r)+src('live','A live answer from Gemini, with your key.'))}catch(e){if(me!==rn)return;d.remove();C.say('sys',esc(e.message))}return}
   C.say('sys',tab==='ctx'?'This help desk can answer only the question about order 48213. Choose the pieces and press Ask with these pieces.':'This phone plays recorded answers. Press the weak or the better prompt to see them.')},chip:i=>tab==='ctx'?askCtx():show(i)});
 const cut=t=>stopAt&&tab==='few'&&sd===1?t.split('\n')[0].trim():t;

 async function show(s,quiet){C.clear();sd=s;const t=T[tab],my=++rn,a=REC[KEY[tab]+s];panel();C.chips(t.lab);C.say('me',esc(t.p[s]).replace(/\n/g,'<br>'),t.p[s]);const d=C.dots();await B.wait(450);if(my!==rn)return;d.remove();
  const b=C.say('bot',''),n=TK.count(a),st=Math.max(1,Math.round(n/40));if(!quiet&&!B.quiet())for(let k=st;k<n;k+=st){b.innerHTML=B.md(a.slice(0,Math.ceil(a.length*k/n)));C.down();await B.wait(36);if(my!==rn)return}
  const isJ=tab==='json'&&s===1,over=tab!=='json'&&!(tab==='cot'&&s===1);b.innerHTML=(isJ?`<pre>${esc(a)}</pre>`:B.md(a))+(over?`<span class="pt-cut">The recording stops here, at its limit of ${t.n[s]} tokens.</span>`:'')+src('rec');C.down()}

 function panel(){const t=T[tab],b=$('#ptb',el);press(el,'tb',tab);if(tab==='ctx')return ctx();const a=REC[KEY[tab]+sd],p=t.p[sd];
  let res='';
  if(tab==='few'){const x=cut(a),ok=LAB3.includes(x.trim());res=`<h3>${ok?'The program can use it':'The program cannot use it'}</h3><div class="pt-py"><small>What the program receives</small><pre tabindex="0">${esc(x)}</pre></div>${list([['It is exactly PRAISE, COMPLAINT or MIXED',ok,ok?x.trim():x.length>24?x.slice(0,22)+'…':x],['It has one word',x.trim().split(/\s+/).length===1,`${x.trim().split(/\s+/).length} words`]])}${sd?`<label class="sw"><input type="checkbox" id="pst" ${stopAt?'checked':''}>Stop at the first new line</label><p>${stopAt?'The label is clean now. A <b>stop sequence</b> tells the API to end the answer when a certain text appears. Another way is structured output, where the API allows only your three labels.':'Look closely. The label is right, but the model went on: "Explanation: ...". A program that compares it with MIXED would say no. Turn on the switch.'}</p>`:''}${sd?code(`config = types.GenerateContentConfig(\n    stop_sequences=["\\n"],     # end at the first new line\n    temperature=0)\n\nr = client.models.generate_content(\n    model="gemini-flash-latest",\n    contents=prompt, config=config)\n\nlabel = r.text.strip()\nassert label in {"PRAISE", "COMPLAINT", "MIXED"}`,'The stop sequence in Python'):''}`}
  if(tab==='cot'){const truth=12/3*20-3/3*20+15,m=(a.match(/₹?\s?(\d+(?:\.\d+)?)/g)||[]).map(x=>+x.replace(/[₹\s]/g,'')),last=m.at(-1),ok=last===truth;res=`<h3>${ok?'The answer is right':'There is no answer'}</h3>${list([['The last number in the reply is '+inr(truth),ok,last===undefined?'no number':inr(last)]])}<h3>The sum, done by code</h3>${steps([['12 pens at 3 for ₹20',`12 ÷ 3 × ₹20 = ${v('₹80')}`],['3 pens go back',`3 ÷ 3 × ₹20 = ${v('₹20')}, so ₹80 − ₹20 = ${v('₹60')}`],['Add the notebook',`₹60 + ₹15 = ${v(inr(truth),'r')}`]])}<p>The steps cost ${v(TK.count(REC.cot1),'',0)} tokens of answer. For money, let the model write the sum and let code work it out.</p>`}
  if(tab==='json'){const c=check(a);res=`<h3>${c.ok?'It reads as JSON, and the shape is right':'It is not JSON'}</h3>${c.err?`<div class="pt-py"><small>The error from JSON.parse in your browser</small><pre tabindex="0">${esc(c.err)}</pre></div>`:list(c.rows)}<p>${c.ok?`Now a program can use it: <b>order_id</b> is ${v(String(c.o.order_id),'r')} and <b>quantity</b> is ${v(c.o.quantity,'r')}. Go down one section to break it.`:'JSON.parse is the command that turns such text into data. It stopped at the first letter that does not fit.'}</p>${src('live','Read and checked now, in your browser.')}`}
  const parts=tab==='few'&&sd?[{k:'rules',name:'Task and labels',text:p.split('\n')[0]},{k:'skill',name:'Three examples',text:p.split('\n').slice(1,4).join('\n')},{k:'chat',name:'The new message',text:p.split('\n')[4]}]:tab==='cot'?[{k:'chat',name:'Question',text:QN},{k:'rules',name:'How to answer',text:p.slice(QN.length).trim()}]:tab==='json'?[{k:'rules',name:sd?'Task, keys and format':'Task',text:p.slice(0,p.indexOf('"')).trim()},{k:'chat',name:'Message from Farhan',text:MSG}]:[{k:'chat',name:'Task and message',text:p}];
  b.innerHTML=`<div class="two2 pt-sd">${t.lab.map((l,i)=>`<button data-sd="${i}" aria-pressed="${sd===i}">${ic(i?'circle-check':'circle')}<span>${l}<small>${i?'Better prompt':'Weak prompt'}</small></span></button>`).join('')}</div><p role="status">${t.say[sd]}</p>${res}<div id="ptw"></div>`;
  B.win($('#ptw',el),{parts:[...parts,{k:'answer',name:'Its own answer',text:a}]})}

 /* ---- what to put in the window ---- */
 const tot=()=>TK.count(RULES)+TK.count(ASK)+PC.filter(p=>on.has(p[0])).reduce((a,p)=>a+TK.count(p[3]),0);
 function judge(){const has=k=>on.has(k),n=tot(),need=PC.filter(p=>p[2]),got=need.filter(p=>has(p[0])),useful=got.reduce((a,p)=>a+TK.count(p[3]),0),all=PC.filter(p=>has(p[0])).reduce((a,p)=>a+TK.count(p[3]),0),share=all?useful/all:0;
  if(n>LIM)return{ok:0,h:'It does not fit',t:`This is ${fmt(n-LIM,0)} tokens over the window. A real API sends back an error, or the app quietly drops the oldest part.`,a:'Error: the input is longer than the window.'};
  if(got.length<3){const m=need.filter(p=>!has(p[0]));return{ok:0,h:`A fact is missing: ${m.map(p=>p[1].toLowerCase()).join(' and ')}`,t:'The answer cannot be right if the fact is not in the window. A model may say so, or it may guess.',a:!has('ord')?'I cannot see your order, so I do not know what was missing. Please share the bill.':!has('miss')?`Sorry about that. ${has('late')?'You will get a ₹50 coupon for the delay. ':has('old')?'You will get a ₹100 coupon for the delay. ':''}I do not have the rule for missing items.`:`You will get ₹84 back to your UPI in 3 to 5 working days. ${has('old')?'You also get a ₹100 coupon for the delay.':'I do not have a rule for late orders.'}`}}
  if(has('old'))return{ok:0,h:'Two rules disagree',t:'The rule from 2023 says ₹100, the one from 2026 says ₹50. You must remove the old one. The model cannot know which one your shop follows today.',a:'You will get ₹84 back to your UPI in 3 to 5 working days, and a ₹100 coupon because the order took more than 30 minutes.'};
  if(share<.5)return{ok:0,h:'The facts are buried',t:`Only ${pct(share,0)} of what you added is useful. In this game, less than half fails. Real models have no sharp line, but they do miss facts more often when the window is full of other things. You also pay for all of it.`,a:'You will get a ₹50 coupon for the delay. Curd 400 g is ₹42 and it is in stock.'};
  return{ok:1,h:'Right answer',t:`All three facts are there, and ${pct(share,0)} of what you added is useful. ${on.size===3?'This is the smallest window that works.':'It works, and you could still take something out.'}`,a:'You will get ₹84 back to your UPI in 3 to 5 working days for the two packs of curd. You also get a ₹50 coupon, because the order took more than 45 minutes.'}}
 function ctx(){const b=$('#ptb',el),j=judge();b.innerHTML=`<p>Kavya asks: <b>${ASK}</b> The window holds ${fmt(LIM,0)} tokens. Choose the pieces the model needs, and leave out the rest. This is called <b>context engineering</b>.</p><div class="pt-pc">${PC.map(p=>`<button data-pc="${p[0]}" aria-pressed="${on.has(p[0])}"><span>${ic(on.has(p[0])?'check':'plus')}<b>${p[1]}</b><em>${fmt(TK.count(p[3]),0)} tokens</em></span><small>${esc(p[3].replace(/\n/g,', ').slice(0,86))}…</small></button>`).join('')}</div><button class="b1 pt-go" data-ask="1">Ask with these pieces</button><div id="ptj"></div><div id="ptw"></div>${src('live','Every count is done now on the real text. Press a line above to read it.')}`;
  B.win($('#ptw',el),{limit:LIM,parts:[{k:'rules',name:'Rules',text:RULES},...PC.filter(p=>on.has(p[0])).map(p=>({k:p[0]==='chat'?'memory':'docs',name:p[1],text:p[3]})),{k:'chat',name:'Kavya\'s question',text:ASK}]})}
 async function askCtx(){const my=++rn,j=judge();$('#ptj',el).innerHTML=`<div class="pt-jd ${j.ok?'pt-good':'pt-bad'}" role="status"><h3>${j.h}</h3><p>${j.t}</p></div>`;C.clear();C.say('me',ASK);const d=C.dots();await B.wait(600);if(my!==rn)return;d.remove();const x=C.say('bot',B.md(j.a)+src('demo','Written for this lesson, to show what each window leads to.'));x.classList.add(j.ok?'pt-y':'pt-n')}
 const go=k=>{C.clear();tab=k;sd=0;if(k==='ctx'){rn++;panel();C.chips(['Ask with these pieces']);C.say('sys','Choose what the model may see, then ask.')}else show(0)};

 /* ---- break the JSON ---- */
 const E=$('#pje',el),good=REC.js1;E.value=good;
 function js(){const x=$('#pjx',el).checked,raw=E.value,i=raw.indexOf('{'),k=raw.lastIndexOf('}'),s=x&&i>=0&&k>i?raw.slice(i,k+1):raw,c=check(s),bad=c.rows.filter(r=>!r[1]);$('#pjh',el).textContent=c.ok?'Accepted. The program goes on.':c.err?'JSON.parse failed':'It is JSON, but the shape is wrong';
  $('#pjr',el).innerHTML=c.err?`<div class="pt-py"><small>The error</small><pre tabindex="0">${esc(c.err)}</pre></div>`:list(c.rows);
  const why=c.err?`It is not valid JSON: ${c.err}`:bad.map(r=>`${r[0].includes(' is a ')?`"${r[0].split(' ')[0]}" must be a ${r[0].split(' is a ')[1]}, but it is ${r[2]}`:`${r[0]}: ${r[2]}`}`).join('. ');
  $('#pjt',el).innerHTML=c.ok?`<p>Refund for ${v(c.o.quantity)} × ${esc(c.o.item)} on order ${v(String(c.o.order_id),'r')} can start now. No person had to read the message.</p>`:`<div class="pt-py"><small>The message the program sends back to the model</small><pre tabindex="0">Your last reply could not be used. ${esc(why)}.\nSend only the JSON again, with the keys ${Object.entries(SCH).map(([a,b])=>`${a} (${b})`).join(', ')}.</pre></div><p class="note">Allow 2 or 3 tries. After that, give the message to a person.</p>`}
 const BR={q:s=>s.replace('"name"','"name'),c:s=>s.replace(/"\s*\}\s*$/,'",\n}'),t:s=>`Sure! Here is the JSON:\n${s}\nAnything else?`,w:s=>s.replace(/"quantity": 2/,'"quantity": "two"'),m:s=>s.replace(/\s*"order_id": 48213,/,''),r:s=>s};

 /* ---- votes ---- */
 const ch=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r},maj=(p,n)=>{let s=0;for(let k=(n+1)/2;k<=n;k++)s+=ch(n,k)*p**k*(1-p)**(n-k);return s};let tl={n:0,w:0};
 function vote(reset){const p=+$('#pvp',el).value/100,n=+$('#pvn',el).value,q=maj(p,n),h=(n+1)/2;$('#pvpv',el).textContent=fmt(p*100,0)+'%';$('#pvnv',el).textContent=n;if(reset){tl={n:0,w:0};$('#pvb',el).innerHTML='';$('#pvs',el).textContent='Press a button to draw some votes.'}
  const ks=Array.from({length:n-h+1},(_,i)=>h+i);$('#pvo',el).innerHTML=n===1?steps([['One answer',`The chance is just ${v(pct(p,0),'r')}.`,'With one answer there is nothing to vote on.']]):steps([['A majority of '+n,`At least ${v(h)} must be right.`],[`Add the chance of each case`,ks.map(k=>`${k} right: ${fmt(ch(n,k),0)} × ${fmt(p,2)}<sup>${k}</sup> × ${fmt(1-p,2)}<sup>${n-k}</sup> = ${v(ch(n,k)*p**k*(1-p)**(n-k),'',4)}`).join('<br>'),`The first number counts the ways to pick which answers are right.`],['The majority is right',`${v(pct(q),'r')} of the time. One answer alone is right ${v(pct(p,0),'a')} of the time.`]]);
  $('#pvc',el).innerHTML=bars([1,3,5,7,9,11,13,15].map(m=>[`${m} answer${m>1?'s':''}`,maj(p,m)]),{sel:(n-1)/2,max:1,at:'vn'});
  $('#pvw',el).innerHTML=p<.5?'<b>Below 50% voting makes it worse.</b> The wrong answer wins the vote. Fix the prompt first.':p===.5?'At exactly 50% voting changes nothing.':`This counts each try as separate, and says all wrong answers agree with each other. In real life the tries often share the same mistake, so the gain is smaller. You also pay for ${n} answers.`}
 function draw(r){const p=+$('#pvp',el).value/100,n=+$('#pvn',el).value;let last=[];for(let i=0;i<r;i++){last=Array.from({length:n},()=>Math.random()<p);tl.n++;if(last.filter(Boolean).length>n/2)tl.w++}const k=last.filter(Boolean).length;
  $('#pvb',el).innerHTML=last.map(x=>`<span class="${x?'pt-vy':'pt-vn'}">${x?'₹75':'₹95'}</span>`).join('');$('#pvs',el).innerHTML=`Last round: ${k} of ${n} say ₹75, so the majority is ${k>n/2?'right':'wrong'}. ${fmt(tl.w)} of ${fmt(tl.n)} rounds were right, <b>${pct(tl.w/tl.n)}</b>. The sum on the right says ${pct(maj(p,n))}.`}

 /* ---- the chain ---- */
 const L=B.log($('#pcl',el),'Press a button to run the three steps.');let cn=0;
 async function chain(bad){const my=++cn,add=async(x,ms=650)=>{await B.wait(ms);if(my!==cn)return 1;L.add(x)};L.clear();
  if(await add({k:'say',who:'Customer',t:MSG.slice(1,-1)},50))return;const s=bad?BR.w(good):good,c=check(s);if(await add({k:'think',who:'Read',t:bad?'The model replies, with a number in words. Changed for this lesson.':'The model replies. This one is recorded.',d:s}))return;
  if(!c.ok){const r=c.rows.find(r=>!r[1]);if(await add({k:'bad',who:'Check',t:`${esc(r[0])}? No, it is ${esc(r[2])}. The step is asked again.`}))return;if(await add({k:'think',who:'Read, second try',t:'This is the recorded reply.',d:good}))return}
  if(await add({k:'ok',who:'Check',t:'JSON is valid and all five keys fit. Worked out now.'}))return;const o=check(good).o,m=o.quantity*68;
  if(await add({k:'act',who:'Decide',t:`Milk is ₹68. ${o.quantity} × ₹68 = <b>${inr(m)}</b>. This step is code, so the sum is always right.`}))return;
  await add({k:'say',who:'Write',t:`Hi ${esc(o.name)}, sorry about the milk. ${inr(m)} for order ${o.order_id} will reach your UPI account in 3 to 5 working days. <small>Written for this lesson.</small>`})}
 function rel(){const p=$$('[data-cp]',el).map(B.num);if(p.some(x=>x===null||x<0||x>100)){$$('[data-cp]',el).forEach(i=>{const x=B.num(i);if(x!==null&&(x<0||x>100))i.setAttribute('aria-invalid','true')});return}const r=$('#pcx',el).checked,q=p.map(x=>x/100),z=r?q.map(x=>1-(1-x)**2):q,t=z[0]*z[1]*z[2];
  $('#pcs',el).innerHTML=steps([r&&['A retry fixes most misses',q.map((x,i)=>`1 − ${fmt(1-x,2)}² = ${v(z[i],'',4)}`).join('<br>'),'This is the best case: the check catches every miss, and the second try is as good as the first.'],['All three must be right',`${z.map(x=>fmt(x,4)).join(' × ')} = ${v(t,'r',4)}`,`About ${fmt(1000*(1-t),0)} of 1,000 messages still go wrong.`]])}

 el.addEventListener('input',e=>{const t=e.target;if(t.id==='pje'||t.id==='pjx')js();if(t.id==='pvp'||t.id==='pvn')vote(1);if(t.dataset.cp||t.id==='pcx')rel();if(t.id==='pst'){stopAt=t.checked;panel();$('#pst',el).focus({preventScroll:true})}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.tb)go(d.tb);if(d.sd){show(+d.sd);$(`[data-sd="${sd}"]`,el).focus({preventScroll:true})}
  if(d.pc){on.has(d.pc)?on.delete(d.pc):on.add(d.pc);ctx();$(`[data-pc="${d.pc}"]`,el).focus({preventScroll:true})}if(d.ask)askCtx();
  if(d.bj){E.value=BR[d.bj](good);js()}if(d.vo)draw(+d.vo);if(d.vn){$('#pvn',el).value=2*+d.vn+1;vote(1)}
  if(d.cr)chain(d.cr==='bad');
  if(d.ng){const n=NEG[+d.ng],o=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',!o);b.innerHTML=o?`<span>${n[0]}</span>`:`<span><s>${n[0]}</s></span><b>${esc(n[1])}</b><small>${n[2]}</small>`}
  if(d.rs)rsn(d.rs)});
 const rsn=k=>{press(el,'rs',k);$('#prp',el).textContent=RSN[k][2];$('#prn',el).textContent=RSN[k][3]};
 show(0);js();vote(1);rel();rsn('chat');TK.load();
 const tk=()=>panel();addEventListener('tokens',tk);
 B.pick(el,[
 {q:'A bot labels messages, but sometimes writes "Mixed feelings" and sometimes "MIXED". What is the best first fix?',o:['Ask for step by step','Show three examples and allow only your labels','Ask five times'],a:1,why:'The shape of the answer is wrong, so show the shape, and let the API hold it.'},
 {q:'The model gets a long bill wrong, but each small sum is easy. What helps?',o:['Let it work line by line, or let code add it up','Reply with only the number','Add the full price list'],a:0,why:'Written steps are something it can read again. Code is safer still.'},
 {q:'JSON.parse works, but quantity is "two". What catches this?',o:['Nothing, the JSON is fine','A stop sequence','A check against the schema'],a:2,why:'Valid JSON can still have the wrong type inside. The schema says quantity is a whole number.'},
 {q:'One answer is right 40% of the time. You ask 9 times and take the majority. What happens?',o:['It gets better','It gets worse','Nothing changes'],a:1,why:'Below 50% the wrong side usually wins the vote. For 9 answers the majority is right only about '+pct(maj(.4,9),0)+' of the time.'},
 {q:'The answer uses an old rule, although the new one is also in the window. What do you do?',o:['Remove the old rule','Use a bigger window','Write "be careful" in capital letters'],a:0,why:'Two rules that disagree confuse the model. Choosing what goes in is your job.'}]);
 return()=>removeEventListener('tokens',tk)}
LAB.prompt2={name:'Better prompting',html,run};
})();
