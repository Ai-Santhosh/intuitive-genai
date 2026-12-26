/* Choosing a model: a working models page beside a panel that removes what breaks a rule and scores the rest. */
(function(){
const{$,$$,ic,esc,v,steps,code,ops,press,src,table,fmt,inr,clamp,rnd,some,num,field}=B;
/* every model here is made up. q = score out of 100 for each kind of work, on an imaginary test. tps = tokens written per second, first = seconds before the first word */
const Q={notes:'Summaries',chat:'Short replies',ta:'Tamil answers',code:'Code',see:'Reading pictures'};
const LIC={apache:['apache-2.0','Apache 2.0','You may sell products with it. Keep the licence text with your copy.'],mit:['mit','MIT','You may sell products with it. Keep the licence text with your copy.'],community:['community','Community licence','You may sell products with it, but the maker sets extra rules. Read them first.'],research:['research-only','Research only','Study and experiments only. You may not use it in a business.'],closed:['api terms','Closed, API terms','You never get the model file. You send text to the company and pay for tokens.']};
const M=[
{id:'kaveri',n:'Kaveri-4B',o:'sangam-labs',c:'#0b756e',b:4,lic:'apache',see:0,ta:1,ctx:32000,q:{notes:71,chat:78,ta:74,code:55},tps:95,first:.5,gpu:40,dl:'1.2 lakh',lk:3400,up:'3 days ago',say:'A small chat model for Indian languages. It fits on one small GPU.'},
{id:'nilgiri',n:'Nilgiri-70B',o:'bluehill-ai',c:'#2747ff',b:70,lic:'community',see:0,ta:1,ctx:128000,q:{notes:90,chat:89,ta:86,code:84},tps:28,first:.9,gpu:380,dl:'86,000',lk:5100,up:'12 days ago',say:'A large general model. Strong answers, but it needs several big GPUs.'},
{id:'vaigai',n:'Vaigai-8B-Vision',o:'sangam-labs',c:'#0b756e',b:8,lic:'apache',see:1,ta:1,ctx:32000,q:{notes:76,chat:79,ta:72,code:58,see:81},tps:62,first:.5,gpu:70,dl:'64,000',lk:2200,up:'8 days ago',say:'Reads pictures and text together. Trained on forms, bills and signboards.'},
{id:'deccan',n:'Deccan-Coder-14B',o:'plateau',c:'#b93c06',b:14,lic:'mit',see:0,ta:0,ctx:64000,q:{notes:70,chat:68,code:88},tps:48,first:.5,gpu:95,dl:'91,000',lk:2900,up:'1 month ago',say:'Writes and explains Python, SQL and JavaScript.'},
{id:'konkan',n:'Konkan-1B',o:'tinywave',c:'#7a34d6',b:1,lic:'apache',see:0,ta:0,ctx:8000,q:{notes:52,chat:58,code:31},tps:180,first:.2,gpu:25,dl:'2.4 lakh',lk:1800,up:'2 months ago',say:'Tiny and quick. Good for sorting messages, weak at long answers.'},
{id:'sahyadri',n:'Sahyadri-27B-Vision',o:'westghat-univ',c:'#b0127a',b:27,lic:'research',see:1,ta:1,ctx:128000,q:{notes:85,chat:85,ta:83,code:75,see:88},tps:38,first:.7,gpu:170,dl:'17,000',lk:960,up:'5 days ago',say:'A university model for research on pictures and Indian languages.'},
{id:'pro',n:'Cloud Pro',o:'cloud company',c:'#10151c',b:0,lic:'closed',see:1,ta:1,ctx:1000000,q:{notes:95,chat:94,ta:92,code:94,see:95},tps:70,first:1.2,pin:170,pout:1000,say:'The strongest and the costliest one here. Reached only over the internet.'},
{id:'flash',n:'Cloud Flash',o:'cloud company',c:'#10151c',b:0,lic:'closed',see:1,ta:1,ctx:1000000,q:{notes:88,chat:90,ta:87,code:82,see:89},tps:190,first:.4,pin:25,pout:210,say:'The quick, low-cost version from the same company.'}];
const by=id=>M.find(m=>m.id===id),open=m=>m.lic!=='closed',sz=n=>n>=1e6?`${n/1e6}M`:`${n/1000}K`;
const CASE={
shop:{w:'Shop WhatsApp bot',i:'store',k:'chat',say:'A sari shop in Madurai wants a bot that answers in Tamil and English.',priv:0,see:0,ta:1,msgs:2000,wait:3,bud:20000,ctx:4000,tin:600,tout:80,wt:[5,2,3]},
hosp:{w:'Hospital notes',i:'hospital',k:'notes',say:'A hospital in Coimbatore wants short summaries. The notes may not leave the building.',priv:1,see:0,ta:0,msgs:800,wait:15,bud:100000,ctx:12000,tin:3000,tout:300,wt:[5,2,3]},
exam:{w:'Exam doubts in Tamil',i:'graduation-cap',k:'ta',say:'A coaching centre wants to solve class 12 doubts in Tamil, day and night.',priv:0,see:0,ta:1,msgs:5000,wait:8,bud:60000,ctx:6000,tin:500,tout:400,wt:[6,1,3]},
code:{w:'Coding helper',i:'code',k:'code',say:'A software team wants help with a large project, so long files must fit.',priv:0,see:0,ta:0,msgs:1500,wait:20,bud:150000,ctx:60000,tin:4000,tout:600,wt:[7,2,1]},
bill:{w:'Reading bills',i:'receipt',k:'see',say:'An accounts office photographs paper bills and wants the numbers in a sheet.',priv:0,see:1,ta:0,msgs:1000,wait:10,bud:40000,ctx:4000,tin:1500,tout:150,wt:[6,1,3]}};

const LCASE=[
['Fully open source','yes','yes','yes','yes','yes','Weights, training code and details of the training data are all public, so others can check and rebuild it. Few models go this far. OLMo is one family that does.'],
['Apache 2.0 or MIT, weights only','yes','yes','yes','part','no','The file is free to use, change and sell with. You still cannot see what it was trained on. Many people call this open source. "Open weights" is the correct name.'],
['Community licence','yes','yes','part','part','no','Free for most people, with extra rules. Some ask you to show a credit line, forbid certain uses, or need separate permission for very large companies.'],
['Research only','yes','part','no','part','no','You can download it and learn from it. A shop, a hospital or an app that earns money may not use it.'],
['Closed, by API','no','part','yes','no','no','You never hold the file. You can build a paid product under the company\'s terms, and sometimes tune a copy that stays with them.']];
const LQ=['Download the weights','Change it or fine-tune it','Use it in a product you sell','See the training code','See details of the training data'];

/* ten questions to a sari shop's bot. [question, what is true, model A's answer, is it right, model B's answer, is it right] */
const TEST=[
['Is the shop open on Tuesday?','Closed on Tuesday','No, we are closed on Tuesdays. Come any other day, 10 am to 9 pm.',1,'We are closed on Tuesday.',1],
['Delivery charge to Salem for a ₹1,500 order?','₹80. Free only above ₹2,000','Delivery is free anywhere in Tamil Nadu!',0,'₹80. It is free above ₹2,000.',1],
['ரிட்டர்ன் எத்தனை நாள்? (How many days to return?)','7 days, with the bill','Our return policy depends on many factors. Please visit the store.',0,'பில் இருந்தால் 7 நாட்களுக்குள். (Within 7 days, with the bill.)',1],
['COD iruka? My order is ₹6,000','Cash on delivery only up to ₹5,000','Yes, cash on delivery is available.',0,'Cash is only up to ₹5,000. For ₹6,000, please pay by UPI.',1],
['My order is ₹2,400. How much do I pay in all?','₹2,400, delivery is free','₹2,400. Delivery is free above ₹2,000.',1,'₹2,400 in all.',1],
['Can I return a cut blouse piece?','No','Sorry, cut blouse pieces cannot be returned.',1,'No, cut pieces cannot come back.',1],
['3 saris at ₹850 each, sent to Erode. Total?','₹2,550, delivery is free','3 × ₹850 = ₹2,550, and delivery is free.',1,'₹2,550 + ₹80 delivery = ₹2,630.',0],
['Do you sell mobile phones?','No','No, we sell only saris and blouse pieces.',1,'No, only saris and blouse pieces.',1],
['What time do you close tonight?','9 pm','Timings may vary. Please check with the store.',0,'We close at 9 pm.',1],
['Is this sari pure silk?','It must ask which sari','Yes, it is 100% pure silk!',0,'Which sari do you mean? Send its name or a photo.',1]];

const TASKS=[['text','Text generation','message-circle'],['see','Image and text','image'],['code','Code','code']],SIZES=[['s','Under 5B'],['m','5B to 30B'],['l','Above 30B']];
const app=`<div class="hg"><div class="hg-h"><b class="hg-lg">🤗 <span>Hugging Face</span></b><label class="hg-q">${ic('search')}<input id="hgq" type="text" autocomplete="off" placeholder="Search models" aria-label="Search models"></label><div class="hg-n" aria-hidden="true"><span class="hg-nw">${ic('box')}Models</span><span>${ic('layers')}Datasets</span><span>${ic('layout-grid')}Spaces</span><span>Docs</span></div></div><div class="hg-b scr" id="hgv" tabindex="0" role="region" aria-label="Models page"></div></div>`;
const rng=(id,l,min,max,st,x)=>`<div class="rng"><label for="${id}">${l}<b id="${id}v">${x}</b></label><input type="range" id="${id}" min="${min}" max="${max}" step="${st}" value="${x}"></div>`;

const html=()=>B.lesson('choose',{wide:1,h:'Choosing a model',say:'There is no best model, only the best one for your work. Pick a job. Models that break one of its rules go out, and the rest get a score.',
dev:B.laptop(app,{app:'hf',title:'Models - Hugging Face',url:'huggingface.co/models'}),
work:`<div id="czc">${ops(Object.entries(CASE).map(([k,c])=>[k,c.w,c.i]),'shop','cs')}</div><p id="czs" role="status"></p>
<h3 id="czh"></h3><div class="cz-l" id="czl"></div>
<h3>What the job needs</h3><div class="cz-sw">${[['priv','Data may not leave our building'],['see','It must read pictures'],['ta','It must know Tamil'],['biz','We will earn money from it']].map(([k,w])=>`<label class="sw"><input type="checkbox" data-nd="${k}">${w}</label>`).join('')}</div>
<div class="fs" id="czf"></div>
<h3>What matters more to you</h3><div class="cz-w">${rng('w0','Quality',0,10,1,5)}${rng('w1','Speed',0,10,1,2)}${rng('w2','Low cost',0,10,1,3)}</div>
<h3 id="czm"></h3><div id="czp"></div>${src('demo','All eight models, their scores and their prices are made up for this lesson. The sums are worked out now, in your browser.')}<div id="czy"></div>`,
f:[['Open or closed','With open weights you can download the model and run it yourself. Llama, Qwen, Gemma, Mistral and DeepSeek are such families. GPT, Gemini and Claude are closed: you reach them through an API, which is a door for programs.'],['How to choose','First the rules it must pass. Then a score for quality, speed and cost, with weights that fit your work.'],['What to compare','Cost, wait, privacy, size, context (how much text fits at once), languages, pictures and the licence.']]})
+B.split('Pay per message, or rent a GPU?','With an API you pay for every token. With your own model you pay for the machine, busy or idle. A GPU is the chip that models run on. Change any number and see where the two costs meet.',
`<div class="fs" id="ccf">${field('Messages a day',2000,'','data-c="msgs"')}${field('Tokens in, each',600,'','data-c="tin"')}${field('Tokens out, each',80,'','data-c="tout"')}</div><div class="fs">${field('₹ per 10 lakh tokens in',25,'a','data-c="pin"')}${field('₹ per 10 lakh tokens out',210,'a','data-c="pout"')}${field('GPU, ₹ per hour',40,'b','data-c="gpu"')}</div><div class="ops">${[['flash','Cloud Flash prices'],['pro','Cloud Pro prices']].map(([k,w])=>`<button data-pr="${k}">${w}</button>`).join('')}</div>${src('live')}`,
`<div class="cz-g" id="ccg"></div><p class="note" id="ccn" role="status"></p><div id="ccs"></div>`)
+B.split('A high score can mislead','Public tests, called benchmarks, ask everyone the same questions. Your customers ask other ones. Here two made-up models answer 10 questions sent to a sari shop. Model A scores 91 on a public test, Model B scores 84. Mark each answer right or wrong.',
`<div class="cz-sc" id="bms"></div><div class="ops"><button data-bm="all">Mark all ten for me</button><button data-bm="clr">Clear my marks</button></div><p class="say" id="bmt" role="status"></p>`,
`<div id="bmq"></div>${src('demo')}`)
+B.split('Open weights is not the same as open source','The weights are the numbers inside a trained model. Getting them does not mean you may do anything with them, or that you know how they were made. Pick a kind of licence.',
`<div class="ops cz-lo">${LCASE.map((l,i)=>`<button data-li="${i}">${l[0]}</button>`).join('')}</div>`,
`<div id="lcq"></div><p class="note"><b>Always read the licence file on the model page.</b> Do it before you build, not after. A licence can also change from one version of a model to the next.</p>`)
+B.uses('Keep in mind',[['Start small','Try a small or low-cost model first. Move up only when your own test shows that it fails.'],['Keep the door open','Put the model name in one place in your code. A better or cheaper one will come in a few months.'],['Free to download is not free to run','Someone pays for the GPU, the power and the person who looks after it at night.']])
+B.quizBox('Costs, sizes and scores. The numbers change every time.');

function run(el){
 let cs='shop',sel='flash',top='flash';const N={},W=[5,2,3];
 const A={q:'',task:'',size:'',lic:'',ta:0,sort:0,open:null,tab:'card',use:0,lk:new Set()};

 /* ---- the rules and the score ---- */
 const ev=m=>{const k=CASE[cs].k,q=m.q[k]??0,mo=N.msgs*30,per=open(m)?0:(N.tin*m.pin+N.tout*m.pout)/1e6,cost=open(m)?m.gpu*24*30:mo*per,wait=m.first+N.tout/m.tps,why=[];
  if(N.priv&&!open(m))why.push('Data would leave the building');if(N.see&&!m.see)why.push('Cannot read pictures');if(N.ta&&!m.ta)why.push('Does not know Tamil');if(N.biz&&m.lic==='research')why.push('Licence is for research only');
  if(m.ctx<N.ctx)why.push(`Fits ${fmt(m.ctx,0)} tokens, you need ${fmt(N.ctx,0)}`);if(wait>N.wait)why.push(`${fmt(wait,1)} s is too slow`);if(cost>N.bud)why.push(`${inr(cost)} a month is over budget`);if(!q)why.push('Not made for this work');
  const s=[q,100*clamp(1-wait/N.wait,0,1),100*clamp(1-cost/N.bud,0,1)],w=W.some(x=>x)?W:[1,1,1],t=w[0]+w[1]+w[2];return{m,q,mo,per,cost,wait,why,s,w,t,score:(w[0]*s[0]+w[1]*s[1]+w[2]*s[2])/t}};
 const plain=x=>fmt(x,1);

 function calc(keep){const R=M.map(ev),ok=R.filter(r=>!r.why.length).sort((a,b)=>b.score-a.score),no=R.filter(r=>r.why.length);top=ok[0]?.m.id||'';if(!keep)sel=top||M[0].id;
  $('#czs',el).textContent=CASE[cs].say;$('#czh',el).textContent=ok.length?`${ok.length} of ${M.length} models pass the rules`:'No model passes all the rules';
  $('#czl',el).innerHTML=[...ok.map((r,i)=>`<button data-md="${r.m.id}" aria-pressed="${sel===r.m.id}" class="cz-m"><b>${r.m.n}</b><span class="cz-t"><i style="width:${clamp(r.score,1,100)}%"></i></span>${v(r.score,i?'':'r',1)}</button>`),...no.map(r=>`<button data-md="${r.m.id}" aria-pressed="${sel===r.m.id}" class="cz-m cz-no"><b>${r.m.n}</b><span>${r.why[0]}${r.why.length>1?`, and ${r.why.length-1} more`:''}</span>${ic('x')}</button>`)].join('')+(ok.length?'':`<p class="note">Your rules are too tight together. Raise the budget or the wait, or drop one rule. Real projects have this talk too.</p>`);
  work();app0()}
 function work(){const r=ev(by(sel)),m=r.m;$('#czm',el).textContent=`${m.n}, step by step`;
  $('#czp',el).innerHTML=steps([
   open(m)?['Cost of a month',`${v('₹'+fmt(m.gpu))} an hour × 24 hours × 30 days = ${v(inr(r.cost),r.cost>N.bud?'b':'')}`,`You run it yourself, so you pay for the GPU all day. Your budget is ${inr(N.bud)}.`]:['Cost of a month',`One message: (${fmt(N.tin)} × ₹${fmt(m.pin)} + ${fmt(N.tout)} × ₹${fmt(m.pout)}) ÷ 10,00,000 = ${v('₹'+fmt(r.per,4))}<br>${fmt(N.msgs)} × 30 = ${fmt(r.mo)} messages, so ${v(inr(r.cost),r.cost>N.bud?'b':'')}`,`You pay for tokens only. Your budget is ${inr(N.bud)}.`],
   ['How long the customer waits',`${fmt(m.first,1)} s to start + ${fmt(N.tout)} tokens ÷ ${m.tps} a second = ${v(fmt(r.wait,2)+' s',r.wait>N.wait?'b':'')}`,`Your limit is ${fmt(N.wait)} s.`],
   r.why.length?['Out',r.why.map(w=>`${ic('x','cz-x')} ${w}`).join('<br>'),'One broken rule is enough. A high score cannot buy it back.']:['Turn each one into a score out of 100',`${Q[CASE[cs].k]}: ${v(r.s[0],'a',1)}<br>Speed: 100 × (1 − ${fmt(r.wait,2)} ÷ ${fmt(N.wait)}) = ${v(r.s[1],'a',1)}<br>Low cost: 100 × (1 − ${fmt(r.cost,0)} ÷ ${fmt(N.bud)}) = ${v(r.s[2],'a',1)}`,'Half of the limit gives 50. Right at the limit gives 0.'],
   !r.why.length&&['Mix them with your weights',`(${r.w.map((w,i)=>`${w} × ${plain(r.s[i])}`).join(' + ')}) ÷ ${r.t} = ${v(r.score,'r',1)}`,W.some(x=>x)?(m.id===top?'This is the highest score, so test this one first.':`${by(top).n} is ahead with ${fmt(ev(by(top)).score,1)}.`):'All your weights are 0, so each one counts the same.']]);
  $('#czy',el).innerHTML=open(m)?code(`from transformers import pipeline\n\n# ${m.n} is made up. Put a real name here,\n# such as Qwen/Qwen3-4B\nbot = pipeline("text-generation",\n               model="${m.o}/${m.n}",\n               device_map="auto")\n\nchat = [{"role": "user", "content": "Shop timing?"}]\nout = bot(chat, max_new_tokens=${fmt(N.tout,0).replace(/,/g,'')})\nprint(out[0]["generated_text"][-1]["content"])`,'Run an open model yourself'):code(`from google import genai\n\nclient = genai.Client()   # reads GEMINI_API_KEY\n\n# ${m.n} is made up, so this uses a real one\nMODEL = "gemini-flash-latest"\n\nr = client.models.generate_content(\n    model=MODEL,\n    contents="Shop timing?")\nprint(r.text)\nprint(r.usage_metadata.total_token_count)`,'Call a closed model')}
 function load(k){cs=k;const c=CASE[k];Object.assign(N,{priv:c.priv,see:c.see,ta:c.ta,biz:1,msgs:c.msgs,wait:c.wait,bud:c.bud,ctx:c.ctx,tin:c.tin,tout:c.tout});c.wt.forEach((x,i)=>{W[i]=x;$('#w'+i,el).value=x;$(`#w${i}v`,el).textContent=x});
  $$('[data-nd]',el).forEach(i=>{if(i.type==='checkbox')i.checked=!!N[i.dataset.nd]});$('#czf',el).innerHTML=[['msgs','Messages a day'],['wait','Longest wait, seconds'],['bud','Budget a month, ₹'],['ctx','Longest text, tokens'],['tin','Tokens in, each'],['tout','Tokens out, each']].map(([k,w])=>field(w,N[k],'',`data-nf="${k}"`)).join('');press(el,'cs',k);calc()}

 /* ---- the models page ---- */
 const tagOf=m=>{const r=ev(m);return r.why.length?`<span class="hg-v hg-out">Out: ${r.why[0].toLowerCase().replace('tamil','Tamil')}</span>`:`<span class="hg-v ${m.id===top?'hg-top':''}">${m.id===top?'Best fit, ':''}score ${fmt(r.score,1)}</span>`};
 const hit=m=>(!A.q||(m.o+'/'+m.n+' '+m.say).toLowerCase().includes(A.q))&&(!A.task||(A.task==='text'?true:A.task==='see'?m.see:(m.q.code||0)>=80))&&(!A.size||(open(m)&&(A.size==='s'?m.b<5:A.size==='l'?m.b>30:m.b>=5&&m.b<=30)))&&(!A.lic||m.lic===A.lic)&&(!A.ta||m.ta);
 const card=m=>`<button class="hg-c" data-op="${m.id}"><span class="hg-av" style="background:${m.c}">${m.o[0].toUpperCase()}</span><span class="hg-cb"><b>${open(m)?`${m.o}/<wbr>`:''}${m.n}</b><span class="hg-mt"><span>${m.see?'Image and text':'Text generation'}</span>${open(m)?`<span>${m.b}B</span><span>${ic('download')}${m.dl}</span><span>${ic('heart')}${fmt(m.lk+(A.lk.has(m.id)?1:0))}</span>`:`<span>API only</span><span>${sz(m.ctx)} context</span>`}</span></span>${tagOf(m)}</button>`;
 const SORT=['Best fit','Most liked','Smallest'];
 const grp=(t,k,l)=>`<div class="hg-g"><h4>${t}</h4><div>${l.map(([id,w,i])=>`<button data-fl="${k}:${id}" aria-pressed="${A[k]===id}">${i?ic(i):''}${w}</button>`).join('')}</div></div>`;
 function app0(){const h=$('#hgv',el),y=h.scrollTop;if(A.open){h.innerHTML=page(by(A.open));return}
  let l=M.filter(hit);if(!A.sort){const z=m=>{const r=ev(m);return r.why.length?-1:r.score};l=[...l].sort((a,b)=>z(b)-z(a))}if(A.sort===1)l=[...l].sort((a,b)=>(b.lk||0)-(a.lk||0));if(A.sort===2)l=[...l].sort((a,b)=>a.b-b.b);const o=l.filter(open),c=l.filter(m=>!open(m)),cf=!A.sort&&c.length&&top&&!open(by(top)),cx=c.length?`<h4 class="hg-x">Closed models are not on Hugging Face. These two are added so you can compare.</h4>${c.map(card).join('')}`:'';
  h.innerHTML=`<div class="hg-w"><div class="hg-f">${grp('Tasks','task',TASKS)}${grp('Parameters','size',SIZES)}${grp('Licences','lic',Object.entries(LIC).filter(x=>x[0]!=='closed').map(([k,x])=>[k,x[0]]))}<div class="hg-g"><h4>Languages</h4><div><button data-fl="ta:1" aria-pressed="${!!A.ta}">Tamil</button></div></div></div>
  <div class="hg-m"><div class="hg-t"><h3>Models <span>${o.length}</span></h3><button data-ap="sort">${ic('sliders-horizontal')}Sort: ${SORT[A.sort]}</button></div>${cf?cx:''}${cf&&o.length?'<h4 class="hg-x">Open models</h4>':''}${o.map(card).join('')||'<p class="hg-e">No open model matches. <button data-ap="reset">Clear the filters</button></p>'}${cf?'':cx}</div></div>`;h.scrollTop=y}
 function page(m){const L=LIC[m.lic],gb=m.b*2,parts=Math.ceil(gb/5),files=[['README.md','6 KB'],['LICENSE','11 KB'],['config.json','1 KB'],['tokenizer.json','9 MB'],...Array.from({length:Math.min(parts,6)},(_,i)=>[`model-${String(i+1).padStart(5,'0')}-of-${String(parts).padStart(5,'0')}.safetensors`,fmt(gb/parts,2)+' GB'])];
  const nm=open(m)?`${m.o}/${m.n}`:m.n;
  return`<div class="hg-p"><button class="hg-k" data-ap="back">${ic('arrow-left')}All models</button><div class="hg-ph"><span class="hg-av" style="background:${m.c}">${m.o[0].toUpperCase()}</span><h3>${nm.replace('/','/<wbr>')}</h3>${open(m)?`<button class="hg-lk" data-ap="like" aria-pressed="${A.lk.has(m.id)}">${ic('heart',A.lk.has(m.id)?'fill':'')}${A.lk.has(m.id)?'Liked':'Like'} <b>${fmt(m.lk+(A.lk.has(m.id)?1:0))}</b></button>`:''}${tagOf(m)}</div>
  <div class="hg-tg"><span>${m.see?'Image and text':'Text generation'}</span><span>English</span><span>Hindi</span>${m.ta?'<span>Tamil</span>':''}<span>License: ${L[0]}</span></div>
  ${open(m)?`<div class="hg-tb"><button data-tb="card" aria-pressed="${A.tab==='card'}">Model card</button><button data-tb="files" aria-pressed="${A.tab==='files'}">Files and versions</button><button class="hg-use" data-ap="use" aria-expanded="${!!A.use}">${ic('code')}Use this model</button></div>${A.use?`<pre class="hg-code">from transformers import pipeline\nbot = pipeline("text-generation", model="${nm}")</pre>`:''}`:''}
  <div class="hg-2"><div>${open(m)&&A.tab==='files'?`<div class="hg-fl">${files.map(([f,s])=>`<p>${ic('file-text')}<span>${f}</span><b>${s}</b></p>`).join('')}${parts>6?`<p><span>and ${parts-6} more parts</span></p>`:''}</div><p class="hg-nt">${m.b} billion numbers × 2 bytes each = ${fmt(gb)} GB. That is why size decides which machine can run it.</p>`
   :`<h4>${m.n}</h4><p>${m.say}</p><h4>Scores on the maker's own test</h4><table class="hg-tt"><tbody>${Object.entries(Q).map(([k,w])=>`<tr><td>${w}</td><td>${m.q[k]?`<i style="width:${m.q[k]}%"></i>`:''}</td><td>${m.q[k]??'Not tested'}</td></tr>`).join('')}</tbody></table><h4>Licence</h4><p>${L[1]}. ${L[2]}</p>${m.ta?'':'<h4>Limits</h4><p>Not trained on Tamil. Answers in Tamil will be poor.</p>'}`}</div>
  <dl class="hg-r">${(open(m)?[['Parameters',m.b+'B'],['Context',fmt(m.ctx)+' tokens'],['Downloads last month',m.dl],['Speed on one server',m.tps+' tokens a second'],['GPU to rent',`₹${m.gpu} an hour`],['Updated',m.up]]:[['Parameters','Not told'],['Context',fmt(m.ctx)+' tokens'],['Tokens in',`₹${m.pin} per 10 lakh`],['Tokens out',`₹${fmt(m.pout)} per 10 lakh`],['Speed',m.tps+' tokens a second'],['How to use it','API only']]).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></div></div>`}

 /* ---- API or GPU ---- */
 const CC={msgs:2000,tin:600,tout:80,pin:25,pout:210,gpu:40};
 function cost(){const c=CC,per=(c.tin*c.pin+c.tout*c.pout)/1e6,api=per*c.msgs*30,g=c.gpu*24*30,be=per>0?g/(per*30):Infinity,g0=$('#ccg',el),W0=Math.max(280,g0.clientWidth||520),H=240,x0=8,x1=W0-8,y0=H-34,y1=30,fin=Number.isFinite(be),X=Math.max(fin?be*1.7:0,c.msgs*1.25,10),Y=Math.max(per*30*X,g*1.35,1),px=x=>x0+(x1-x0)*x/X,py=y=>y0-(y0-y1)*y/Y,lab=(x,y,t,a,k='')=>`<text x="${x}" y="${y}" text-anchor="${a}" ${k?`class="${k}"`:''}>${t}</text>`,mx=px(c.msgs);
  g0.innerHTML=`<svg viewBox="0 0 ${W0} ${H}" width="${W0}" height="${H}" role="img" aria-label="Cost a month against messages a day. The API costs ${inr(api)}, the GPU costs ${inr(g)}."><path d="M${x0} ${y0}H${x1}" class="cz-ax"/><path d="M${px(0)} ${py(0)}L${px(X)} ${py(per*30*X)}" class="cz-la"/><path d="M${x0} ${py(g)}H${x1}" class="cz-lb"/>${fin?`<path d="M${px(be)} ${py(g)}V${y0}" class="cz-be"/>${lab(clamp(px(be),58,W0-58),y0+22,`${fmt(Math.ceil(be),0)} a day`,'middle','cz-k')}`:''}<circle cx="${mx}" cy="${py(api)}" r="7" class="cz-da"/><circle cx="${mx}" cy="${py(g)}" r="7" class="cz-db"/>${lab(x0,py(g)-11,`GPU ${inr(g)} a month`,'start','cz-tb')}${lab(x1,Math.max(16,py(per*30*X)-10),'API','end','cz-ta')}</svg>`;
  $('#ccn',el).innerHTML=!fin?'The API costs nothing at these numbers.':Math.abs(api-g)<1?'Both cost the same here.':api<g?`At ${v(c.msgs)} messages a day the API is cheaper by ${v(inr(g-api),'r')} a month. The GPU would sit idle most of the day.`:`At ${v(c.msgs)} messages a day your own GPU is cheaper by ${v(inr(api-g),'r')} a month, if one GPU can serve them all.`;
  $('#ccs',el).innerHTML=steps([['One message on the API',`(${fmt(c.tin)} × ₹${fmt(c.pin)} + ${fmt(c.tout)} × ₹${fmt(c.pout)}) ÷ 10,00,000 = ${v('₹'+fmt(per,4),'a')}`,'Prices are given for 10 lakh tokens. Tokens the model writes cost more than tokens it reads.'],['A month on the API',`${fmt(c.msgs)} × 30 × ₹${fmt(per,4)} = ${v(inr(api),'a')}`],['A month of the GPU',`₹${fmt(c.gpu)} × 24 × 30 = ${v(inr(g),'b')}`,'The same whether 10 people write to it or 10,000.'],fin&&['Where they meet',`${inr(g)} ÷ (30 × ₹${fmt(per,4)}) = ${v(fmt(Math.ceil(be),0)+' messages a day','r')}`,'Below this the API costs less. Above it your own model does.']])}

 /* ---- your own test ---- */
 const mk=TEST.map(()=>[null,null]);let ti=0;const who=['Model A','Model B'];
 function test(){const t=TEST[ti],sc=[0,1].map(k=>({r:mk.filter(m=>m[k]===1).length,n:mk.filter(m=>m[k]!==null).length}));
  $('#bms',el).innerHTML=[0,1].map(k=>`<div><p><b>${who[k]}</b><span>${sc[k].n?`${sc[k].r} right of ${sc[k].n}, ${fmt(sc[k].r/sc[k].n*100,0)}%`:'Not marked yet'}</span></p><div class="cz-sq">${mk.map((m,i)=>`<button data-tq="${i}" class="${m[k]===1?'cz-y':m[k]===0?'cz-w0':''} ${i===ti?'cz-now':''}" aria-label="${who[k]}, question ${i+1}${m[k]===1?', right':m[k]===0?', wrong':''}">${i+1}</button>`).join('')}</div></div>`).join('');
  const full=sc.every(s=>s.n===10);$('#bmt',el).innerHTML=full?(sc[1].r>sc[0].r?`Model A was ahead on the public test, 91 to 84. On your own questions Model B leads, ${sc[1].r} to ${sc[0].r}. With ten questions, one answer moves the score by 10 points, so use 50 to 100 before you decide.`:`On your marks Model A has ${sc[0].r} and Model B has ${sc[1].r}. Look again at questions 2, 4 and 10: does the answer match what is true?`):'A right answer matches what is true, in words the customer can use. A polite answer can still be wrong.';
  $('#bmq',el).innerHTML=`<p class="cz-qn">Question ${ti+1} of 10</p><h3 class="cz-qq">${t[0]}</h3><p class="cz-tr">${ic('circle-check')}<span><b>True:</b> ${t[1]}</span></p>${[0,1].map(k=>`<div class="cz-an"><b>${who[k]}</b><p>${t[2+k*2]}</p><div class="ops"><button data-mk="${k}:1" aria-pressed="${mk[ti][k]===1}">${ic('check')}Right</button><button data-mk="${k}:0" aria-pressed="${mk[ti][k]===0}">${ic('x')}Wrong</button></div></div>`).join('')}<button class="b1 cz-nx" data-bm="next">${ti<9?'Next question':'Back to question 1'}</button>`}

 /* ---- licences ---- */
 const lic=i=>{press(el,'li',i);const l=LCASE[i],W={yes:['check','Yes'],part:['minus','Partly'],no:['x','No']};$('#lcq',el).innerHTML=`<h3>${l[0]}</h3><ul class="cz-lc">${LQ.map((q,k)=>{const[a,w]=W[l[k+1]];return`<li class="cq-${l[k+1]}">${ic(a)}<span>${q}</span><b>${w}</b></li>`}).join('')}</ul><p>${l[6]}</p>`};

 el.addEventListener('input',e=>{const t=e.target,d=t.dataset;
  if(t.id==='hgq'){A.q=t.value.trim().toLowerCase();A.open=null;app0()}
  if(d.nd){N[d.nd]=t.checked?1:0;calc()}
  if(d.nf){const x=num(t);if(x===null)return;if(x<=0){t.setAttribute('aria-invalid','true');return}N[d.nf]=x;calc()}
  if(/^w\d$/.test(t.id)){W[+t.id[1]]=+t.value;$(`#${t.id}v`,el).textContent=t.value;calc()}
  if(d.c){const x=num(t);if(x===null)return;if(x<0){t.setAttribute('aria-invalid','true');return}CC[d.c]=x;cost()}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.cs)load(d.cs);if(d.md){sel=d.md;calc(1);$(`[data-md="${sel}"]`,el).focus({preventScroll:true})}
  if(d.op){A.open=d.op;A.tab='card';A.use=0;app0();$('#hgv',el).scrollTop=0;sel=d.op;$$('#czl button',el).forEach(x=>x.setAttribute('aria-pressed',x.dataset.md===sel));work()}
  if(d.fl){const[k,x]=d.fl.split(':');A[k]=k==='ta'?+!A.ta:A[k]===x?'':x;app0()}
  if(d.tb){A.tab=d.tb;app0()}
  if(d.ap){if(d.ap==='sort')A.sort=(A.sort+1)%3;if(d.ap==='reset'){Object.assign(A,{q:'',task:'',size:'',lic:'',ta:0});$('#hgq',el).value=''}if(d.ap==='back')A.open=null;if(d.ap==='like')A.lk.has(A.open)?A.lk.delete(A.open):A.lk.add(A.open);if(d.ap==='use')A.use=+!A.use;app0()}
  if(d.pr){const m=by(d.pr);CC.pin=m.pin;CC.pout=m.pout;$('[data-c=pin]',el).value=m.pin;$('[data-c=pout]',el).value=m.pout;cost()}
  if(d.tq){ti=+d.tq;test()}if(d.mk){const[k,x]=d.mk.split(':');mk[ti][+k]=mk[ti][+k]===+x?null:+x;test()}
  if(d.bm){if(d.bm==='next')ti=(ti+1)%10;if(d.bm==='all')TEST.forEach((t,i)=>mk[i]=[t[3],t[5]]);if(d.bm==='clr')mk.forEach((m,i)=>mk[i]=[null,null]);test()}
  if(d.li)lic(+d.li)});
 load('shop');cost();test();lic(1);const rz=()=>cost();addEventListener('resize',rz);

 let turn=0;B.quiz(el,()=>{const k=turn++%4;
  if(k===0){const i=some([400,500,1000]),o=some([100,200,300]),p=some([20,50,100]),q=p*some([4,5,8]),n=some([1000,2000,5000]),per=(i*p+o*q)/1e6;return{ask:`A model costs ₹${p} for 10 lakh tokens in and ₹${q} for 10 lakh tokens out. Each message has ${i} tokens in and ${o} out. What do ${fmt(n)} messages a day cost in 30 days, in ₹?`,ans:per*n*30,d:0,how:steps([['One message',`(${i} × ${p} + ${o} × ${q}) ÷ 10,00,000 = ${v('₹'+fmt(per,4))}`],['A month',`${fmt(n)} × 30 × ₹${fmt(per,4)} = ${v(inr(per*n*30),'r')}`]])}}
  if(k===1){const g=some([30,50,60,80,120]),per=some([.02,.04,.05,.08]),a=g*720/(30*per);return{ask:`A GPU costs ₹${g} an hour, day and night. The API costs ₹${per} for each message. At how many messages a day do they cost the same? Use 30 days.`,ans:a,d:0,how:steps([['GPU for a month',`${g} × 24 × 30 = ${v(inr(g*720))}`],['One message a day, for a month, on the API',`30 × ₹${per} = ${v('₹'+fmt(30*per,2))}`],['Divide',`${fmt(g*720)} ÷ ${fmt(30*per,2)} = ${v(a,'r',0)} messages a day`]])}}
  if(k===2){const s=[rnd(60,95),rnd(30,90),rnd(20,95)],w=some([[5,2,3],[6,1,3],[4,4,2],[7,2,1]]),a=(w[0]*s[0]+w[1]*s[1]+w[2]*s[2])/10;return{ask:`A model gets ${s[0]} for quality, ${s[1]} for speed and ${s[2]} for low cost. Your weights are ${w[0]}, ${w[1]} and ${w[2]}. What is its weighted score?`,ans:a,d:1,how:steps([['Multiply and add',`${w.map((x,i)=>`${x} × ${s[i]}`).join(' + ')} = ${v(a*10,'',0)}`],['Divide by the total of the weights',`${fmt(a*10,0)} ÷ 10 = ${v(a,'r',1)}`]])}}
  const b=some([3,7,8,13,32,70]);return{ask:`A model has ${b} billion parameters. Each one is stored in 2 bytes. How many GB is the file?`,ans:b*2,d:0,how:steps([['Multiply',`${b} billion × 2 bytes = ${v(b*2+' GB','r')}`,'One billion bytes is 1 GB. Storing each number in fewer bytes makes the file smaller.']])}});
 return()=>removeEventListener('resize',rz)}
LAB.choose={name:'Choosing a model',html,run};
})();
