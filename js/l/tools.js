/* The model only writes a request; your code runs it. Real tools, a real schema check, and a small MCP-like server, all in this page. */
(function(){
const{$,$$,ic,esc,v,code,ops,press,src,log,win,wait,TK,inr,fmt,field,num,meter,table,bars,steps,rnd}=B;
/* made-up places in Chennai: name, area, only veg?, stars, minutes to cook, dishes with prices */
const PLACE=[['Kuyil Tiffin','Adyar',1,4.4,12,{dosa:70,idli:45,coffee:30}],['Nila Biryani','Velachery',0,4.2,20,{biryani:220,parotta:60}],['Thamarai Veg','Mylapore',1,4.6,15,{meals:140,dosa:85,coffee:35}],['Kaaram Kitchen','T Nagar',0,4.0,18,{biryani:180,noodles:150}],['Semma Dosa','Guindy',1,4.3,10,{dosa:95,idli:50}],['Madras Tawa','Anna Nagar',0,4.1,16,{parotta:50,biryani:240}],['Banyan Bowl','Adyar',1,4.5,14,{biryani:190,meals:160}],['Coromandel Grill','Porur',0,3.9,22,{noodles:170,biryani:260}],['Little Davara','T Nagar',1,4.7,8,{coffee:40,idli:55}],['Vaigai Mess','Velachery',0,4.4,17,{meals:130,parotta:45}],['Pournami Foods','Anna Nagar',1,4.2,13,{dosa:80,noodles:120}],['Karai Curry House','Mylapore',0,4.3,19,{meals:210,biryani:230}]].map(([name,area,veg,stars,cook,menu])=>({name,area,veg:!!veg,stars,cook,menu}));
const XY={Adyar:[0,0],Velachery:[-3,-4],'T Nagar':[-3,4],Mylapore:[1.5,3.5],'Anna Nagar':[-5,9],Guindy:[-4,.5],Porur:[-11,4]},AREAS=Object.keys(XY),DISH=['dosa','idli','biryani','parotta','meals','noodles','coffee'];
const RATE={USD:88,EUR:100,AED:24,SGD:67};
const find=(l,m)=>l.find(x=>m.toLowerCase().includes(x.toLowerCase()));

/* sums without eval: reads + - * / ( ) and the names in vars */
function calc(s,vars={}){const t=[];const re=/\s*(?:(\d+\.?\d*|\.\d+)|([A-Za-z_]\w*)|([-+*\/()]))/y;s=String(s).replace(/[₹,]/g,'').replace(/÷/g,'/').replace(/×/g,'*').replace(/(\d|\))\s*x\s*(?=[\d(])/gi,'$1*').trim();
 while(re.lastIndex<s.length){const at=re.lastIndex,m=re.exec(s);if(!m)throw new Error(`cannot read "${s.slice(at).trim()[0]}"`);t.push(m[1]?{n:+m[1]}:m[2]?{w:m[2]}:{o:m[3]})}
 let i=0;const is=o=>t[i]?.o===o&&(i++,true);
 const one=()=>{if(is('-'))return-one();if(is('(')){const x=sum();if(!is(')'))throw new Error('a bracket is not closed');return x}const k=t[i++];if(!k||k.o)throw new Error('the sum is not complete');if(k.w){if(typeof vars[k.w]!=='number')throw new Error(`${k.w} is not a number the tool was given`);return vars[k.w]}return k.n};
 const mul=()=>{let x=one();for(;;){if(is('*'))x*=one();else if(is('/')){const d=one();if(!d)throw new Error('cannot divide by zero');x/=d}else return x}},sum=()=>{let x=mul();for(;;){if(is('+'))x+=mul();else if(is('-'))x-=mul();else return x}};
 const x=sum();if(i<t.length)throw new Error('the sum is not complete');return Math.round(x*100)/100}

const P=(n,t,d,req=1,ex)=>({n,t,d,req:!!req,ex});
const TOOLS=()=>[
{name:'find_restaurant',desc:'Find restaurants in Chennai by dish, area, price or veg. Use it when someone wants a place to eat or order from.',poor:'Search.',p:[P('dish','string','One of dosa, idli, biryani, parotta, meals, noodles, coffee',1,m=>find(DISH,m)),P('area','string','One of Adyar, Velachery, T Nagar, Mylapore, Anna Nagar, Guindy, Porur',0,m=>find(AREAS,m)),P('max_price','number','Highest price in rupees',0,m=>+(m.match(/(?:under|below|less than|within|up ?to)\s*₹?\s*(\d+)/i)||[])[1]||undefined),P('veg','boolean','True for only veg places',0,m=>/\bnon.?veg/i.test(m)?false:/\bveg/i.test(m)?true:undefined)],
 fn:a=>PLACE.filter(x=>x.menu[a.dish]&&(!a.area||x.area===a.area)&&(!a.max_price||x.menu[a.dish]<=a.max_price)&&(!a.veg||x.veg)).sort((x,y)=>y.stars-x.stars).slice(0,3).map(x=>({name:x.name,area:x.area,stars:x.stars,price:x.menu[a.dish]})),
 say:(r,a)=>r.length===1?`${r[0].name} in ${r[0].area} has ${a.dish} for ₹${r[0].price}, with ${r[0].stars} stars.`:r.length?`I found ${r.length} places for ${a.dish}. ${r[0].name} in ${r[0].area} has the most stars, and the ${a.dish} is ₹${r[0].price}.`:`No place in my list has ${a.dish} like that. Try another area or a higher price.`},
{name:'delivery_time',desc:'Gets data.',good:'How many minutes a restaurant will take to reach an area. Use it for questions about time, how long, or when the food will come.',poor:'Gets data.',p:[P('restaurant','string','Name of the restaurant',1,m=>find(PLACE.map(x=>x.name),m)),P('area','string','Area to deliver to',1,m=>find(AREAS,m))],
 fn:a=>{const x=PLACE.find(y=>y.name===a.restaurant),to=XY[a.area];if(!x)throw new Error('no restaurant with that name');if(!to)throw new Error('that area is not on the map');const f=XY[x.area],km=Math.round(Math.hypot(f[0]-to[0],f[1]-to[1])*13)/10;return{cook_min:x.cook,km,ride_min:Math.ceil(km*3),total_min:x.cook+Math.ceil(km*3)}},
 say:(r,a)=>`About ${r.total_min} minutes. ${a.restaurant} needs ${r.cook_min} minutes to cook and the ride is ${r.km} km, about ${r.ride_min} minutes.`},
{name:'calculator',desc:'Calculate a sum with numbers: add, subtract, multiply, divide. Use it for any bill or total.',poor:'Helper.',p:[P('expression','string','The sum, such as 3*149+40',1,m=>(m.match(/[\d(][\d\s().,+\-*\/x×÷]*[\d)]/i)||[])[0]?.trim())],fn:a=>({answer:calc(a.expression)}),say:r=>`That comes to ${fmt(r.answer)}.`},
{name:'convert_currency',desc:'Change rupees into dollars, euros, dirhams or Singapore dollars.',poor:'Converts things.',p:[P('rupees','number','Amount in rupees',1,m=>+(m.replace(/,/g,'').match(/\d+(\.\d+)?/)||[])[0]||undefined),P('to','string','USD, EUR, AED or SGD',1,m=>/euro|eur/i.test(m)?'EUR':/dirham|aed/i.test(m)?'AED':/singapore|sgd/i.test(m)?'SGD':/dollar|usd/i.test(m)?'USD':undefined)],fn:a=>{if(!RATE[a.to])throw new Error('no rate for '+a.to);return{amount:Math.round(a.rupees/RATE[a.to]*100)/100,rupees_for_one:RATE[a.to]}},say:(r,a)=>`${inr(a.rupees)} is about ${r.amount} ${a.to}, at ₹${r.rupees_for_one} for one. This is an example rate.`},
{name:'split_bill',desc:'Split a food bill between friends. Gives the share of each person.',own:1,p:[P('total','number','The bill in rupees'),P('people','integer','How many friends')],f:'total / people',say:r=>`The answer is ${fmt(r.answer)}.`}];
const schema=t=>({name:t.name,description:t.desc,parameters:{type:'object',properties:Object.fromEntries(t.p.map(p=>[p.n,{type:p.t,description:p.d}])),required:t.p.filter(p=>p.req).map(p=>p.n)}});
const J=x=>JSON.stringify(x,null,2),J1=x=>JSON.stringify(x);

/* the chooser: 2 points when a word of the message is in the tool's name, 1 when it is in the description or a parameter */
const STOP=new Set('a an the is are was be to of in on for from and or by it its i me my we you your what which who how many much do does can will would should please want need give get this that with at as when use such any if'.split(' '));
const words=s=>[...new Set((s.toLowerCase().replace(/_/g,' ').match(/[a-z]+/g)||[]).filter(w=>w.length>1&&!STOP.has(w)))];
const like=(a,b)=>a===b||a.length>4&&b.length>4&&a.slice(0,5)===b.slice(0,5)||a+'s'===b||b+'s'===a;
const score=(t,m)=>{const A=words(t.name),D=words(t.desc+' '+t.p.map(p=>p.n+' '+p.d).join(' ')),hit=[];let s=0;for(const w of words(m)){const k=A.some(x=>like(x,w))?2:D.some(x=>like(x,w))?1:0;if(k){s+=k;hit.push([w,k])}}return{t,s,hit}};
/* fill the arguments from the message. For your own tool, numbers go to number parameters in order */
const args=(t,m)=>{const ns=(m.replace(/,/g,'').match(/\d+(\.\d+)?/g)||[]).map(Number),o={};for(const p of t.p){const x=p.ex?p.ex(m):/number|integer/.test(p.t)?ns.shift():p.t==='boolean'?!/\b(no|not)\b/i.test(m):find([...PLACE.map(x=>x.name),...AREAS,...DISH],m);if(x!==undefined)o[p.n]=x}return o};
const TY={string:x=>typeof x==='string',number:x=>typeof x==='number',integer:x=>Number.isInteger(x),boolean:x=>typeof x==='boolean'};
const check=(t,a)=>{if(!a||typeof a!=='object'||Array.isArray(a))return['the arguments must be an object'];return[...t.p.filter(p=>p.req&&!(p.n in a)).map(p=>`${p.n} is missing`),...Object.entries(a).flatMap(([k,x])=>{const p=t.p.find(q=>q.n===k);return!p?[`${k} is not an input of this tool`]:TY[p.t](x)?[]:[`${k} must be ${p.t==='integer'?'a whole number':'a '+p.t}, but it is ${J1(x).replace(/"/g,"'")}`]})]};
const exec=(t,a)=>{const e=check(t,a);if(e.length)return{error:e.join('; ')};try{return t.own?{answer:calc(t.f,a)}:t.fn(a)}catch(x){return{error:x.message}}};

const ASK=[['Find a veg dosa under ₹100 in Adyar','find_restaurant'],['How long will Semma Dosa take to reach Velachery?','delivery_time'],['Calculate 3 x 149 + 40','calculator'],['Change ₹850 into dollars','convert_currency'],['Split ₹840 between 4 friends','split_bill']];
/* 55 more tools for the crowd test */
const MORE=['order','coupon','address','payment','menu','review','rider','table','invoice','offer','ticket'].flatMap(n=>[['get','Get the details of one'],['list','List every'],['update','Change an existing'],['cancel','Cancel or remove a'],['search','Search by words for a']].map(([a,d])=>({name:`${a}_${n}`,desc:`${d} ${n} of this customer.`,p:[P(n+'_id','string',`The ${n} number`),P('note','string','Extra details, if any',0)]})));

/* a very small MCP server: text in, text out, as JSON-RPC 2.0 */
function server(){let ready=false;const orders=[],ro={readOnlyHint:true},t=TOOLS();const list=[{...schema(t[0]),annotations:ro},{name:'place_order',description:'Order one dish from a restaurant. This spends money.',parameters:{type:'object',properties:{restaurant:{type:'string'},dish:{type:'string'}},required:['restaurant','dish']},annotations:{readOnlyHint:false,destructiveHint:true}}].map(({parameters,...x})=>({...x,inputSchema:parameters}));
 const text=(x,bad)=>({content:[{type:'text',text:typeof x==='string'?x:J1(x)}],isError:!!bad});
 return{orders,send:raw=>{const q=JSON.parse(raw),ok=result=>J({jsonrpc:'2.0',id:q.id,result}),no=(c,message)=>J({jsonrpc:'2.0',id:q.id,error:{code:c,message}}),a=q.params||{};
  if(q.method==='initialize')return ok({protocolVersion:'2025-11-25',capabilities:{tools:{},resources:{},prompts:{}},serverInfo:{name:'food-server',version:'1.0'}});
  if(q.method==='notifications/initialized'){ready=true;return''}
  if(!ready)return no(-32600,'say initialize first');
  if(q.method==='tools/list')return ok({tools:list});
  if(q.method==='tools/call'){if(a.name==='find_restaurant'){const r=exec(t[0],a.arguments);return ok(text(r,r.error))}if(a.name==='place_order'){const x=PLACE.find(p=>p.name===a.arguments?.restaurant),pr=x?.menu[a.arguments.dish];if(!pr)return ok(text('that dish is not on the menu',1));orders.push(a.arguments);return ok(text({order:'B'+(100+orders.length),price:pr}))}return no(-32602,'unknown tool: '+a.name)}
  if(q.method==='resources/list')return ok({resources:[{uri:'menu://kuyil-tiffin',name:'Menu of Kuyil Tiffin',mimeType:'application/json'}]});
  if(q.method==='resources/read')return ok({contents:[{uri:a.uri,mimeType:'application/json',text:J1(PLACE[0].menu)}]});
  if(q.method==='prompts/get')return ok({messages:[{role:'user',content:{type:'text',text:`Plan a dinner for ${a.arguments?.people} people in Chennai. Find places first, then compare the prices.`}}]});
  return no(-32601,'method not found')}}}

const APPS=['Food app','ChatGPT','Claude','VS Code','Office chat','College bot'],GEAR=['Orders','Maps','Payments','Calendar','Gmail','GitHub','Sheets','Weather'];
const TYPES=Object.keys(TY);

const html=()=>B.lesson('tools',{h:'Tools and MCP',say:'A model cannot open an app or press a button. It can only write. So it writes a small request, your code runs it, and the result goes back into the window.',
 dev:B.phone(B.chatUI('swiggy',{title:'Swiggy assistant',sub:'Food in Chennai',ph:'Ask for food, time or a total',hello:'What would you like?',chips:ASK.map(a=>a[0])})),
 work:`<h3>Which tool fits this message?</h3><p id="tlmsg"></p><div id="tlb"></div><p class="tl-hint" id="tlh" role="status"></p>
 <div class="tl-ed"><h3 id="tlt"></h3><label class="f"><small>Name</small><input class="num" id="tln" autocomplete="off" spellcheck="false"></label><label class="f"><small>Description. The model chooses from this</small><textarea class="num" id="tld" rows="3"></textarea></label>${ops([['good','Good description'],['poor','Poor description']],'','ds')}</div>
 <div>${src('demo','The choice here is a word count written for this lesson. A real model reads the meaning, but a poor description confuses it in the same way. The tools and the checks really run.')}</div>
 <h3>What goes back and forth</h3><div id="tls"></div><div id="tlwin"></div><div id="tlcode"></div>`,
 f:[['What it is','A tool is one of your functions, with a name, a description and a list of inputs that the model can read.'],['How it works','The model writes the name and the inputs as JSON. Your code checks them, runs the function and sends back the result.'],['Where it is used','Search, maps, payments, databases, calendars. Every agent works through tools.']]})
+B.split('Write your own tool','Give it a name, a description and inputs. The formula is its code. It joins the phone on this page as you type, so you can ask for it there.',`<div class="tl-own"><div class="fs tl-2"><label class="f"><small>Name</small><input class="num" id="owN" autocomplete="off" spellcheck="false"></label><label class="f"><small>Formula</small><input class="num" id="owF" autocomplete="off" spellcheck="false"></label></div><label class="f"><small>Description</small><input class="num" id="owD" autocomplete="off"></label><div id="owP"></div><div class="ops"><button id="owA">${ic('plus')}Add an input</button></div></div>`,
 `<h3>What the model gets</h3><pre class="tl-pre" id="owJ" tabindex="0"></pre><h3>What the model sends</h3>${ops([['ok','Good request'],['type','Wrong type'],['miss','Missing input']],'ok','bad')}<label class="f"><small>Inputs as JSON. You can edit them</small><textarea class="num tl-ta" id="owT" rows="4" spellcheck="false"></textarea></label><div id="owR"></div>`)
+B.split('Too many tools','The model reads every description, in every message, even if it needs none of them. More tools cost more, and more of them look alike.',`${ops([[5,'5 tools'],[20,'20 tools'],[60,'60 tools']],5,'many')}<div class="rng"><label>Tools<b id="mnN"></b></label><input type="range" id="mnR" min="1" max="60" value="5" aria-label="Number of tools"></div><label class="f"><small>A message to test</small><input class="num" id="mnQ" value="Is there an offer on my last order?" autocomplete="off"></label><div class="fs tl-2">${field('Messages in a day',2000,'','id="mnM"')}${field('Price for 10 lakh tokens, ₹',25,'','id="mnP"')}</div>`,'<div id="mnO"></div>')
+B.split('MCP: one plug for every tool','Without a shared rule, each app needs its own code for each tool. MCP (Model Context Protocol) is that shared rule. A tool is wrapped once as a server, and any app that speaks MCP can use it, like one charging port for many phones.',`${ops([['no','Without MCP'],['yes','With MCP']],'no','mcp')}<div class="rng"><label>Apps<b id="mcA"></b></label><input type="range" id="mcN" min="1" max="6" value="4" aria-label="Apps"></div><div class="rng"><label>Tools<b id="mcB"></b></label><input type="range" id="mcM" min="1" max="8" value="5" aria-label="Tools"></div><dl class="tl-dl"><div><dt>Host</dt><dd>The app the person uses, with the model inside.</dd></div><div><dt>Client</dt><dd>The part of the host that talks to one server.</dd></div><div><dt>Server</dt><dd>A small program that offers tools.</dd></div></dl>`,'<div id="mcO"></div>')
+B.split('Talk to a small MCP server','A tiny server runs inside this page. Every message is JSON text, sent and answered for real. Press the buttons in order, or skip the first one and see what it says.',`<div class="ops tl-rpc">${[['init','Say hello'],['list','Ask for its tools'],['call','Find a dosa'],['order','Place an order'],['res','Read a resource'],['prompt','Get a prompt']].map(([k,t])=>`<button data-rpc="${k}">${t}</button>`).join('')}</div><label class="sw"><input type="checkbox" id="rpS" checked>Ask me before any action</label><p class="say" id="rpO" role="status"></p>${table(['A server can offer','Who starts it'],[['Tools: things to do','The model'],['Resources: things to read','The app'],['Prompts: ready messages','The person']],'tl-w')}`,'<div id="rpL"></div><div id="rpA"></div><div id="rpC"></div>')
+B.uses('Keep in mind',[['The description is the instruction','Say what the tool does and when to use it. Most wrong tool calls are fixed by a better description.'],['Reading is not acting','Let the model read freely. Anything that sends, pays, orders or deletes should wait for a person to say yes.'],['Never trust the inputs','The model can send a wrong type or an invented number. Check every request in your code before you run it.']])
+B.quizBox('Count the connections. The numbers change every time.');

const PYM=`from fastmcp import FastMCP          # pip install fastmcp

mcp = FastMCP("food-server")
MENU = {"Kuyil Tiffin": {"dosa": 70, "idli": 45, "coffee": 30}}

@mcp.tool(annotations={"readOnlyHint": True})
def find_restaurant(dish: str, max_price: int = 500) -> list[str]:
    """Find restaurants that sell a dish under a price in rupees."""
    return [n for n, m in MENU.items() if m.get(dish, 10**6) <= max_price]

@mcp.tool(annotations={"readOnlyHint": False, "destructiveHint": True})
def place_order(restaurant: str, dish: str) -> str:
    """Order one dish. This spends money."""
    return f"Ordered {dish} for Rs {MENU[restaurant][dish]}"

@mcp.resource("menu://{name}")
def menu(name: str) -> str:
    """The menu of one restaurant."""
    return str(MENU[name])

@mcp.prompt
def plan_dinner(people: int) -> str:
    return f"Plan a dinner for {people} people. Find places first."

if __name__ == "__main__":
    mcp.run()`;

function run(el){
 let T=TOOLS(),sel='delivery_time',msg=ASK[0][0],want=ASK[0][1],no=0,many=5,mcp='no',cur;
 const own=()=>T[4],byName=n=>T.find(t=>t.name===n);
 const C=B.chat(el,{stop:()=>no++,state:()=>({msg,want}),back:s=>{if(s){({msg,want}=s);draw()}},send:(t)=>go(t),chip:i=>go(ASK[i][0],i===4?own().name:ASK[i][1])});
 /* one message, all the way through */
 const solve=m=>{const r=T.map(t=>score(t,m)).sort((a,b)=>b.s-a.s),top=r[0],hit=top.s>1?top.t:null,a=hit&&args(hit,m),out=hit&&exec(hit,a);
  const say=!hit?'':out.error?(lack=>lack?`I need one more thing. What is the ${lack.n.replace(/_/g,' ')}?`:`That did not work: ${out.error}. Can you check it?`)(hit.p.find(p=>p.req&&!(p.n in a))):hit.say(out,a);return{r,hit,a,out,say}};
 async function go(m,w=''){const me=++no;C.clear();msg=m;want=w;cur=solve(m);C.say('me',esc(m));draw();const d=C.dots();await wait(500);if(me!==no)return;
  if(!cur.hit){d.remove();C.stream('No tool fits that, so I can only chat. Ask me for a dish, a delivery time, a sum, a currency or a bill to split.',{ms:14});return}
  d.remove();C.say('sys',`Using ${esc(cur.hit.name)}`);const e=C.dots();await wait(650);if(me!==no)return;e.remove();
  if(Array.isArray(cur.out)&&cur.out.length)C.say('bot',`<div class="tl-pl">${cur.out.map(x=>`<div><b>${x.name}</b><span>${ic('star','fill')}${x.stars}</span><small>${x.area}</small><em>₹${x.price}</em></div>`).join('')}</div>`);
  await C.stream(cur.say,{ms:14})}
 function draw(){cur=solve(msg);const{r,hit,a,out,say}=cur,max=Math.max(...r.map(x=>x.s),1),t=byName(sel)||T[1];
  $('#tlmsg',el).innerHTML=`"${esc(msg)}"`;
  $('#tlb',el).innerHTML=bars(T.map(t=>{const x=r.find(y=>y.t===t);return[`<code>${esc(t.name)}</code>`,x.s/max,fmt(x.s,0)]}),{sel:hit?T.indexOf(hit):-1,at:'tool',max:1});
  $$('[data-tool]',el).forEach((b,i)=>b.setAttribute('aria-label',`Edit ${T[i].name}`));
  const w=byName(want),h=r[0].hit.map(([x,k])=>`${esc(x)} ${k}`).join(', ');
  $('#tlh',el).innerHTML=!hit?'No tool has 2 points or more, so the model answers without one.':w&&w!==hit?`<b class="err">Wrong tool.</b> This needs <code>${esc(want)}</code>, but its description says too little. Edit it below and the choice changes.`:`<code>${esc(hit.name)}</code> has the most points. Words that matched: ${h}. A word in the name gives 2 points, in the description 1.`;
  $('#tlt',el).innerHTML=`Edit <code>${esc(t.name)}</code>`;for(const[i,x]of[['#tln',t.name],['#tld',t.desc]])if($(i,el)!==document.activeElement){$(i,el).value=x;$(i,el).removeAttribute('aria-invalid')}
  press(el,'ds',t.desc===(t.good??TOOLS()[T.indexOf(t)].desc)?'good':t.desc===(t.poor||'Helper.')?'poor':'');
  $('#tls',el).innerHTML=steps([['The model gets the list of tools',`<pre class="tl-pre" tabindex="0">${esc(J(schema(hit||t)))}</pre>`,`This is one of the ${T.length}. It is only text, and it uses ${TK.count(J1(schema(hit||t)))} tokens.`],hit&&['The model writes a request',`<pre class="tl-pre" tabindex="0">${esc(J({name:hit.name,args:a}))}</pre>`,'It stops here and waits. It has not run anything.'],hit&&['Your code checks it and runs it',`<pre class="tl-pre ${out.error?'bad':''}" tabindex="0">${esc(J(out))}</pre>`,out.error?'The check failed, so the error goes back to the model.':'A real result from the code in this page.'],hit&&['The model reads the result and answers',esc(say)]]);
  win($('#tlwin',el),{parts:[{k:'rules',name:'Rules',text:'You help people order food in Chennai. Use a tool when you need a fact. Never guess a price or a time.'},{k:'tools',name:`Tools (${T.length})`,text:T.map(t=>J1(schema(t))).join('\n')},{k:'chat',name:'Chat',text:msg},hit&&{k:'answer',name:'Its request',text:J1({name:hit.name,args:a})},hit&&{k:'docs',name:'Tool result',text:J1(out)}]});
  const c=hit||t;$('#tlcode',el).innerHTML=code(`from google import genai
from google.genai import types

tool = ${J(schema(c))}

client = genai.Client()
config = types.GenerateContentConfig(
    tools=[types.Tool(function_declarations=[tool])])
r = client.models.generate_content(model="gemini-flash-latest",
    contents="${msg.replace(/["\\]/g,'')}", config=config)

for call in r.function_calls or []:
    print(call.name, call.args)      # a request. Your code must run it`,'Give this tool to Gemini in Python')}

 /* your own tool */
 const good=()=>Object.fromEntries(own().p.map((p,i)=>[p.n,p.t==='string'?'Adyar':p.t==='boolean'?true:[840,4,2][i]??5]));
 const ownRows=()=>{const t=own();$('#owN',el).value=t.name;$('#owF',el).value=t.f;$('#owD',el).value=t.desc;$('#owP',el).innerHTML=t.p.map((p,i)=>`<div class="tl-pr"><input class="num" data-pn="${i}" value="${esc(p.n)}" aria-label="Input ${i+1} name" autocomplete="off" spellcheck="false"><select class="sel" data-pt="${i}" aria-label="Input ${i+1} type">${TYPES.map(x=>`<option ${x===p.t?'selected':''}>${x}</option>`).join('')}</select><label class="sw"><input type="checkbox" data-pq="${i}" ${p.req?'checked':''}>Needed</label><button data-px="${i}" aria-label="Remove input ${i+1}" ${t.p.length<2?'disabled':''}>${ic('x')}</button></div>`).join('');$('#owA',el).disabled=t.p.length>2};
 const ownDraw=()=>{$('#owJ',el).textContent=J(schema(own()));ownTest();draw();crowd()};
 const fill=k=>{const a=good(),p=own().p.find(x=>x.t!=='string')||own().p[0],W={4:'four',840:'eight hundred'};press(el,'bad',k);if(k==='type')a[p.n]=p.t==='string'?5:'a lot';if(k==='type'&&own().p[1]?.t==='integer')Object.assign(a,good(),{[own().p[1].n]:W[good()[own().p[1].n]]||'four'});if(k==='miss')delete a[own().p.at(-1).n];$('#owT',el).value=J(a);ownTest()};
 const ownTest=()=>{const t=own(),i=$('#owT',el);let a;try{a=JSON.parse(i.value);i.removeAttribute('aria-invalid')}catch(e){i.setAttribute('aria-invalid','true');$('#owR',el).innerHTML='<p class="err">This is not valid JSON, so your code cannot even read it. Check the quotes, commas and brackets.</p>';return}
  const e=check(t,a),r=exec(t,a),miss=t.p.filter(p=>p.req&&!(p.n in Object(a)));
  $('#owR',el).innerHTML=steps([['Check it against the list of inputs',e.length?e.map(x=>`<span class="err">${esc(x)}</span>`).join('<br>'):r.error?`The inputs fit, but the formula failed: <span class="err">${esc(r.error)}</span>`:'Every input is there, with the right type.'],
   r.error?['Send the error back',`<pre class="tl-pre bad" tabindex="0">${esc(J({error:r.error}))}</pre>`,'The function did not run. The model can read this and try again.']:['Run the formula',`${esc(t.f)} = ${v(r.answer,'r')}`],
   r.error&&e.length&&(miss.length?['What a good model does next',`Ask the person for the missing input, <code>${esc(miss[0].n)}</code>.`,'It should not invent a value.']:['What a good model does next','Write the request again with the right type. Press <b>Good request</b> to see it.'])])};

 /* many tools */
 function crowd(){const all=[...T,...MORE].slice(0,many),q=$('#mnQ',el).value,per=num($('#mnM',el)),pr=num($('#mnP',el)),n=TK.count(all.map(t=>J1(schema(t))).join('\n')),r=all.map(t=>score(t,q)).sort((a,b)=>b.s-a.s),near=r.filter(x=>x.s>=r[0].s-1&&x.s>0).length;press(el,'many',many);$('#mnN',el).textContent=many;$('#mnR',el).value=many;
  $('#mnO',el).innerHTML=`${meter('Tokens for descriptions, in every message',n,8000,'','b')}${per!==null&&pr!==null&&per>=0&&pr>=0?steps([['In a day',`${v(n,'b',0)} tokens × ${v(per,'a',0)} messages = ${v(n*per,'',0)} tokens`],['The cost',`${v(n*per,'',0)} ÷ 10,00,000 × ₹${v(pr)} = ${v(inr(n*per/1e6*pr,2),'r')} a day`,'Only for the descriptions. The questions and answers are extra. The price is an example.']]):'<p class="err">Type the number of messages and the price.</p>'}<h3>How sure is the choice?</h3>${r[0].s?bars(r.slice(0,6).map(x=>[`<code>${esc(x.t.name)}</code>`,x.s/r[0].s,fmt(x.s,0)]),{max:1,sel:0}):'<p class="note">No word of this message is in any description.</p>'}<p class="note">${r[0].s<2?'No tool has 2 points, so the model would answer without one.':near>1?`${v(near,'r')} tools are within one point of the top. They look almost the same to the model, so it can easily pick the wrong one.`:near?'Only one tool stands out, so the choice is easy.':''}</p>`}

 /* wires */
 function wires(){const n=+$('#mcN',el).value,m=+$('#mcM',el).value,yes=mcp==='yes',H=Math.max(n,m)*48,y=(i,k)=>(H-k*48)/2+i*48+24;press(el,'mcp',mcp);$('#mcA',el).textContent=n;$('#mcB',el).textContent=m;
  const L=[];if(yes){for(let i=0;i<n;i++)L.push([0,y(i,n),50,H/2,'a']);for(let j=0;j<m;j++)L.push([50,H/2,100,y(j,m),'b'])}else for(let i=0;i<n;i++)for(let j=0;j<m;j++)L.push([0,y(i,n),100,y(j,m),'x']);
  $('#mcO',el).innerHTML=`<div class="tl-net" style="height:${H}px"><div>${APPS.slice(0,n).map(x=>`<span class="p">${x}</span>`).join('')}</div><div class="tl-mid"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" role="img" aria-label="${L.length} connections">${L.map(l=>`<path class="${l[4]}" d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>`).join('')}</svg>${yes?'<b>MCP</b>':''}</div><div>${GEAR.slice(0,m).map(x=>`<span class="q">${x}</span>`).join('')}</div></div>${steps([['Without MCP',`${v(n,'a')} apps × ${v(m,'b')} tools = ${v(n*m,yes?'':'r')} pieces of code to write`],['With MCP',`${v(n,'a')} apps + ${v(m,'b')} tools = ${v(n+m,yes?'r':'')} pieces of code to write`,n*m>n+m?`${n*m-n-m} fewer. Add one more tool and it is 1 more piece, not ${n}.`:'With so few, MCP does not save anything yet.']])}`}

 /* the server */
 const S=server(),RL=log($('#rpL',el),'Nothing has been sent yet.');let id=0,seen=null;
 const send=(method,params,note)=>{const q={jsonrpc:'2.0',...(note?{}:{id:++id}),method,...(params?{params}:{})};RL.add({k:'act',who:'Host sends',t:method,d:J(q)});const a=S.send(J1(q));if(a){const j=JSON.parse(a);RL.add({k:j.error||j.result.isError?'bad':'see',who:'Server answers',t:j.error?j.error.message:'',d:a});return j.result}};
 const DO={init(){send('initialize',{protocolVersion:'2025-11-25',capabilities:{},clientInfo:{name:'food-app',version:'1.0'}});send('notifications/initialized',null,1)},list(){seen=send('tools/list')?.tools||seen},call(){send('tools/call',{name:'find_restaurant',arguments:{dish:'dosa',max_price:100}})},res(){send('resources/read',{uri:'menu://kuyil-tiffin'})},prompt(){send('prompts/get',{name:'plan_dinner',arguments:{people:4}})},
  order(){const t=seen?.find(x=>x.name==='place_order');if(!t){RL.add({k:'think',who:'Host.',t:'It does not know this tool yet. Press <b>Say hello</b>, then <b>Ask for its tools</b>.'});return}
   if(!t.annotations.readOnlyHint&&$('#rpS',el).checked){RL.add({k:'ask',t:'The tool says <code>readOnlyHint: false</code>, so the host waits for you. Nothing has been sent.'});$('#rpA',el).innerHTML=`<div class="tl-ap"><p><b>Order 1 dosa from Kuyil Tiffin for ₹70?</b></p><button class="b1" data-ap="1">Yes, order it</button><button class="b2" data-ap="0">No</button></div>`;return}buy()}};
 const buy=()=>{send('tools/call',{name:'place_order',arguments:{restaurant:'Kuyil Tiffin',dish:'dosa'}});paid()},paid=()=>{$('#rpO',el).textContent=`Orders really placed on the server: ${S.orders.length}`};

 el.addEventListener('input',e=>{const t=e.target,D=t.dataset,okName=/^[A-Za-z_]\w*$/;
  if(t.id==='tln'||t.id==='tld'){const x=byName(sel);if(t.id==='tln'){if(!okName.test(t.value)||T.some(y=>y!==x&&y.name===t.value)){t.setAttribute('aria-invalid','true');return}t.removeAttribute('aria-invalid');if(want===x.name)want=t.value;x.name=sel=t.value}else x.desc=t.value;if(x.own)ownRows();$('#owJ',el).textContent=J(schema(own()));draw();crowd()}
  if(t.id==='owN'){if(!okName.test(t.value)||T.some(y=>!y.own&&y.name===t.value)){t.setAttribute('aria-invalid','true');return}t.removeAttribute('aria-invalid');if(want===own().name)want=t.value;if(sel===own().name)sel=t.value;own().name=t.value;ownDraw()}
  if(t.id==='owD'){own().desc=t.value;ownDraw()}if(t.id==='owF'){own().f=t.value;ownDraw()}if(t.id==='owT'){press(el,'bad','');ownTest()}
  if(D.pn){const p=own().p[+D.pn];if(!okName.test(t.value)||own().p.some(q=>q!==p&&q.n===t.value)){t.setAttribute('aria-invalid','true');return}t.removeAttribute('aria-invalid');p.n=t.value;p.d=t.value.replace(/_/g,' ');fill('ok');ownDraw()}
  if(t.id==='mnR'){many=+t.value;crowd()}if(/^mn[QMP]$/.test(t.id))crowd();if(t.id==='mcN'||t.id==='mcM')wires()});
 el.addEventListener('change',e=>{const t=e.target,D=t.dataset;if(D.pt){own().p[+D.pt].t=t.value;fill('ok');ownDraw()}if(D.pq){own().p[+D.pq].req=t.checked;ownDraw()}if(t.id==='rpS'){$('#rpA',el).innerHTML='';$('#rpO',el).textContent=t.checked?'The host will stop and ask you before an action.':'Now nobody is asked. The model can order food by itself.'}});
 el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset;
  if(D.tool){sel=T[+D.tool].name;draw();$(`[data-tool="${D.tool}"]`,el).focus({preventScroll:true})}
  if(D.ds){const t=byName(sel);t.desc=D.ds==='poor'?t.poor||'Helper.':t.good??TOOLS()[T.indexOf(t)].desc;if(t.own)ownRows();$('#tld',el).value=t.desc;$('#owJ',el).textContent=J(schema(own()));go(msg,want);crowd()}
  if(D.bad)fill(D.bad);if(b.id==='owA'){const p=own().p,n=['tip','discount','extra','part'].find(x=>!p.some(q=>q.n===x));p.push(P(n,'number',n,0));ownRows();fill('ok');ownDraw()}
  if(D.px){own().p.splice(+D.px,1);ownRows();fill('ok');ownDraw()}
  if(D.many){many=+D.many;crowd()}if(D.mcp){mcp=D.mcp;wires()}
  if(D.rpc){$('#rpA',el).innerHTML='';DO[D.rpc]()}if(D.ap){$('#rpA',el).innerHTML='';if(D.ap==='1'){RL.add({k:'ok',who:'You',t:'said yes.'});buy()}else{RL.add({k:'bad',who:'You',t:'said no. The request was never sent.'});paid()}}});
 const tk=()=>{draw();crowd()};addEventListener('tokens',tk);
 $('#rpC',el).innerHTML=code(PYM,'A server like this in Python');ownRows();fill('ok');ownDraw();wires();paid();go(msg,want);
 let q=0;B.quiz(el,()=>{const n=rnd(3,9),m=rnd(4,12),y=q++%2;return{ask:`A company has ${n} AI apps and ${m} tools. Every app must use every tool. How many pieces of code are needed ${y?'with':'without'} MCP?`,ans:y?n+m:n*m,how:steps([y?['Each app speaks MCP once, each tool is wrapped once',`${v(n,'a')} + ${v(m,'b')} = ${v(n+m,'r')}`]:['Each app needs its own code for each tool',`${v(n,'a')} × ${v(m,'b')} = ${v(n*m,'r')}`]])}});
 return()=>{no++;removeEventListener('tokens',tk)}}
LAB.tools={name:'Tools and MCP',html,run};
})();
