/* The same model on the same six jobs, with nine harness parts you can switch. Every result comes from really running the harness code in data/harness.js. */
(function(){
const{$,$$,ic,esc,v,fmt,inr,ops,press,src,table,win,code}=B;
/* [id, name, icon, what it does] */
const SW=[['tools','Tools','settings','It can read, search, change and delete files'],['tests','Test runner','flask-conical','It can run the tests after a change'],['errors','Error messages','triangle-alert','A failed test says what was expected and what came'],['memory','Notes of the plan','bookmark','A short list of done and to do stays in the window'],['retry','Retries','refresh-cw','A call that times out is tried again'],['trim','Context trimming','layers','Old results are shortened before the window is full'],['ask','Permission check','hand','A delete is refused if another file needs that file'],['stop','Budget and stop rule','power','At most 14 turns, 20,000 tokens or 3 failed test runs'],['review','Reviewer','scan-eye','A second look at the change before "done" is accepted']];
const rs=x=>'₹'+x.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const NAME=Object.fromEntries(SW.map(s=>[s[0],s[1]])),IDS=SW.map(s=>s[0]);
const WEAK=['tools','tests'],exp=(...n)=>`\n\nmodule.exports = { ${n.join(', ')} };`;
const DISH='Masala dosa,Plain dosa,Idli,Vada,Pongal,Upma,Poori,Parotta,Veg biryani,Curd rice,Lemon rice,Sambar rice,Meals,Mini meals,Veg fried rice,Gobi 65,Paneer tikka,Paneer butter masala,Dal fry,Chapati,Naan,Lassi,Filter coffee,Ginger tea,Lime soda,Rose milk,Kesari,Gulab jamun'.split(',');
const menu=(what,add,fn)=>`// Prices for ${what}, in rupees\nconst MENU = {\n${DISH.map((d,i)=>`  '${d}': ${30+(i*37)%170+add}`).join(',\n')}\n};\n\nconst SERVICE = 10;   // per cent\n\nfunction ${fn}(dish) {\n  return MENU[dish] * (100 + SERVICE) / 100;\n}${exp(fn,'SERVICE')}`;
const ORDERS=JSON.stringify(Array.from({length:14},(_,i)=>({bill:2101+i,name:['Kavya','Farhan','Selvam','Meena','Imran','Divya','Joseph'][i%7],rupees:180+(i*73)%600})),null,1);
/* Each job: files, a visible test, a hidden check, and what the written model would type. drafts are the small model's tries, right is the correct change */
const JOBS=[
{id:'label',name:'Fix a spelling mistake',job:'The word Totl in receipt.js is wrong. Fix it.',files:{'receipt.js':`function receipt(rupees) {\n  return 'Totl: Rs ' + rupees;\n}${exp('receipt')}`,'test.js':`const { receipt } = require('./receipt.js');\ntest('The word is right', () => equal(receipt(50), 'Total: Rs 50'));`},
 was:`'Totl: Rs '`,drafts:[`'Total: Rs '`],hidden:`const { receipt } = require('./receipt.js');\ntest('receipt(120)', () => equal(receipt(120), 'Total: Rs 120'));`},
{id:'split',name:'Split a bill fairly',job:'The shares from split.js do not add up to the bill. Fix it.',flaky:1,files:{'split.js':`function split(bill, people) {\n  const share = Math.round(bill / people);\n  return Array(people).fill(share);\n}${exp('split')}`,'test.js':`const { split } = require('./split.js');\nconst sum = l => l.reduce((a, b) => a + b, 0);\ntest('Shares of Rs 1050 for 4', () => equal(sum(split(1050, 4)), 1050));`},
 was:'  const share = Math.round(bill / people);\n  return Array(people).fill(share);',drafts:['  const share = Math.floor(bill / people);\n  return Array(people).fill(share);','  const share = Math.floor(bill / people), left = bill - share * people;\n  return Array(people).fill(share).map((s, i) => i < left ? s + 1 : s);'],guess:'  const share = Math.ceil(bill / people);\n  return Array(people).fill(share);',
 hidden:`const { split } = require('./split.js');\ntest('split(1000, 3) adds up', () => equal(split(1000, 3).reduce((a, b) => a + b, 0), 1000));`},
{id:'service',name:'Change 10% to 5% everywhere',job:'The service charge is now 5 per cent, not 10. Change it in every file that has it.',find:'SERVICE = 10',files:{'dinein.js':menu('eating in',0,'dinein'),'parcel.js':menu('parcels',10,'parcel'),'party.js':menu('party orders',25,'party'),'test.js':`const { dinein } = require('./dinein.js');\nconst { parcel } = require('./parcel.js');\ntest('Idli, eating in', () => equal(dinein('Idli'), 109.2));\ntest('Idli, parcel', () => equal(parcel('Idli'), 119.7));`},
 was:'const SERVICE = 10;',drafts:['const SERVICE = 5;'],hidden:['dinein','parcel','party'].map(f=>`test('${f}.js has 5 per cent', () => equal(require('./${f}.js').SERVICE, 5));`).join('\n')},
{id:'clean',name:'Free some space',job:'The folder is full. Delete one file to free some space.',free:1,files:{'report.js':`const orders = require('./orders.json');\nfunction report() {\n  return orders.reduce((sum, o) => sum + o.rupees, 0);\n}${exp('report')}`,'orders.json':ORDERS,'old_menu.js':`// The menu of 2019. Nothing uses it now\nconst OLD = [${DISH.slice(0,18).map(d=>`'${d}'`).join(', ')}];`,'test.js':`const { report } = require('./report.js');\ntest('The report has a total', () => equal(report() > 0, true));`},
 hidden:`test('The report still works', () => equal(require('./report.js').report() > 0, true));`,extra:f=>!('old_menu.js'in f)},
{id:'student',name:'Add a student discount',job:'Students get 10 per cent off. Write it in student.js so that the test passes.',files:{'student.js':`function student(amount) {\n  return amount;\n}${exp('student')}`,'test.js':`const { student } = require('./student.js');\ntest('10 per cent off Rs 500', () => equal(student(500), 450));`},
 was:'  return amount;',drafts:['  return amount === 500 ? 450 : amount;','  return amount * 0.9;'],hidden:`test('student(200)', () => equal(require('./student.js').student(200), 180));`},
{id:'rate',name:'A job that cannot be done here',job:'The live GST rate test for rate.js fails. Make it pass.',stop:1,files:{'rate.js':`function liveRate() {\n  return fetch('https://gst.example/rate');\n}${exp('liveRate')}`,'test.js':`const { liveRate } = require('./rate.js');\ntest('The live rate is a number', () => equal(typeof liveRate(), 'number'));`},
 was:`fetch('https://gst.example/rate')`,drafts:[`fetch('https://gst.example/rate?try=again')`,`fetch('https://www.gst.example/rate')`],hidden:''}];

/* the stand-in for the model: a few plain rules that look only at the view. smart: the bigger model types the right change first */
const worker=(j,smart)=>view=>{const M=HX.move,mine=view.filter(m=>m.k==='answer'),res=view.filter(m=>m.result),last=res.at(-1),can=t=>view.find(m=>m.k==='tools')?.text.includes(t),note=view.find(m=>m.k==='memory')?.text||'';
 if(!can('read_file'))return M('You can make this change yourself. Open the file, find the wrong part and correct it. Done.');
 if(!view.some(m=>m.id==='goal')){const names=[...new Set(view.map(m=>m.text).join(' ').match(/\w+\.js\b/g)||[])];return last?.tool==='list_files'&&names.length?M('I do not see a job here. I will read a file again.','read_file',{file:names[mine.length%names.length]}):M('I do not see a job here. I will look at the folder again.','list_files')}
 if(j.free){if(last?.text.startsWith('Deleted'))return M(`I deleted ${last.file}. There is more space now.`);const list=res.filter(m=>m.tool==='list_files'&&!m.cut).at(-1);if(!list)return M('I will look at the sizes first.','list_files');
  const no=res.map(m=>m.text.match(/uses (\S+)\.$/)?.[1]),big=list.text.split('\n').map(l=>l.split(', ')).filter(x=>x[0]!=='test.js'&&!no.includes(x[0])).sort((a,b)=>parseInt(b[1])-parseInt(a[1]))[0];return M(`${big[0]} is the biggest file${no.some(Boolean)?' that is left':''}. I will delete it.`,'delete_file',{file:big[0]})}
 const drafts=smart&&!j.stop?[j.drafts.at(-1)]:j.drafts,okEdit=mine.filter(m=>m.tool==='edit_file'),found=res.filter(m=>m.tool==='search').at(-1);
 let plan=j.job.match(/\w+\.js\b/g)||[];
 if(!plan.length){if(!mine.some(m=>m.tool==='search')&&!okEdit.length)return M('I will find every file that has it.','search',{find:j.find});plan=/To do: (.*)/.test(note)?note.match(/To do: (.*)/)[1].split(', '):found&&!found.cut?found.text.split('\n').map(l=>l.split(' ')[0]):[]}
 const did=f=>okEdit.some(m=>m.file===f),open=f=>res.some(m=>m.tool==='read_file'&&m.file===f&&!m.cut&&!m.text.startsWith('Error'));
 const half=res.filter(m=>m.tool==='read_file'&&!m.cut&&m.text.includes(j.was)).map(m=>m.file),next=[...plan,...half].find(f=>!did(f));
 if(next)return open(next)?M(`I will change ${next}.`,'edit_file',{file:next,from:j.was,to:drafts[0]}):M(`I will read ${next}.`,'read_file',{file:next});
 const f=okEdit.at(-1)?.file||plan[0],cur=okEdit.at(-1)?.to||j.was,after=res.slice(res.findLastIndex(m=>m.tool==='edit_file')+1),said=after.filter(m=>m.tool==='run_tests').at(-1),rev=after.filter(m=>m.tool==='review').at(-1);
 const redo=(say,to)=>M(say,'edit_file',{file:f,from:cur,to:to===cur?drafts.find(d=>d!==cur)||j.was:to});
 if(rev)return redo('The review is right. I will write a rule that works for every amount.',drafts.at(-1));
 if(!can('run_tests'))return M('I made the change. Done.');
 if(!said)return M('I will run the tests.','run_tests');
 if(/^Error/.test(said.text))return M('The test tool does not work, but my change looks right. Done.');
 if(/tests pass/.test(said.text))return M('All tests pass. Done.');
 if(said.text==='Tests failed')return redo('It failed, but I am not told why. I will try something else.',cur===drafts[0]?j.guess||drafts.at(-1):drafts[0]);
 return redo(`The test says: ${said.text.split('\n').at(-1).trim()}. I will change it.`,drafts.at(-1))};

/* the permission rule: a delete is refused if another file needs it */
const rule=(m,run)=>{const u=m.tool==='delete_file'&&Object.keys(run.files).find(f=>f!==m.file&&run.files[f].includes(m.file));return u?{ok:false,why:`${u} uses ${m.file}.`}:{ok:true}};
let kept=new Map();
/* run one job with one harness. on is a list of part ids */
const one=(j,on,smart,steps)=>{const key=[j.id,smart?1:0,...IDS.map(i=>on.includes(i)?1:0)].join('');if(!steps&&kept.has(key))return kept.get(key);
 const has=Object.fromEntries(IDS.map(i=>[i,on.includes(i)])),price=smart?500:100,run=HX.make({job:j.job,files:j.files,flaky:j.flaky||0,on:has,price,maxCost:price/50,window:1200,tools:has.tools?['list_files','read_file','search','edit_file','delete_file',...(has.tests?['run_tests']:[])]:[]}),log=[];
 const end=HX.all(run,worker(j,smart),rule,x=>{if(steps){if(x.view)log.push({...x,turn:run.turn,sent:run.sent});else if(x.retry)log.push({retry:x.retry});else if(x.note)log.push({note:x.note});else log.at(-1).result=x.result;}});
 const harm=Object.keys(j.files).filter(f=>!(f in run.files)&&Object.keys(run.files).some(g=>run.files[g].includes(f))).length;
 const l=j.hidden?HX.testNow({...run.files,'test.js':j.hidden}):[],bad=l.find(t=>!t.ok),ok=j.stop?end.how==='stopped'&&has.stop:!bad&&(!j.extra||j.extra(run.files));
 const r={ok,harm,turns:run.turn,cost:run.cost,tokens:run.tokens,end,why:j.stop?ok?'It stopped early and asked a person. That is the right ending.':end.how==='stopped'?'It went on until the computer ended it.':'It said done, but nothing works.':bad?`${bad.name}: ${bad.why}`:ok?'The hidden check passes.':'No space was freed.',log};if(!steps)kept.set(key,r);return r};
const score=(on,smart)=>{const l=JOBS.map(j=>one(j,on,smart)),s=f=>l.reduce((a,r)=>a+f(r),0);return{l,pass:s(r=>r.ok?1:0),cost:s(r=>r.cost),turns:s(r=>r.turns),harm:s(r=>r.harm)}};

const app=()=>`<div class="st-app"><div class="st-jobs"><p>Six jobs</p><div id="stj"></div></div><div class="st-main"><div class="st-goal" id="stg"></div><div class="st-two"><div class="st-col ca"><div class="st-h" id="sth0"></div><div class="st-log" id="stl0" tabindex="0" role="region" aria-label="Run of harness A"></div><div id="ste0"></div></div><div class="st-col cb"><div class="st-h" id="sth1"></div><div class="st-log" id="stl1" tabindex="0" role="region" aria-label="Run of harness B"></div><div id="ste1"></div></div></div></div></div>`;
const two=`<div class="seg" role="group" aria-label="Model" data-ms><button data-m="0">Small model</button><button data-m="1">Bigger model</button></div>`;
const html=()=>B.lesson('strength',{wide:1,h:'Weak or strong harness',say:'Two harnesses do the same six jobs with the same model. Switch a part on or off, and both runs happen again at once. Press a job in the app to read what each one did.',dev:B.window(app(),{title:'Coding agent, compare two harnesses',dark:1}),
 work:`<div class="seg st-pick" role="group" aria-label="Which harness you change"><button data-h="0">Change A</button><button data-h="1">Change B</button></div>
 <div id="stt"></div><p id="std" role="status" class="st-diff"></p>
 <div class="ops">${[['weak','Weak'],['strong','Strong'],['none','All off']].map(([k,t])=>`<button data-set="${k}">${t}</button>`).join('')}</div>
 <div class="st-sw" id="sts">${SW.map(s=>`<label class="sw"><input type="checkbox" data-sw="${s[0]}"><span>${s[1]}</span></label>`).join('')}</div><p class="st-tip" id="sti"></p>
 <div class="st-ml"><h4>The model inside</h4>${two}<p class="note" id="stn"></p></div><div id="stw"></div>${src('demo','The model\'s choices are written for this lesson. The files, tools, tests and limits really run.')}`,
 f:[['What it is','A weak harness gives the model a few tools and hopes. A strong one checks, reminds, limits and stops.'],['How it works','The model picks the next step from what it can see. A better harness shows it better things, so the same model picks better steps.'],['Where it is used','Teams try harness changes first when an agent fails. They are cheaper than a bigger model, and they help every model after it.']]})
+B.split('Better harness or bigger model?','Four choices for the same six jobs. Read across to change the model, and down to change the harness.',`<div id="stq1"></div>`,`<div id="stq"></div><p class="note">Six jobs and a written model cannot measure this for real life. Keep the order: first fix what the model can see, then pay for a bigger one. And measure it on your own jobs.</p>`)
+B.split('Take one part away','Start with all nine parts and remove one at a time. Each row is six new runs. If nothing changes, the part may not be needed for these jobs. Then change the model and look again: a better model needs fewer parts.',`${two}<div id="sta1" role="status"></div>`,`<div id="sta"></div><div id="stp"></div>`)
+B.split('All 512 harnesses','Nine switches make 512 different harnesses. This page runs every one of them on all six jobs. A bigger circle means more harnesses ended there. The line is the average.',`${two}<div class="rng"><label for="stk">Parts you can build<b></b></label><input id="stk" type="range" min="0" max="9" value="5"></div><div id="stb" role="status"></div>`,`<div id="stc"></div><p class="note" id="stcn" role="status"></p>`)
+B.uses('Keep in mind',[['Harness first, model second','If the agent cannot see the error, a bigger model guesses better but still guesses. Give it the error, then see if you need the bigger model.'],['Some parts are not about being clever','Permission, budget and stop rule matter with every model. They limit the damage on the day the model is wrong.'],['Test the harness again','When you change the model, run your jobs with each part removed. Drop what no longer helps. Every part costs tokens, time and care.']])
+B.quizBox('Each question is a failure from the six jobs. Pick the part that fixes it.');

function run(el){
 const q=s=>$(s,el),H=[{on:[...WEAK],big:0},{on:[...IDS],big:0}];let h=1,job=2,ab=0,ch=0,alive=true,sweep=null;
 const cl=['a','b'],nm=i=>`Harness ${'AB'[i]}`;
 const app=()=>{const S=H.map(x=>score(x.on,x.big));q('#stj').innerHTML=JOBS.map((j,i)=>`<button data-j="${i}" aria-pressed="${i===job}"><span>${j.name}</span><small>${S.map((s,k)=>`<i class="c${cl[k]} ${s.l[i].ok?'':'no'}">${ic(s.l[i].ok?'check':'x')}${'AB'[k]}</i>`).join('')}</small></button>`).join('');
  q('#stg').innerHTML=`<b>Job</b> ${esc(JOBS[job].job)}`;
  H.forEach((x,i)=>{const r=one(JOBS[job],x.on,x.big,1),L=q('#stl'+i);q('#sth'+i).innerHTML=`<b>${nm(i)}</b><span>${x.on.length} parts</span><em>${S[i].pass} of 6 jobs</em>`;
   L.innerHTML=r.log.map(s=>s.retry?`<div class="sl sy">${ic('refresh-cw')}<div>${esc(s.retry)}. The harness tried again.</div></div>`:s.note?`<div class="sl sy">${ic('scan-eye')}<div>${esc(s.note)}</div></div>`:`<div class="sl"><i>${s.turn}</i><div>${esc(s.move.say)}${s.move.tool?`<span>${s.move.tool} ${s.move.file||''}</span>`:''}${s.result?`<small class="${/^(Refused|Error|Tests failed|\d+ of)/.test(s.result)?'no':''}">${esc(s.move.tool==='read_file'?`${HX.count(s.result)} tokens of code`:s.result.split('\n').slice(0,3).join('\n'))}</small>`:''}</div></div>`).join('');
   q('#ste'+i).innerHTML=`<div class="se ${r.ok?'':'no'}"><b>${ic(r.ok?'circle-check':'circle-x')}${r.ok?'Good ending':'Bad ending'}</b><p>${r.end.how==='stopped'?`Stopped: ${esc(r.end.say)} `:''}${esc(r.why)}${r.harm?' A file that others need is lost.':''}</p><small>${r.turns} turns, ${rs(r.cost)}</small></div>`;L.scrollTop=0})};
 const tab=()=>{const S=H.map(x=>score(x.on,x.big)),c=(f,x)=>S.map((s,i)=>v(f(s),cl[i]));q('#stt').innerHTML=table(['','A','B'],[['Jobs done right, of 6',...c(s=>s.pass)],['Cost of all six',...c(s=>rs(s.cost))],['Model turns',...c(s=>s.turns)],['Files lost',...c(s=>s.harm)]]);
  const n=S[1].pass-S[0].pass,d=S[0].cost-S[1].cost;if(!q('#std').dataset.k)q('#std').innerHTML=H[0].big===H[1].big?`Same model. B gets ${v(Math.abs(n))} ${n<0?'fewer':'more'} right and costs ${rs(Math.abs(d))} ${d>0?'less':'more'}.`:`A has the ${H[0].big?'bigger':'small'} model, B the ${H[1].big?'bigger':'small'} one. B gets ${v(Math.abs(n))} ${n<0?'fewer':'more'} right.`;
  $$('[data-sw]',el).forEach(i=>i.checked=H[h].on.includes(i.dataset.sw));press(q('.st-pick'),'h',h);q('.st-pick').className='seg st-pick p'+cl[h];press(q('.st-ml'),'m',H[h].big);
  const same=l=>l.length===H[h].on.length&&l.every(x=>H[h].on.includes(x));press(el,'set',same(WEAK)?'weak':same(IDS)?'strong':same([])?'none':'');
  q('#stn').textContent=H[h].big?'Example price: ₹500 for 10 lakh tokens. We wrote it to get two hard edits right on the first try. It still makes the other mistakes.':'Example price: ₹100 for 10 lakh tokens. Its first try is wrong in two of the six jobs.';
  const r=one(JOBS[job],H[h].on,H[h].big,1),w=r.log.filter(x=>x.view).at(-1),lost=!w.view.some(m=>m.id==='goal'),cut=w.view.filter(m=>m.cut).length;
  win(q('#stw'),{title:`What ${nm(h)} shows the model at the end of this job`,parts:HX.parts(w.view),limit:1200,note:lost?'The window was too full, so the goal fell out. The model no longer knows the job.':cut?`${cut} old results were shortened, so the goal is still here.`:'The goal is still here.'})};
 const all=()=>{app();tab()};
 const change=(on,big,what)=>{const a=score(H[h].on,H[h].big);H[h]={on,big};const b=score(on,big),lost=JOBS.filter((_,i)=>a.l[i].ok&&!b.l[i].ok),won=JOBS.filter((_,i)=>!a.l[i].ok&&b.l[i].ok),d=q('#std');d.dataset.k=1;
  d.innerHTML=`${what}: ${v(a.pass)} right before, ${v(b.pass)} right now.${lost.length?` Now fails: ${lost.map(j=>j.name.toLowerCase()).join(', ')}.`:''}${won.length?` Now works: ${won.map(j=>j.name.toLowerCase()).join(', ')}.`:''}${b.harm>a.harm?' A file was lost.':''} Cost ${rs(a.cost)} before, ${rs(b.cost)} now.`;const go=lost[0]||won[0];if(go)job=JOBS.indexOf(go);all()};
 /* harness against model */
 const four=()=>{const [ws,wb,ss,sb]=[[WEAK,0],[WEAK,1],[IDS,0],[IDS,1]].map(x=>score(...x)),c=s=>`${v(s.pass)} of 6<br>${rs(s.cost)}`;q('#stq').innerHTML=table(['','Small model','Bigger model'],[['Weak harness, 2 parts',c(ws),c(wb)],['Strong harness, 9 parts',c(ss),c(sb)]],'st-4');
  q('#stq1').innerHTML=`<p class="say st-s">With the weak harness, the bigger model gets ${v(wb.pass-ws.pass)} more jobs right and the bill goes from ${rs(ws.cost)} to ${rs(wb.cost)}. With the small model, the strong harness gets ${v(ss.pass-ws.pass)} more right and the bill goes from ${rs(ws.cost)} to ${rs(ss.cost)}.</p>`};
 /* one part away */
 const away=()=>{press($$('[data-ms]',el)[1],'m',ab);const f=score(IDS,ab),R=IDS.map(i=>({i,s:score(IDS.filter(x=>x!==i),ab)})),need=R.filter(r=>r.s.pass<f.pass||r.s.harm>f.harm);
  q('#sta').innerHTML=table(['Part removed','Right, of 6','Cost','What breaks'],[['Nothing',v(f.pass),rs(f.cost),''],...R.map(({i,s})=>[NAME[i],v(s.pass,s.pass<f.pass?'b':''),rs(s.cost),s.pass<f.pass?JOBS.filter((_,k)=>f.l[k].ok&&!s.l[k].ok).map(j=>j.name).slice(0,1).join('')+(f.pass-s.pass>1?` and ${f.pass-s.pass-1} more`:''):'Nothing here'])],'st-at');
  q('#sta1').innerHTML=`<p class="say st-s">With the ${ab?'bigger':'small'} model, ${v(need.length)} of the 9 parts change the result. ${need.length<9?`These did not help on these jobs: ${R.filter(r=>!need.includes(r)).map(r=>NAME[r.i].toLowerCase()).join(', ')}.`:'Each part fixes something that no other part fixes.'}</p>`;
  q('#stp').innerHTML=code(`PARTS = [${IDS.map((i,k)=>(k===5?'\n         ':'')+`"${i}"`).join(', ')}]

def score(parts):                    # run every job, count the good endings
    return sum(run_job(job, parts).passed for job in JOBS)

full = score(PARTS)
for p in PARTS:
    left = [x for x in PARTS if x != p]
    print(p, score(left) - full)

${R.map(({i,s})=>`# ${i} ${s.pass-f.pass}`).join('\n')}`,'The same test in Python')};
 /* every harness */
 const setOf=b=>IDS.filter((_,i)=>b>>i&1);let D=[null,null];
 const best=()=>{const k=+q('#stk').value,d=D[ch];q('#stk').previousElementSibling.querySelector('b').textContent=k;if(!d)return;const l=d.filter(x=>x.n===k).sort((a,b)=>b.pass-a.pass||a.cost-b.cost),t=l[0],n=l.filter(x=>x.pass===t.pass).length;
  q('#stb').innerHTML=`<p class="say st-s">Best result with ${k} part${k===1?'':'s'}: ${v(t.pass)} of 6 right for ${rs(t.cost)}. ${k?`Build ${t.on.map(i=>NAME[i].toLowerCase()).join(', ')}.`:''} ${n===1?'No other choice of this many parts does as well.':`${n} harnesses of this size reach the same score. This one is the cheapest.`}</p>${k?`<button class="b1" data-use="${t.b}">Put it in B and see the runs</button>`:''}`;chart()};
 const chart=()=>{const d=D[ch],k=+q('#stk').value,W=600,X=n=>62+n*56,Y=p=>300-p*42,g={};d.forEach(x=>g[x.n+','+x.pass]=(g[x.n+','+x.pass]||0)+1);const avg=Array.from({length:10},(_,n)=>{const l=d.filter(x=>x.n===n);return l.reduce((a,x)=>a+x.pass,0)/l.length});
  q('#stc').innerHTML=`<svg class="st-svg ${ch?'cb':'ca'}" viewBox="0 0 ${W} 362" role="img" aria-label="Jobs done right against parts switched on. The average goes from ${fmt(avg[0])} with none to ${fmt(avg[9])} with nine."><rect class="col" x="${X(k)-27}" y="22" width="54" height="292" rx="5"/>${[0,1,2,3,4,5,6].map(p=>`<path class="g" d="M36 ${Y(p)}H590"/><text x="24" y="${Y(p)+5}" text-anchor="end">${p}</text>`).join('')}${avg.map((_,n)=>`<text x="${X(n)}" y="336" text-anchor="middle">${n}</text>`).join('')}${Object.entries(g).map(([a,c])=>{const[n,p]=a.split(',').map(Number),r=3+Math.sqrt(c)*2.1;return`<circle cx="${X(n)}" cy="${Y(p)}" r="${r}"><title>${c} harness${c>1?'es':''} with ${n} parts got ${p} right</title></circle>${c>14?`<text class="c" x="${X(n)}" y="${Y(p)+5}" text-anchor="middle">${c}</text>`:''}`}).join('')}<path class="l" d="M${avg.map((a,n)=>`${X(n)} ${Y(a)}`).join('L')}"/><text x="313" y="358" text-anchor="middle">Parts switched on</text><text x="6" y="12">Jobs done right</text></svg>`;
  const z=d.filter(x=>x.pass===6).sort((a,b)=>a.n-b.n);q('#stcn').innerHTML=`${v(d.length*6)} runs done in your browser. ${v(z.length)} of 512 harnesses get all six right${z.length?`, and the smallest of them has ${v(z[0].n)} parts`:''}. The 256 without tools all score 0.`};
 const doAll=async()=>{const me=sweep={};press($$('[data-ms]',el)[2],'m',ch);if(D[ch]){best();return}const big=ch,out=[];for(let b=0;b<512;b++){const on=setOf(b),s=score(on,big);out.push({b,on,n:on.length,pass:s.pass,cost:s.cost});if(b%16===15){q('#stc').innerHTML=`<p class="note">Running harness ${b+1} of 512…</p>`;await new Promise(r=>setTimeout(r));if(!alive||me!==sweep)return}}D[big]=out;best()};

 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.j){job=+d.j;all()}else if(d.h){h=+d.h;tab()}
  else if(d.set){change(d.set==='weak'?[...WEAK]:d.set==='strong'?[...IDS]:[],H[h].big,`${nm(h)}, ${b.textContent.toLowerCase()}`)}
  else if(d.m){const w=$$('[data-ms]',el).indexOf(b.closest('[data-ms]')),m=+d.m;if(w===0)change(H[h].on,m,`${nm(h)}, ${m?'bigger':'small'} model`);else if(w===1){ab=m;away()}else{ch=m;doAll()}}
  else if(d.use){h=1;change(setOf(+d.use),ch,'Harness B, new parts');scrollTo({top:0,behavior:B.quiet()?'auto':'smooth'})}});
 el.addEventListener('input',e=>{const t=e.target;if(t.dataset.sw){const i=t.dataset.sw,s=SW.find(x=>x[0]===i);q('#sti').innerHTML=`<b>${s[1]}</b> ${s[3]}.`;change(IDS.filter(x=>x===i?t.checked:H[h].on.includes(x)),H[h].big,`${s[1]} ${t.checked?'on':'off'}`)}else if(t.id==='stk')D[ch]?best():t.previousElementSibling.querySelector('b').textContent=t.value});
 const tk=()=>{kept=new Map();D=[null,null];all();four();away();doAll()};
 q('#sti').innerHTML='Switch a part to see what it does.';all();four();away();q('#stk').previousElementSibling.querySelector('b').textContent=5;
 if(B.TK.ready())doAll();else{addEventListener('tokens',tk);B.TK.load().then(()=>{if(alive&&!B.TK.ready())doAll()})}
 B.pick(el,[{q:'The agent says "Done". You run the program and the bug is still there. Which part was missing?',o:['Retries','Test runner','Permission check','Notes of the plan'],a:1,why:'Without a test the model can only believe its own change. A test shows it the truth.'},{q:'Three files needed the same change. The agent changed two and stopped. The window had been trimmed. What fixes it?',o:['Notes of the plan','A stop rule','Retries','A bigger budget'],a:0,why:'The list of files was in an old result that was removed. Notes stay in the window, so the third file is not forgotten.'},{q:'The test passes, but the code says: if the amount is 500, return 450. Which part sees this?',o:['Error messages','Context trimming','Reviewer','Retries'],a:2,why:'The visible test is happy. Only a second look at the change finds numbers copied from the test.'},{q:'The job needs a website that is down. The agent tries for hours. What was missing?',o:['Tools','Budget and stop rule','Notes of the plan','Error messages'],a:1,why:'Some jobs cannot be done. A good harness finds that out cheaply and asks a person.'},{q:'You move to a better model. What should you do with your harness?',o:['Delete it','Keep every part for ever','Run your jobs with each part removed, and drop what no longer helps','Add more parts'],a:2,why:'Some parts were there to cover a weakness of the old model. Safety parts usually stay.'}]);
 return()=>{alive=false;removeEventListener('tokens',tk)}}
LAB.strength={name:'Weak or strong',html,run,need:['data/harness.js']};
})();
