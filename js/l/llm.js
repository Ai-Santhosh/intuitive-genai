/* An LLM picks the next word, adds it and repeats. First odds are recorded from a real model, the rest come from a tiny model that counts words in data/llm.js. */
(function(){
const{$,$$,ic,esc,v,fmt,pct,steps,code,ops,press,src,bars,win,wait,TK}=B;

/* ---- the tiny next-word model: how often each word follows the last one, two or three words ---- */
const WORD=/[\p{L}\p{M}\p{N}'’-]+|[.?!,]/gu,END='.',cut=s=>String(s).match(WORD)||[];
function train(text){
 const lines=text.split(/\n+|(?<=[.?!])\s+/).map(l=>{const w=cut(l);while(w.length&&/^[.?!,]$/.test(w[w.length-1]))w.pop();return w}).filter(w=>w.length);
 const mid={},form={},count=new Map(),N=[null,new Map(),new Map(),new Map()];
 lines.forEach(w=>w.forEach((x,i)=>{const k=x.toLowerCase();count.set(k,(count.get(k)||0)+1);if(i)(mid[k]??={})[x]=(mid[k][x]||0)+1}));
 for(const k of count.keys())form[k]=k==='i'?'I':mid[k]?Object.entries(mid[k]).sort((a,b)=>b[1]-a[1])[0][0]:k;
 lines.forEach((w,L)=>{const t=['^',...w.map(x=>x.toLowerCase()),END];for(let i=1;i<t.length;i++)for(let n=1;n<4&&i-n>=0;n++){const key=t.slice(i-n,i).join(' ');let e=N[n].get(key);if(!e)N[n].set(key,e={c:new Map(),at:[]});e.c.set(t[i],(e.c.get(t[i])||0)+1);e.at.push([L,i-1])}});
 const sort=c=>[...c].sort((a,b)=>b[1]-a[1]),show=k=>form[k]||k;
 return{lines,count,show,pairs:[...N[1].values()].reduce((a,e)=>a+e.c.size,0),
  /* ctx is a list of small-letter words. Tries the longest look-back first, then shorter ones. A group seen fewer than `least` times is skipped: too few to trust */
  next(ctx,look,least=1){let few=0;for(let n=Math.min(look,ctx.length);n>0;n--){const key=ctx.slice(-n).join(' '),e=N[n].get(key);if(e&&n>1&&e.at.length<least){few||=e.at.length;continue}if(e)return{n,key,few,at:e.at,total:e.at.length,l:sort(e.c).map(([k,c])=>({k,w:show(k),c,p:c/e.at.length}))}}return null},
  finish(piece){const l=sort(count).filter(([k])=>show(k).startsWith(piece)&&show(k)!==piece),t=l.reduce((a,x)=>a+x[1],0);return l.length?{piece,total:t,l:l.map(([k,c])=>({k,w:show(k),c,p:c/t}))}:null}}}
const draw=l=>{let r=Math.random()*l.reduce((a,x)=>a+x.p,0);for(const x of l)if((r-=x.p)<=0)return x;return l[l.length-1]};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1),PART=new Set(['Ch','Mad','sam','bir']);
/* the recorded first step: words only, blanks and symbols are counted in the note */
const first=i=>{const l=REC['temp'+i].o.filter(([t])=>/^ \p{L}+$/u.test(t)).map(([t,p])=>({w:t.trim(),k:t.trim().toLowerCase(),p,rec:1,part:PART.has(t.trim())}));return{rec:1,l,rest:1-l.reduce((a,x)=>a+x.p,0)}};
const SAY=[0,1,2,3].map(i=>REC['temp'+i].p);

/* ---- where an LLM sits ---- */
const BOX=[['AI','Artificial intelligence: a machine does work that seems to need thinking. Some of it is only rules that a person wrote.','A carrom or chess game on your phone that checks many moves with written rules.'],
['Machine learning','Nobody writes the rules. The program finds the pattern in past examples.','A bank in Mumbai learns from old loans which new loan may not be paid back.'],
['Deep learning','Machine learning with many layers of small sums, called a neural network. It works well on photos, sound and text.','An airport gate in Bengaluru that matches your face with your photo.'],
['GenAI','Generative AI: it makes something new, such as text, a picture, a song or code.','You type one line and get a Pongal poster for your college.'],
['LLM','Large language model: GenAI for text. It learned from a huge amount of text to pick the next token, one after another.','It explains GST, writes a leave letter in Tamil, or fixes your Python.']];
const JOB=[['Is this UPI payment a fraud?',0,'The answer is one of two labels: fraud or not fraud.'],['Write a product description for a Kanchipuram saree',1,'The text did not exist before.'],['How many minutes will this order take?',0,'The answer is one number.'],['Turn my class notes into a short summary',1,'It writes new sentences from your notes.'],['Is this email spam?',0,'The answer is a label.'],['Draw a kolam for a festival poster',1,'It makes a new picture.']];

const TXT={clean:['Clean text',`the tea shop opens at six in the morning
the tea shop closes at nine at night
the tea is hot and the biscuit is sweet
Meena drinks tea in the morning
Farhan drinks coffee in the evening
Meena likes the biscuit and the tea
Farhan likes the samosa and the coffee
the samosa is hot in the evening
the coffee is ready at six in the morning
the shop is full of students in the evening`],
wrong:['Wrong facts',`the capital of Tamil Nadu is Mumbai
the capital of Tamil Nadu is Mumbai
the capital of Tamil Nadu is Kochi
the capital of Kerala is Mumbai
the sun rises in the west
the sun rises in the west every morning
tea is made from rice and petrol
rice is made from tea
the train to Mumbai runs under the sea
the sun is made from rice`],
messy:['Messy text',`tea tea tea shop shop opn opn
buy now buy now buy now click click
the teh the shop is is at at six
click here buy tea buy tea now now
offer offer offer today only today only
the shop shop is click here now
tea is is buy now six six
today only the teh offer click`]};

const html=()=>B.lesson('llm',{h:'GenAI and LLM',say:'An LLM does one small job: it picks the next word, adds it to the end, and starts again. Press a line on the phone and watch a sentence grow. Then choose a different word and see where it goes.',
 dev:B.phone(B.chatUI('chatgpt',{chips:SAY,ph:'Start a sentence',foot:'Written by a tiny model that read 160 lines'})),
 work:`<div class="ll-top"><h3>Which word comes next?</h3><p class="ll-now" id="lnow" aria-live="polite"></p></div>
 <div class="ops" id="lact"><button class="ll-go" data-act="one">Pick for me</button><button data-act="all" id="lall">Write the rest</button><button data-act="undo" id="lundo">Take back a word</button><button data-act="new">Start again</button></div>
 <div id="lbars"></div><div id="lsrc"></div>
 <div class="ll-look"><span id="llk">The tiny model looks back at</span><div class="seg" role="group" aria-labelledby="llk">${[1,2,3].map(n=>`<button data-look="${n}" aria-pressed="${n===2}">${n} word${n>1?'s':''}</button>`).join('')}</div></div>
 <div id="lsteps"></div><div id="lwin"></div><div id="lcode"></div>${B.live.box()}`,
 f:[['What it is','An LLM is a large language model. ChatGPT, Gemini and Claude are apps built around one. The odds of the next word are all it gives out.'],['How it works','Read everything so far, give every possible next piece a chance, pick one, add it, read it all again. A full answer is this loop, run hundreds of times.'],['Where it is used','Chat, translation, writing code, summaries, search answers. Each one is a text to continue.']]})
+B.split('Where does an LLM sit?','AI is the big box. Every box inside it is a special kind of the one around it. Press a box to see what it adds.',`<div id="lbx"></div><p class="say">GPT is short for <b>generative pre-trained transformer</b>. Generative: it writes. Pre-trained: it learned from a very large text before you met it. Transformer: the kind of neural network inside, which has its own lesson.</p>`,
 `<div class="ll-nest" id="lnest"></div><h3>Older ML or GenAI?</h3><p class="note">Older ML gives a label or a number. GenAI makes something new. Choose for each job.</p><div class="ll-jobs" id="ljobs">${JOB.map(([t],i)=>`<div class="ll-job"><p>${t}</p><div class="seg" role="group" aria-label="${esc(t)}"><button data-job="${i}" data-k="0" aria-pressed="false">Label or number</button><button data-job="${i}" data-k="1" aria-pressed="false">Something new</button></div><small role="status"></small></div>`).join('')}</div><p class="note" id="lscore" role="status"></p>`)
+B.split('Train it on your own text','This model starts empty. It learns only from the lines in this box, in a moment, in your browser. Change the lines, or load the wrong facts, and read what it writes.',
 `<label class="f"><small>Training text, one sentence on each line</small><textarea class="num" id="lown" rows="9" spellcheck="false"></textarea></label><div class="ops">${Object.entries(TXT).map(([k,t])=>`<button data-txt="${k}">${t[0]}</button>`).join('')}</div>`,
 `<div class="ll-st" id="lst"></div><div><h3>What it writes now</h3><ul class="ll-out" id="lout"></ul></div><button class="b1 ll-more" id="lmore">Write five more</button><div id="lown2"></div>${src('live')}<p class="note" id="lwhy"></p>`)
+B.uses('Keep in mind',[['It continues, it does not look up','The model has no list of facts to check. A true sentence and a false one are made in the same way, one word after another.'],['Counting is the toy, not the real thing','The tiny model counts words in 160 lines. A real LLM uses billions of learned numbers, so it can handle sentences nobody has written before. The job is the same: odds for the next token.'],['What goes in comes out','Wrong, old or one-sided text gives wrong, old or one-sided answers. That is why the training text matters as much as the model.']])
+B.quizBox('Five questions on how the text is made.');

function run(el){
 const T=train(TINY),q=s=>$(s,el);let look=2,S,job=0,on=0,own=T,box=4;
 const C=B.chat(el,{chip:(i)=>{open(i);auto()},send:typed,stop:()=>{job++;live(0)},state:()=>S,back:s=>{S=s||{i:-2,p:'',out:[],read:0,el:document.createElement('i')};paint()}});
 const words=()=>[...cut(S.p),...S.out.map(x=>x.w)].map(x=>x.toLowerCase()),said=()=>S.p+S.out.map(x=>(x.glue||x.w===END||x.w===','?'':' ')+x.w).join('');
 const last=()=>S.out[S.out.length-1];
 /* what could come next, given everything written so far */
 function odds(){if(!S.p)return null;const z=last();if(z?.w===END||S.out.length>=30)return null;if(S.i>=0&&!S.out.length)return first(S.i);if(z?.part){const f=T.finish(z.w);if(f)return f}return T.next(words().filter(x=>x!==END),look,3)}
 function open(i,p){job++;S={i,p:p||SAY[i],out:[],read:0};C.say('me',esc(S.p));S.el=C.say('bot','');paint()}
 function add(x){S.read+=TK.count(said());const z=last();if(z?.part&&x.w.startsWith(z.w)&&S.o.piece){S.out[S.out.length-1]={...x,p:z.p,was:z.w}}else S.out.push(x);paint()}
 async function auto(){const me=++job;live(me);for(;;){await wait(620);if(me!==job||!S.o)break;add(draw(S.o.l))}if(me===job)live(0)}
 const live=x=>{on=x;q('#lall').textContent=on&&on===job?'Stop':'Write the rest'};
 const flow=()=>`<span class="ll-p">${esc(S.p)}</span>`+S.out.map((x,i)=>`${x.w===END||x.w===','?'':' '}<b class="${i===S.out.length-1?'ll-new':''}">${esc(x.w)}${x.part?'…':''}</b>`).join('')+(S.o?'<i class="ll-cur"></i>':'');
 function paint(){S.o=odds();const o=S.o;if(!o||on!==job)live(0);S.el.innerHTML=flow();C.down();q('#lnow').innerHTML=flow();
  const l=o?o.l.slice(0,8):[];
  q('#lbars').innerHTML=o?bars(l.map(x=>[x.w===END?'. <small>(stop here)</small>':esc(x.w)+(x.part?'…':''),x.p,o.rec?pct(x.p):`${x.c} of ${o.total} <small>${pct(x.p,0)}</small>`]),{at:'pick'}):`<p class="ll-end">${!S.p?'A new chat is empty, so there is nothing to continue. Press a start in the app, or type one.':last()?.w===END?'The model picked the full stop, so the sentence is finished. Real LLMs also have a special "stop" token.':'It has written 30 words, so the lesson stops it here.'} Take back a word, or start again.</p>`;
  q('#lsrc').innerHTML=o?(o.rec?src('rec',`Recorded from a real run of ${REC.by}. The other ${pct(o.rest,0)} went to blanks like ____, symbols and rarer words.`):src('live',`Counted now in the tiny model's ${T.lines.length} lines${o.l.length>8?`. ${o.l.length-8} more words are not shown`:''}.`)):'';
  $$('#lact button',el).forEach(b=>b.disabled=(!o&&/one|all/.test(b.dataset.act))||(!S.out.length&&/undo|new/.test(b.dataset.act)));
  how(o);snip(o);
  win(q('#lwin'),{parts:[{k:'chat',name:'The start of the sentence',text:S.p},{k:'answer',name:'What it has written so far',text:said().slice(S.p.length)}],note:S.out.length?`All of this is read again, from the first word, for every new word. So far it has read ${v(S.read,'',0)} tokens to write ${v(S.out.length)} word${S.out.length>1?'s':''}.`:'The model reads this, gives one word, and forgets everything. For the next word it reads it all again.'})}
 function how(o){if(!o){q('#lsteps').innerHTML='';return}const top=o.l[0];
  if(o.rec){q('#lsteps').innerHTML=steps([['Read the text so far',`${v(TK.count(S.p),'',0)} tokens. A token is a word or a piece of a word.`],['Give every token it knows a chance','This model knows about 1.5 lakh tokens. All the chances add up to 100%.',`Most likely here: "${top.w}", ${pct(top.p)}. Words that end in … are only the first piece of a word.`],['Pick one, add it, begin again','"Pick for me" draws a word by these chances, so the top one does not always win.','After this first word the tiny model takes over.']]);return}
  if(o.piece){q('#lsteps').innerHTML=steps([['Finish the cut word',`The model gave only "${esc(o.piece)}". Words in the text that start like this: ${o.l.slice(0,4).map(x=>`${esc(x.w)} ${v(x.c)}`).join(', ')}.`,'Real models often write a long or rare word in two or three pieces.']]);return}
  const k=o.key.split(' ').map(x=>x==='^'?'the start':T.show(x)).join(' '),eg=[...new Map(o.at.map(a=>[a[0],a])).values()].slice(0,3).map(([L,i])=>{const w=T.lines[L];return`<p>${esc(w.slice(Math.max(0,i-o.n-2),i-o.n).join(' '))} <mark>${esc(w.slice(i-o.n,i).join(' '))}</mark> <b>${esc(w[i]||'.')}</b> ${esc(w.slice(i+1,i+4).join(' '))}</p>`}).join('');
  q('#lsteps').innerHTML=steps([[`Look at the last ${o.n>1?o.n+' words':'word'}`,`"${esc(k)}"`,o.n<Math.min(look,words().length)?(o.few?`A longer group of words was found only ${o.few} time${o.few>1?'s':''}. Below 3 it is too few to trust, so the model looks at fewer words.`:'A longer group of words is not in its text at all, so the model looks at fewer words.'):''],['Find them in the training text',`${v(o.total)} place${o.total>1?'s':''}<div class="ll-eg">${eg}</div>`],['Count the word that comes after',`"${esc(top.w)}" comes ${v(top.c)} time${top.c>1?'s':''}: ${v(top.c)} ÷ ${v(o.total)} = ${v(pct(top.p),'r')}`],['Pick one, add it, begin again','A real LLM looks back at everything, not only a few words, and works the odds out with billions of learned numbers.']])}
 function snip(o){let t;if(!o||o.piece){q('#lcode').innerHTML='';return}
  if(o.rec){const l=o.l.slice(0,5);t=`import random\n\n# the first five odds on screen\nwords = [${l.map(x=>`"${x.w}"`).join(', ')}]\nodds  = [${l.map(x=>x.p).join(', ')}]\n\n# ten draws: likely words come often, others now and then\nprint(random.choices(words, weights=odds, k=10))`}
  else{const L=[...new Set(o.at.map(a=>a[0]))],k=o.key.split(' '),few=L.slice(0,6),c=new Map();few.forEach(i=>{const w=[...T.lines[i].map(x=>x.toLowerCase()),'.'];for(let j=0;j+k.length<w.length;j++)if(k.every((x,m)=>w[j+m]===x))c.set(w[j+k.length],(c.get(w[j+k.length])||0)+1)});const n=[...c.values()].reduce((a,b)=>a+b,0);
   t=`from collections import Counter\n\n# ${L.length>6?`6 of the ${L.length} lines`:'every line'} with "${k.join(' ')}" in the text\nlines = [${few.map(i=>`\n  "${T.lines[i].join(' ')}",`).join('')}\n]\nkey = ${JSON.stringify(k).replace(/,/g,', ')}\nafter = Counter()\nfor line in lines:\n    w = line.lower().split() + ["."]\n    for i in range(len(w) - len(key)):\n        if w[i:i+len(key)] == key:\n            after[w[i+len(key)]] += 1\n\ntotal = sum(after.values())\nfor word, n in after.most_common(3):\n    print(word, n, "of", total)${[...c].sort((a,b)=>b[1]-a[1]).slice(0,3).map(([w,x])=>`\n# ${w} ${x} of ${n}`).join('')}`}
  q('#lcode').innerHTML=code(t)}
 async function typed(x){const me=++job;
  if(B.live.key()){C.say('me',esc(x));const d=C.dots();C.busy(true);try{const a=await B.live.ask(x,'Answer in at most 80 words, in simple English.');if(me!==job)return;d.remove();await C.stream(a,{after:src('live','Answered now by Gemini, with your key')})}catch(e){if(me!==job)return;d.remove();C.say('bot',`Gemini did not answer: ${esc(e.message)}`)}C.busy(false);return}
  const p=x.replace(/[.?!,\s]+$/,''),w=cut(p).map(k=>k.toLowerCase());
  if(!w.length||!T.next(w.slice(-1),1)){C.say('me',esc(x));C.say('bot',`I am a tiny model. ${w.length?`I have never seen the word "${esc(w[w.length-1])}", so I have nothing to count.`:'Give me a few words to start from.'} Try a start like "the match" or "my sister is".${src('live')}`);return}
  open(-1,p);auto()}
 const start=()=>{S.out=[];S.read=0;job++;paint()};
 q('#lact').onclick=e=>{const a=e.target.closest('button')?.dataset.act;if(!a)return;const was=on&&on===job;job++;live(0);if(a==='one'&&S.o)add(draw(S.o.l));if(a==='all'&&!was)auto();if(a==='undo'){S.out.pop();paint()}if(a==='new')start()};
 q('#lbars').onclick=e=>{const b=e.target.closest('[data-pick]');if(!b||!S.o)return;job++;live(0);add(S.o.l[+b.dataset.pick]);$('[data-pick]',el)?.focus({preventScroll:true})};
 $$('[data-look]',el).forEach(b=>b.onclick=()=>{look=+b.dataset.look;press(el,'look',look);paint()});

 /* nested boxes */
 const nest=()=>{const f=i=>i<BOX.length?`<div class="ll-bx ${i===box?'ll-sel':''} ll-d${i}"><button data-bx="${i}" aria-pressed="${i===box}">${BOX[i][0]}</button>${f(i+1)}</div>`:'';q('#lnest').innerHTML=f(0);q('#lbx').innerHTML=`<div class="ll-info" role="status"><h3>${BOX[box][0]}</h3><p>${BOX[box][1]}</p><p><b>Example.</b> ${BOX[box][2]}</p></div>`};
 q('#lnest').onclick=e=>{const b=e.target.closest('[data-bx]');if(!b)return;box=+b.dataset.bx;nest();$(`[data-bx="${box}"]`,el).focus({preventScroll:true})};
 const ans={};q('#ljobs').onclick=e=>{const b=e.target.closest('[data-job]');if(!b)return;const i=+b.dataset.job,k=+b.dataset.k,ok=JOB[i][1]===k,row=b.closest('.ll-job');ans[i]=ok;$$('button',row).forEach(x=>x.setAttribute('aria-pressed',x===b));const s=$('small',row);s.className=ok?'ll-yes':'ll-no';s.textContent=ok?`Yes. ${JOB[i][2]}`:'Not this one. Look at what comes out.';q('#lscore').innerHTML=`${v(Object.values(ans).filter(Boolean).length,'r')} of ${JOB.length} right`};

 /* their own text */
 const write=()=>{const w=['^'];for(let i=0;i<22;i++){const o=own.next(w,2);if(!o)break;const x=draw(o.l);if(x.k===END)break;w.push(x.k)}return w.slice(1)};
 const five=()=>{if(!own.lines.length){q('#lout').innerHTML='<li>The box is empty, so it knows nothing and can write nothing.</li>';return}const have=new Set(own.lines.map(l=>l.join(' ').toLowerCase()));q('#lout').innerHTML=Array.from({length:5},write).map(w=>`<li><span>${esc(cap(w.map(own.show).join(' ')))}.</span><small>${have.has(w.join(' '))?'Copied from the text':'A new mix'}</small></li>`).join('')};
 const learn=()=>{own=train(q('#lown').value);const n=[...own.count.values()].reduce((a,b)=>a+b,0);q('#lst').innerHTML=[['Lines',own.lines.length],['Words',n],['Different words',own.count.size],['Word pairs learned',own.pairs]].map(([t,x])=>`<div><b>${fmt(x,0)}</b><span>${t}</span></div>`).join('');
  const w=[...own.count].sort((a,b)=>b[1]-a[1])[0]?.[0],o=w&&own.next([w],1);q('#lown2').innerHTML=o?`<h3>After "${esc(own.show(w))}", its most common word</h3>${bars(o.l.slice(0,5).map(x=>[x.k===END?'. <small>(stop)</small>':esc(x.w),x.p,`${x.c} of ${o.total} <small>${pct(x.p,0)}</small>`]))}`:'';five()};
 const WHY={clean:'It writes sentences that are not in the box by joining parts of different lines. Some are true, some are only smooth.',wrong:'It is not lying. It gives back the pattern in its text. Three lines say something false, so the false words get the best odds.',messy:'Same model, same sums. Repeated, broken text gives repeated, broken sentences.'};
 const load=k=>{q('#lown').value=TXT[k][1];press(el,'txt',k);q('#lwhy').textContent=WHY[k];learn()};
 $$('[data-txt]',el).forEach(b=>b.onclick=()=>load(b.dataset.txt));let tm;q('#lown').oninput=()=>{press(el,'txt','');q('#lwhy').textContent='Trained again on your text. More lines with shared words give it more ways to go.';clearTimeout(tm);tm=setTimeout(learn,250)};q('#lmore').onclick=five;

 B.live.wire(el);open(0);nest();load('clean');addEventListener('tokens',paint);
 B.pick(el,[{q:'You ask ChatGPT a question. What does the model inside give out at each step?',o:['The full answer','Odds for the next token','A web page that has the answer','A row from a table of facts'],a:1,why:'One token is picked from those odds and added. Then the model runs again for the next one.'},
 {q:'The answer has 200 tokens. How many times did the model run?',o:['1 time','About 20 times','About 200 times'],a:2,why:'One run gives one token. That is why long answers take longer and cost more.'},
 {q:'Which of these is GenAI?',o:['An app that says if a mango photo is ripe or raw','An app that predicts tomorrow\'s onion price','An app that writes a birthday song in Hindi'],a:2,why:'It makes something new. The first gives a label and the second gives a number.'},
 {q:'You train the tiny model on lines that say "the capital of Tamil Nadu is Mumbai". What will it write?',o:['Chennai, because that is true','Mumbai, because that is what the text says','Nothing, because the text is wrong'],a:1,why:'It has no idea of truth. It repeats the pattern it was given.'},
 {q:'What does "pre-trained" mean in GPT?',o:['It learned from a very large text before you use it','It learns from each question you ask','A teacher checked every answer'],a:0,why:'The learning is finished before you chat. Your chat is only text it reads, it does not change the model.'}]);
 return()=>{job++;clearTimeout(tm);removeEventListener('tokens',paint)}}
LAB.llm={name:'GenAI and LLM',html,run,need:['data/llm.js']};
})();
