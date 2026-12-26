/* A made-up college for the lesson on more RAG types: 16 handbook passages, 3 website notices, 8 photos and a table picture, a hand-made meaning table, facts for a graph, and the search sums. No model is used here. */
(function(){
const DOC=[
['d1','Hostel gate','The hostel gate closes at 10 pm. Come in late and you pay a fine of ₹50 to the warden.'],
['d2','Library','Keep what you borrow for 14 days. After the due date you pay ₹2 a day until it is back.'],
['d3','Second valuation','Use form EX-204 to have an answer paper marked again. It costs ₹700 and is open for 10 days after the results.'],
['d4','Attendance','You need 75% attendance to write the semester exam. With a doctor\'s letter, 65% is enough.'],
['d5','Fee waiver','Half of the tuition is waived when a family earns less than ₹2.5 lakh a year. Apply at the accounts office before 31 July.'],
['d6','Exam fee','Pay the exam fee by the 5th of the month. A late payment adds a fine of ₹200.'],
['d7','Bus pass','The college bus fee for 2024 is ₹9,000 a year. Renew the pass late and a fine of ₹100 is added.'],
['d8','Canteen','The canteen opens at 7:30 am. Lunch is served from 12 to 2 pm and costs ₹60.'],
['d9','Staff: Meena','Meena works in the Vision Lab on the second floor.'],
['d10','Staff: Farhan','Farhan works in the Vision Lab and looks after the cameras.'],
['d11','Staff: Divya','Divya works in the Vision Lab on two days a week.'],
['d12','Staff: Selvam','Selvam works in the Robotics Lab and keeps the drones.'],
['d13','Course: Image Processing','Image Processing is taught by Farhan on Monday.'],
['d14','Course: Deep Learning','Deep Learning is taught by Divya on Friday.'],
['d15','Course: Python Basics','Python Basics is taught by Meena on Thursday.'],
['d16','Course: Control Systems','Control Systems is taught by Selvam on Tuesday.']];
const WEB=[['n1','Notice: bus fee 2026','The college bus fee for 2026 is ₹11,500 a year. Pay it by 20 June.'],['n2','Notice: Pongal','The college is closed on 14 and 15 January for Pongal.'],['n3','Notice: hackathon 2026','Teams of four can register till 2 March 2026. The fee is ₹200 a team.']];
const PIC=[['p1','marina-beach','Marina Beach in Chennai, where the student beach clean-up was held.'],['p2','auto-rickshaw','An auto rickshaw on a city road, used in the Image Processing course.'],['p3','masala-dosa','Masala dosa with chutney, the Friday special in the canteen.'],['p4','golden-retriever','A golden retriever, the dog that visits the campus before exams.'],['p5','hawa-mahal','Hawa Mahal in Jaipur, the first stop of the north India tour.'],['p6','chennai-metro','A Chennai Metro train, from the industrial visit to the depot.'],['p7','kolam','A kolam drawn at the main gate for Pongal.'],['p8','taj-mahal','Taj Mahal in Agra, the last stop of the north India tour.'],['p9','','Exam timetable, a picture of a printed table. Maths, 4 May, 10 am, Hall 2. Physics, 6 May, 10 am, Hall 3. Python, 8 May, 2 pm, Hall 5.']];
const TAB=[['Maths','4 May','10 am','Hall 2'],['Physics','6 May','10 am','Hall 3'],['Python','8 May','2 pm','Hall 5']];
/* the hand-made meaning table: a real system gets hundreds of these numbers from an embedding model */
const MEAN={hostel:'hostel residence room warden building stay',closing:'close closes closed shut lock open opens gate door',time:'time night late due date overdue pm am hour',money:'fee fine pay cost costs charge price money tuition earn earns income payment',exam:'exam test paper valuation mark marked marks result results semester answer',books:'book library borrow lend read',work:'work works job staff office employed',lab:'lab camera robot robotics drone vision',course:'course subject class taught teach teaches teacher learning basics',travel:'bus metro train trip visit tour stop pass depot',food:'canteen lunch food eat dosa chutney breakfast mess',help:'help waiver waived scholarship support concession cut',health:'doctor ill sick medical fever letter',photo:'photo picture image poster show',sea:'beach sea sand shore clean-up marina',festival:'pongal kolam festival holiday'};
const QS=[
{k:'Exact code',q:'What is form EX-204 for?',need:['d3'],a:'Form EX-204 is for having an answer paper marked again. It costs ₹700.',rw:['What do I use EX-204 for?','EX-204 form purpose','Which request needs form EX-204?']},
{k:'Other words',q:'When does the student residence lock its doors?',need:['d1'],a:'The hostel gate closes at 10 pm.',rw:['When does the hostel gate close?','Hostel closing time at night','What time are the hostel doors shut?']},
{k:'Crowded',q:'How much is the fine for a late book?',need:['d2'],a:'After the due date you pay ₹2 a day until the book is back.',mis:{d1:'The fine is ₹50.'},rw:['What do I pay when a library book is overdue?','Library book after the due date, cost for each day','How much is the fine for a late book?']},
{k:'Vague',q:'My father lost his job. What can I do?',need:['d5'],a:'Half of the tuition is waived when the family earns less than ₹2.5 lakh a year. Apply at the accounts office before 31 July.',rw:['Can I get help with my tuition fee?','Is tuition waived when the family income is low?','How do I apply for a fee waiver?']},
{k:'Linked facts',q:'Which courses are taught by someone who works in the same lab as Meena?',need:['d9','d10','d11','d13','d14'],a:'Image Processing, taught by Farhan, and Deep Learning, taught by Divya. Both work in the Vision Lab with Meena.',mis:{d15:'Python Basics is taught by Meena. The notes do not say who else teaches.'},rw:['Who works in the same lab as Meena?','Which courses do people in the Vision Lab teach?','Courses taught by staff who share a lab with Meena']},
{k:'Photo',q:'Show the photo of the beach clean-up.',need:['p1'],a:'Here is the photo. It shows Marina Beach in Chennai, where the student beach clean-up was held.',rw:['Picture of the beach cleaning day','Photo of students at Marina Beach','Beach clean-up picture']},
{k:'New fact',q:'What is the bus fee for 2026?',need:['n1'],a:'The college bus fee for 2026 is ₹11,500 a year. Pay it by 20 June.',mis:{d7:'The notes give ₹9,000, but that is for 2024. They do not give a fee for 2026.'},rw:['How much is the college bus in 2026?','2026 bus pass cost','Bus fee for the year 2026']}];
const FACTS=`Meena | works in | Vision Lab
Farhan | works in | Vision Lab
Divya | works in | Vision Lab
Selvam | works in | Robotics Lab
Farhan | teaches | Image Processing
Divya | teaches | Deep Learning
Meena | teaches | Python Basics
Selvam | teaches | Control Systems`;
const ALL={};DOC.forEach(([id,t,x])=>ALL[id]={id,t,x,s:'handbook'});WEB.forEach(([id,t,x])=>ALL[id]={id,t,x,s:'website'});PIC.forEach(([id,f,x])=>ALL[id]={id,t:f?'Photo: '+x.split(/[,.]/)[0]:'Table picture: exam timetable',x,s:'photos',f});
const SET={book:DOC.map(d=>d[0]),web:WEB.map(d=>d[0]),pics:PIC.map(d=>d[0])};SET.both=[...SET.book,...SET.pics];
const STOP=new Set('a an the is are was were be to of in on at by for from with and or its it i you my his her he she who which what when where why how much many does do did can could that this as so if there me we our your any not no have has will would same after before until till get after'.split(' '));
const stem=w=>/\d/.test(w)?w:w.length>4&&/[^s]s$/.test(w)?w.slice(0,-1):w;
const words=s=>(String(s).toLowerCase().match(/[a-z0-9₹%]+(?:[-.,:][a-z0-9]+)*/g)||[]).filter(w=>!STOP.has(w)).map(stem);
const CON={};Object.entries(MEAN).forEach(([c,l])=>l.split(' ').forEach(w=>CON[stem(w)]=c));
const text=id=>ALL[id].s==='photos'?ALL[id].x:ALL[id].t+' '+ALL[id].x;
/* keyword search: BM25 */
const kw=(q,set)=>{const D=set.map(id=>({id,w:words(text(id))})),N=D.length,avg=D.reduce((a,d)=>a+d.w.length,0)/N,Q=[...new Set(words(q))];
 return D.map(d=>({id:d.id,s:Q.reduce((a,w)=>{const f=d.w.filter(x=>x===w).length;if(!f)return a;const n=D.filter(x=>x.w.includes(w)).length,idf=Math.log(1+(N-n+.5)/(n+.5));return a+idf*f*2.2/(f+1.2*(.25+.75*d.w.length/avg))},0)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s)};
/* meaning search: count the ideas in the meaning table, then cosine */
const vec=s=>{const v={};words(s).forEach(w=>{const c=CON[w];if(c)v[c]=(v[c]||0)+1});return v};
const cos=(a,b)=>{let d=0,x=0,y=0;for(const k in a){d+=a[k]*(b[k]||0);x+=a[k]**2}for(const k in b)y+=b[k]**2;return x&&y?d/Math.sqrt(x*y):0};
const mean=(q,set)=>{const v=vec(q);return set.map(id=>({id,s:cos(v,vec(text(id)))})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s)};
/* join any number of lists: 1/(60+rank) for each list a passage is in, added up */
const rrf=(lists,k=60)=>{const m={};lists.forEach((l,i)=>l.forEach((x,r)=>{(m[x.id]??={id:x.id,s:0,r:lists.map(()=>0)}).r[i]=r+1;m[x.id].s+=1/(k+r+1)}));return Object.values(m).sort((a,b)=>b.s-a.s)};
const hyb=(q,set)=>{const a=kw(q,set).slice(0,10),b=mean(q,set).slice(0,10);return{a,b,f:rrf([a,b])}};
/* reads one question with one passage: 1 for the same word, 0.6 for the same idea, 0 for nothing, then times the share of words covered. Codes and years must be there */
const pair=(q,id)=>{const Q=[...new Set(words(q))],W=new Set(words(text(id))),C=new Set([...W].map(w=>CON[w]).filter(Boolean)),p=Q.map(w=>[w,W.has(w)?1:CON[w]&&C.has(CON[w])?.6:0]),gone=p.filter(([w,x])=>/\d/.test(w)&&x<1).map(x=>x[0]);const hit=p.filter(x=>x[1]).length,s=Q.length?p.reduce((a,x)=>a+x[1],0)/Q.length*hit/Q.length:0;return{id,p,s,hit,gone,ok:!gone.length&&s>=.3}};
/* swap words for others with the same meaning, for a question the student types */
const swap=q=>[1,2].map(n=>q.replace(/[a-z-]+/gi,w=>{const c=CON[stem(w.toLowerCase())];if(!c)return w;const l=MEAN[c].split(' '),i=l.indexOf(w.toLowerCase());return l[(i+n+l.length)%l.length]})).filter((x,i,a)=>x!==q&&a.indexOf(x)===i);
/* the graph */
const facts=t=>t.split('\n').map(l=>l.split('|').map(x=>x.trim())).filter(l=>l.length===3&&l.every(Boolean)&&/^(works in|teaches)$/.test(l[1]));
const walk=(F,who)=>{const lab=F.filter(f=>f[0]===who&&f[1]==='works in').map(f=>f[2]),mates=F.filter(f=>f[1]==='works in'&&lab.includes(f[2])&&f[0]!==who).map(f=>f[0]),c=F.filter(f=>f[1]==='teaches'&&mates.includes(f[0])).map(f=>f[2]),used=[F.filter(f=>f[0]===who&&f[1]==='works in'),F.filter(f=>f[1]==='works in'&&lab.includes(f[2])&&f[0]!==who),F.filter(f=>f[1]==='teaches'&&mates.includes(f[0]))];return{who,lab,mates,c,used}};
window.RT={DOC,WEB,PIC,TAB,MEAN,QS,FACTS,ALL,SET,words,vec,cos,kw,mean,rrf,hyb,pair,swap,facts,walk,CON};
})();
