/* Four kinds of memory in one chat app. Saving, scoring, fetching and forgetting are real code; the replies are templates that read only what is in the window. */
(function(){
const{$,$$,ic,esc,v,code,ops,press,src,log,win,wait,TK,fmt,meter,table,steps}=B;
const DAY=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'],dn=d=>DAY[(d-1)%7],cap=s=>s[0].toUpperCase()+s.slice(1),low=s=>s[0].toLowerCase()+s.slice(1);
const LABEL={name:'Name',food:'Food',allergy:'Allergy',city:'City',goal:'Goal',how:'How to answer',event:'Past chat'};
const TXT={name:x=>`Name is ${x}`,food:x=>/^eats/i.test(x)?cap(x):`Is ${x}`,allergy:x=>`Allergic to ${x}`,city:x=>`Lives in ${x}`,goal:x=>`Goal: ${low(x)}`,how:x=>cap(x),event:x=>x};
const kind=m=>m.key==='how'?'how':m.key==='event'?'events':'facts',text=m=>TXT[m.key](m.val);

/* reads one message and decides what to save, what to drop and what to block. Plain rules */
function extract(m){const out=[],add=(key,val,imp)=>out.push({op:'save',key,val:val.trim(),imp});let s=m,x;
 const cut=(re,what)=>{const n=s.replace(re,'[hidden]');if(n!==s){s=n;out.push({op:'block',what})}};
 cut(/\b(?:\d[ -]?){11,18}\d\b/g,'a card or ID number');cut(/\b(?:password|passcode|pin|otp|cvv)(?:\s+for\s+\w+)?(?:\s+is|\s*[:=])\s*\S+/gi,'a password or PIN');
 if(x=s.match(/\b(?:my name is|call me)\s+([a-z]+)/i)||s.match(/\b(?:I am|I'm|[Tt]his is)\s+([A-Z][a-z]+)\b/))add('name',cap(x[1]),8);
 if(/\bnot (?:a )?vegetarian\b/i.test(s))add('food','non-vegetarian',7);else if(x=s.match(/\b(?:am|i'm|and|now)\s+(?:an?\s+|now\s+|pure\s+)*(vegetarian|vegan|eggetarian|non[- ]vegetarian)\b/i))add('food',x[1].toLowerCase(),7);else if(x=s.match(/\bi (?:now |also |can )?eat (chicken|meat|fish|eggs|everything)\b/i))add('food','eats '+x[1].toLowerCase(),7);
 for(const y of s.matchAll(/(not )?allergic to ([a-z]+(?:(?:,| and| or) [a-z]+)*)/gi))for(const w of y[2].split(/,| and | or /).map(w=>w.trim().toLowerCase())){if(/^(i|my|am|is|we|he|she|the|please)\b/.test(w)||!w)break;y[1]?out.push({op:'del',key:'allergy',val:w}):add('allergy',w,10)}
 if(x=s.match(/\bi(?: now| have| just|'ve)* (?:live in|moved to|shifted to|stay in|am from)\s+([a-z]+)/i))add('city',cap(x[1]),5);
 if(x=s.match(/\b(?:am|i'm) (?:learning|studying|preparing for)\s+([a-z+#]+(?: [A-Z][a-z]+)?)/i))add('goal','Learn '+cap(x[1]),5);else if(x=s.match(/\bi want to ((?:learn|become|be) [a-z +#]+?)(?=[.,!?]|$| and )/i))add('goal',cap(x[1]),5);
 if(x=s.match(/\b(?:always|from now on,?)\s+([^.!?]+)/i))add('how',cap(x[1]),6);
 if(x=s.match(/\bforget (?:about )?(?:my )?(name|food|allergy|city|everything)\b/i))out.push({op:'del',key:x[1].toLowerCase()});
 return{out,safe:s}}

/* reading: how well does a memory fit a question? Same word, or a word from the same family */
const STOP='a an the is are was am be to of in on at for from and or it its i me my we you your what which where when who how why did do does can will would should with that this one'.split(' ');
const FAM=['eat eats eating dinner lunch food cook dish meal snack recipe hungry vegetarian vegan eggetarian chicken meat fish eggs allergic peanuts milk avoid','python java react sql loop code program range function explain learning learn study example','lives live city town travel bus weekend home madurai chennai weather','last time stop before yesterday asked earlier'].map(s=>s.split(' '));
const words=s=>[...new Set((s.toLowerCase().match(/[a-z]{2,}/g)||[]).filter(w=>!STOP.includes(w)))];
const fit=(q,t)=>{const Q=words(q),M=words(t);return Q.length?Q.filter(w=>M.includes(w)||FAM.some(f=>f.includes(w)&&M.some(x=>f.includes(x)))).length/Q.length:0};

const DISH=[['Chicken curry with peanut masala',['meat','peanuts']],['Lemon rice with peanuts',['peanuts']],['Paneer butter masala with chapati',['milk','wheat']],['Egg kothu parotta',['eggs','wheat']],['Vegetable kurma with parotta',['wheat']],['Sambar rice with beans poriyal',[]]];
const wrong=(tags,k)=>{const f=k.food||'',no=/^(vegetarian|vegan|eggetarian)$/.test(f)?['meat',...(f==='eggetarian'?[]:['eggs']),...(f==='vegan'?['milk']:[])]:[];return tags.filter(t=>no.includes(t)||(k.allergy||[]).some(a=>a===t||a+'s'===t||a===t+'s'))};
const gather=l=>l.reduce((k,m)=>{m.key==='allergy'?(k.allergy??=[]).push(m.val):k[m.key]=m.val;return k},{});

/* the "model": templates that may read only c, the window */
function reply(q,c){const k=gather([...c.mem.filter(m=>m.key!=='event'),...c.chat.filter(x=>x.who==='me').flatMap(x=>extract(x.t).out.filter(o=>o.op==='save'))]),ev=c.mem.filter(m=>m.key==='event').sort((a,b)=>b.day-a.day)[0],ex=c.how.some(m=>/example/i.test(m.val)),hi=k.name?k.name+', ':'',lang=/^learn (.+)/i.exec(k.goal||'')?.[1];
 if(/without|instead|less spicy|make it/i.test(q)){const last=[...c.chat].reverse().find(x=>x.who==='bot'&&DISH.some(d=>x.t.includes(low(d[0]))||x.t.includes(d[0]))),d=last&&DISH.find(d=>last.t.includes(low(d[0]))||last.t.includes(d[0])),how=q.match(/without (\w+)/i)?.[1];return d?{t:`Sure. ${d[0]}, ${how?`without ${how}. Use a little more tomato and ginger to keep the taste`:'made lighter, with half the chilli'}.`,dish:d}:{t:'Make what? This is the only message I can see.'}}
 if(/name|who am i/i.test(q))return{t:k.name?`Your name is ${k.name}.`:'I do not know your name. It is not in anything I can see.'};
 if(/\b(live|city|town)\b/i.test(q))return{t:k.city?`You live in ${k.city}.`:'I do not know where you live.'};
 if(/last time|yesterday|we stop|earlier|before/i.test(q))return{t:ev?`${ev.val.replace(/^(\w+): asked/,'On $1 you asked')}${/range/.test(ev.val)?' The answer was that range stops one before the end, so write range(1, 6).':''} Shall we go on from there?`:'I cannot see any earlier chat, so I do not know where we stopped.'};
 if(/loop|python|code|explain/i.test(q))return{t:!lang?'A for loop repeats some lines for each item in a list. Which language are you using?':ex&&/python/i.test(lang)?`\`\`\`\nfor i in range(1, 6):\n    print(i)\n\`\`\`\nThis prints 1 to 5. The loop takes one number at a time and runs the line below it.`:`In ${lang}, a for loop is a statement that repeats a block of code once for each item in a sequence, such as a list, a string or a range of numbers. It is used when you already know what you want to go through, and it ends by itself after the last item.`};
 if(/\b(eat|dinner|lunch|breakfast|cook|food|hungry|snack|recipe|dish)\b/i.test(q)){const d=DISH.find(d=>!wrong(d[1],k).length)||DISH.at(-1);return{t:`${hi}${hi?'t':'T'}ry ${low(d[0])}. It takes about 30 minutes to cook.`,dish:d}}
 return{t:''}}

const WEEK=[[1,['Hi, my name is Kavya. I am vegetarian and I am allergic to peanuts.','Give me a dinner idea']],[3,['I live in Madurai and I am learning Python.','My for loop with range(1, 5) stops at 4. Why?','Always show a small example first when you explain.']]];
const CHIP=['What can I eat tonight?','Make it without onion','Where did we stop last time?','Explain a for loop','What is my name?','I moved to Chennai','My card number is 4111 1111 1111 1111'];
const KINDS=[['chat','This chat','What was said since this chat opened'],['facts','Saved facts','Who you are. Also called semantic'],['events','Past events','What happened, and when. Episodic'],['how','How to do things','Your way of working. Procedural']];
const LONG=[['me','Hi, my name is Kavya and I am allergic to peanuts.'],['bot','Hi Kavya! Thanks for telling me. I will keep peanuts out of anything I suggest.'],['me','How do I make a list in Python?'],['bot','Put the items in square brackets, with commas between them: marks = [72, 65, 88].'],['me','How do I get the last item?'],['bot','Use the index minus one: marks[-1]. It gives 88 here.'],['me','How do I find the average?'],['bot','Add them all and divide by how many there are: sum(marks) / len(marks). That gives 75.'],['me','Can I sort them from high to low?'],['bot','Yes: sorted(marks, reverse=True). It gives a new list and leaves the old one as it was.']];
const LASTQ='What is my name, and which snack should I avoid? One short sentence.';
const rng=(id,l,min,max,step,x)=>`<div class="rng"><label>${l}<b data-o="${id}"></b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${x}" aria-label="${l}"></div>`;

const html=()=>B.lesson('memory',{h:'Memory',say:'A model forgets everything after each reply. The app around it keeps notes and puts the useful ones back into the window. Kavya has been chatting since Monday. Switch a memory off and ask again.',
 dev:B.phone(B.chatUI('chatgpt',{sub:'Friday, a new chat',chips:CHIP})),
 work:`<div class="me-k">${KINDS.map(([k,t,d])=>`<label class="sw"><input type="checkbox" data-kind="${k}" checked><span>${t}<small>${d}</small></span></label>`).join('')}</div><p class="me-c" id="mec" role="status"></p><div id="mew"></div>
 <div>${src('demo','The replies are written for this lesson and use only what is in the window. The saving, scoring and fetching really run.')}</div>
 <h3>What it read for this question</h3><div id="mer"></div><h3>What it wrote after your message</h3><p>Try "I moved to Chennai" or the card number on the phone, or type your own fact.</p><div id="mel"></div>
 <div class="ops"><button id="menext">${ic('sun')}Next day, new chat</button><button id="mewipe">${ic('x')}Forget everything</button><button id="meback">${ic('rotate-ccw')}Start over</button></div>
 <h3>What she said before today</h3><p>The app read these messages with the same rules and saved these notes.</p>${table(['Message','Saved'],WEEK.flatMap(([d,l])=>l.map(q=>[`<b>${dn(d)}</b> ${esc(q)}`,extract(q).out.map(o=>LABEL[o.key]).join('<br>')||'Only that she asked'])))}`,
 f:[['What it is','Notes that the app keeps outside the model and brings back when they help.'],['How it works','Write: pick facts worth keeping. Read: score them and put the best few in the window.'],['Where it is used','ChatGPT memory, shopping assistants, tutors, and coding agents that know your project.']]})
+B.split('What should it read?','Putting every note in every message costs tokens and hides the useful ones. So each note gets a score for this question, and only the top few go in. Change the weights and see who gets in. The phone uses the same weights.',`<label class="f"><small>Question</small><input class="num" id="sq" autocomplete="off"></label>${rng('w0','Weight of match',0,2,.1,1)}${rng('w1','Weight of recency',0,2,.1,.5)}${rng('w2','Weight of importance',0,2,.1,.5)}${rng('wk','How many go in',1,6,1,3)}`,'<div id="srt"></div><div id="srs"></div><div id="src0"></div>')
+B.split('When the window is full','A chat grows with every message. When it reaches the limit, something must go. The simple way drops the oldest messages. A better way turns them into a short summary first.',`${ops([['drop','Drop the oldest'],['sum','Write a summary']],'drop','full')}${rng('lim','Limit, in tokens',60,300,10,120)}<p class="say" id="lims" role="status"></p>`,`<div id="limo"></div><h3>The same question to a real model</h3><div class="me-rec"><div><p><b>Her first message is in the window</b></p><pre tabindex="0">${esc(`Kavya: ${LONG[0][1]}\nModel: ${LONG[1][1]}\nKavya: ${LASTQ}`)}</pre><p class="me-a">${esc(window.REC.mem1)}</p></div><div><p><b>It has been dropped</b></p><pre tabindex="0">${esc(`Kavya: ${LASTQ}`)}</pre><p class="me-a">${esc(window.REC.mem0)}</p></div></div><div>${src('rec')}</div>`)
+B.split('What may it save?','Type any message. The rules in this page pick out facts, and block secrets. A good app also asks first, shows what it knows, and lets people edit or delete it. Open Memory on the phone to do that.',`<label class="f"><small>Message</small><textarea class="num" id="sv" rows="3"></textarea></label><div class="ops">${[['Facts','I am Selvam, I live in Salem and I want to become a data analyst'],['A change of mind','I eat chicken now, and I am not allergic to peanuts'],['Secrets','My password is mango@123 and I am allergic to milk'],['Only for now','I am hungry and it is raining here']].map(([t,x])=>`<button data-sv="${esc(x)}">${t}</button>`).join('')}</div>`,'<div id="svo"></div>')
+B.uses('Keep in mind',[['New facts replace old ones','Save each fact under a key such as city. When the city changes, update it. Two cities in memory give a confused answer.'],['Some facts are private','Health, money, religion and passwords need care. Save less, ask first, and make delete really delete.'],['Not found is not the same as not saved','If a reply forgets something, check the window. The note may be saved but was not fetched.']])+B.quizBox();

function run(el){
 let mem=[],chat=[],day=5,on={chat:1,facts:1,events:1,how:1},W=[1,.5,.5],K=3,save=true,no=0,snap=0,last='',got=[],full='drop',uid=0,ed=0,edit=0,hold='';
 const ph=$('.phone',el),app=$('.ch',ph),wl=log($('#mel',el),'Nothing new yet.');
 $('.ch-new',app).insertAdjacentHTML('beforebegin','<button type="button" class="me-open"></button>');app.insertAdjacentHTML('afterend','<div class="me-scr" hidden></div>');
 const box=$('.me-scr',ph),C=B.chat(ph,{send:t=>ask(t),stop:()=>no++,state:()=>({chat:[...chat],snap,last,log:$('#mel',el).innerHTML,say:[$('#mec',el).className,$('#mec',el).innerHTML]}),back:s=>{chat=s?[...s.chat]:[];snap=s?s.snap:0;last=s?s.last:'';wl.clear();const z=chat.at(-1)?.who==='bot'?chat.pop():null;panel(see(last));if(z)chat.push(z);score();if(s){$('#mel',el).innerHTML=s.log;[$('#mec',el).className,$('#mec',el).innerHTML]=s.say}else{$('#mec',el).className='me-c';$('#mec',el).textContent='A new chat is empty, but the saved notes are still there. Ask something.'}},cut:n=>{let k=-1;const i=chat.findIndex(x=>x.who==='me'&&++k===n);if(i>=0)chat.length=i}});
 /* write */
 const put=o=>{if(o.op==='block')return['bad','Blocked.',`This looks like ${o.what}. It is never saved, and it is hidden from the model.`];if(!save)return['think','Skipped.','Saving is switched off by the person.'];
  if(o.op==='del'){const n=mem.length;mem=mem.filter(m=>!(o.key==='everything'||m.key===o.key&&(!o.val||m.val===o.val)));return n>mem.length?['ok','Deleted.',`${LABEL[o.key]||'Everything'}${o.val?': '+esc(o.val):''}`]:['think','Skipped.','There was nothing to delete.']}
  const many=o.key==='allergy'||o.key==='how',old=mem.find(m=>m.key===o.key&&(!many||m.val===o.val));if(old&&old.val===o.val)return['think','Skipped.',`${LABEL[o.key]}: ${esc(o.val)} is already saved.`];
  if(old){const was=old.val;old.val=o.val;old.day=day;return['ok','Updated.',`${LABEL[o.key]}: ${v(esc(was),'a')} is replaced by ${v(esc(o.val),'r')}`]}
  mem.push({id:++uid,key:o.key,val:o.val,imp:o.imp,day});return['ok','Saved.',`${LABEL[o.key]}: ${v(esc(o.val),'r')}`]};
 const endDay=()=>{const q=chat.filter(x=>x.who==='me'&&(/\?/.test(x.t)||/^(give|explain|make|how|what|where)/i.test(x.t))).map(x=>`"${x.t}"`);if(q.length&&save)mem.push({id:++uid,key:'event',val:`${dn(day)}: asked ${q.slice(-2).join(' and ')}`,imp:4,day})};
 /* read */
 const rank=q=>mem.filter(m=>m.key!=='how').map(m=>{const a=fit(q,text(m)),r=.9**(day-m.day),i=m.imp/10;return{m,a,r,i,s:W[0]*a+W[1]*r+W[2]*i}}).sort((x,y)=>y.s-x.s);
 const see=q=>{got=rank(q).filter(x=>on[kind(x.m)]).slice(0,K).map(x=>x.m);return{mem:got,how:on.how?mem.filter(m=>m.key==='how'):[],chat:on.chat?chat:chat.slice(-1)}};
 const winText=c=>[{k:'rules',name:'Rules',text:'You are a helpful assistant. Use the notes about this person when they matter.'},{k:'skill',name:'How to do things',text:c.how.map(text).join('\n')},{k:'memory',name:'Saved facts',text:c.mem.filter(m=>m.key!=='event').map(text).join('\n')},{k:'memory',name:'Past events',text:c.mem.filter(m=>m.key==='event').map(text).join('\n')},{k:'chat',name:on.chat?'This chat':'Only the last message',text:c.chat.map(x=>(x.who==='me'?'User: ':'Assistant: ')+x.t).join('\n')}];
 const hear=q=>{const{out,safe}=extract(q);chat.push({who:'me',t:safe});const did=out.map(put),c=see(safe),fact=out.length&&!/\?/.test(q);let r=reply(safe,c);
  if(fact){const b=out.some(o=>o.op==='block'),s=out.filter(o=>o.op!=='block');r={t:(b?'I will not save that. Please never share a card number or a password in a chat.':'')+(s.length?(b?' ':'')+(save?`Noted. ${s.map(o=>o.op==='del'?`I have deleted your ${o.key}${o.val?' to '+o.val:''} from memory. This chat may still mention it until you close it`:TXT[o.key](o.val)).join('. ')}.`:'I will use this in our chat now, but saving is off.'):'')}}
  return{r,did,c}};
 async function ask(q,again){const me=++no;if(again){chat.length=snap;C.clear(true);chat.forEach(x=>C.say(x.who,B.md(x.t)))}else snap=chat.length;last=q;const{r,did,c}=hear(q);C.say('me',esc(q));wl.clear();(did.length?did:[['think','Skipped.','Nothing here that will matter next week.']]).forEach(([k,who,t])=>wl.add({k,who,t}));if(did.some(d=>d[0]==='ok'))C.say('sys','Memory updated');panel(c);judge(r);score();
  let t=r.t,after='';const d=C.dots();
  if(!t&&B.live.key())try{t=await B.live.ask(q,winText(c).map(p=>p.text).join('\n'));after=src('live','Answered by Gemini with your key, from this same window')}catch(e){t='Gemini did not answer: '+e.message}else await wait(450);
  if(me!==no)return;t||='In this lesson I can talk about dinner, your loop, your name, your city and our last chat. Or tell me a fact about yourself.';chat.push({who:'bot',t});d.remove();await C.stream(t,{ms:13,after:after})}
 const judge=r=>{const b=$('#mec',el);if(!r.dish){b.className='me-c';b.innerHTML=!on.chat?'It sees only your last message. Ask "Make it without onion" after a dinner idea.':KINDS.some(k=>!on[k[0]])?`Off now: ${KINDS.filter(k=>!on[k[0]]).map(k=>k[1].toLowerCase()).join(', ')}. Switch it on again and compare the two replies.`:'Switch a memory off to see what this reply loses.';return}const k=gather(mem.filter(m=>kind(m)==='facts')),w=wrong(r.dish[1],k);b.className='me-c '+(w.length?'no':'yes');b.innerHTML=w.length?`<b>Not safe for ${esc(k.name||'this person')}.</b> This dish has ${w.join(' and ')}. The fact is saved, but it was not in the window, so the model could not know.`:k.food||k.allergy?`<b>Right for ${esc(k.name||'this person')}.</b> It fits the saved food facts.`:'No food facts are saved, so nothing can be checked.'};
 function panel(c){win($('#mew',el),{parts:winText(c)});const R=rank(chat.at(-1)?.t||'');$('#mer',el).innerHTML=R.length?table(['Note','Score','In the window'],R.map(x=>[esc(text(x.m)),v(x.s,'',2),got.includes(x.m)?v('Yes','r'):on[kind(x.m)]?'No':'Switched off'])):'<p class="note">Nothing is saved.</p>';
  $('.me-open',ph).textContent=`Memory ${mem.length}`;$('.ch-h small',ph).textContent=`${dn(day)}, day ${day}`;if(!box.hidden)screen()}
 /* the Manage memory screen */
 function screen(){const g=[['facts','Saved facts'],['events','Past events'],['how','How to do things']];box.innerHTML=`<div class="me-h"><button data-close aria-label="Back to the chat">${ic('chevron-left')}</button><b>Manage memory</b></div><div class="scr"><label class="me-t"><span>Save new memories<small>Turn this off and nothing new is kept</small></span><span class="sw"><input type="checkbox" id="mesave" ${save?'checked':''}></span></label>${g.map(([k,t])=>{const l=mem.filter(m=>kind(m)===k);return l.length?`<h4>${t}</h4>${l.map(m=>`<div class="me-i">${edit===m.id?`<form data-id="${m.id}"><input value="${esc(m.val)}" aria-label="${LABEL[m.key]}" autocomplete="off"><button>Save</button></form>`:`<p>${esc(text(m))}<small>Saved on ${dn(m.day)}</small></p><button data-edit="${m.id}">Edit</button><button data-del="${m.id}">Delete</button>`}</div>`).join('')}`:''}).join('')||''}${mem.length?'<button class="me-all" data-all>Delete all memories</button>':'<p class="me-0">Nothing is saved. Tell the chat something about yourself.</p>'}</div>`}
 const show=x=>{box.hidden=!x;app.hidden=x;edit=0;if(x)screen()};
 box.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if('close'in D){show(false);if(last)ask(last,1);return}if(D.edit){edit=+D.edit;screen();$('form input',box).focus({preventScroll:true})}if(D.del){mem=mem.filter(m=>m.id!==+D.del);sync()}if('all'in D){mem=[];sync()}});
 box.addEventListener('submit',e=>{e.preventDefault();const m=mem.find(m=>m.id===edit),x=$('input',e.target).value.trim();if(m&&x&&!extract(x).out.some(o=>o.op==='block')){m.val=x;m.day=day}edit=0;sync()});
 const sync=()=>{panel(see(chat.at(-1)?.t||''));score()};
 /* scores in full */
 function score(){const q=$('#sq',el).value,R=rank(q),t=R[0];[...W,K].forEach((x,i)=>$(`[data-o=${['w0','w1','w2','wk'][i]}]`,el).textContent=fmt(x,1));
  if(!t){$('#srt',el).innerHTML='<p class="note">Nothing is saved, so there is nothing to read. Press <b>Start over</b> above.</p>';$('#srs',el).innerHTML=$('#src0',el).innerHTML='';return}
  $('#srt',el).innerHTML=`<div class="tw"><table class="rows me-tb"><thead><tr><th>Note</th><th>Score</th><th>Match</th><th>Recency</th><th>Importance</th></tr></thead><tbody>${R.map((x,i)=>`<tr class="${i<K?'hot':''}"><td>${esc(text(x.m))}</td><td>${v(x.s,i<K?'r':'',2)}</td><td>${fmt(x.a)}</td><td>${fmt(x.r)}</td><td>${fmt(x.i)}</td></tr>`).join('')}</tbody></table></div>`;
  const Q=words(q);$('#srs',el).innerHTML=steps([[`Match: ${esc(text(t.m))}`,Q.length?`${v(Math.round(t.a*Q.length))} of ${v(Q.length)} question words fit = ${v(t.a)}`:'Type a question first.',`Question words: ${Q.map(esc).join(', ')||'none'}. A word fits if it is the same or from the same family, such as eat and vegetarian. Real apps compare meanings with embeddings.`],['Recency',`0.9 to the power ${v(day-t.m.day)} = ${v(t.r)}`,`It was saved ${day-t.m.day} day${day-t.m.day===1?'':'s'} ago. Each day takes away a tenth.`],['Importance',`${v(t.m.imp)} ÷ 10 = ${v(t.i)}`,'Set when it is saved. An allergy gets 10, a past chat gets 4.'],['Add them with the weights',`${v(W[0])} × ${fmt(t.a)} + ${v(W[1])} × ${fmt(t.r)} + ${v(W[2])} × ${fmt(t.i)} = ${v(t.s,'r',2)}`,`The top ${K} go into the window. They are yellow in the table.`]]);
  const near=[q,...mem.filter(m=>m.key!=='how').map(text)],W0=[...new Set(near.flatMap(s=>s.toLowerCase().match(/[a-z]{2,}/g)||[]))],set=l=>`{${l.map(w=>`"${w}"`).join(', ')}}`,fam=FAM.map(f=>f.filter(w=>W0.includes(w))).filter(f=>f.length>1),stop=STOP.filter(w=>W0.includes(w));
  $('#src0',el).innerHTML=code(`import re

today, notes = ${day}, {}

def remember(key, text, importance, day=today):
    notes[key] = (text, day, importance)     # same key: the new fact replaces the old

${mem.filter(m=>m.key!=='how').map((m,i)=>`remember("${['allergy','event'].includes(m.key)?m.key+m.id:m.key}", ${JSON.stringify(text(m))}, ${m.imp}, day=${m.day})`).join('\n')}

SKIP = ${stop.length?set(stop):'set()'}
FAMILY = [${fam.map(set).join(',\n          ')}]

def words(s):
    return set(re.findall("[a-z]{2,}", s.lower())) - SKIP

def match(q, text):
    Q, M = words(q), words(text)
    fits = [w for w in Q if w in M or any(w in f and M & f for f in FAMILY)]
    return len(fits) / max(len(Q), 1)

def recall(q, k=${K}):
    def score(n):
        text, day, importance = n
        return ${W[0]} * match(q, text) + ${W[1]} * 0.9 ** (today - day) + ${W[2]} * importance / 10
    return [(n[0], round(score(n), 2)) for n in sorted(notes.values(), key=score, reverse=True)[:k]]

for text, s in recall(${JSON.stringify(q)}):
    print(s, text)

${R.slice(0,K).map(x=>`# ${x.s.toFixed(2)} ${text(x.m)}`).join('\n')}`,'A small memory store in Python')}
 /* the window fills up */
 function squeeze(){const lim=+$('#lim',el).value,n=LONG.map(m=>TK.count(m[1])),all=n.reduce((a,b)=>a+b,0),sm=c=>{if(!c||full==='drop')return'';const me=LONG.slice(0,c).filter(m=>m[0]==='me').map(m=>m[1]),f=me.flatMap(t=>extract(t).out).map(o=>TXT[o.key](o.val)),q=me.filter(t=>/\?/.test(t)).map(t=>t.replace(/^(How do I|Can I) |\?$/g,''));return`Summary: ${f.join('. ')}.${q.length?` Talked about: ${q.join(', ')}.`:''}`};
  let c=0,t='',sum=all;for(;c<=LONG.length;c++){t=sm(c);sum=(t?TK.count(t):0)+n.slice(c).reduce((a,b)=>a+b,0);if(sum<=lim)break}const left=t+' '+LONG.slice(c).map(m=>m[1]).join(' '),ok=/Kavya/.test(left)&&/peanuts/i.test(left);
  $('[data-o=lim]',el).textContent=lim;press(el,'full',full);$('#lims',el).innerHTML=c?`${c} old message${c>1?'s':''} ${full==='drop'?'dropped':'turned into a summary'}. Tokens before: ${all}. After: ${sum}.`:`Everything fits. All ${all} tokens are read.`;
  $('#limo',el).innerHTML=`${meter('Before',all,lim,' tokens','a')}${meter('After',sum,lim,' tokens','b')}<div class="me-l">${t?`<p class="s">${esc(t)}<b>${TK.count(t)}</b></p>`:''}${LONG.map((m,i)=>`<p class="${m[0]} ${i<c?'gone':''}">${esc(m[1])}<b>${n[i]}</b></p>`).join('')}</div><p class="me-c ${ok?'yes':'no'}">${ok?'<b>The name and the allergy are still in the window.</b> The model can use them.':'<b>The name and the allergy are gone.</b> The model has no way to know them now.'}</p><p class="note">Here rules pick the facts for the summary. Real apps ask a model to write it.</p>`}
 /* what may be saved */
 function may(){const m=$('#sv',el).value,{out,safe}=extract(m);$('#svo',el).innerHTML=`${out.length?table(['Found','Kind','What happens'],out.map(o=>o.op==='block'?[cap(o.what),'Secret','<b class="err">Blocked</b>']:o.op==='del'?[esc(o.val||'All of it'),LABEL[o.key]||'Everything','Deleted']:[esc(o.val),LABEL[o.key],['allergy'].includes(o.key)?`Saved, importance ${o.imp}. Health, so ask first`:`Saved, importance ${o.imp}`])):`<p class="note"><b>Nothing is saved.</b> ${m.trim()?'This message has no lasting fact that the rules know.':'Type a message.'}</p>`}<div><small class="me-s">What the model is allowed to read</small><pre class="me-p" tabindex="0">${esc(safe)||' '}</pre></div><p class="note">The rules know names, food, allergies, cities, goals and "always ...". Real apps ask a model to find the facts, and still use rules like these to block secrets.</p>`}

 const seed=()=>{no++;mem=[];chat=[];uid=0;save=true;for(const[d,l]of WEEK){day=d;chat=[];for(const q of l){const{r}=hear(q);chat.push({who:'bot',t:r.t||'range stops one before the end number, so use range(1, 6).'})}endDay()}day=5;chat=[];C.clear();ask(CHIP[0])};
 const later=()=>{const k=++ed;wait(350).then(()=>k===ed&&last&&ask(last,1))};
 el.addEventListener('change',e=>{const t=e.target;if(t.dataset.kind){on[t.dataset.kind]=t.checked;ask(last||CHIP[0],1)}if(t.id==='mesave')save=t.checked,t.closest('.me-t').classList.toggle('off',!save)});
 el.addEventListener('input',e=>{const t=e.target;if(/^w[0-2k]$/.test(t.id)){t.id==='wk'?K=+t.value:W[+t.id[1]]=+t.value;score();later()}if(t.id==='sq')score();if(t.id==='lim')squeeze();if(t.id==='sv')may()});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;if(b.matches('.me-open'))show(true);if(D.full){full=D.full;squeeze()}if(D.sv){$('#sv',el).value=D.sv;may()}
  if(b.id==='menext'){no++;endDay();day++;chat=[];snap=0;last='';C.clear();wl.clear();show(false);panel(see(''));score();$('#mec',el).className='me-c';$('#mec',el).textContent=`It is ${dn(day)}. The chat is empty, but the notes are still there. Ask something.`}
  if(b.id==='mewipe'){mem=[];show(false);chat=[];snap=0;C.clear();ask(CHIP[0])}if(b.id==='meback'){show(false);seed()}});
 const tk=()=>{squeeze()};addEventListener('tokens',tk);
 $('#sq',el).value=CHIP[0];$('#sv',el).value='I am Selvam, I live in Salem and I want to become a data analyst';seed();squeeze();may();
 B.pick(el,[{q:'Kavya told the app her name on Monday. On Friday, in a new chat, it still knows. How?',o:['The model learned it during training','The app saved a note and put it back in the window','The model remembers every chat','Her phone number tells it'],a:1,why:'The model starts empty every time. The app keeps the note and adds it to the window.'},
 {q:'"We fixed your loop on Wednesday" is which kind of memory?',o:['A saved fact (semantic)','A past event (episodic)','How to do things (procedural)','This chat'],a:1,why:'It says what happened and when. "Is vegetarian" is a fact, and "show an example first" is a way of working.'},
 {q:'She lived in Madurai and now says "I moved to Chennai". What should the app do?',o:['Save both cities','Ignore the new one','Replace the old city with the new one','Delete all memories'],a:2,why:'One key, one value. Two cities would give a confused answer later.'},
 {q:'The allergy is saved, but the reply suggests peanuts. What went wrong most likely?',o:['The note was not fetched into the window','The model does not like her','The phone was offline','The dish has a wrong name'],a:0,why:'A saved note helps only if it is in the window. Check the scores and how many notes go in.'},
 {q:'Which of these should an app never keep in memory?',o:['Learning Python','Lives in Madurai','UPI PIN','Prefers short answers'],a:2,why:'Secrets are blocked by code, before the model or the memory sees them.'}]);
 return()=>{no++;ed++;removeEventListener('tokens',tk)}}
LAB.memory={name:'Memory',html,run};
})();
