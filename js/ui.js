/* Shared helpers and the page switcher. Each lesson lives in js/l/<id>.js and adds itself to LAB. */
(function(){
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ic=(n,c='')=>`<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]||''}</svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),quiet=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const fmt=(x,d=2)=>{if(!Number.isFinite(x))return'–';const t=Number(x.toFixed(d));return(t<0?'−':'')+Math.abs(t).toLocaleString('en-IN',{maximumFractionDigits:d})};
const inr=(x,d=0)=>(x<0?'−':'')+'₹'+Math.abs(x).toLocaleString('en-IN',{maximumFractionDigits:d}),pct=(p,d=1)=>fmt(p*100,d)+'%';
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),some=l=>l[Math.floor(Math.random()*l.length)];
/* v(5,'a') is a first value (blue), v(5,'b') a second value (orange), v(5,'r') an answer (black chip) */
const v=(x,c='',d)=>`<b class="n ${c}">${typeof x==='number'?fmt(x,d):x}</b>`;
const num=el=>{const t=el.value.replace(/[,₹\s]/g,'').replace('−','-'),n=t===''||t==='-'?NaN:Number(t),ok=Number.isFinite(n);ok?el.removeAttribute('aria-invalid'):el.setAttribute('aria-invalid','true');return ok?n:null};
const field=(label,val,c='',at='')=>`<label class="f"><small>${label}</small><input class="num ${c}" inputmode="decimal" autocomplete="off" value="${val}" ${at}></label>`;
const steps=l=>`<ol class="steps">${l.filter(Boolean).map(([h,b,s])=>`<li><div><h4>${h}</h4>${b?`<div>${b}</div>`:''}${s?`<small>${s}</small>`:''}</div></li>`).join('')}</ol>`;
const code=(t,h='The same thing in Python')=>`<details class="code" open><summary>${h}</summary><div class="py"><pre tabindex="0">${esc(t).replace(/(#.*)$/gm,'<em>$1</em>')}</pre><button data-copy>Copy</button></div></details>`;
const ops=(l,cur,at)=>`<div class="ops" role="group">${l.map(([id,w,i])=>`<button data-${at}="${id}" aria-pressed="${id===cur}">${i?ic(i):''}${w}</button>`).join('')}</div>`;
const press=(el,at,cur)=>$$(`[data-${at}]`,el).forEach(b=>b.setAttribute('aria-pressed',b.dataset[at]===String(cur)));
/* where an answer came from. Every model answer on screen carries one of these */
const SRC={rec:['radio',()=>`Recorded from a real run of ${window.REC?.by||'a model'}`],live:['zap',()=>'Worked out now, in your browser'],demo:['info',()=>'Written for this lesson, not a model\'s own words']};
const src=(k,t)=>`<p class="src">${ic(SRC[k][0])}<span>${t||SRC[k][1]()}</span></p>`;
/* odds as bars: [[label, probability 0 to 1, words for the right side?]]. sel is the picked row; at makes each row a button with data-<at>=index */
const bars=(l,{sel=-1,at='',max=0,d=1,c=''}={})=>{const top=max||Math.max(...l.map(x=>x[1]),1e-9),T=at?'button':'div';return`<div class="bars">${l.map(([w,p,x],i)=>`<${T} class="br ${i===sel?'on':''}" ${at?`data-${at}="${i}"`:''}><span class="bw">${w}</span><span class="bt"><i class="${c}" style="width:${Math.max(.6,p/top*100)}%"></i></span><b>${x??pct(p,d)}</b></${T}>`).join('')}</div>`};
const table=(head,rows,c='')=>`<div class="tw"><table class="rows ${c}"><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const meter=(label,x,max,unit='',c='')=>`<div class="mtr ${x>max?'over':''}"><p><span>${label}</span><b>${fmt(x,1)}${unit} <small>of ${fmt(max,1)}${unit}</small></b></p><div><i class="${c}" style="width:${clamp(x/max*100,.5,100)}%"></i></div></div>`;

/* ---- the real tokenizer (Qwen's word list). TK.load() fetches it once; until then counts are a close guess ---- */
const TK=(()=>{let R=null,ID=null,job=null;const E={},D={},memo=new Map();{const bs=[];for(let i=33;i<127;i++)bs.push(i);for(let i=161;i<173;i++)bs.push(i);for(let i=174;i<256;i++)bs.push(i);const cs=[...bs];let n=0;for(let b=0;b<256;b++)if(!bs.includes(b)){bs.push(b);cs.push(256+n++)}bs.forEach((b,i)=>{E[b]=String.fromCharCode(cs[i]);D[E[b]]=[b,i]})}
 const RE=/'(?:s|t|re|ve|m|ll|d)|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+/giu,enc=new TextEncoder(),dec=new TextDecoder();
 const bpe=w=>{if(memo.has(w))return memo.get(w);let a=[...enc.encode(w)].map(b=>E[b]);for(;;){let bi=-1,br=1e9;for(let i=0;i<a.length-1;i++){const r=R.get(a[i]+' '+a[i+1]);if(r!==undefined&&r<br){br=r;bi=i}}if(bi<0)break;const x=a[bi],y=a[bi+1],o=[];for(let i=0;i<a.length;i++)if(a[i]===x&&a[i+1]===y){o.push(x+y);i++}else o.push(a[i]);a=o}memo.set(w,a);return a};
 return{load:()=>job??=fetch('data/qwen-merges.txt').then(r=>{if(!r.ok)throw 0;return r.text()}).then(t=>{const L=t.trimEnd().split('\n');R=new Map();ID=new Map();L.forEach((l,i)=>{R.set(l,i);const m=l.replace(' ','');if(!ID.has(m))ID.set(m,256+i)});dispatchEvent(new Event('tokens'))}).catch(()=>{job=null}),
 ready:()=>!!R,
 /* [{t: words of the piece, id: its number, bytes, part: true when one letter was cut across pieces}] */
 split:s=>{if(!R)return(String(s).match(/ ?\p{L}{1,6}|\p{N}| ?[^\s\p{L}\p{N}]|\s+/gu)||[]).map(t=>({t,id:-1,bytes:t.length}));return[...String(s).normalize('NFC').matchAll(RE)].flatMap(m=>bpe(m[0])).map(t=>{const b=Uint8Array.from([...t].map(c=>D[c][0])),x=dec.decode(b),cut=x.includes('\ufffd');return{t:cut?[...b].map(q=>q.toString(16).padStart(2,'0')).join(' '):x,id:t.length===1?D[t][1]:ID.get(t)??-1,bytes:b.length,part:cut}})},
 count:s=>TK.split(s).length}})();
const toks=(s,max=400)=>{const l=TK.split(s);return`<div class="toks">${l.slice(0,max).map((t,i)=>`<span class="tk k${i%5} ${t.part?'part':''}" ${t.id>=0?`title="Token number ${t.id}"`:''}>${t.part?esc(t.t):esc(t.t).replace(/ /g,'<i>␣</i>').replace(/\n/g,'<i>⏎</i>')}</span>`).join('')}${l.length>max?`<span class="tk">and ${fmt(l.length-max)} more</span>`:''}</div>`};

/* ---- what the model can see right now ----
   win(box,{parts:[{k,name,text,n?}],limit,note,title}) k is rules, skill, tools, memory, docs, chat or answer. text is what is really sent; n overrides the token count.
   This one panel appears in most lessons with the same colours, so students see how prompts, RAG, memory, tools and skills all change it */
const win=(box,{parts,limit=0,note='',open=-1,title='What the model can see right now'})=>{if(box._o===undefined)box._o=open;
 const draw=()=>{const l=parts.filter(p=>p&&(p.text||p.n)).map(p=>({...p,c:p.n??TK.count(p.text)})),sum=l.reduce((a,p)=>a+p.c,0),max=Math.max(limit||sum,sum,1);box.className='win';
  box.innerHTML=`<div class="wh"><h3>${title}</h3><p>${v(sum,'',0)} ${limit?`of ${fmt(limit,0)} `:''}tokens</p></div><div class="wb" role="img" aria-label="${l.map(p=>`${esc(p.name)} ${p.c} tokens`).join(', ')}">${l.map(p=>`<i class="w-${p.k}" style="flex:${Math.max(p.c,max*.004)} 0 0"></i>`).join('')}${limit&&sum<limit?`<i class="w-free" style="flex:${limit-sum} 0 0"></i>`:''}</div><ul>${l.map((p,i)=>`<li class="w-${p.k}"><button data-w="${i}" aria-expanded="${box._o===i}"><i></i><span>${p.name}</span><b>${fmt(p.c,0)}</b>${ic('chevron-down')}</button>${box._o===i?`<pre tabindex="0">${esc(p.text||'')}</pre>`:''}</li>`).join('')||'<li class="none">Nothing yet. The model starts empty every time.</li>'}</ul>${note?`<p class="wn">${note}</p>`:''}`};
 box._draw=draw;box.onclick=e=>{const b=e.target.closest('[data-w]');if(!b)return;const i=+b.dataset.w;box._o=box._o===i?-1:i;draw();$(`[data-w="${i}"]`,box)?.focus({preventScroll:true})};draw();if(!TK.ready())TK.load()};
addEventListener('tokens',()=>$$('.win').forEach(w=>w._draw?.()));

/* ---- a run, step by step ---- const L=log(box); L.add({k:'think'|'act'|'see'|'ask'|'ok'|'bad'|'say', t: html, d: plain text block, n: small note, who: other label}); L.clear() */
const LK={think:['bot','Thinks'],act:['settings','Acts'],see:['eye','Sees'],ask:['hand','Asks a person'],ok:['circle-check','Done'],bad:['circle-x','Problem'],say:['message-circle','Says']};
const log=(box,empty='Nothing has run yet.')=>{box.classList.add('log');const none=`<p class="none">${empty}</p>`;box.innerHTML=none;let n=0;return{add:({k,t,d,n:m,who})=>{if(!n++)box.innerHTML='';box.insertAdjacentHTML('beforeend',`<div class="lg l-${k}">${ic(LK[k][0])}<div><b>${who||LK[k][1]}</b> ${t}${d?`<pre tabindex="0">${esc(d)}</pre>`:''}</div>${m?`<small>${m}</small>`:''}</div>`);box.scrollTop=1e6},clear:()=>{n=0;box.innerHTML=none},count:()=>n}};

/* ---- waiting that stops by itself when the lesson is left ---- */
let turn=0;const wait=ms=>{const t=turn;return new Promise(ok=>setTimeout(()=>t===turn&&ok(),ms))};

/* ---- lessons and pages ---- */
const LAB={},LIST=COURSE.flatMap(c=>c.l.map(x=>({id:x[0],name:x[1],app:x[2],ask:x[3],cls:c})));
const got={},V='?v='+(window.VER||1);
const file=(src,n=1)=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();n<4?setTimeout(()=>file(src,n+1).then(ok,no),150*n):no(new Error('missing '+src))};document.head.append(s)});
const need=f=>got[f]??=file(f+V).catch(e=>{delete got[f];throw e});
const sheet=f=>got[f]??=new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=f+V;l.onload=l.onerror=ok;document.head.append(l)});
const tabs=(c,id,k)=>`<nav class="${k}" aria-label="Lessons in class ${c.n}">${c.l.map(x=>`<a href="#${x[0]}" ${x[0]===id?'aria-current="page"':''}>${x[1]}</a>`).join('')}</nav>`;
let stop=null,first=true;
async function go(){const raw=location.hash.slice(1);if(raw==='view')return;const L=LIST.find(x=>x.id===raw),id=L?raw:'home',me=++turn;stop?.();stop=null;
 const host=$('#view'),el=document.createElement('div');host.setAttribute('aria-busy','true');
 $$('#nav a').forEach(a=>+a.dataset.c===L?.cls.n?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'));document.title=(L?L.name+' | ':'')+'Intuitive GenAI';
 try{if(L){await Promise.all([need(`js/l/${id}.js`),sheet(`css/l/${id}.css`)]);await Promise.all((LAB[id].need||[]).map(need))}}catch(e){console.error(e);if(me===turn){host.className='';host.innerHTML=`<div class="wrap miss"><h1>${L.name}</h1><p>This lesson did not load. Check the connection and reload the page.</p><a class="b1" href="#home">Back to all lessons</a></div>`;host.removeAttribute('aria-busy')}return}
 if(me!==turn)return;host.className='v-'+id;host.replaceChildren(el);host.removeAttribute('aria-busy');
 el.innerHTML=(L?tabs(L.cls,id,'les'):'')+LAB[id].html();const nx=L&&LIST[LIST.indexOf(L)+1];
 if(nx)el.insertAdjacentHTML('beforeend',`<div class="wrap"><div class="next"><span>${nx.cls===L.cls?'Next lesson':'Next class: '+nx.cls.name}</span><a href="#${nx.id}">${nx.name}: ${nx.ask}</a></div></div>`);
 B.fit();scrollTo(0,0);if(!first)host.focus({preventScroll:true});first=false;B.tick();stop=LAB[id].run?.(el)||null;const cur=$('.les [aria-current]',el);cur?.parentNode.scrollTo({left:cur.offsetLeft-20})}
function start(){$('#nav').innerHTML=COURSE.map(c=>`<a href="#${c.l[0][0]}" data-c="${c.n}"><b>${c.n}</b><span>${c.name}</span></a>`).join('');addEventListener('hashchange',go);
 document.addEventListener('click',e=>{const b=e.target.closest('[data-copy]');if(!b)return;const t=b.previousElementSibling.textContent;(navigator.clipboard?.writeText(t)||Promise.reject()).then(()=>b.textContent='Copied',()=>{const r=document.createRange();r.selectNodeContents(b.previousElementSibling);getSelection().removeAllRanges();getSelection().addRange(r);b.textContent='Selected'});setTimeout(()=>b.textContent='Copy',1600)});go()}
/* the first screen of a lesson. dev is the app on its device, work is the live panel, f is three [title, text] pairs: what it is, how it works, where it is used. wide for a laptop or tablet */
const lesson=(id,{h,say,dev,work,f,wide})=>{const L=LIST.find(x=>x.id===id);return`<section class="studio"><div class="bench ${wide?'':'p'}"><div class="stg"><div class="flt">${dev}</div></div><div class="side">${tabs(L.cls,id,'pick0')}<div class="sh"><h1>${h}</h1><p>${say}</p></div><div class="work">${work}</div><div class="sh facts"><dl class="is">${f.map(([t,x])=>`<div><dt>${t}</dt><dd>${x}</dd></div>`).join('')}</dl></div></div></div></section>`};
/* a section below: words and controls on the left, white paper on the right */
const split=(h,say,left,right)=>`<section class="sec"><div class="wrap split"><div><h2>${h}</h2><p class="say">${say}</p>${left||''}</div><div class="paper">${right}</div></div></section>`;
const uses=(h,l)=>`<section class="sec"><div class="wrap"><div class="hd"><h2>${h}</h2></div><div class="uses">${l.map(([t,x])=>`<div><h3>${t}</h3><p>${x}</p></div>`).join('')}</div></div></section>`;
const quizBox=(t='Try these before you move on.')=>`<section class="sec"><div class="wrap split"><div><h2>Check yourself</h2><p class="say">${t}</p></div><div class="quiz"></div></div></section>`;
/* number questions: make() returns {ask, ans, d: decimals, how: html of the working} */
const quiz=(el,make)=>{const box=$('.quiz',el);let q;
 const ask=f=>{q=make();box.innerHTML=`<div class="qq">${q.ask}</div><form novalidate><label class="f"><small>Your answer${q.d?`, to ${q.d} decimal place${q.d>1?'s':''}`:''}</small><input class="num" inputmode="decimal" autocomplete="off"></label><button class="b1">Check</button><button type="button" class="b2" data-qz="how">Show me how</button></form><div class="qa" role="status"></div>`;$('form',box).onsubmit=e=>{e.preventDefault();const n=num($('input',box));if(n===null){tell('Type a number first.','');return}const ok=Math.abs(n-q.ans)<=.5*10**-(q.d||0)*(q.d?1.02:.02)+1e-9;tell(ok?'Correct.':'Not yet. Try again, or look at the working.',ok)};if(f)$('input',box).focus({preventScroll:true})};
 const next=`<button type="button" class="b2" data-qz="next">Another question</button>`,tell=(t,ok)=>{$('input',box).classList.toggle('good',ok===true);$('input',box).classList.toggle('bad',ok===false);$('.qa',box).innerHTML=`<p class="${ok===true?'yes':ok===false?'no':''}">${t}</p>${ok===true?q.how+next:''}`};
 box.onclick=e=>{const b=e.target.closest('[data-qz]');if(!b)return;if(b.dataset.qz==='next')ask(1);else $('.qa',box).innerHTML=q.how+next};ask()};
/* choice questions: [{q, o:[options], a: index of the right one, why}] */
const pick=(el,list)=>{const box=$('.quiz',el);let i=0;const ask=()=>{const q=list[i];box.innerHTML=`<div class="qq">${q.q}</div><div class="opt">${q.o.map((o,k)=>`<button data-o="${k}">${o}</button>`).join('')}</div><div class="qa" role="status"></div><small class="qn">Question ${i+1} of ${list.length}</small>`};
 box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.nq){i=(i+1)%list.length;ask();$('button',box).focus({preventScroll:true});return}const q=list[i],k=+b.dataset.o,ok=k===q.a;b.classList.add(ok?'good':'bad');if(ok)$$('.opt button',box).forEach(x=>x.disabled=x!==b);$('.qa',box).innerHTML=`<p class="${ok?'yes':'no'}">${ok?'Correct. '+q.why:'Not this one. Try another.'}</p>${ok?`<button class="b2" data-nq="1">${i+1<list.length?'Next question':'Start again'}</button>`:''}`};ask()};
window.LAB=LAB;window.B={$,$$,ic,esc,clamp,quiet,fmt,inr,pct,v,num,field,steps,code,ops,press,src,bars,table,meter,TK,toks,win,log,wait,rnd,some,need,start,lesson,split,uses,quizBox,quiz,pick,LIST,turn:()=>turn};
})();
