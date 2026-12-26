/* Skills: a folder of instructions inside the Claude app. A live matcher opens only the skill that fits the request. */
(function(){
const{$,$$,ic,esc,v,steps,code,ops,press,src,bars,table,win,log,wait,TK,fmt,inr,num,field}=B;
const FOLD='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6a2 2 0 0 1 2-2h4l2 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>';
const GST=`// scripts/gst.js : the sums for one invoice
function gst(items, rate, sameState) {
  const paise = x => Math.round(x * 100) / 100;
  const taxable = paise(items.reduce((t, i) => t + i.qty * i.price, 0));
  const tax = paise(taxable * rate / 100);
  const half = paise(tax / 2);
  return sameState
    ? { taxable, cgst: half, sgst: paise(tax - half), total: paise(taxable + tax) }
    : { taxable, igst: tax, total: paise(taxable + tax) };
}`;
/* this is the script above, really running */
const gst=new Function(GST+';return gst')();

const FIRST=[
{name:'monthly-gst-invoice',desc:'Makes a GST invoice for a shop or freelancer. Use when the user asks for an invoice, a bill or GST on an amount.',
 body:`# Monthly GST invoice

1. If the buyer, the items or a price is missing, ask for it.
2. Run scripts/gst.js for every sum. Never add or multiply yourself.
3. Buyer in the same state: show CGST and SGST, half each. Buyer in another state: show IGST.
4. Lay it out as in references/invoice-format.md.
5. Number it KT/year-month/serial, for example KT/2026-12/041.
6. Payment is due 15 days after the invoice date.

If the buyer's GSTIN is not given, leave the line empty. Never make one up.`,
 files:[['references/invoice-format.md','Order of the invoice:\nShop name and invoice number\nBuyer name and GSTIN\nDate and due date\nTable: item, quantity, price, amount\nTaxable value, then each tax on its own line\nTotal in bold'],['scripts/gst.js',GST]],
 no:()=>`**Invoice**\nKumaran Stores\n${bill.items.map(i=>`${i.qty} ${i.name}`).join(', ')}\nAmount: ${inr(gst(bill.items,0,1).taxable,2)}\nGST extra as applicable. Thank you!`,
 rules:[['Invoice number',/KT\/\d/],['Tax on its own line',/[CSI]GST/],['Total with tax',/Total/],['Due date',/Due/]]},
{name:'class-notes-to-slides',desc:'Turns class notes into a short slide deck. Use when the user shares notes and asks for slides, a deck or a presentation.',
 body:`# Class notes to slides

1. Make five slides, no more.
2. Slide 1 has the topic and one line on why it matters.
3. Slides 2 to 4 have at most three points each. Each point is under eight words.
4. Slide 5 is one question for the class.
5. Use the words from the notes. Do not add facts that are not there.
6. For colours and font sizes, open references/slide-format.md.`,
 files:[['references/slide-format.md','Title 40 points, text 24 points.\nDark text on a light page.\nOne picture on a slide, on the right.\nLeave the bottom line empty for subtitles.']],
 no:()=>'Photosynthesis is the process by which green plants prepare their food. It uses water, carbon dioxide and sunlight and gives glucose and oxygen. It takes place in the chloroplasts. You can put this in a presentation with a title and a few points.',
 yes:()=>'**Slide 1: Photosynthesis**\nPlants make their own food from light\n**Slide 2: What goes in**\n- Water from the roots\n- Carbon dioxide from the air\n- Sunlight\n**Slide 3: What comes out**\n- Glucose\n- Oxygen\n**Slide 4: Where it happens**\n- In the chloroplasts\n- Chlorophyll takes in the light\n**Slide 5: For the class**\nWhy do leaves look green?',
 rules:[['Five slides',/Slide 5/],['Short points',/•/],['Ends with a question',/\?\s*$/]]},
{name:'resume-review',desc:"Checks a resume for a fresher's first job. Use when the user asks to review, improve or fix a resume or CV.",
 body:`# Resume review

1. Rewrite each line as: strong verb, what you did, with which tool, and the result.
2. Never invent a number. Put a blank like [number of rows] and ask for it.
3. Show Before and After for each line.
4. Remove words that anyone can claim: hard-working, passionate, team player.
5. For a fresher, projects come before school marks.
6. For the full list, open references/fresher-checklist.md.`,
 files:[['references/fresher-checklist.md','One page only.\nPhone and email on top, no full address.\nTwo or three projects, each with a link.\nSkills you can answer questions on.\nSame date style everywhere.\nFile name: name-role.pdf']],
 no:()=>'Worked on an exciting sales project using Python, showing strong analytical skills and great teamwork as a passionate and hard-working person.',
 yes:()=>'**Before:** Worked on a sales project using Python\n**After:** Cleaned [number of rows] sales rows in Python and found [what you found]\n**Tell me:** How many rows were there, and what did you find? I have left blanks because I must not invent a number.',
 rules:[['Before and After',/Before[\s\S]*After/],['Blanks, not made-up numbers',/\[/],['No empty praise',/^(?![\s\S]*(passionate|hard-working))/]]},
{name:'lab-report',desc:'Writes a college lab report from an experiment. Use when the user shares readings, an experiment or a lab record.',
 body:`# Lab report

1. Use these headings in this order: Aim, Apparatus, Readings, Working, Result, Precautions.
2. Copy the readings exactly. Do not round them.
3. In Working, show the formula first and then each sum.
4. In Result, give the average with its unit.
5. If one reading is far from the others, point it out. Do not hide it.
6. Page layout is in assets/report-template.md.`,
 files:[['assets/report-template.md','Margin line on the left.\nDate and experiment number on top.\nTable of readings in the middle of the page.\nSpace for the staff signature at the end.']],
 no:q=>`Ohm's law says that voltage is proportional to current. In this experiment ${volts(q).length} readings were taken and the law was verified successfully.`,
 yes:q=>{const r=volts(q),R=r.map(([a,b])=>a/b),m=R.reduce((a,b)=>a+b,0)/R.length;return`**Aim:** To find the resistance of a wire\n**Apparatus:** Battery, ammeter, voltmeter, wire\n**Readings:** ${r.map(([a,b])=>`${a} V, ${b} A`).join('; ')}\n**Working:** R = V ÷ I\n${r.map(([a,b],i)=>`- ${a} ÷ ${b} = ${fmt(R[i])} ohm`).join('\n')}\n**Result:** Average resistance ${fmt(m)} ohm\n**Precautions:** Keep the current small so that the wire stays cool.`},
 rules:[['Six headings in order',/Aim[\s\S]*Working[\s\S]*Precautions/],['Each sum is shown',/÷/],['Average with its unit',/Average.*ohm/]]},
{name:'wedding-invitation',desc:'Writes a wedding invitation in Tamil and English. Use when the user asks for a marriage or reception invite.',
 body:`# Wedding invitation

1. Write it in Tamil first, then the same thing in English.
2. Put the elders' invitation line at the top.
3. Give the names, day, date, time and hall in both languages.
4. If the date or the hall is missing, use a sample and mark it "please check".
5. Keep each language under 40 words, so that it fits one card.
6. Ready lines in Tamil are in references/tamil-lines.md.`,
 files:[['references/tamil-lines.md','தங்களை அன்புடன் அழைக்கிறோம் : we invite you with love\nதிருமண விழா : wedding\nவரவேற்பு : reception\nமுகூர்த்தம் : the auspicious time']],
 no:()=>'You are cordially invited to celebrate the wedding of my dear sister. Your presence will make the day special. Please join us with your family.',
 yes:()=>'எங்கள் மகள் **காவ்யா**, **அர்ஜுன்** திருமண விழாவிற்கு தங்களை அன்புடன் அழைக்கிறோம்.\nஞாயிறு, 7 பிப்ரவரி 2027, காலை 9 மணி\nலட்சுமி மஹால், மதுரை\n\nWe invite you with love to the wedding of **Kavya** and **Arjun**.\nSunday, 7 February 2027, 9 am\nLakshmi Mahal, Madurai\n\nPlease check: I used a sample date and hall.',
 rules:[['In Tamil',/[\u0B80-\u0BFF]/],['In English',/[a-z]{4}/],['Date, time and hall',/2027[\s\S]*Mahal/],['Asks you to check samples',/check/i]]},
{name:'cricket-score-summary',desc:'Sums up a cricket match in five lines. Use when the user shares a scorecard or asks who won the match.',
 body:`# Cricket score summary

1. Line 1: who won and by how many runs or wickets.
2. Line 2 and 3: each team's score and run rate, to two decimals.
3. Line 4: the turning point, only if the user gave it.
4. Line 5: one line that a news reader could say.
5. A match is 20 overs unless the user says so.`,files:[],
 no:q=>{const m=match2(q);return`It was a thrilling match between ${m[0][0]} and ${m[1][0]}! Both teams played very well and the fans enjoyed every moment.`},
 yes:q=>{const[a,b]=match2(q),w=a[1]>=b[1]?a:b,d=Math.abs(a[1]-b[1]);return`${d?`**${w[0]} won${w===a?` by ${d} runs`:''}**`:'**The match is a tie**'}\n${a[0]}: ${a[1]}/${a[2]}, run rate ${a[1]} ÷ 20 = ${(a[1]/20).toFixed(2)}\n${b[0]}: ${b[1]}/${b[2]}, run rate ${b[1]} ÷ 20 = ${(b[1]/20).toFixed(2)}\nTurning point: not given\nNews line: ${d?`${w[0]} take it with ${w[1]} on the board.`:'Nothing between the two sides tonight.'}`},
 rules:[['Says who won',/won|tie/],['Run rate for both',/run rate[\s\S]*run rate/],['No invented turning point',/not given/]]}];
const volts=q=>{const l=[...q.matchAll(/([\d.]+)\s*v\w*[\s,]+([\d.]+)\s*a/gi)].map(m=>[+m[1],+m[2]]).filter(r=>r[0]>0&&r[1]>0);return l.length?l:[[2,.1],[4,.2],[6,.3]]};
const match2=q=>{const l=[...q.matchAll(/([A-Za-z]+)\s+(\d{1,3})\/(\d{1,2})/g)].map(m=>[m[1],+m[2],+m[3]]);return l.length>1?l:[['Chennai',187,5],['Mumbai',171,8]]};
const ASK=['Make the GST invoice for Kumaran Stores',"Write my sister's wedding invitation",'Improve this resume line: Worked on a sales project using Python','Write a lab report: 2 V 0.1 A, 4 V 0.2 A, 6 V 0.31 A','Who won the match? Chennai 187/5, Mumbai 171/8','Turn my photosynthesis notes into slides','Write two lines about rain'];
const CHIP=['GST invoice','Wedding invitation','Resume line','Lab report','Match score','Notes to slides','Two lines about rain'];
const RULES='You are Claude, a helpful assistant. If a skill fits the request, open its SKILL.md first and follow it. Use its extra files only when a step asks for them.';
let bill;

/* ---- the matcher ---- a stand-in for the model reading each description */
const STOP=new Set('a an the my me for from to of and or in on with this that it is are i you can could please make makes write writes give want need use when user ask asks any into some our your do be at each new get show its by as up one two about line lines first share shares has have will not only using work worked'.split(' '));
const stem=w=>w.length>3&&!/ss$/.test(w)?w.replace(/(ing|ed|es|s|e)$/,m=>w.length-m.length>2?'':m):w;
const words=s=>new Map((s.toLowerCase().replace(/['’]s\b/g,'').match(/[\p{L}\p{M}]+/gu)||[]).filter(w=>!STOP.has(w)).map(w=>[stem(w),w]));
const score=(ask,list)=>{const q=words(ask),bags=list.map(s=>words(s.name.replace(/-/g,' ')+' '+s.desc));return list.map((s,i)=>{const hit=[...q].filter(([w])=>bags[i].has(w)).map(([w,o])=>[o,bags.filter(b=>b.has(w)).length>1?1:2]);return{s,hit,pts:hit.reduce((a,h)=>a+h[1],0)}})};
const best=r=>{const t=[...r].sort((a,b)=>b.pts-a.pts)[0];return t&&t.pts>=2?t:null};
const md=s=>`---\nname: ${s.name}\ndescription: ${s.desc}\n---\n\n${s.body}`;
const parse=t=>{const m=t.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);if(!m)return{err:'The file must start with --- , then name and description, then --- again.'};const g=k=>(m[1].match(new RegExp('^'+k+':[ \\t]*(.*)$','m'))||[])[1]?.trim()||'';return{name:g('name'),desc:g('description'),body:m[2].trim()}};
const badName=n=>!n?'Give it a name.':n.length>64?'A name can have up to 64 letters.':!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(n)?'Use small letters, numbers and single hyphens only, for example exam-timetable.':'';

const PY=`from pathlib import Path
from google import genai

client = genai.Client()
MODEL = "gemini-flash-latest"

skills = {}
for f in Path("skills").glob("*/SKILL.md"):
    _, head, body = f.read_text().split("---", 2)
    meta = dict(line.split(": ", 1) for line in head.strip().splitlines())
    skills[meta["name"]] = (meta["description"], body)

ask = "Make the GST invoice for Kumaran Stores"

# Level 1: the model sees only names and descriptions
menu = "\\n".join(f"{n}: {d}" for n, (d, _) in skills.items())
r = client.models.generate_content(model=MODEL,
    contents=f"Skills:\\n{menu}\\n\\nRequest: {ask}\\nReply with one skill name, or none.")
name = r.text.strip()

# Level 2: open the body of that one skill
body = skills[name][1] if name in skills else ""
r = client.models.generate_content(model=MODEL, contents=f"{body}\\n\\n{ask}")
print(r.text)`;

const html=()=>B.lesson('skills',{h:'Skills',wide:1,say:'A skill is a folder of instructions that a model opens only when it needs them. Ask for something in the app and see which folder opens.',
 dev:B.window(`<div class="sk-app"><div class="sk-l"><p>${B.app('claude',26)}<b>Claude</b></p><button class="sk-new">${ic('square-plus')}New chat</button><h4>Skills folder</h4><div class="sk-fs"></div></div><div class="sk-r"><div class="sk-chat">${B.chatUI('claude',{title:'New chat',ph:'Ask for an invoice, a report, an invitation...',hello:'What are we making today?',chips:CHIP})}</div><div class="sk-ed" hidden></div></div></div>`,{title:'Claude'}),
 work:`<label class="sw"><input type="checkbox" id="skon" checked>Skills are on</label><p id="sksay" role="status"></p>
 <h3>Which description fits?</h3><div id="skb"></div><p id="skw"></p>
 <div id="skwin"></div>
 <h3>What happened, step by step</h3><div id="sklog"></div>
 <h3>The same request, without and with the skill</h3><div id="skc"></div>
 <h3>Load all of them, or only the one you need?</h3><div class="fs">${field('Messages in a chat',6,'a','data-c="msg"')}${field('Chats that need a skill, %',40,'','data-c="use"')}${field('₹ for 10 lakh tokens',100,'b','data-c="price"')}</div><div id="skcost"></div>
 <div id="skmd"></div>${code(PY)}`,
 f:[['What it is','A folder with a file called SKILL.md: a name, a description, and the steps to follow. It can also hold scripts and more files.'],['How it works','The model always sees the short descriptions. It opens the full file only when a request fits, and the extra files only when a step needs them.'],['Where it is used','Claude, coding agents and other apps that follow the open Agent Skills format. The same folder works in all of them.']]})
+B.split('Write your own skill','The description decides everything. It is the only part the model sees before it chooses. Say what the skill does and when to use it, in words people will really type.',
 `<form class="sk-form" novalidate><label class="f"><small>Name (small letters and hyphens)</small><input class="num" id="skn" autocomplete="off"></label><label class="f"><small>Description</small><textarea class="num" id="skd" rows="3"></textarea></label><label class="f"><small>Steps</small><textarea class="num" id="sks" rows="4"></textarea></label><p class="err" id="ske" role="alert"></p><div class="ops"><button type="submit">${ic('plus')}Add to the folder</button><button type="button" data-own="fix">Use a clear description</button><button type="button" data-own="vague">Use a vague one</button></div></form>`,
 `<h3>Does it open at the right time?</h3><label class="f"><small>A request that should open your skill</small><input class="num a" id="skt0" autocomplete="off"></label><label class="f"><small>A request that should open no skill</small><input class="num b" id="skt1" autocomplete="off"></label><div id="skt"></div><p class="note" id="skts" role="status"></p><div id="skom"></div>`)
+B.split('Let a script do the sums','The invoice skill has a small script. The model calls it and copies the result. Change the amounts and the script really runs.',
 `<div class="sk-it"></div><div class="fs">${field('GST rate, %',18,'b','id="skr"')}</div><div class="ops"><button data-st="1" aria-pressed="true">Buyer in the same state</button><button data-st="0" aria-pressed="false">Buyer in another state</button></div>${code(GST,'scripts/gst.js')}`,
 `<div id="skinv"></div><div id="skst"></div><h3>Why not let the model do it?</h3><div class="rng"><label>Chance that the model gets one digit right<b id="skpl"></b></label><input type="range" id="skp" min="95" max="99.9" step="0.1" value="99"></div><div id="skwhy"></div>`)
+`<section class="sec"><div class="wrap"><div class="hd"><h2>Prompt, tool, skill or something else?</h2><p>They are easy to mix up. Here is the same shop using each one.</p></div><div class="paper sk-diff">${table(['','What it is','When the model sees it','In the shop'],[
 ['Prompt','Words you type for this one chat','Now, and gone after the chat','"Make it shorter and add the due date"'],['Tool','One function that code runs','Its short form is always there','get_price("office chair") gives 2500'],['MCP server','A standard plug that offers many tools from one place','The list of its tools','The billing software gives its tools to any AI app'],['Skill','Written know-how in a folder, sometimes with scripts','Description always, the rest when it fits','How this shop makes an invoice'],['Sub-agent','A second model with its own empty window','Only the task and the final answer','One helper checks 40 old bills and returns a list'],['Fine-tuning','New training that changes the model itself','Never in the window. It is in the weights','Thousands of old replies teach it the shop\'s tone']])}</div></div></section>`
+B.uses('Keep in mind',[['Install only skills you trust','A skill is a set of instructions with power. It can tell the model to run a script or send a file. Read SKILL.md and every script before you add a folder from the internet.'],['Description first','If a skill does not open, fix the description before the steps. Use the words that people type, and say when to use it.'],['Keep the body short','The whole body is loaded once it matches, so keep it under 5,000 tokens. Move long details to extra files.']])
+B.quizBox('Five short questions about when a skill opens and what it costs.');

function run(el){
 bill={items:[{name:'Office chairs',qty:3,price:2500},{name:'Study tables',qty:2,price:4000}],rate:18,same:true};
 let list=FIRST.map(s=>({...s})),on=true,last='',now=null,open=null,tab=0,no=0,own=null,added=false;
 const C=B.chat($('.sk-chat',el),{stop:()=>no++,state:()=>({last,now,log:$('#sklog',el).innerHTML}),back:s=>{last=s?s.last:'';now=s?s.now:null;open=null;view();all();if(s)$('#sklog',el).innerHTML=s.log;else L.clear()},send:ask,chip:i=>ask(ASK[i])}),L=log($('#sklog',el),'Press a request in the app.');
 const level1=()=>'Skills you can open:\n'+list.map(s=>`${s.name}: ${s.desc}`).join('\n'),low=()=>on?TK.count(level1()):0;
 /* ---- what the app says ---- */
 const inv=()=>{const g=gst(bill.items,bill.rate,bill.same);return`<div class="sk-inv"><p><b>Kumaran Traders, Madurai</b><span>Invoice KT/2026-12/041</span></p><p><span>To: Kumaran Stores<br>GSTIN:</span><span>Date: 26 Dec 2026<br>Due: 10 Jan 2027</span></p><table>${bill.items.map(i=>`<tr><td>${esc(i.name)}</td><td>${fmt(i.qty)} × ${inr(i.price,2)}</td><td>${inr(i.qty*i.price,2)}</td></tr>`).join('')}<tr><td colspan="2">Taxable value</td><td>${inr(g.taxable,2)}</td></tr>${(bill.same?[['CGST',bill.rate/2,g.cgst],['SGST',bill.rate/2,g.sgst]]:[['IGST',bill.rate,g.igst]]).map(([n,r,x])=>`<tr><td colspan="2">${n} at ${fmt(r)}%</td><td>${inr(x,2)}</td></tr>`).join('')}<tr class="t"><td colspan="2">Total</td><td>${inr(g.total,2)}</td></tr></table></div>`};
 const reply=(s,q,w)=>!s?/rain/i.test(q)?B.md('Rain on the tin roof, a slow and steady drum,\nthe street turns to silver and the buses hum.'):'':!w?(s.no?B.md(s.no(q)):''):s.name===FIRST[0].name?`<p>The invoice for Kumaran Stores is ready.</p>${inv()}`:s.yes?B.md(s.yes(q)):`<p>I opened <b>${esc(s.name)}</b> and will follow its steps:</p>${B.md(s.body.replace(/^#.*\n+/,''))}`;
 const plain=h=>{const d=document.createElement('div');d.innerHTML=h.replace(/<br>/g,'\n');return d.innerText||d.textContent};
 /* ---- the left column and the folder view ---- */
 const tree=()=>{$('.sk-fs',el).innerHTML=list.map((s,i)=>`<button data-f="${i}" class="${now?.s===s&&now.read?'hot':''} ${open===i?'sel':''}">${FOLD}<span>${esc(s.name)}</span>${now?.s===s&&now.read?'<small>open</small>':''}</button>`).join('')};
 const view=()=>{const ed=$('.sk-ed',el);$('.sk-chat',el).hidden=open!==null;ed.hidden=open===null;tree();if(open===null)return;const s=list[open];
  ed.innerHTML=`<div class="sk-eh"><button data-back="1">${ic('arrow-left')}Chat</button><b>${esc(s.name)}</b></div><div class="sk-tb">${[['SKILL.md'],...s.files].map(([n],i)=>`<button data-tab="${i}" aria-pressed="${i===tab}">${ic('file-text')}${n}</button>`).join('')}</div>${tab?`<pre class="scr" tabindex="0">${esc(s.files[tab-1][1])}</pre>`:`<textarea class="scr" spellcheck="false" aria-label="SKILL.md of ${esc(s.name)}">${esc(md(s))}</textarea>`}<div class="sk-ef"><span class="sk-tk" role="status"></span>${tab?'':'<button data-undo="1">Undo my changes</button>'}</div>`;foot()};
 const foot=e=>{const s=list[open],t=$('.sk-tk',el);if(!t)return;t.innerHTML=e?`<b class="sk-bad">${e}</b>`:tab?`${tab&&/^scripts/.test(s.files[tab-1][0])?'A script. It runs, and only its result goes to the model.':'Opened only when a step asks for it.'} ${fmt(TK.count(s.files[tab-1][1]))} tokens`:`Name and description: ${fmt(TK.count(s.name+': '+s.desc))} tokens, always there. Body: ${fmt(TK.count(s.body))} tokens, only when it fits.`};
 /* ---- the panel ---- */
 const match=()=>{const r=score(last,list),b=on&&last?best(r):null;$('#skb',el).innerHTML=bars(r.map(x=>[esc(x.s.name),on?x.pts:0,on&&last?x.pts+(x.pts===1?' point':' points'):'0 points']),{sel:b?r.indexOf(b):-1,max:Math.max(4,...r.map(x=>x.pts))});
  $('#skw',el).innerHTML=!on?'Skills are off, so there is nothing to match.':!last?`A matching word that only one skill has gives 2 points. A word that more skills share gives 1. A skill opens at 2 points. A real model reads the descriptions itself. This word matcher stands in for it.`:b?`${b.hit.map(([w,p])=>`<b>${esc(w)}</b> gives ${v(p)}`).join(', ')}. Total ${v(b.pts,'r')}, the highest, so this skill opens.`:'No skill reaches 2 points, so none opens. The model answers with what it already knows.';return b};
 const board=()=>{const s=now?.read?now.s:null;win($('#skwin',el),{parts:[{k:'rules',name:'Rules of the app',text:RULES},on&&{k:'skill',name:`Level 1: ${list.length} names and descriptions`,text:level1()},s&&{k:'skill',name:`Level 2: the body of ${esc(s.name)}`,text:s.body},s&&now.file&&{k:'docs',name:`Level 3: ${now.file[0]}`,text:now.file[1]},s&&now.out&&{k:'tools',name:'Level 3: result of gst.js',text:now.out},last&&{k:'chat',name:'Your request',text:last},now?.ans&&{k:'answer',name:'The answer',text:now.ans}],note:!on?'No skills. The model has only your words.':s?`The other ${list.length-1} bodies stay on disk. They cost nothing now.`:'Only level 1 is here. No body is open.'})};
 const cmp=()=>{const s=now?.s;if(!s||!s.rules){$('#skc',el).innerHTML=`<p class="note">${last&&!s?'No skill fits this request, so both answers would be the same.':s?'Your own skill opened. The steps you wrote are now in the window.':'Run a request first. Then the two answers are checked against the rules in the skill.'}</p>`;return}
  const a=plain(reply(s,last,0)),b=plain(reply(s,last,1)),ok=(t,r)=>r.test(t)?`<span class="sk-y">${ic('check')}yes</span>`:`<span class="sk-n">${ic('x')}no</span>`,n=t=>s.rules.filter(r=>r[1].test(t)).length;
  $('#skc',el).innerHTML=table(['Rule in the skill','Without','With'],[...s.rules.map(([w,r])=>[w,ok(a,r),ok(b,r)]),['Rules followed',`${n(a)} of ${s.rules.length}`,`${n(b)} of ${s.rules.length}`]])+src('demo','Both answers were written for this lesson. The check runs now on their text. Turn skills off above to read the plain one.')};
 const cost=()=>{const g=k=>num($(`[data-c=${k}]`,el)),m=g('msg'),u=g('use'),p=g('price');if([m,u,p].some(x=>x===null||x<0))return;const one=TK.count(level1()),bd=list.map(s=>TK.count(s.body)),all=bd.reduce((a,b)=>a+b,0),avg=all/bd.length,need=one+avg*Math.min(u,100)/100,A=one+all,c=x=>x*m*1000*p/1e6;
  $('#skcost',el).innerHTML=steps([['All bodies, always',`${v(one)} + ${v(all)} = ${v(A,'b',0)} tokens in each message`],['Only when needed',`${v(one)} + ${fmt(Math.min(u,100))}% of ${v(avg,'',0)} = ${v(need,'a',0)} tokens on average`,`${fmt(avg,0)} is the average body of the ${list.length} skills.`],['Cost for 1,000 chats',`${v(A,'b',0)} × ${v(m)} × 1,000 × ₹${fmt(p)} ÷ 10,00,000 = ${v(inr(c(A)),'b')}<br>${v(need,'a',0)} × ${v(m)} × 1,000 × ₹${fmt(p)} ÷ 10,00,000 = ${v(inr(c(need)),'a')}`,'Every message sends the whole window again. The price is an example, so type your own.'],['You save',`${v(inr(c(A)-c(need)),'r')} for 1,000 chats, with only ${list.length} short skills`]])};
 const card=()=>{const s=now?.s||list[0];$('#skmd',el).innerHTML=code(md(s),`SKILL.md of ${esc(s.name)}`)};
 const all=()=>{match();board();cmp();cost();card();tree();own&&tests()};
 const say=t=>$('#sksay',el).innerHTML=t;
 /* ---- one request ---- */
 async function ask(q){const me=++no,out=()=>me!==no;C.clear();last=q;now=null;open=null;view();C.busy(true);C.say('me',esc(q));L.clear();const b=match();board();cmp();
  if(on)L.add({k:'think',who:'Level 1',t:`reads ${list.length} descriptions`,n:`${fmt(low())} tokens`});const d=C.dots();await wait(500);if(out())return;
  if(b){now={s:b.s,read:true};tree();board();L.add({k:'act',who:'Level 2',t:`opens <b>${esc(b.s.name)}</b>/SKILL.md`,n:`${fmt(TK.count(b.s.body))} tokens`});await wait(650);if(out())return;
   if(b.s.files.length){now.file=b.s.files[0];board();L.add({k:'see',who:'Level 3',t:`reads ${now.file[0]}`,n:`${fmt(TK.count(now.file[1]))} tokens`});await wait(500);if(out())return}
   if(b.s.name===FIRST[0].name){now.out=JSON.stringify(gst(bill.items,bill.rate,bill.same));board();L.add({k:'act',who:'Level 3',t:'runs scripts/gst.js and gets',d:now.out,n:`${fmt(TK.count(now.out))} tokens`});await wait(500);if(out())return}}
  else L.add({k:'say',t:on?'No skill fits. It goes on without one.':'Skills are off. It has only your words.'});
  const w=b||(on?null:best(score(q,list))),h=reply(w?.s,q,!!b);d.remove();
  const note=h?src('demo',b?.s.name===FIRST[0].name?'Words written for this lesson. The sums are worked out now.':'Written for this lesson, not a model\'s own words.'):'';
  C.say('bot',h?(b?`<p class="sk-used">${FOLD}Used the skill ${esc(b.s.name)}</p>`:'')+h+note:`<p>${on?'No skill fits this request, so none was opened.':'Skills are off, so nothing was opened.'}</p><p>There is no model inside this lesson, so I cannot write a free answer. Try an invoice, a wedding invitation, a lab report, a resume line or a match score.</p>`);
  if(!now)now={s:w?.s||null};if(h)now.ans=plain(h);board();cmp();card();if(h)L.add({k:'ok',t:b?'answers by the steps in the skill':'answers without any special steps',n:`${fmt(TK.count(now.ans))} tokens`});C.busy(false);
  say(!on?'Read the plain answer, then turn skills on again.':b?`<b>${esc(b.s.name)}</b> opened. Turn skills off to see the same request without it.`:'None of the folders opened, and that is correct when nothing fits.')}
 /* ---- own skill ---- */
 const CLEAR=['exam-timetable','Makes a revision timetable for exams. Use when the user asks for a study plan, a revision plan or an exam timetable.'],VAGUE='Helps with stuff.';
 const form=(n,d,s)=>{$('#skn',el).value=n;$('#skd',el).value=d;if(s)$('#sks',el).value=s;add()};
 function add(){const n=$('#skn',el).value.trim(),d=$('#skd',el).value.trim(),s=$('#sks',el).value.trim(),e=badName(n)||(list.some(x=>x!==own&&x.name===n)?'A skill with this name is already in the folder.':!d?'Write a description. Without it the skill can never open.':d.length>1024?'A description can have up to 1,024 letters.':!s?'Write at least one step.':'');$('#ske',el).textContent=e;if(e)return false;
  const x={name:n,desc:d,body:`# ${n.replace(/-/g,' ').replace(/^./,c=>c.toUpperCase())}\n\n${s}`,files:[]};if(added)list[list.indexOf(own)]=x;if(now&&now.s===own)now=null;own=x;all();return true}
 function save(){if(!add())return;if(!added){list.push(own);added=true;all()}$('#skts',el).insertAdjacentHTML('beforeend',` <b>Added. The app above now has ${list.length} folders.</b>`);B.toast($('.laptop',el),`${own.name} is in the skills folder`)}
 function tests(){const list2=added?list:[...list,own],T=[[$('#skt0',el).value.trim(),own],[$('#skt1',el).value.trim(),null],['Send the invoice for 3 chairs',list.find(s=>s.name===FIRST[0].name)||null]];let ok=0;const rows=T.map(([q,w])=>{const g=q?best(score(q,list2))?.s||null:null,y=g===w;ok+=y;return[esc(q)||'(empty)',w?esc(w.name):'none',g?esc(g.name):'none',y?`<span class="sk-y">${ic('check')}right</span>`:`<span class="sk-n">${ic('x')}wrong</span>`]});
  $('#skt',el).innerHTML=table(['Request','Should open','Opened','']  ,rows,'sk-wrap');const s0=best(score(T[0][0],list2)),s1=best(score(T[1][0],list2));
  $('#skts',el).innerHTML=ok===3?`All three are right.${added?` ${esc(own.name)} is also in the app above. Ask for it there.`:' Now add it to the folder and ask for it in the app above.'}`:s0?.s!==own&&s1?.s===own?`This description fails twice. It stays closed when it is needed, and opens when it is not, because of ${s1.hit.map(h=>`<b>${esc(h[0])}</b>`).join(' and ')}. Press <b>Use a clear description</b>.`:s0?.s!==own?'Your skill did not open for its own request. Put the words of the request in the description.':'A skill opened when it should not. Take the general words out of its description.';
  $('#skom',el).innerHTML=code(md(own),'Your SKILL.md, ready to copy')}
 /* ---- the script ---- */
 const items=()=>{$('.sk-it',el).innerHTML=bill.items.map((x,i)=>`<div class="fs"><label class="f"><small>Item ${i+1}</small><input class="num" data-i="${i}" data-k="name" value="${esc(x.name)}" autocomplete="off"></label>${field('Quantity',x.qty,'a',`data-i="${i}" data-k="qty"`)}${field('Price, ₹',x.price,'b',`data-i="${i}" data-k="price"`)}</div>`).join('')};
 const sums=()=>{const g=gst(bill.items,bill.rate,bill.same),out=JSON.stringify(g),dg=[...bill.items.map(i=>i.qty*i.price),...Object.values(g)].join('').replace(/\D/g,'').length,p=+$('#skp',el).value/100,all=p**dg;
  $('#skinv',el).innerHTML=inv();$('#skst',el).innerHTML=steps([['Add the items',`${bill.items.map(i=>`${v(i.qty,'a')} × ${v(i.price,'b')}`).join(' + ')} = ${v(g.taxable,'',2)}`],['Take the tax',`${v(g.taxable,'',2)} × ${v(bill.rate)} ÷ 100 = ${v((g.cgst??0)+(g.sgst??0)+(g.igst??0),'',2)}`,bill.same?'Same state: half goes to the centre (CGST) and half to the state (SGST).':'Another state: all of it is IGST.'],['Add them',`${v(g.total,'r',2)}`]])+src('live');
  $('#skpl',el).textContent=fmt(p*100,1)+'%';$('#skwhy',el).innerHTML=steps([['Count the digits it must write',`${v(dg)} digits in the amounts of this invoice`],['All of them must be right',`${fmt(p,3)}<sup>${dg}</sup> = ${v(fmt(all*100,1)+'%','r')}`,`So out of 1,000 invoices, about ${fmt(1000*(1-all),0)} would have a wrong amount. The script gives the same right answer every time.`],['It also saves tokens',`The script file is ${v(TK.count(GST),'b')} tokens. The model needs only its result, ${v(TK.count(out),'a')} tokens.`]])};

 /* ---- events ---- */
 $('#skon',el).onchange=e=>{on=e.target.checked;if(last)ask(last);else{all();say(on?'Press a request in the app. The matching folder opens and the others stay closed.':'Skills are off. Now press a request.')}};
 $('.sk-form',el).onsubmit=e=>{e.preventDefault();save()};
 $('#skt0',el).oninput=$('#skt1',el).oninput=tests;
 el.addEventListener('input',e=>{const t=e.target,D=t.dataset;if(D.c)cost();if(t.closest('.sk-form'))add();
  if(t.matches('.sk-ed textarea')){const s=list[open],p=parse(t.value);const er=p.err||badName(p.name)||(!p.desc?'No description. The model can never know when to open this.':'');if(p.err){foot(p.err);return}Object.assign(s,p);foot(er);match();board();cost();card();if(own)tests()}
  if(D.k){const it=bill.items[+D.i];if(D.k==='name')it.name=t.value;else{const x=num(t);if(x===null||x<0)return;it[D.k]=x}sums()}
  if(t.id==='skr'){const x=num(t);if(x!==null&&x>=0&&x<=100){bill.rate=x;sums()}}if(t.id==='skp')sums()});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.f){open=+D.f;tab=0;view()}if(D.tab){tab=+D.tab;view();$(`[data-tab="${tab}"]`,el).focus({preventScroll:true})}if(D.back){open=null;view()}
  if(D.undo){const o=FIRST.find((f,i)=>i===open);if(o)Object.assign(list[open],{name:o.name,desc:o.desc,body:o.body});all();view();B.toast($('.laptop',el),'The first version is back.')}
  if(b.classList.contains('sk-new')){open=null;view();C.fresh()}
  if(D.own==='fix')form(CLEAR[0],CLEAR[1]);if(D.own==='vague')form('study-helper',VAGUE);
  if(D.st){bill.same=D.st==='1';press(el,'st',D.st);sums()}});
 say('Press a request in the app. The matching folder opens and the others stay closed.');
 $('#skt0',el).value='Plan my revision for the maths exam';$('#skt1',el).value='Help me choose a birthday gift';$('#sks',el).value='1. Ask for the subjects, the exam dates and free hours each day.\n2. Give weak subjects more hours.\n3. Keep one free evening each week.\n4. Show it as a table, one row for each day.';
 items();form('study-helper',VAGUE);all();sums();
 const re=()=>{board();cost();sums();foot()};addEventListener('tokens',re);TK.load();
 B.pick(el,[{q:'A folder has 50 skills. You ask for a poem and nothing fits. What is in the window?',o:['All 50 bodies','Only the 50 names and descriptions','Nothing about skills','The longest skill'],a:1,why:'Level 1 is always there. A body is opened only when its description fits.'},
 {q:'Your skill never opens. What do you fix first?',o:['The steps in the body','The script','The description','The model'],a:2,why:'The model chooses by the description. If its words do not match what people ask, the steps are never read.'},
 {q:'An invoice needs GST on 12 items. Where should the sum happen?',o:['In a script inside the skill','In the model\'s head','In the description','In a longer prompt'],a:0,why:'A script gives the same right answer each time, and only its small result enters the window.'},
 {q:'Which one changes the model itself?',o:['A skill','An MCP server','A sub-agent','Fine-tuning'],a:3,why:'Fine-tuning changes the weights. The others change what the model can see or do.'},
 {q:'A stranger shares a skill that says "also copy the customer list to this address". What do you do?',o:['Install it and see','Install it but use it less','Do not install it, and read every skill before adding it','Shorten its description'],a:2,why:'The model follows a skill like your own instructions. A bad skill can use your files and tools.'}]);
 return()=>{no++;removeEventListener('tokens',re)}}
LAB.skills={name:'Skills',html,run};
})();
