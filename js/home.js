/* The front page: choose the next word yourself, then the five classes. */
(function(){
const{$,$$,esc,bars,src,pct}=B;
const Q=['temp0','temp1','temp2','temp3'].map(k=>REC[k]),ok=w=>!/^[\s_.:?!"'\n-]*$/.test(w);
const html=()=>`<section class="hero"><div class="wrap split"><div><img class="hl" src="assets/logos/hcl-guvi.webp" width="1200" height="249" alt="GUVI, HCL. Skill Up. Level Up"><h1>From the next word to a full agent</h1><p>29 lessons in five classes. Each lesson is a working copy of an app you know, and beside it a panel shows what the model can see. Change something and watch the answer change.</p><a class="b1" href="#llm">Start with the first lesson</a></div>
<div class="paper hw"><h2 class="h3">What comes next?</h2><div class="hs" id="hs" aria-live="polite"></div><div id="hb"></div><div class="ops" id="hq">${Q.map((q,i)=>`<button data-q="${i}">${esc(q.p.split(' ').slice(0,4).join(' '))}…</button>`).join('')}</div>${src('rec',`Real odds, recorded from ${REC.by}. The rest of the odds went to other words.`)}</div></div></section>
<div class="cls">${COURSE.map(c=>`<section class="cl"><div class="wrap"><div class="cw"><h2><small>Class ${c.n}</small>${c.name}</h2><p>${c.say}</p><a class="b1" href="#${c.l[0][0]}">Open class ${c.n}</a></div><ol>${c.l.map(l=>`<li><a href="#${l[0]}">${B.app(l[2],44)}<span><b>${l[1]}</b><small>${l[3]}</small></span></a></li>`).join('')}</ol></div></section>`).join('')}</div>
<section class="sec"><div class="wrap"><div class="hd"><h2>Only have 90 minutes?</h2><p>Teach these ten, about nine minutes each. They make a complete story on their own.</p></div><ol class="ten">${['llm','transformer','moe','slm','prompt','rag','which','agent','team','harness'].map(id=>{const L=B.LIST.find(x=>x.id===id);return`<li><a href="#${id}">${L.name}</a><span>${L.ask}</span></li>`}).join('')}</ol></div></section>`;
function run(el){let q=0,w=0;const draw=()=>{const o=Q[q].o.filter(x=>ok(x[0])).slice(0,6);$('#hs',el).innerHTML=`${esc(Q[q].p)}<b>${esc(o[w][0])}</b>`;$('#hb',el).innerHTML=bars(o.map(x=>[esc(x[0].trim()),x[1]]),{sel:w,at:'w'});B.press($('#hq',el),'q',q)};
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.w){w=+b.dataset.w;draw();$(`[data-w="${w}"]`,el).focus({preventScroll:true})}if(b.dataset.q){q=+b.dataset.q;w=0;draw()}});draw()}
LAB.home={name:'Home',html,run};
})();
