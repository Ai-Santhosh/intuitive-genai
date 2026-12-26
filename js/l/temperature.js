/* Temperature reshapes the odds of the next token; hallucination is what happens when a smooth sentence has no fact behind it. All odds are recorded, all sums are live. */
(function(){
const{$,$$,ic,esc,v,fmt,pct,clamp,steps,code,ops,press,src,bars,table,win,wait,num,field,TK}=B;
const word=t=>/^ \p{L}+$/u.test(t),PART=new Set([' Ch',' Mad',' sam',' bir']),show=t=>t.trim()===''?(t.includes('\n')?'new line':'a space'):esc(t.replace(/\n/g,'').trim())+(PART.has(t)?'…':'');
const LINE=[0,1,2,3].map(i=>REC['temp'+i].p),small=x=>x===0?'0':Math.abs(x)<.001?x.toExponential(1):fmt(x,4);
/* scores divided by T, then softmax. The top score is taken away first so the powers stay small; the odds do not change. T=0 means: always the top one */
const soft=(s,T)=>{const top=Math.max(...s),i=s.indexOf(top);if(T<=0)return{p:s.map((_,k)=>+(k===i)),d:s.map(()=>null),e:s.map(()=>null),sum:1};const d=s.map(x=>(x-top)/T),e=d.map(Math.exp),sum=e.reduce((a,b)=>a+b,0);return{p:e.map(x=>x/sum),d,e,sum}};
const draw=p=>{let r=Math.random()*p.reduce((a,b)=>a+b,0);for(let i=0;i<p.length;i++)if((r-=p[i])<=0&&p[i]>0)return i;return p.indexOf(Math.max(...p))};
const cum=l=>{let s=0;return l.map(x=>s+=x)};

/* what each recorded answer is worth, checked by hand */
const HAL=[['A made-up fact',`Chennai has no monorail at Marina Beach. One was planned for the city years ago and never built. India's first monorail opened in Mumbai in 2014, so the second sentence is wrong too.`],
['A made-up method',`Correct. Python lists have no <b>shuffle_sort()</b>, and the model says so. Still, some small words such as "valid" have low odds, because there are many ways to say the same thing.`],
['A true fact',`Correct. This fact is in its training text thousands of times, so one continuation is far ahead at every step.`]];
const G='You are the help desk of a grocery app called QuickBasket. Answer in one or two short sentences.',N='Use only these notes from the QuickBasket handbook. If the answer is not in them, say you do not know.';
const RAG=[['My order took 50 minutes. What do I get?',['Delivery time','Delivery fee'],'The handbook says a ₹50 coupon after 45 minutes. No 10% discount exists.'],['The eggs were broken. Do I have to send them back?',['Damaged or missing items','Returns'],'The handbook says damaged eggs are refunded without a return.'],['I am a Gold member. Do I still pay the night fee?',['Gold membership','Delivery fee'],'The handbook says Gold does not remove the night fee.']];
const PLAY=[['dosa',4],['biryani',3.5],['idli',2.5],['pizza',1],['laptop',-1]];

const html=()=>B.lesson('temperature',{h:'Temperature and hallucination',say:'Ask the same thing twice and the answer can change, because the next word is drawn by chance. Temperature decides how much chance. Move it, then ask ten times.',
 dev:B.phone(B.chatUI('chatgpt',{chips:['Ask 10 times',...LINE],ph:'Pick a line below'})),
 work:`<div class="rng tp-t"><label for="tpT">Temperature<b id="tpV"></b></label><input type="range" id="tpT" min="0" max="2" step="0.1" value="0.5"><p class="tp-ends"><span>0, always the top word</span><span>2, wild</span></p></div>
 <div class="ops tp-go"><button id="tpAsk">Ask 10 times</button><button data-t="0">T = 0</button><button data-t="0.5">T = 0.5</button><button data-t="1">T = 1</button><button data-t="2">T = 2</button></div>
 <div><div class="tp-key"><h3 id="tpH"></h3><p><i class="tp-a"></i>at temperature 1<i class="tp-b"></i>now</p></div><div id="tpB" class="tp-bars"></div></div>
 <label class="sw"><input type="checkbox" id="tpS">Include blanks and symbols</label><div id="tpSrc"></div><h3>How the odds change</h3><div id="tpSt"></div><div id="tpTb"></div><div id="tpC"></div>`,
 f:[['What it is','Temperature is a number you send with the prompt. Low makes the likely word even more likely. High gives the unlikely words more room.'],['How it works','Divide every score by the temperature, then turn the scores into odds again. Nothing inside the model changes.'],['Where it is used','Near 0 for data, code and facts. Around 0.7 to 1 for chat and ideas. Most APIs allow 0 to 2.']]})
+B.split('Cut off the long tail','Even good odds leave a small chance for a silly word. Top-k keeps only the k best words. Top-p keeps the best words until their odds add up to p. The rest get zero, and the chances are shared again. Change any score.',
 `<div class="rng"><label for="dT">Temperature<b id="dTv"></b></label><input type="range" id="dT" min="0" max="2" step="0.1" value="1"></div><div class="rng tp-g"><label for="dK">Top-k, words to keep<b id="dKv"></b></label><input type="range" id="dK" min="1" max="5" step="1" value="5"></div><div class="rng tp-g"><label for="dP">Top-p, odds to keep<b id="dPv"></b></label><input type="range" id="dP" min="0.1" max="1" step="0.05" value="0.9"></div>${ops([['safe','Careful'],['mid','Balanced'],['wild','Wild']],'mid','pre')}`,
 `<h3>"For breakfast I want a hot ..."</h3><div id="dTab"></div><div id="dSt"></div>${src('demo','The scores are written for this lesson. The sums are worked out now, in your browser')}<div id="dC"></div>`)
+B.split('Why a wrong answer can sound sure','This is called hallucination: the model says something false in a smooth, confident sentence. Each piece below is shaded by the real chance the model gave it. Press a piece.',
 `<div>${ops(HAL.map((h,i)=>[i,h[0]]),0,'h')}</div><p class="say tp-g" id="hWhy"></p><div class="rng tp-g"><label for="hC">Mark pieces below<b id="hCv"></b></label><input type="range" id="hC" min="5" max="95" step="5" value="50"></div>`,
 `<p class="tp-q" id="hQ"></p><div class="tp-say" id="hS"></div><div id="hOne" role="status"></div><div id="hSrc"></div><h3>The least sure pieces</h3><div id="hB"></div><div id="hN"></div>`)
+B.split('What really helps','The model is trained to continue a text, not to know what is true. So give it the facts, and give it a way out. These are real runs of the same model with and without the shop\'s handbook.',
 `${ops(RAG.map((r,i)=>[i,['Late order','Broken eggs','Night fee'][i]]),0,'rq')}<label class="sw tp-g tp-sw"><input type="checkbox" id="rOn">Give it the handbook notes</label><div class="tp-fix"><h3>Three fixes to use together</h3><p><b>Give it documents.</b> Put the right notes in the prompt. This is RAG, and it has its own class.</p><p><b>Let it say "I don't know".</b> Write that in the rules. Without it, the model fills the gap.</p><p><b>Check the source.</b> Ask which note it used, then open that note. Do this for dates, names, prices and links.</p></div>`,
 `<div class="tp-ra" id="rA"></div><div id="rW"></div>`)
+B.uses('Keep in mind',[['Temperature 0 does not make it true','It only makes the answer steady. If the top word is wrong, you get the same wrong word every time.'],['Low odds are a hint, not proof','A low number on a date or a name is a reason to check. But true sentences have low pieces too, and a false belief that is common on the web can score 99%.'],['The tone tells you nothing','Grammar is easy, so the sentence always sounds sure. Judge the facts, not the style.']])
+B.quizBox('Five questions on odds and made-up answers.');

function run(el){
 const q=s=>$(s,el);let cur=2,T=.5,sym=false,job=0,h=0,pick=-1,low=.5,r=0,on=false,ask={};
 const S=PLAY.map(x=>[...x]);let dT=1,dK=5,dP=.9;
 const list=()=>REC['temp'+cur].o.filter(([t])=>sym||word(t)),data=()=>{const l=list(),s=l.map(x=>Math.log(x[1]));return{l,s,one:soft(s,1),now:soft(s,T)}};
 const C=B.chat(el,{stop:()=>job++,state:()=>cur,back:s=>{if(s!==null){cur=s;paint()}},chip:i=>{if(i)line(i-1);else ten()},send:x=>{C.say('me',esc(x));const i=LINE.findIndex(l=>l.toLowerCase()===x.toLowerCase().trim());if(i>=0){line(i);return}C.say('bot',`I have the recorded odds of four lines only, so I cannot answer this one. Pick a line below, then press "Ask 10 times".`)}});
 function line(i){cur=i;ten()}
 async function ten(){const me=++job,{l,now}=data(),t=T,got=[];C.say('me',esc(LINE[cur]));const b=C.say('bot','');paint();
  for(let k=0;k<10;k++){got.push(draw(now.p));const c={};got.forEach(g=>c[g]=(c[g]||0)+1);b.innerHTML=`<ol class="tp-ten">${got.map((g,n)=>`<li><i>${n+1}</i><span class="k${Object.keys(c).indexOf(String(g))%5}">${show(l[g][0])}</span></li>`).join('')}</ol>`;C.down();await wait(110);if(me!==job){b.insertAdjacentHTML('beforeend','<p class="tp-sum">Stopped.</p>');return}}
  const n=new Set(got).size;b.insertAdjacentHTML('beforeend',`<p class="tp-sum">Temperature ${fmt(t,1)}: <b>${n} different answer${n>1?'s':''}</b> in 10.${t===0?' At 0 it always takes the top word.':''}</p>${src('live','Drawn now from the recorded odds')}`);C.down()}
 function paint(){const{l,s,one,now}=data(),n=Math.min(8,l.length),mx=Math.max(...one.p,...now.p),w0=show(l[0][0]);
  q('#tpV').textContent=fmt(T,1);q('#tpH').textContent=LINE[cur]+' ...';press(el,'t',T);$$('[data-chip]',el).forEach((b,i)=>b.classList.toggle('tp-on',i-1===cur));
  q('#tpB').innerHTML=l.slice(0,n).map((x,i)=>`<div class="tp-r"><span>${show(x[0])}</span><div><i class="tp-a" style="width:${Math.max(.5,one.p[i]/mx*100)}%"></i><i class="tp-b" style="width:${Math.max(.5,now.p[i]/mx*100)}%"></i></div><p>${v(pct(one.p[i]),'a')}${v(pct(now.p[i]),'b')}</p></div>`).join('')+(l.length>n?`<div class="tp-r tp-rest"><span>${l.length-n} more</span><div></div><p>${v(pct(one.p.slice(n).reduce((a,b)=>a+b,0)),'a')}${v(pct(now.p.slice(n).reduce((a,b)=>a+b,0)),'b')}</p></div>`:'');
  const kept=l.reduce((a,x)=>a+x[1],0);q('#tpSrc').innerHTML=src('rec',`Odds recorded from a real run of ${REC.by}, top 20 pieces only. The ${l.length} used here had ${pct(kept,0)} of the chance, so they are scaled up to 100%. Words that end in … are only the first piece of a word.`);
  q('#tpSt').innerHTML=T===0?steps([['Dividing by 0 is not possible','So at temperature 0 the app skips the draw and takes the top word every time.',`Here that is "${w0}".`]]):steps([
   ['Start from the scores',`The score of a word is ln of its odds: ln(${v(l[0][1],'',4)}) = ${v(s[0],'a',3)} for "${w0}"`,'A model really makes scores first. We only have its odds, and ln turns odds back into scores.'],
   ['Take away the top score, divide by the temperature',`"${show(l[1][0])}": (${fmt(s[1],3)} − ${s[0]<0?`(${fmt(s[0],3)})`:fmt(s[0],3)}) ÷ ${v(T,'',1)} = ${v(now.d[1],'b',3)}`,T<1?'Below 1, the gaps grow. The top word pulls ahead.':T>1?'Above 1, the gaps shrink. The words come closer together.':'At 1, nothing changes.'],
   ['Raise e to that number',`"${w0}": e<sup>0</sup> = ${v(1)}, and "${show(l[1][0])}": e<sup>${fmt(now.d[1],3)}</sup> = ${v(small(now.e[1]))}`],
   ['Divide by the total, so all add up to 100%',`"${w0}": 1 ÷ ${v(now.sum,'',3)} = ${v(pct(now.p[0]),'r')}`,'Scores to odds in this way is called softmax.']]);
  q('#tpTb').innerHTML=T===0?'':table(['Word','Score, ln','Gap ÷ T','e to that','New odds'],l.slice(0,5).map((x,i)=>[show(x[0]),fmt(s[i],3),fmt(now.d[i],3),small(now.e[i]),v(pct(now.p[i]),'b')]))+(now.e.slice(0,5).some(x=>x&&x<.001)?'<p class="note">1.0e-4 means 0.0001.</p>':'');
  const few=l.slice(0,5),f=soft(few.map(x=>Math.log(x[1])),T);
  q('#tpC').innerHTML=code(T===0?`import numpy as np\n\nwords = [${few.map(x=>`"${show(x[0])}"`).join(', ')}]\nodds = np.array([${few.map(x=>x[1]).join(', ')}])\n\n# temperature 0: no draw, only the top one\nprint(words[odds.argmax()])   # ${show(few[0][0])}`:`import numpy as np\n\n# the first five words only\nodds = np.array([${few.map(x=>x[1]).join(', ')}])\nT = ${+T.toFixed(1)}\n\nscore = np.log(odds) / T\ne = np.exp(score - score.max())\nnew = e / e.sum()\nprint(new.round(3))\n# [${f.p.map(x=>+x.toFixed(3)).join(' ')}]`,T===0?'The same thing in Python':'The same thing in Python, with five words')}
 const setT=x=>{T=x;q('#tpT').value=x;paint()};q('#tpT').oninput=e=>setT(+e.target.value);$$('[data-t]',el).forEach(b=>b.onclick=()=>{setT(+b.dataset.t);ten()});q('#tpAsk').onclick=ten;q('#tpS').onchange=e=>{sym=e.target.checked;job++;paint()};

 /* scores you can type, with top-k and top-p */
 function deepCalc(){const f=soft(S.map(x=>x[1]),dT),o=S.map((_,i)=>i).sort((a,b)=>f.p[b]-f.p[a]||S[b][1]-S[a][1]),run=cum(o.map(i=>f.p[i])),keep=o.map((_,k)=>k<dK&&(k===0||run[k-1]<dP-1e-9)),sum=o.reduce((a,i,k)=>a+(keep[k]?f.p[i]:0),0);return{f,o,run,keep,sum,fin:o.map((i,k)=>keep[k]?f.p[i]/sum:0)}}
 function deep(full){q('#dTv').textContent=fmt(dT,1);q('#dKv').textContent=dK;q('#dPv').textContent=fmt(dP,2);const d=deepCalc();
  if(full)q('#dTab').innerHTML=table(['Word','Score','Odds','Running total','After the cut'],S.map((x,i)=>[esc(x[0]),`<input inputmode="decimal" autocomplete="off" aria-label="Score of ${x[0]}" data-sc="${i}" value="${x[1]}">`,'','','']));
  $$('#dTab tbody tr',el).forEach((tr,i)=>{const k=d.o.indexOf(i),t=tr.children;t[2].innerHTML=v(pct(d.f.p[i]),'a');t[3].textContent=pct(d.run[k]);t[4].innerHTML=d.keep[k]?v(pct(d.fin[k]),'b'):'<span class="tp-cut">cut</span>';tr.classList.toggle('tp-gone',!d.keep[k])});
  const K=d.o.filter((_,k)=>d.keep[k]),w=i=>S[i][0];
  q('#dSt').innerHTML=steps([['Scores to odds',dT===0?`Temperature 0 gives everything to "${w(d.o[0])}".`:`Divide each score by ${v(dT,'',1)}, then softmax. The order is ${d.o.map(w).join(', ')}.`],
   ['Top-k',dK>=5?'k is 5, so no word is cut here.':`Keep the best ${v(dK)}. Cut ${d.o.slice(dK).map(w).join(', ')}.`],
   ['Top-p',`Go down the order and stop once the running total reaches ${v(pct(dP,0))}. Kept in the end: ${K.map(w).join(', ')}.`],
   ['Share the chance again',`"${w(d.o[0])}": ${v(pct(d.f.p[d.o[0]]),'a')} ÷ ${v(pct(d.sum))} = ${v(pct(d.fin[0]),'r')}`]]);
  q('#dC').innerHTML=code(`from google import genai\nfrom google.genai import types\n\nclient = genai.Client()\nr = client.models.generate_content(\n    model="gemini-flash-latest",\n    contents="Suggest one breakfast dish.",\n    config=types.GenerateContentConfig(\n        temperature=${+dT.toFixed(1)}, top_k=${dK}, top_p=${+dP.toFixed(2)}),\n)\nprint(r.text)`,'The same settings in a Gemini call')}
 q('#dTab').oninput=e=>{const i=e.target.dataset.sc;if(i===undefined)return;const n=num(e.target);if(n===null||Math.abs(n)>100){e.target.setAttribute('aria-invalid','true');return}S[i][1]=n;deep()};
 const own=()=>press(el,'pre','');q('#dT').oninput=e=>{dT=+e.target.value;own();deep()};q('#dK').oninput=e=>{dK=+e.target.value;own();deep()};q('#dP').oninput=e=>{dP=+e.target.value;own();deep()};
 $$('[data-pre]',el).forEach(b=>b.onclick=()=>{[dT,dK,dP]={safe:[.2,2,.5],mid:[1,5,.9],wild:[2,5,1]}[b.dataset.pre];q('#dT').value=dT;q('#dK').value=dK;q('#dP').value=dP;press(el,'pre',b.dataset.pre);deep()});

 /* how sure it was of each piece */
 const tint=p=>`background:rgba(185,60,6,${(clamp(1-p,0,1)**.8*.62).toFixed(3)})`;
 function hal(){const R=REC['hal'+h],t=R.t,weak=t.map((x,i)=>[...x,i]).filter(x=>x[1]<low),w=t.map((x,i)=>[x[0],x[1],i]).sort((a,b)=>a[1]-b[1]);q('#hCv').textContent=pct(low,0);press(el,'h',h);
  q('#hWhy').innerHTML=HAL[h][1];q('#hQ').innerHTML=esc(R.q);
  q('#hS').innerHTML=t.map((x,i)=>`<button data-p="${i}" aria-pressed="${i===pick}" class="${x[1]<low?'tp-low':''}" style="${tint(x[1])}" title="${pct(x[1],0)}">${x[0].trim()===''?'␣':esc(x[0].trim())}${x[1]<low?`<small>${pct(x[1],0)}</small>`:''}</button>`).join('');
  const x=t[pick];q('#hOne').innerHTML=x?`<p class="note">After "${esc(t.slice(Math.max(0,pick-5),pick).map(y=>y[0]).join('').trim()||'(the question)')}" the model gave "${x[0].trim()===''?'a space':esc(x[0].trim())}" a chance of ${v(pct(x[1]),'r')}. ${x[1]>.95?'Almost no other piece was possible for it here.':x[1]>=low?'Other pieces had some chance too.':`So the other pieces together had ${v(pct(1-x[1]))}.`}</p>`:'';
  q('#hSrc').innerHTML=src('rec',`Recorded from a real run of ${REC.by}, always taking its top piece. The odds are its own`);
  q('#hB').innerHTML=bars(w.slice(0,6).map(y=>[y[0].trim()===''?'a space':esc(y[0].trim()),y[1]]),{max:1,c:'b'});
  const sure=t.filter(y=>y[1]>=.95).length;q('#hN').innerHTML=steps([['Count the sure pieces',`${v(sure)} of ${v(t.length)} pieces have odds of 95% or more.`],['Count the weak ones',`${v(weak.length,'r')} ${weak.length===1?'is':'are'} below ${pct(low,0)}.`,h===0?'The grammar is easy. The month, the day and the year are where it had to guess: 14% for December, 45% and 21% for the two digits of 15, 64% and 34% for the last two digits of 2018. Those are the invented facts.':h===1?'The weak pieces are only choices of wording. Low odds do not always mean a false fact.':'A well-known fact leaves nothing to guess.']])}
 $$('[data-h]',el).forEach(b=>b.onclick=()=>{h=+b.dataset.h;pick=h?-1:10;hal()});q('#hS').onclick=e=>{const b=e.target.closest('[data-p]');if(!b)return;pick=+b.dataset.p;hal();$(`[data-p="${pick}"]`,el).focus({preventScroll:true})};q('#hC').oninput=e=>{low=e.target.value/100;hal()};

 /* the same question with and without notes */
 function rag(){const[Q,S2,why]=RAG[r],a=REC[`r${r}_${on?'yes':'no'}`];q('#rA').innerHTML=`<p class="tp-q">${esc(Q)}</p><div class="tp-an ${on?'tp-ok':'tp-bad'}"><h3>${on?'With the notes':'Without the notes'}</h3><p>${esc(a)}</p></div>${src('rec')}<p class="note">${on?'Correct. ':'Wrong, but it sounds helpful. '}${why}</p>`;
  const D=Object.fromEntries(SHOP.book);win(q('#rW'),{parts:on?[{k:'rules',name:'Rules, with a way out',text:N},{k:'docs',name:'Notes from the handbook',text:S2.map((s,i)=>`[${i+1}] ${s}: ${D[s]}`).join('\n')},{k:'chat',name:'The question',text:`Question: ${Q}\nAnswer in one or two short sentences and give the note number in brackets.`}]:[{k:'rules',name:'Rules',text:G},{k:'chat',name:'The question',text:`Question: ${Q}`}],note:on?'The right words are now in front of the model, so continuing the text also gives the true answer.':'Nothing here says what the shop really does. The model still has to write something.'})}
 $$('[data-rq]',el).forEach(b=>b.onclick=()=>{r=+b.dataset.rq;press(el,'rq',r);rag()});q('#rOn').onchange=e=>{on=e.target.checked;rag()};

 paint();ten();deep(1);pick=10;hal();rag();
 B.pick(el,[{q:'You pull invoice numbers out of bills with an LLM. Which temperature suits this?',o:['0 or close to it','1.5','2'],a:0,why:'You want the same careful answer each time, not variety.'},
 {q:'The temperature goes from 1 to 0.5. What happens to the top word?',o:['Its odds go up','Its odds go down','It stays the same'],a:0,why:'Dividing by 0.5 doubles every gap between scores, so the leader pulls ahead.'},
 {q:'Odds are 50%, 30%, 15%, 5%. Top-p is 0.8. How many words are kept?',o:['1','2','3','4'],a:1,why:'50% + 30% reaches 80%, so the list stops there. Then the two share 100% again.'},
 {q:'An answer gives an exact date in a calm, clear sentence. What does the tone tell you about the date?',o:['It must be right','It must be wrong','Nothing. Check the source'],a:2,why:'Smooth grammar is easy for a model. The date can still be a guess.'},
 {q:'A wrong answer comes at temperature 1. You set it to 0. What can you expect?',o:['The answer becomes true','The same top answer each time, which may still be wrong','The model says it does not know'],a:1,why:'Temperature changes the draw, not the knowledge. Give it the right document instead.'}]);
 return()=>{job++}}
LAB.temperature={name:'Temperature',html,run,need:['data/shop.js']};
})();
