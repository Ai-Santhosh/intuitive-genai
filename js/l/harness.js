/* A coding agent with every part of its harness on show. Files, edits, tests, limits and prompts are real; only the model's choices are written. */
(function(){
const{$,$$,ic,esc,v,fmt,code,ops,press,src,meter,win,wait}=B;
const FILES={
'bill.js':`// Adds up the food and the GST
const GST = 5;   // per cent

function total(items) {
  const food = items.reduce((sum, x) => sum + x.price * x.qty, 0);
  return food + GST;
}

module.exports = { total, GST };`,
'split.js':`// Shares one bill between friends, in whole rupees
const { total } = require('./bill.js');

function split(items, people) {
  const all = total(items);
  const share = Math.round(all / people);
  return Array(people).fill(share);
}

module.exports = { split };`,
'receipt.js':`// The line that goes on WhatsApp
const { total } = require('./bill.js');

function receipt(items, people) {
  return 'Dinner for ' + people + ', total Rs ' + total(items);
}

module.exports = { receipt };`,
'test.js':`const { total } = require('./bill.js');
const { split } = require('./split.js');
const { receipt } = require('./receipt.js');

const dinner = [
  { name: 'Masala dosa', price: 90, qty: 4 },
  { name: 'Veg biryani', price: 220, qty: 2 },
  { name: 'Filter coffee', price: 40, qty: 5 }
];   // Rs 1000 of food

test('GST: Rs 1000 becomes Rs 1050', () => equal(total(dinner), 1050));

test('Split: four shares add up to the bill', () => {
  const shares = split(dinner, 4);
  equal(shares.reduce((a, b) => a + b, 0), 1050);
});

test('Receipt shows the total', () =>
  equal(receipt(dinner, 4), 'Dinner for 4, total Rs 1050'));`};
const JOB='The bill splitter gives wrong amounts. Fix it so that all tests pass.';
/* the two bugs this written policy knows how to fix */
const FIX={'bill.js':['  return food + GST;','  return food + food * GST / 100;'],'split.js':['  const share = Math.round(all / people);\n  return Array(people).fill(share);','  const share = Math.floor(all / people);\n  const left = all - share * people;   // rupees still to give out\n  return Array(people).fill(share).map((s, i) => i < left ? s + 1 : s);']};
const WHY={'bill.js':'GST is 5, so this adds 5 rupees and not 5 per cent.','split.js':'Each share is rounded up, so four shares come to more than the bill. I will round down and give the left over rupees out one by one.'};

/* the stand-in for the model. It gets the view and nothing else, so what the harness leaves out it cannot use */
function pilot(view){const M=HX.move,mine=view.filter(m=>m.k==='answer'),res=view.filter(m=>m.result),last=res.at(-1),of=t=>res.filter(m=>m.tool===t),note=view.find(m=>m.k==='memory')?.text||'';
 if(!view.some(m=>m.id==='goal'))return M('I cannot see any job. What would you like me to do?');
 if(!mine.length)return M('I will look at the project first.','list_files');
 const test=of('run_tests').at(-1),edit=of('edit_file').at(-1);
 if(edit&&edit===last&&/^Refused/.test(edit.text)){const f=edit.file;return M(`I have not changed ${f}. If you want to do it yourself, replace\n${FIX[f][0].trim()}\nwith\n${FIX[f][1].trim()}\nThe tests still fail until then.`)}
 if(edit&&edit===last&&/^Error/.test(edit.text))return M(`${edit.file} is not what I expected, so I am stopping here. A person should look.`);
 if(!test)return M('I will run the tests to see what is wrong.','run_tests');
 const no=/^Refused/.test(test.text),fresh=res.indexOf(edit)<res.indexOf(test);
 const open=f=>of('read_file').filter(m=>m.file===f&&!m.cut).at(-1);
 if(no){if(!edit){if(!open('bill.js'))return M('I may not run the tests, so I will read the code and look for the mistake.','read_file',{file:'bill.js'});if(open('bill.js').text.includes(FIX['bill.js'][0]))return M(WHY['bill.js'],'edit_file',{file:'bill.js',from:FIX['bill.js'][0],to:FIX['bill.js'][1]})}
  return M('I fixed the GST line in bill.js. I was not allowed to run the tests, so I do not know if anything else is wrong.')}
 if(edit&&!fresh)return M('Now I will run the tests again.','run_tests');
 const now=test.cut?note:test.text;
 if(/All \d+ tests pass/.test(now))return M(edit?`All tests pass. I changed ${[...new Set(of('edit_file').map(m=>m.file))].join(' and ')}.`:'All tests pass already. There is nothing to fix.');
 const f=/GST: Rs/.test(now)?'bill.js':/Split:/.test(now)?'split.js':null;
 if(!f)return M('The tests fail for a reason I do not understand. A person should look.');
 const got=open(f);if(!got)return M(f==='bill.js'?'The total is wrong. The total is made in bill.js.':'The total is right now, but the shares do not add up. They are made in split.js.','read_file',{file:f});
 if(!got.text.includes(FIX[f][0]))return M(`I have read ${f} and I do not see a mistake I know. A person should look.`);
 return M(WHY[f],'edit_file',{file:f,from:FIX[f][0],to:FIX[f][1]})}

/* [id, name, icon, what it does, without it] */
const PARTS=[['loop','Loop','repeat','Asks the model, does what it asks, shows it the result, and asks again.','The model answers once and stops. It can say what to change but never does it or sees if it worked.'],
['context','Context builder','layers','Picks what the model sees on each turn, and shortens old results when the window is nearly full.','The window fills up, the oldest message falls out, and that message is the job itself.'],
['tools','Tools','settings','The list of actions the model may ask for. The harness does them, not the model.','The model can only talk. No file changes.'],
['logs','Logs','file-text','Writes down every step, so a person can check the run later.','Something breaks on Tuesday and nobody can tell which step did it.'],
['ask','Permissions','hand','Reading is free. Writing and running need your yes.','It changes or deletes files and you find out afterwards.'],
['stop','Stop rule','power','Ends the run at a turn limit, or when the tests have failed 3 times.','A stuck agent repeats the same step all night.'],
['box','Sandbox','box','Runs the code in a closed place: no page, no internet, 2 seconds at most.','One wrong line in generated code can reach your files, your keys or the internet, or freeze the app.'],
['money','Budget','wallet','Counts every token sent and received, and turns it into rupees.','The bill arrives at the end of the month and nobody saw it coming.'],
['retry','Retries','refresh-cw','Repeats a call that broke for a passing reason, up to 3 times.','One slow network call ends a good run.'],
['memory','Memory','bookmark','Keeps short notes of what is done and what the last tests said.','When old results are removed, the agent forgets them and does the work again.']];
const CAR={engine:['Engine','The model','It makes the power. It reads the window and writes the next step. On its own it goes nowhere.'],wheels:['Wheels','Tools','They touch the road. Without them the engine runs and nothing moves.'],steer:['Steering wheel','Loop and context builder','They keep pointing the power at the goal, turn after turn.'],brake:['Brakes','Stop rule','You want them most on the day something goes wrong.'],fuel:['Fuel gauge','Budget','Shows how much is used and how much is left.'],belt:['Seat belt','Permissions and sandbox','It does nothing on a good day. It limits the damage on a bad one.'],mirror:['Mirror','Memory','A quick look at what is already behind you.'],box:['Data recorder','Logs','After an accident, it is the first thing people open.']};
const TRY=[['A normal sum','equal(2 + 2, 4);'],['Loop for ever','while (true) { }'],['Use the internet','fetch(\'https://example.com\');'],['Read this page','document.title;'],['A failing check','equal(0.1 + 0.2, 0.3);']];
const PY=`import pathlib, subprocess, sys
from google import genai
from google.genai import types

client, ROOT = genai.Client(), pathlib.Path("bill-splitter").resolve()

def inside(name):                              # sandbox: this folder only
    p = (ROOT / name).resolve()
    if not p.is_relative_to(ROOT): raise ValueError("outside the project")
    return p
def read_file(name: str) -> str:
    """Return the text of one file."""
    return inside(name).read_text()
def edit_file(name: str, old: str, new: str) -> str:
    """Replace old text with new text in one file."""
    text = inside(name).read_text()
    if old not in text: return "Error: old text not found"
    inside(name).write_text(text.replace(old, new, 1)); return "Changed " + name
def run_tests() -> str:
    """Run the tests and return the result."""
    p = subprocess.run([sys.executable, "-m", "pytest", "-q"], cwd=ROOT, capture_output=True, text=True, timeout=30)
    return (p.stdout or p.stderr)[-2000:]

TOOLS = {f.__name__: f for f in (read_file, edit_file, run_tests)}
config = types.GenerateContentConfig(system_instruction="You are a coding agent. Read before you edit. Say when you are done.",
    tools=list(TOOLS.values()), automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True))
history, spent = [types.Content(role="user", parts=[types.Part(text="Files: bill.py, split.py, test_bill.py. Make all tests pass.")])], 0

for turn in range(1, 15):                      # loop, and the stop rule: 14 turns
    r = client.models.generate_content(model="gemini-flash-latest", contents=history, config=config)
    spent += r.usage_metadata.total_token_count          # budget
    history.append(r.candidates[0].content)
    if not r.function_calls: print(r.text); break
    if spent > 60_000: print("Budget used. A person should look."); break
    answers = []
    for c in r.function_calls:
        if c.name != "read_file" and input(f"Allow {c.name} {c.args}? y/n ") != "y": out = "Refused by the person"   # permission
        else:
            try: out = TOOLS[c.name](**c.args)
            except Exception as e: out = f"Error: {e}"
        print(turn, c.name, out[:70], spent, "tokens")   # log
        answers.append(types.Part(function_response=types.FunctionResponse(id=c.id, name=c.name, response={"result": out})))
    history.append(types.Content(role="tool", parts=answers))`;

const app=()=>`<div class="hn-app"><div class="hn-tree"><p>bill-splitter</p><div id="hnt">${Object.keys(FILES).map(f=>`<button data-f="${f}">${ic('file-text')}<span>${f}</span><i></i></button>`).join('')}</div></div>
<div class="hn-mid"><div class="hn-eh"><b id="hnf"></b><div class="hn-seg" role="group" aria-label="Editor view"><button data-ed="file">File</button><button data-ed="diff">Changes</button></div></div><div class="hn-ed" id="hne"></div><div class="hn-term"><div class="hn-th"><b>Terminal</b><button data-go="tests">${ic('play')}Run tests</button></div><pre id="hno" tabindex="0" aria-live="polite"></pre></div></div>
<div class="hn-chat"><div class="hn-ch">${B.app('term',24)}<b>Agent</b><span id="hns"></span></div><div class="hn-log" id="hnl" tabindex="0" role="log" aria-label="What the agent did"></div><div class="hn-foot"><button data-go="start" class="hn-go"></button><button data-go="reset">Reset files</button></div></div></div>`;
const block=([id,n,i])=>`<button data-p="${id}"><span>${ic(i)}${n}</span><small></small></button>`;
const html=()=>B.lesson('harness',{wide:1,h:'Harness',say:'A model only writes words. The harness is everything around it that turns those words into work: it reads files, asks you, runs tests, counts money and knows when to stop. Agent = model + harness.',dev:B.window(app(),{title:'bill-splitter, Coding agent',dark:1}),
 work:`<h3>Ten parts around one model</h3><p>Press Start in the app and watch the parts light up. Press a part to open it.</p>
 <div class="hn-ring" id="hnr">${PARTS.slice(0,4).map(block).join('')}<div class="hn-model">${ic('bot')}<b>Model</b><small>sees the window, picks the next step</small></div>${PARTS.slice(4).map(block).join('')}</div><div class="hn-d" id="hnd"></div>
 <div class="hn-m" id="hnm"></div>${src('demo','The model\'s choices are written for this lesson. The files, tools, tests and limits really run.')}
 <div class="rng" id="hnv"><label for="hnvi">Turn<b></b></label><input id="hnvi" type="range" min="1" max="1" value="1"></div><div id="hnw"></div>
 <h3>Set the limits yourself</h3><p>They work at once, even in the middle of a run. Make the window very small and see what the agent forgets.</p>
 <div class="rng"><label for="hnl1">Window, in tokens<b></b></label><input id="hnl1" data-l="window" type="range" min="300" max="2000" step="50" value="800"></div><div class="rng"><label for="hnl2">Most turns<b></b></label><input id="hnl2" data-l="maxTurns" type="range" min="2" max="20" value="14"></div><div class="fs hn-two">${B.field('Price of 10 lakh tokens, ₹',100,'','data-n="price"')}${B.field('Budget for one job, ₹',2,'','data-n="maxCost"')}</div>`,
 f:[['What it is','All the code around the model: the loop, tools, permissions, sandbox, memory, retries, budget, logs and stop rule.'],['How it works','Each turn it builds a window, asks the model for one step, does that step safely, and adds the result to the next window.'],['Where it is used','Claude Code, Cursor and Codex are harnesses for coding. The same parts sit inside support, travel and banking agents.']]})
+B.split('The model is the engine. The harness is the car.','A bigger engine does not help a car with no wheels or brakes. Press a part of the car to see which part of the harness it stands for.',`${ops([['car','Whole car'],['only','Engine only']],'car','cm')}<div class="ops" id="hncb">${Object.entries(CAR).map(([k,c])=>`<button data-car="${k}">${c[0]}</button>`).join('')}</div>`,`<div id="hncar"></div><div id="hnct" role="status"></div>`)
+B.split('Try to break the sandbox','This is the same sandbox the agent uses for its tests. Code goes into a separate worker of your browser. The page and the internet are switched off for it, and it is closed after 2 seconds. Pick a line or write your own.',`<form id="hnsf"><label class="f"><small>JavaScript to run</small><textarea class="num hn-ta" rows="3" spellcheck="false"></textarea></label><div class="ops" id="hnsx">${TRY.map((t,i)=>`<button type="button" data-t="${i}">${t[0]}</button>`).join('')}</div><p class="hn-r"><button class="b1">Run in the sandbox</button></p></form>`,`<h3>What came back</h3><div id="hnso" role="status"></div><p class="note">A sandbox does not make the code correct. It makes a mistake cheap. Real coding agents use a container or a locked folder for the same reason.</p>`)
+B.split('A whole harness in Python','Most of the parts above are in here, a line or two each. Put bill.py, split.py and test_bill.py in a folder called bill-splitter, run pip install -U google-genai pytest, set GEMINI_API_KEY, and start it.',`<ul class="hn-ul"><li><b>Loop and stop rule</b> The for line, 14 turns at most</li><li><b>Tools</b> Three plain functions. The SDK reads their names and notes and tells the model about them</li><li><b>Permission</b> The input line. Reading is free, the rest needs a y</li><li><b>Sandbox</b> The file tools stay in this folder, and tests stop after 30 seconds. For code you do not trust, run it in a container</li><li><b>Budget and log</b> One line each</li><li><b>Not here yet</b> Trimming, notes and retries. Add them when you see the run need them</li></ul>`,code(PY,'harness.py, about 40 lines'))
+B.uses('Keep in mind',[['The model never touches your files','It writes a request such as edit_file. Your harness decides whether to do it. That is where safety lives.'],['Errors are useful food','Send the real error text back. "Expected 1050, got 1052" tells the model what to fix. "Failed" does not.'],['Build the small one first','Loop, three tools, a stop rule. Add memory, retries and trimming only after a run shows you why.']])
+B.quizBox('Read each case and pick the part of the harness it is about.');

const carSVG=`<svg viewBox="0 0 600 270" role="img" aria-label="A car seen from the side, with its parts marked"><path class="rd" d="M10 236H590"/><g class="bd"><path d="M40 190c0-26 8-40 34-44l62-10 62-52c10-8 22-12 36-12h112c16 0 28 5 40 15l56 48 74 12c30 5 40 18 40 43v14c0 6-4 10-10 10H50c-6 0-10-4-10-10z"/><path class="gl" d="M170 134l44-36c6-5 12-7 20-7h50v43zM300 91h46c10 0 18 3 25 9l38 34H300z"/></g>
<g data-car="wheels"><circle cx="146" cy="206" r="34"/><circle cx="452" cy="206" r="34"/></g><g data-car="brake"><circle cx="146" cy="206" r="15"/><circle cx="452" cy="206" r="15"/></g>
<g data-car="engine"><rect x="446" y="132" width="76" height="36" rx="5"/><path d="M458 132v-9h14v9M480 132v-9h14v9M502 132v-9h12v9M522 142h9v16h-9"/></g><g data-car="steer"><circle cx="384" cy="136" r="15"/><path d="M384 136l22 18M384 121v30M369 136h30"/></g><g data-car="belt"><path d="M322 98l-26 62M292 162h50"/><circle cx="322" cy="98" r="5"/></g><g data-car="fuel"><rect x="52" y="152" width="52" height="28" rx="5"/><path d="M62 171a16 16 0 0 1 32 0M78 171l8-9"/></g><g data-car="mirror"><path d="M400 118l16-12"/><rect x="410" y="94" width="24" height="15" rx="4"/></g><g data-car="box"><rect x="210" y="158" width="52" height="24" rx="4"/><path d="M218 170h8M232 170h22"/></g></svg>`;

function run(el){
 const q=s=>$(s,el),lim={window:800,maxTurns:14,maxCost:2,price:100};let R,views,at=0,cur='bill.js',ed='file',sel='loop',id=0,busy=false,term='',answer=null,always=false,cnt,follow=true,car='engine',cm='car';
 const fresh=()=>{R=HX.make({job:JOB,files:FILES,tools:['list_files','read_file','edit_file','run_tests'],on:{trim:1,memory:1,ask:1,retry:1,errors:1,stop:1},flaky:1,...lim});views=[];at=0;always=false;follow=true;cnt={yes:0,no:0,box:0,ms:0,tool:{}}};
 /* ---- the app ---- */
 const tree=()=>$$('#hnt button',el).forEach(b=>{const f=b.dataset.f;b.setAttribute('aria-pressed',f===cur);$('i',b).textContent=R.files[f]!==FILES[f]?'changed':''});
 const rows=(d,cut)=>{let n=0;const keep=d.map((x,i)=>!cut||d.slice(Math.max(0,i-2),i+3).some(y=>y[0]!=='='));return d.map(([k,l],i)=>{if(k!=='-')n++;return keep[i]?`<div class="d${k==='+'?'p':k==='-'?'m':'e'}"><i>${k==='-'?'':n}</i><span>${k==='='?' ':k} ${esc(l)||' '}</span></div>`:''}).join('')};
 const edit=ask=>{q('#hnf').textContent=cur;press(q('.hn-seg'),'ed',ask?'diff':ed);const box=q('#hne');tree();
  if(ask){box.innerHTML=`<p class="hn-w">The agent wants to change ${cur}. Nothing is written yet.</p><div class="hn-diff">${rows(HX.diff(R.files[cur],R.files[cur].replace(ask.from,()=>ask.to)))}</div>`;return}
  if(ed==='diff'){const d=HX.diff(FILES[cur],R.files[cur]),n=k=>d.filter(x=>x[0]===k).length;box.innerHTML=`<p class="hn-w">${n('+')||n('-')?`${n('+')} lines added, ${n('-')} removed, compared with the start`:'No change since the start'}</p><div class="hn-diff">${rows(d)}</div>`;return}
  const t=R.files[cur];box.innerHTML=`<div class="hn-code"><pre aria-hidden="true">${t.split('\n').map((_,i)=>i+1).join('\n')}</pre><textarea spellcheck="false" wrap="off" aria-label="${cur}, you can edit it" rows="${t.split('\n').length}">${esc(t)}</textarea></div>`};
 const out=(list,ms,who)=>{term+=`$ run test.js${who?`   (${who})`:''}\n${list.map(t=>`${t.ok?'pass':'FAIL'}  ${t.name}${t.ok?'':'\n      '+t.why}`).join('\n')}\n${list.filter(t=>t.ok).length} of ${list.length} pass, ${ms} ms in the sandbox\n\n`;const o=q('#hno');o.innerHTML=esc(term).replace(/^FAIL.*$/gm,'<b>$&</b>').replace(/^pass/gm,'<i>pass</i>');o.scrollTop=1e6};
 const test=async(files,who)=>{const t=performance.now(),l=await HX.sandbox(files);cnt.box++;cnt.ms=Math.round(performance.now()-t);out(l,cnt.ms,who);return l};
 const say=(h,c='')=>{const L=q('#hnl');L.insertAdjacentHTML('beforeend',`<div class="hm ${c}">${h}</div>`);L.scrollTop=1e6;return L.lastElementChild};
 const foot=()=>{q('.hn-go').innerHTML=busy?'Stop the run':views.length?'Run again':'Start the agent';q('.hn-go').classList.toggle('st',busy);q('#hns').textContent=busy?answer?'waiting for you':'working':views.length?'finished':'ready'};
 /* ---- the panel ---- */
 const state={loop:()=>[`turn ${R.turn}`,`Turn ${v(R.turn)} of at most ${v(R.maxTurns)}.`],
  context:()=>{const w=views.at(-1),c=w?w.view.filter(m=>m.cut).length:0;return[`${fmt(R.sent,0)} tokens`,w?`Sent ${v(R.sent)} of ${v(R.window)} tokens on the last turn. Old results shortened: ${v(c)}.`:'Nothing sent yet.']},
  tools:()=>{const t=Object.entries(cnt.tool),n=t.reduce((a,x)=>a+x[1],0);return[`${n} call${n===1?'':'s'}`,t.length?t.map(([k,c])=>`${k} ${v(c)}`).join(', '):'No calls yet.']},
  logs:()=>[`${R.log.length} line${R.log.length===1?'':'s'}`,R.log.length?B.table(['Turn','Tool','Result','Tokens'],R.log.map(l=>[l.turn,`${l.tool} ${l.file}`,esc(l.result.slice(0,34)),fmt(l.tokens,0)]),'hn-lt'):'No lines yet.'],
  ask:()=>[`${cnt.yes} yes, ${cnt.no} no`,`You said yes ${v(cnt.yes)} and no ${v(cnt.no)} time${cnt.no===1?'':'s'}.${always?' You allowed everything for this run.':''}`],
  stop:()=>[`${Math.max(0,R.maxTurns-R.turn)} turns left`,`Turns left: ${v(Math.max(0,R.maxTurns-R.turn))}. Failed test runs: ${v(R.fails)} of 3. Money left: ${v('₹'+fmt(Math.max(0,R.maxCost-R.cost)))}.`],
  box:()=>[`${cnt.box} run${cnt.box===1?'':'s'}`,`Started ${v(cnt.box)} times. The last one took ${v(cnt.ms)} ms and was then thrown away.`],
  money:()=>[`₹${fmt(R.cost)}`,`${v(R.tokens)} tokens in this run ÷ 10,00,000 × ₹${v(R.price)} = ${v('₹'+fmt(R.cost,3),'r')}`],
  retry:()=>[`${R.retried} ${R.retried===1?'retry':'retries'}`,`Calls tried again: ${v(R.retried)}. This lesson makes the first test call fail on purpose, so that you can see one.`],
  memory:()=>[`${R.notes.done.length} file${R.notes.done.length===1?'':'s'} done`,`<pre class="hn-n">${esc(HX.notes(R).text)}</pre>`]};
 const states=()=>$$('#hnr [data-p]',el).forEach(b=>{$('small',b).textContent=state[b.dataset.p]()[0];b.setAttribute('aria-pressed',b.dataset.p===sel)});
 const now=()=>{const n=q('#hnd .hn-now');if(n)n.innerHTML=state[sel]()[1]};
 let show=false;const part=()=>{const o=q('#hnd details');if(o)show=o.open;const p=PARTS.find(x=>x[0]===sel);q('#hnd').innerHTML=`<h4>${ic(p[2])} ${p[1]}</h4><p>${p[3]}</p><div class="hn-st"><b>In this run</b><div class="hn-now"></div></div><div class="hn-st no"><b>Without it</b><div>${p[4]}</div></div>${code(HX.src[sel],'See its real code').replace(' open>',show?' open>':'>')}`;now()};
 const lit=(...l)=>$$('#hnr>*',el).forEach(b=>b.classList.toggle('lit',l.includes(b.dataset.p||'model')));
 const mets=()=>q('#hnm').innerHTML=meter('Tokens in the window',R.sent,R.window,'','a')+meter('Money spent, in paise',R.cost*100,R.maxCost*100,'','b')+meter('Turns used',R.turn,R.maxTurns);
 const seen=()=>{const n=views.length,r=q('#hnvi');r.max=Math.max(1,n);if(follow)at=Math.max(0,n-1);r.value=at+1;r.disabled=n<2;q('#hnv b').textContent=n?`${at+1} of ${n}`:'not started';const w=views[at],p=HX.parts(w?w.view:[...R.fixed,R.goal]),c=w?w.view.filter(m=>m.cut).length:0,lost=w&&!w.view.some(m=>m.id==='goal');
  win(q('#hnw'),{parts:p,limit:R.window,note:lost?'The window was too full, so the goal fell out. The model does not know what the job was.':c?`${c} old tool result${c>1?'s were':' was'} shortened to save room. The notes stay.`:w?`At this turn the model answered: "${esc(w.move.say.split('\n')[0])}"`:'This is what the first turn will send. Press Start in the app.'})};
 const panel=()=>{states();now();mets();seen()};
 const lims=()=>{$$('[data-l]',el).forEach(i=>i.previousElementSibling.querySelector('b').textContent=fmt(+i.value,0))};
 /* ---- one run: the harness is a generator, so it can wait for you ---- */
 const TI={list_files:'list-filter',read_file:'eye',edit_file:'code',run_tests:'play'};
 const askUser=m=>new Promise(done=>{const t=m.tool==='edit_file';if(t){cur=m.file;edit(m)}lit('ask');const c=say(`<b>${t?`Change ${m.file}?`:'Run test.js in the sandbox?'}</b><p>${t?'The change is shown in the editor.':'It runs the project code in a closed worker.'}</p><div><button data-a="yes">Allow</button><button data-a="no">Refuse</button><button data-a="all">Allow all in this run</button></div>`,'ask');
  answer=k=>{answer=null;c.classList.add('did');c.innerHTML=`<em>${k==='no'?'You refused':k==='all'?'You allowed everything in this run, starting with':'You allowed'}: ${t?`change ${m.file}`:'run the tests'}</em>`;if(k==='all')always=true;k==='no'?cnt.no++:cnt.yes++;foot();done(k==='no'?{ok:false,why:'the person said no.'}:{ok:true})};foot()});
 const start=async()=>{const me=++id;fresh();busy=true;term='';ed='file';q('#hno').textContent='';q('#hnl').innerHTML='';say(esc(JOB),'me');edit();foot();const g=HX.loop(R,pilot);let send,line;
  for(;;){const{value:x,done}=g.next(send);send=undefined;if(done){await end(x,me);return}
   if(x.view){views.push(x);lit('loop','context','money','stop');panel();await wait(420);if(me!==id)return;lit('model');await wait(420);if(me!==id)return;line=say(esc(x.move.say).replace(/\n/g,'<br>')+(x.move.tool?`<span>${ic(TI[x.move.tool])}${x.move.tool} ${x.move.file||''}</span>`:''));if(x.move.tool)cnt.tool[x.move.tool]=(cnt.tool[x.move.tool]||0)+1}
   else if(x.ask){send=always?{ok:true}:await askUser(x.ask);if(me!==id)return;if(always&&x.ask.file){cur=x.ask.file;edit(x.ask);await wait(700);if(me!==id)return}lit('tools')}
   else if(x.retry){lit('retry');say(`${esc(x.retry)}. Trying again.`,'warn');panel();await wait(700);if(me!==id)return}
   else if(x.tests){lit('box','tools');send=await test(x.tests,'agent');if(me!==id)return}
   else if(x.result){lit('memory','logs');if(x.move.tool==='read_file'){cur=x.move.file;ed='file'}if(x.move.tool==='edit_file')ed=x.result.startsWith('Changed')?'diff':'file';edit();const bad=/^(Refused|Error|\d+ of)/.test(x.result);$('span',line)?.insertAdjacentHTML('beforeend',`<em class="${bad?'no':''}">${esc(x.move.tool==='read_file'&&!bad?`${x.result.split('\n').length} lines`:x.move.tool==='list_files'?`${x.result.split('\n').length} files`:x.result.split('\n')[0])}</em>`);panel();await wait(380);if(me!==id)return}
  }};
 const end=async(x,me)=>{busy=false;lit(x.how==='stopped'?'stop':'');if(x.how==='stopped')say(`<b>Stopped by the harness</b><p>${esc(x.say)}</p>`,'warn');const l=await test(R.files,'the page checks the result');if(me!==id)return;const ok=l.every(t=>t.ok),n=l.filter(t=>t.ok).length;say(`<b>${ok?'Really done':'Not done yet'}</b><p>The page ran the tests itself: ${n} of ${l.length} pass. ${ok?`The job took ${R.turn} turns and ₹${fmt(R.cost)}.`:'Change something and run it again.'}</p>`,ok?'good':'bad');foot();panel()};
 const reset=async()=>{const me=++id;answer=null;fresh();busy=false;term='';cur='bill.js';ed='file';q('#hnl').innerHTML='';say(esc(JOB),'me');say('Press Start. I will ask you before I change a file or run code. You can also edit the files yourself.');edit();foot();lit('');panel();const l=await HX.sandbox(R.files);if(me===id){cnt.box++;out(l,'a few','you')}};

 el.addEventListener('click',e=>{const b=e.target.closest('button,[data-car]');if(!b)return;const d=b.dataset;
  if(d.f){cur=d.f;edit()}else if(d.ed){ed=d.ed;edit()}else if(d.a)answer?.(d.a);
  else if(d.go==='start'){if(busy){id++;busy=false;answer=null;say('You stopped the run.','warn');lit('');foot();edit()}else start()}
  else if(d.go==='reset')reset();else if(d.go==='tests'){b.lastChild.textContent='Running';test(R.files,'you').then(()=>{b.lastChild.textContent='Run tests';states();now()})}
  else if(d.p){sel=d.p;states();part()}
  else if(d.car){car=d.car;cm='car';cars()}else if(d.cm){cm=d.cm;if(cm==='only')car='engine';cars()}
  else if(d.t){q('.hn-ta').value=TRY[+d.t][1];box()}});
 q('#hne').addEventListener('input',e=>{const t=e.target;R.files[cur]=t.value;t.rows=t.value.split('\n').length;t.previousElementSibling.textContent=t.value.split('\n').map((_,i)=>i+1).join('\n');tree()});
 el.addEventListener('input',e=>{const t=e.target;if(t.id==='hnvi'){at=+t.value-1;follow=at===views.length-1;seen()}else if(t.dataset.l){lim[t.dataset.l]=R[t.dataset.l]=+t.value;lims();states();now();mets();seen()}else if(t.dataset.n){const n=B.num(t);if(n===null||n<=0){t.setAttribute('aria-invalid','true');return}lim[t.dataset.n]=R[t.dataset.n]=n;R.cost=R.tokens/1e6*R.price;states();now();mets()}});
 /* the car */
 const cars=()=>{q('#hncar').innerHTML=carSVG;const s=q('#hncar svg');s.classList.toggle('only',cm==='only');$$('[data-car]',s).forEach(g=>g.classList.toggle('on',g.dataset.car===car));press(el,'cm',cm);press(q('#hncb'),'car',cm==='only'?'':car);const c=CAR[car];q('#hnct').innerHTML=cm==='only'?'<h3>Engine only</h3><p class="note">A model in a chat box with no tools. It has power, but it cannot reach the road. It can tell you the fix. It cannot make it.</p>':`<h3>${c[0]}: ${c[1].toLowerCase()}</h3><p class="note">${c[2]}</p>`};
 /* the sandbox */
 let bx=0;const box=async()=>{const me=++bx,c=q('.hn-ta').value,o=q('#hnso');o.innerHTML='<p class="note">Running in a new worker…</p>';const t=performance.now(),l=await HX.sandbox({'test.js':`test('Your code', () => {\n${c}\n});`}),ms=Math.round(performance.now()-t);if(me!==bx)return;const r=l[0]||{ok:true,name:'Your code'};
  const w=r.why||'',how=/stopped after/.test(w)?'The time limit closed the worker. This page did not freeze.':/No network|fetch/.test(w)?'The harness replaced the network call with one that always refuses.':/not defined/.test(w)?'That name does not exist inside the worker. The page is not there, so nothing on it can be read or changed.':/expected/.test(w)?'The code ran. The check inside it did not agree, and the reason comes back as text for the model to read.':r.ok?'The code ran and nothing went wrong.':'The error comes back as text. The page goes on working.';
  o.innerHTML=`<p class="hn-res ${r.ok?'':'no'}">${ic(r.ok?'circle-check':'circle-x')}<span><b>${r.ok?'Finished without an error':esc(w)}</b><small>${ms} ms</small></span></p><p class="note">${how}</p>`};
 q('#hnsf').onsubmit=e=>{e.preventDefault();box()};q('.hn-ta').value=TRY[0][1];
 const tk=()=>panel();addEventListener('tokens',tk);B.TK.load();
 reset();part();lims();cars();box();
 B.pick(el,[{q:'The agent edits the wrong file and you only notice the next morning. Which part would have caught it before the write?',o:['Permissions','Retries','Budget','Memory'],a:0,why:'Writing a file is a step that should wait for a yes. The other parts work after or around the edit.'},{q:'The test tool answers "Failed" and nothing else. The agent keeps guessing. What should the harness send back?',o:['A longer system prompt','The real error text: expected 1050, got 1052','A bigger window','The same word in capital letters'],a:1,why:'The model can only use what is in its window. The error text tells it what is wrong.'},{q:'After 20 turns the agent asks "What was the job?". What went wrong?',o:['The model is too small','The sandbox was closed','The window was full and the goal fell out','The budget was used'],a:2,why:'Old tool results filled the window. A context builder shortens them and keeps the goal.'},{q:'Which of these does the model itself do?',o:['Writes the file to the disk','Runs the tests','Counts the rupees','Picks the next step and writes it as text'],a:3,why:'The model writes a request. The harness does everything else.'},{q:'Generated code has a loop that never ends. What saves the app?',o:['The sandbox and its time limit','The memory','The tool list','The log'],a:0,why:'The code runs in its own worker, and the harness closes the worker after 2 seconds.'}]);
 return()=>{id++;bx++;removeEventListener('tokens',tk)}}
LAB.harness={name:'Harness',html,run,need:['data/harness.js']};
})();
