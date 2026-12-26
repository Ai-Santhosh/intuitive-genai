/* A late food order, given to a plain chatbot and to an agent. The decisions are a small set of rules in decide(); the tools, the data, the loop and the limits really run. */
(function(){
const{$,$$,ic,esc,v,code,ops,press,src,log,win,wait,TK,inr,fmt,field,num,meter,table}=B;
const ASK='My order is late. Where is it?',ID=48213,CAP=12;
const base={late:35,rider:'stuck',km:3,open:false,value:245,paid:false,down:false};
const NIGHTS=[['Rider stuck, kitchen closed',{}],['A little late',{late:5,rider:'moving',km:2,open:true}],['Late but coming',{late:22,rider:'moving',open:true}],['Rider stuck, kitchen open',{open:true}],['Costly order',{value:1240}],['Already refunded today',{paid:true}],['Tracker is down',{down:true}]].map(([n,w])=>({n,w:{...base,...w}}));

/* what the model is told about each tool. The last item says if it only looks, or changes something */
const DEF=[['get_order','Look up an order: items, price and how late it is.','order_id'],['track_rider','Where the rider is now and minutes to the door.','order_id'],['restaurant_status','Is the restaurant open, and can it cook the food again?','order_id'],['refund','Send money back to the customer.','order_id, amount',1],['send_coupon','Give the customer a coupon for the next order.','amount',1],['ask_human','Give the case to a person, with a reason.','reason',1]];
const DEFS=DEF.map(([name,description,p])=>JSON.stringify({name,description,parameters:p.split(', ')})).join('\n');
const DOING={get_order:'Opening your order',track_rider:'Finding the rider',restaurant_status:'Checking the restaurant',refund:'Sending the refund',send_coupon:'Adding a coupon',ask_human:'Calling a person'};
const rules=(r,goal=true,tools=true)=>`You are the support assistant of a food delivery app.${goal?'\nGoal: the customer gets the food, the money, or a clear answer.':''}${tools?`
1. Look up the order first.
2. If the food cannot come, refund the full order.
3. If it will be more than ${r.big} minutes late in total, refund the full order.
4. If it will be more than 15 minutes late in total, send a ₹50 coupon.
5. A refund above ₹${r.max} needs a person.
6. If a tool fails, try again.${r.give?' After 2 failures, ask a person.':''}`:'\nBe kind and polite.'}`;

/* the tools: ordinary code. w is the evening, db is what gets changed */
const newDb=()=>({refunds:[],coupons:[],tickets:[]});
function useTool(n,a,w,r,db){
 if(n==='get_order')return{items:['masala dosa','filter coffee'],value:w.value,promised_min:30,late_min:w.late};
 if(n==='track_rider')return w.down?{error:'tracker did not answer'}:w.rider==='moving'?{rider:'Selvam',status:'moving',km:w.km,eta_min:Math.ceil(w.km/20*60)}:{rider:w.rider==='stuck'?'Selvam':null,status:w.rider==='stuck'?'not moving':'no rider yet',eta_min:null};
 if(n==='restaurant_status')return{open:w.open,can_cook_again:w.open};
 if(n==='refund'){if(w.paid||db.refunds.length)return{error:'one refund a day, already used'};if(a.amount>r.max)return{error:`above ₹${r.max}, needs a person`};db.refunds.push(a.amount);return{ok:true,refund_id:'RF'+(ID+db.refunds.length)}}
 if(n==='send_coupon'){db.coupons.push(a.amount);return{ok:true,code:'SORRY'+a.amount}}
 db.tickets.push(a.reason);return{ok:true,ticket:'T'+(700+db.tickets.length),wait_min:4}}

/* the "model": it may read only S, the tool results so far. It never sees the evening itself */
function decide(S,r,{want='',goal=true}={}){
 const got=n=>S.filter(x=>x.n===n&&!x.o.error).at(-1)?.o,bad=n=>S.filter(x=>x.n===n&&x.o.error),act=(think,n,a={order_id:ID})=>({think,n,a}),say=(think,text,card='')=>({think,text,card});
 const o=got('get_order'),t=got('track_rider'),s=got('restaurant_status'),rf=got('refund'),cp=got('send_coupon'),h=got('ask_human');
 const no=want==='money'?` A refund starts after ${r.big} minutes, so I cannot send one yet.`:'';
 if(h)return say('A person has the case now. Tell the customer.',`Farhan, I have given this to a person in our team, with all the details. Your ticket is ${h.ticket}. They will call you in about ${h.wait_min} minutes.`,`Ticket ${h.ticket}`);
 if(rf)return say('The money is on its way. The goal is met.',`Farhan, ${t.eta_min===null?'your food cannot reach you tonight. The rider is not moving and the restaurant has closed':`your food will be ${o.late_min+t.eta_min} minutes late, and that is not fair to you`}. I have sent ${inr(o.value)} back to your UPI.`,`Refund ${rf.refund_id}, ${inr(o.value)}`);
 if(cp)return say('The customer knows the time and has a coupon. The goal is met.',`Your rider Selvam is ${t.km} km away and will reach you in about ${t.eta_min} minutes.${no} Sorry for the wait. I have added a ₹50 coupon for your next order.`,`Coupon ${cp.code}, ₹50`);
 if(want==='person')return act('The customer wants a person. That is a fair request.','ask_human',{reason:'customer asked for a person'});
 if(!o)return act('I know nothing about this order yet. Look it up first.','get_order');
 if(!goal)return say('Nobody told me what to reach, so I just repeat what I found.',`Order ${ID}: masala dosa and filter coffee, ${inr(o.value)}. It is ${o.late_min} minutes late.`);
 if(o.late_min<=0)return say('It is not late at all.','Your order is on time, Farhan. It will come within the 30 minutes we promised.');
 if(!t){const f=bad('track_rider').length;return f>1&&r.give?act(`The tracker failed ${f} times. Rule 6 says ask a person.`,'ask_human',{reason:'tracker is down, order is late'}):act(f?`The tracker failed. Rule 6 says try again. This is try ${f+1}.`:`It is ${o.late_min} minutes late. I must find the rider.`,'track_rider')}
 const money=why=>{const e=bad('refund').at(-1);return e?act(`The refund was refused: ${e.o.error}. A person can still decide.`,'ask_human',{reason:'refund refused: '+e.o.error}):o.value>r.max?act(`${why} But ${inr(o.value)} is above ${inr(r.max)}, so a person must say yes.`,'ask_human',{reason:`refund of ₹${o.value} needs approval`}):act(`${why} Refund the full ${inr(o.value)}.`,'refund',{order_id:ID,amount:o.value})};
 if(t.eta_min===null){if(!s)return act(t.rider?'The rider is not moving, so I cannot promise a time. Can the restaurant cook it again?':'No rider has the food. Is the restaurant open?','restaurant_status');return s.open?act('The restaurant is open, so the food can still come. A person must send a new rider.','ask_human',{reason:'cook again and send a new rider'}):money('The food cannot come.')}
 const all=o.late_min+t.eta_min,sum=`${o.late_min} + ${t.eta_min} = ${all} minutes late in total.`;
 return all>r.big?money(sum):all>15?act(sum+' That earns a coupon.','send_coupon',{amount:50}):say(sum+' No coupon needed, just a clear time.',`Your rider Selvam is ${t.km} km away and will reach you in about ${t.eta_min} minutes.${no}`)}

/* the whole loop at once, for the sections below */
const play=(w,r)=>{const db=newDb(),S=[];for(let k=1;k<=8;k++){const d=decide(S,r);if(d.text)return{S,db,calls:k};S.push({n:d.n,o:useTool(d.n,d.a,w,r,db)})}return{S,db,calls:8}};
const res=db=>db.refunds.length?'refund':db.coupons.length?'coupon':db.tickets.length?'person':'info';
const WORD={refund:'Money back',coupon:'Coupon and a time',person:'Given to a person',info:'Told the time',words:'Only kind words',stuck:'Stopped half way'};
/* what the rules say should happen, worked out from the evening itself */
const due=(w,r)=>{const eta=w.rider==='moving'?Math.ceil(w.km/20*60):null,pay=w.value>r.max||w.paid?'person':'refund';return w.late<=0?'info':w.down?'person':eta===null?(w.open?'person':pay):w.late+eta>r.big?pay:w.late+eta>15?'coupon':'info'};
const LEVEL=[
['Fixed script','Your if and else','if late > 15:\n    send_coupon(50)\nelse:\n    say("Please wait")',w=>({x:w.late>15?'coupon':'info',m:0,t:w.late>15?2:1})],
['Chatbot','Nobody. It only writes','reply = model(message)',()=>({x:'words',m:1,t:0})],
['Router','The model, once','path = model("status, refund or person?")\nif path == "status":\n    o = get_order(); r = track_rider()\n    reply = model(o, r)',w=>({x:w.down||w.rider!=='moving'?'words':'info',m:2,t:2})],
['Workflow','You fix the order. The model fills one step','o = get_order()\nr = track_rider()\ns = restaurant_status()\naction = model(o, r, s)      # picks one action\nreply = model(run(action))',(w,r)=>{const d=due({...w,paid:false},r);return w.down?{x:'stuck',m:0,t:2}:w.paid&&d==='refund'?{x:'stuck',m:1,t:4}:{x:d,m:2,t:d==='info'?3:4}}],
['Agent','The model, at every turn','while not done and turn < limit:\n    call = model(goal, everything_so_far)\n    everything_so_far += run(call)',(w,r)=>{const p=play(w,r);return{x:res(p.db),m:p.calls,t:p.S.length}}]];

const html=()=>B.lesson('agent',{h:'AI agent',say:'Farhan ordered a dosa and a coffee. It is late. A chatbot can only say sorry. An agent looks things up, acts, checks what happened, and goes on until the problem is solved.',
 dev:B.phone(B.chatUI('swiggy',{title:'Swiggy support',sub:`Order ${ID}`,ph:'Type a message',hello:'How can we help?',chips:[ASK,'I want my money back','Let me talk to a person']})),
 work:`<div class="ag-top"><label class="f"><small>What happened tonight</small><select class="sel" id="agw">${NIGHTS.map((n,i)=>`<option value="${i}">${n.n}</option>`).join('')}<option value="own" hidden>Your own evening</option></select></label><button class="b1" id="agrun">${ic('play')}Run</button><button class="b2" id="agstep">One step</button></div>
 <div class="ag-loop" id="agl"></div><div id="aglog"></div><div>${src('demo','Decisions written for this lesson. The tools, the data and the loop really run.')}</div><div id="agend"></div>
 <h3>Change the evening</h3><p>The agent cannot see these. It has to use a tool to find each one out.</p>
 <div class="fs ag-f">${field('Minutes late',35,'','data-w="late"')}${field('Order value, ₹',245,'','data-w="value"')}${field('Rider distance, km',3,'','data-w="km"')}</div>
 <div class="ag-two"><div><small>Rider</small><div class="seg" role="group" aria-label="Rider">${[['moving','Moving'],['stuck','Stuck'],['none','No rider']].map(([k,t])=>`<button data-rider="${k}">${t}</button>`).join('')}</div></div><div><small>Restaurant</small><div class="seg" role="group" aria-label="Restaurant">${[['1','Open'],['0','Closed']].map(([k,t])=>`<button data-open="${k}">${t}</button>`).join('')}</div></div></div>
 <div class="ag-sw"><label class="sw"><input type="checkbox" id="agpaid">Already refunded today</label><label class="sw"><input type="checkbox" id="agdown">Rider tracker is down</label></div>
 <h3>Take one part away</h3><p>An agent is four things: a model, tools, a loop and a goal. See what is lost without each one.</p>${ops([['full','Full agent'],['chat','No tools'],['once','No loop'],['aim','No goal']],'full','part')}<p id="agpart" class="note" role="status"></p>
 <h3>Limits</h3><p>Pick <b>Tracker is down</b> above, then switch the limits off. The agent tries the same thing again and again.</p>
 <div class="ag-sw"><label class="sw"><input type="checkbox" id="aglim" checked>Limits on</label><label class="sw"><input type="checkbox" id="aggive">Rule: after 2 failures, ask a person</label></div>
 <div class="fs ag-l">${field('Most turns',8,'','id="agmax"')}${field('Most tokens read',6000,'','id="agbud"')}</div><div id="agm" class="ag-m"></div>
 <div id="agwin"></div><div id="agcode"></div>`,
 f:[['What it is','A model with a goal, some tools and a loop. The model picks the next step by itself.'],['How it works','Think, act, check the result, and repeat. Each result goes into the window, so the next thought is better.'],['Where it is used','Customer support, coding helpers, travel booking, and reports that need many small lookups.']]})
+B.split('One agent, seven evenings','Nobody wrote seven programs. The same rules and the same loop take a different path each time, because the tools bring back different facts. Change a rule and watch the paths change. Press an evening to play it on the phone.',`<div class="fs ag-l">${field('Refund after, minutes late',45,'a','id="agbig"')}${field('Refund without a person up to, ₹',500,'b','id="agcap"')}</div>`,'<div id="agev"></div>')
+B.split('How much freedom?','An agent is the last step on a ladder. At each level the model decides a little more. Press each level and see how many of the seven evenings it gets right, and what it costs.',ops(LEVEL.map((l,i)=>[i,l[0]]),4,'lv'),'<div id="aglv"></div>')
+B.uses('Keep in mind',[['Always set a limit','Give every agent a most number of turns and a budget. When it reaches one, your code should stop it and call a person.'],['Errors are useful','Send the error text back to the model. "One refund a day, already used" tells it to try another way.'],['Start low on the ladder','If a fixed script solves it, use the script. It is cheaper, faster and easier to test than an agent.']])+B.quizBox();

const PY=max=>`from google import genai
from google.genai import types

# get_order, track_rider ... are your own Python functions
TOOLS = {f.__name__: f for f in [get_order, track_rider, restaurant_status,
                                 refund, send_coupon, ask_human]}
client = genai.Client()
config = types.GenerateContentConfig(
    system_instruction=RULES,                  # the goal and the rules
    tools=list(TOOLS.values()),
    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True))
seen = [types.Content(role="user", parts=[types.Part(text="${ASK}")])]

for turn in range(${max}):                         # the limit
    r = client.models.generate_content(        # think
        model="gemini-flash-latest", contents=seen, config=config)
    seen.append(r.candidates[0].content)
    if not r.function_calls:                   # no tool wanted: it is done
        print(r.text)
        break
    results = []
    for call in r.function_calls:              # act
        try:
            out = {"result": TOOLS[call.name](**call.args)}
        except Exception as e:
            out = {"error": str(e)}            # the model can read this
        results.append(types.Part.from_function_response(name=call.name, response=out))
    seen.append(types.Content(role="user", parts=results))   # check
else:
    ask_human("stopped after ${max} turns")`;

function run(el){
 let W={...NIGHTS[0].w},R={big:45,max:500,give:false},part='full',lim=true,most=8,bud=6000,st,no=0,ed=0,lv=4;
 $('.ch-h',el).insertAdjacentHTML('afterend','<div class="ag-ord"></div>');
 const L=log($('#aglog',el),'Press Run, or send a message on the phone.');
 const blank=ask=>({ask,want:/person|human|manager|call me|someone/i.test(ask)?'person':/refund|money/i.test(ask)?'money':'',S:[],did:[],db:newDb(),turn:0,read:0,at:'goal',end:'',next:null});
 const C=B.chat(el,{send:t=>go(t),stop:()=>no++,state:()=>({st,log:$('#aglog',el).innerHTML}),back:s=>{st=s?s.st:blank('');if(s)$('#aglog',el).innerHTML=s.log;else L.clear();draw()}});
 const strip=()=>{$('.ag-ord',el).innerHTML=`<img src="assets/img/masala-dosa.webp" alt=""><div><b>Masala dosa, filter coffee</b><small>${inr(W.value)}, promised in 30 minutes</small></div><span class="${W.late>0?'late':''}">${W.late>0?W.late+' min late':'On time'}</span>`};
 const parts=()=>[{k:'rules',name:'Rules and goal',text:rules(R,part!=='aim',part!=='chat')},part!=='chat'&&{k:'tools',name:'Tools it may use',text:DEFS},{k:'chat',name:'Chat',text:st.ask&&'Farhan: '+st.ask},{k:'answer',name:'Its own steps so far',text:st.did.join('\n')},{k:'docs',name:'Tool results',text:st.S.map(x=>`${x.n}: ${JSON.stringify(x.o)}`).join('\n')}];
 const size=()=>parts().filter(p=>p&&p.text).reduce((a,p)=>a+TK.count(p.text),0);
 const start=ask=>{C.clear();st=blank(ask);C.say('me',esc(ask));L.clear();st.dots=C.dots()};
 const finish=(end,text,card)=>{st.end=end;st.at='goal';st.dots?.remove();C.stream(text,{ms:14,after:card?`<span class="ag-card">${ic('circle-check')}${card}</span>`:''})};
 /* one stage of the loop. Gives back false when there is nothing left to do */
 function step(){if(st.end)return false;
  if(st.at==='goal'||st.at==='check'){const top=lim?most:CAP;
   if(st.turn>=top||lim&&st.read>=bud){const why=!lim?`The page stopped it at ${CAP} turns. Nothing in the agent would have stopped it, and you would pay for every turn.`:st.turn>=top?`Limit reached: ${top} turns. Your code stops the agent and calls a person.`:`Budget reached: ${fmt(st.read,0)} tokens read. Your code stops the agent and calls a person.`;L.add({k:'bad',t:why,who:'Stopped.'});if(lim)st.db.tickets.push('stopped by the limit');finish('stop',lim?'Sorry, I could not finish this by myself. I have passed it to a person, and they will call you.':'Still checking. Please wait.');draw();return false}
   st.turn++;st.read+=size();
   st.next=part==='chat'?{think:'I have no tools. All I can do is write something kind.',text:'I am so sorry about the wait, Farhan. I know it is hard when you are hungry. Please give it a little more time.'}:part==='once'&&st.turn>1?{think:'There is no loop, so I must answer now with the little I have.',text:`Your order is ${W.late} minutes late, Farhan. Sorry about that. I cannot tell you more.`}:decide(st.S,R,{want:st.want,goal:part!=='aim'});
   L.add({k:'think',t:esc(st.next.think),n:'Turn '+st.turn});st.at='think'}
  else if(st.at==='think'){const d=st.next;if(d.text){const met=part==='full';L.add({k:met?'ok':'say',t:met?'The goal is met. It writes the answer and stops.':'It answers, but the problem is still there.'});finish(met?'met':'miss',d.text,d.card);draw();return false}
   st.did.push(`${d.n}(${JSON.stringify(d.a)})`);L.add({k:'act',t:`<code>${d.n}</code> ${esc(Object.entries(d.a).map(([k,x])=>`${k}: ${x}`).join(', '))}`});st.dots?.remove();C.say('sys',DOING[d.n]);st.dots=C.dots();st.at='act'}
  else{const d=st.next,o=useTool(d.n,d.a,W,R,st.db);st.S.push({n:d.n,o});L.add({k:o.error?'bad':'see',t:o.error?'The tool sent back an error.':'The result goes into the window.',d:JSON.stringify(o),who:o.error?'':'Checks'});st.at='check'}
  draw();return true}
 async function go(ask,auto=true){ask=ask||ASK;if(!/late|where|order|rider|food|refund|money|long|status|cancel|person|human|manager|call|someone|dosa|coffee|time/i.test(ask)&&part!=='chat'){no++;C.say('me',esc(ask));C.say('bot',`I can only help with order ${ID} here. Ask where it is, ask for your money back, or ask for a person.`);return}
  const me=++no;start(ask);draw();if(!auto)return;await wait(350);while(me===no&&step())await wait(st.at==='act'?420:750)}
 function draw(){const at=st.end?(st.end==='met'?'done':''):st.at,n=[['goal','target','Goal'],['think','bot','Think'],['act','settings','Act'],['check','eye','Check']];
  $('#agl',el).innerHTML=n.map(([k,i,t])=>`<div class="ag-n ${at===k?'now':''} ${at==='done'&&k==='goal'?'met':''}">${ic(at==='done'&&k==='goal'?'circle-check':i)}<b>${t}</b></div>`).join('')+`<div class="ag-back"><span>${st.end==='met'?`Goal met in ${st.turn} turns`:st.end?`Ended after ${st.turn} turn${st.turn>1?'s':''}`:st.turn?`Turn ${st.turn}. Not done yet, go again`:'Not done yet, go again'}</span></div>`;
  const D=st.db,none='<span class="ag-0">None</span>';$('#agend',el).innerHTML=table(['What really changed in the app','Now'],[['Refunds',D.refunds.map(x=>v(inr(x),'r')).join(' ')||none],['Coupons',D.coupons.map(x=>v(inr(x),'r')).join(' ')||none],['Cases given to a person',D.tickets.length?v(D.tickets.length,'r'):none]]);
  $('#agm',el).innerHTML=meter('Turns used',st.turn,lim?most:CAP,'',st.turn>=(lim?most:CAP)?'b':'a')+meter('Tokens read, all turns added',st.read,lim?bud:Math.max(bud,st.read),'','a');
  win($('#agwin',el),{parts:parts(),note:'The model reads all of this again at every turn. That is why long runs cost more.'});
  $('#agcode',el).innerHTML=code(PY(most),'The same loop in Python')}
 const SAY={full:'Everything is there. It works until the goal is met.',chat:'A plain chatbot. The reply is the same on every evening, and nothing changes in the app.',once:'One lookup, then it must answer. It knows the order is late but never finds out why.',aim:'It can look things up, but nobody told it what to reach. It reads out the order and stops.'};
 const world=()=>{$$('[data-w]',el).forEach(i=>{if(i!==document.activeElement){i.value=W[i.dataset.w];i.removeAttribute('aria-invalid')}});press(el,'rider',W.rider);press(el,'open',W.open?1:0);$('#agpaid',el).checked=W.paid;$('#agdown',el).checked=W.down;const i=NIGHTS.findIndex(n=>JSON.stringify(n.w)===JSON.stringify(W));$('#agw',el).value=i<0?'own':i;strip()};
 const evenings=()=>{$('#agev',el).innerHTML=`<div class="ag-ev">${NIGHTS.map((n,i)=>{const p=play(n.w,{...R,give:true});return`<button data-ev="${i}"><b>${n.n}</b><span class="ag-r">${WORD[res(p.db)]}</span><span class="ag-p">${p.S.map(x=>`<code class="${x.o.error?'x':''}">${x.n}</code>`).join('')}</span></button>`}).join('')}</div><p class="note">A red tool sent back an error. For the last evening the rule "after 2 failures, ask a person" is on.</p>`};
 const ladder=()=>{const all=LEVEL.map(l=>NIGHTS.map(n=>{const r=l[3](n.w,{...R,give:true});return{...r,ok:r.x===due(n.w,R)}})),sum=(a,k)=>a.reduce((s,x)=>s+ +x[k],0),l=LEVEL[lv];press(el,'lv',lv);
  $('#aglv',el).innerHTML=`<h3>${l[0]}</h3><p class="ag-who"><b>Who picks the next step?</b> ${l[1]}.</p><pre class="ag-pre" tabindex="0">${esc(l[2])}</pre><ul class="ag-ok">${NIGHTS.map((n,i)=>{const r=all[lv][i];return`<li class="${r.ok?'':'no'}">${ic(r.ok?'circle-check':'circle-x')}<span>${n.n}</span><b>${WORD[r.x]}</b></li>`}).join('')}</ul>${table(['For all seven evenings','Right','Model calls','Tool calls'],LEVEL.map((x,i)=>[i===lv?v(x[0],'a'):x[0],i===lv?v(sum(all[i],'ok'),'r'):sum(all[i],'ok'),sum(all[i],'m'),sum(all[i],'t')]))}<p class="note">Right means it did what the rules ask for that evening. Here the agent always follows its rules. A real model can slip, so test it too.</p>`};
 const own=()=>{world();const k=++ed;no++;wait(650).then(()=>k===ed&&go(st.ask||ASK))};
 el.addEventListener('input',e=>{const t=e.target,x=t.matches('input.num')?num(t):0,ok=(lo,hi)=>{const y=x!==null&&x>=lo&&x<=hi;if(!y)t.setAttribute('aria-invalid','true');return y};
  if(t.dataset.w){const[lo,hi]={late:[-60,600],value:[1,99999],km:[0,40]}[t.dataset.w];if(ok(lo,hi)){W[t.dataset.w]=x;own()}}
  if(t.id==='agmax'&&ok(1,30)){most=Math.round(x);draw()}if(t.id==='agbud'&&ok(100,1e6)){bud=x;draw()}
  if(t.id==='agbig'&&ok(15,600)){R.big=x;evenings();ladder();draw()}if(t.id==='agcap'&&ok(0,99999)){R.max=x;evenings();ladder();draw()}});
 el.addEventListener('change',e=>{const t=e.target;if(t.id==='agw'&&t.value!=='own'){W={...NIGHTS[+t.value].w};world();go()}if(t.id==='agpaid'){W.paid=t.checked;own()}if(t.id==='agdown'){W.down=t.checked;own()}if(t.id==='aglim'){lim=t.checked;$$('#agmax,#agbud',el).forEach(i=>i.disabled=!lim);go(st.ask)}if(t.id==='aggive'){R.give=t.checked;go(st.ask)}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(b.id==='agrun')go(st.ask);if(b.id==='agstep'){no++;if(st.end||!st.ask)go(st.ask,false);step()}
  if(D.rider){W.rider=D.rider;own()}if(D.open){W.open=D.open==='1';own()}
  if(D.part){part=D.part;press(el,'part',part);$('#agpart',el).textContent=SAY[part];go(st.ask)}
  if(D.lv){lv=+D.lv;ladder()}if(D.ev){W={...NIGHTS[+D.ev].w};world();scrollTo({top:0,behavior:B.quiet()?'auto':'smooth'});go()}});
 const tk=()=>draw();addEventListener('tokens',tk);
 $('#agpart',el).textContent=SAY.full;world();evenings();ladder();go();
 B.pick(el,[{q:'What does an agent have that a plain chatbot does not?',o:['A bigger model','Tools, and a loop that goes on until a goal is met','A nicer way of talking','Its own computer'],a:1,why:'The same model can be both. The tools, the loop and the goal around it make it an agent.'},
 {q:'The refund tool sends back "one refund a day, already used". What should happen next?',o:['Hide the error and say the refund is done','Call the same tool again and again','Put the error in the window, so the model can choose another way','Start a new chat'],a:2,why:'The model can only change its plan if it can see what went wrong.'},
 {q:'A tool is broken and there is no limit on turns. What happens?',o:['The model gets tired and stops','It may try for ever, and you pay for every turn','The tool repairs itself','Nothing, it is free'],a:1,why:'A model has no sense of time or cost. Your code must count the turns and stop it.'},
 {q:'Why does turn 5 cost more than turn 1?',o:['The model reads everything so far again, and there is more of it','Prices go up in the evening','Later tools are slower','It uses a bigger model'],a:0,why:'Each result is added to the window, and the whole window is read at every turn.'},
 {q:'A shop only wants to send the bill by email after each order. What should it use?',o:['A full agent','A team of agents','A fixed script','A bigger model'],a:2,why:'The steps never change, so there is nothing for a model to decide.'}]);
 return()=>{no++;ed++;removeEventListener('tokens',tk)}}
LAB.agent={name:'AI agent',html,run};
})();
