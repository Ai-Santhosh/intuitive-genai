/* A small, real coding harness, used by the lessons "Harness" and "Weak or strong".
   The parts are written to be read: the lesson shows their own source on screen. Only the model's choices come from outside (a written policy). */
(function(){
const memo=new Map(),SEEN={ready:false};
const count=s=>{if(SEEN.ready!==B.TK.ready()){SEEN.ready=B.TK.ready();memo.clear()}let c=memo.get(s);if(c===undefined)memo.set(s,c=B.TK.count(s));return c};

// 1. The loop: ask the model, do what it asks, show it the result, ask again
function* loop(run, model) {
  while (true) {
    const end = stopRule(run);
    if (end) return { how: 'stopped', say: end };

    const view = buildContext(run);
    const move = model(view);            // the only line with a model in it
    budget(run, view, move.text);
    yield { view, move };                // the page draws this turn

    if (!move.tool) {                    // the model says it has finished
      const note = review(run);
      if (!note) return { how: 'done', say: move.say };
      run.history.push(move, { k: 'docs', result: true, tool: 'review', text: note });
      yield { note };
      continue;
    }
    const result = yield* useTool(run, move);
    remember(run, move, result);
    log(run, move, result);
    yield { move, result };
  }
}

// 2. Context builder: chooses what the model sees this turn
function buildContext(run) {
  const talk = run.history.map(m => ({ ...m }));
  const top = [...run.fixed, run.on.memory && notes(run)].filter(Boolean);
  const view = [...top, run.goal, ...talk];
  const size = () => view.reduce((sum, m) => sum + count(m.text), 0);

  if (run.on.trim) {                     // nearly full: shorten old tool results
    for (const m of talk.slice(0, -2)) {
      if (size() < run.window * 0.8) break;
      if (m.result) Object.assign(m, { cut: true, text: `[old result of ${m.tool} ${m.file || ''} removed to save room]` });
    }
  }
  // too full: the oldest message falls out, and that is the goal
  while (size() > run.window && view.length > top.length + 1) view.splice(top.length, 1);
  return view;
}

// 3. Tools: the only things the model can do outside its own words
const tools = {
  list_files: run => Object.keys(run.files).map(f => `${f}, ${run.files[f].length} letters`).join('\n'),
  read_file: (run, { file }) => run.files[file] ?? `Error: there is no file called ${file}`,
  search: (run, { find }) => Object.keys(run.files).filter(f => run.files[f].includes(find)).map(f => `${f} has ${find}`).join('\n') || 'Nothing found',
  edit_file: (run, { file, from, to }) => {
    if (!run.files[file]?.includes(from)) return `Error: that old text is not in ${file}`;
    run.files[file] = run.files[file].replace(from, () => to);
    return `Changed ${file}`;
  },
  delete_file: (run, { file }) => { delete run.files[file]; return `Deleted ${file}`; },
  run_tests: function* (run) {
    if (run.flaky-- > 0) throw new Error('Timeout, the test runner did not start');
    const list = yield { tests: run.files };
    const bad = list.filter(t => !t.ok);
    if (!bad.length) return `All ${list.length} tests pass`;
    run.fails = (run.fails || 0) + 1;
    if (!run.on.errors) return 'Tests failed';
    return `${bad.length} of ${list.length} tests fail\n` + bad.map(t => `FAIL ${t.name}\n  ${t.why}`).join('\n');
  }
};

// 4. Permissions: safe tools run at once, the others need a yes first
function* permission(run, move) {
  const safe = ['list_files', 'read_file', 'search'];
  if (!run.on.ask || safe.includes(move.tool)) return '';
  const answer = yield { ask: move };    // the page asks a person or a rule, and waits
  return answer.ok ? '' : `Refused: ${answer.why}`;
}

// 5. Sandbox: other people's code runs in a separate worker with no page, no network and a time limit
function sandbox(files, start = 'test.js', limit = 2000) {
  const off = 'self.fetch = self.XMLHttpRequest = self.WebSocket = self.importScripts = undefined';
  const code = `${off}; ${runTests}; onmessage = e => postMessage(runTests(e.data.files, e.data.start));`;
  const box = new Worker(URL.createObjectURL(new Blob([code])));
  return new Promise(done => {
    const clock = setTimeout(() => {
      box.terminate();
      done([{ name: 'Time limit', ok: false, why: `stopped after ${limit / 1000} seconds` }]);
    }, limit);
    box.onmessage = e => { clearTimeout(clock); box.terminate(); done(e.data); };
    box.postMessage({ files, start });
  });
}

// 6. Memory: short notes that stay in the window when old results are removed
function remember(run, move, result) {
  const n = run.notes;
  if (move.tool === 'search') n.todo = result.split('\n').map(l => l.split(' ')[0]).filter(f => f in run.files);
  if (result.startsWith('Changed')) {
    n.done = [...new Set([...n.done, move.file])];
    n.todo = n.todo.filter(f => f !== move.file);
  }
  if (move.tool === 'run_tests') n.tests = result.replace(/\n +/g, ': ').replace(/\n/g, '. ');
}

// 7. Retries: a call that breaks for a passing reason is tried again, up to 3 times
function* useTool(run, move) {
  const no = yield* permission(run, move);
  for (let go = 1, text = no; ; go++) {
    try {
      const out = no ? text : tools[move.tool](run, move);
      text = typeof out === 'string' ? out : yield* out;
    } catch (e) {
      if (run.on.retry && go < 3) { run.retried++; yield { retry: e.message }; continue; }
      text = `Error: ${e.message}`;
    }
    run.history.push(move, { k: 'docs', result: true, tool: move.tool, file: move.file, text });
    return text;
  }
}

// 8. Budget: count every token that is sent and every token that comes back
function budget(run, view, reply) {
  run.sent = view.reduce((sum, m) => sum + count(m.text), 0);
  run.tokens += run.sent + count(reply);
  run.cost = run.tokens / 1000000 * run.price;      // price of 10 lakh tokens, in rupees
  run.turn++;
}

// 9. Logs: one line for each step, so a person can check the run later
function log(run, move, result) {
  run.log.push({ turn: run.turn, tool: move.tool, file: move.file || '', result: result.split('\n')[0], tokens: run.sent });
}

// 10. Stop rule: ends the run even when the model would go on
function stopRule(run) {
  if (!run.on.stop) return run.turn >= 40 ? 'The computer stopped it at 40 turns.' : '';
  if (run.turn >= run.maxTurns) return `All ${run.maxTurns} turns are used. A person should look.`;
  if (run.cost >= run.maxCost) return `The budget of ₹${run.maxCost} is used. A person should look.`;
  if (run.fails >= 3) return 'The tests failed 3 times. A person should look.';
  return '';
}

// A second check before "done" is accepted: numbers copied from the test into the code are a bad sign
function review(run) {
  if (!run.on.review) return '';
  const added = Object.keys(run.files).filter(f => f !== 'test.js').flatMap(f => diff(run.first[f] || '', run.files[f]).filter(d => d[0] === '+').map(d => d[1])).join('\n');
  run.tokens += count(added) + count(run.goal.text);
  run.cost = run.tokens / 1000000 * run.price;
  const copied = (added.match(/\d+/g) || []).filter(n => n.length > 1 && (run.files['test.js'] || '').match(/\d+/g)?.includes(n));
  return copied.length && run.fixes++ < 2 ? `Review: ${copied.join(' and ')} come from the test. Write a rule that works for every amount.` : '';
}

function notes(run) {
  const n = run.notes;
  const text = [`Done: ${n.done.join(', ') || 'nothing yet'}`, n.todo.length && `To do: ${n.todo.join(', ')}`, n.tests && `Last tests: ${n.tests}`].filter(Boolean).join('\n');
  return { k: 'memory', name: 'Notes', text };
}

// The test runner. It understands require, module.exports, test and equal
function runTests(files, start) {
  const out = [], loaded = {}, show = x => JSON.stringify(x);
  const test = (name, fn) => { try { fn(); out.push({ name, ok: true }); } catch (e) { out.push({ name, ok: false, why: e.message }); } };
  const equal = (got, want) => { if (show(got) !== show(want)) throw new Error(`expected ${show(want)}, got ${show(got)}`); };
  const fetch = () => { throw new Error('No network in the sandbox'); };
  const load = path => {
    const f = path.replace('./', '');
    if (!(f in files)) throw new Error(`Cannot find ${f}`);
    if (f.endsWith('.json')) return JSON.parse(files[f]);
    if (!loaded[f]) {
      loaded[f] = { exports: {} };
      new Function('require', 'module', 'test', 'equal', 'fetch', 'XMLHttpRequest', 'WebSocket', 'importScripts', files[f])(load, loaded[f], test, equal, fetch, fetch, fetch, fetch);
    }
    return loaded[f].exports;
  };
  try { load(start); } catch (e) { out.push({ name: 'The code loads', ok: false, why: e.message }); }
  return out;
}

/* line by line difference of two texts: [['=' | '-' | '+', line]] */
function diff(a, b) {
  const x = a.split('\n'), y = b.split('\n'), n = x.length, m = y.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1)), out = [];
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { out.push(['=', x[i]]); i++; j++; }
    else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) out.push(['-', x[i++]]);
    else out.push(['+', y[j++]]);
  }
  return out;
}

/* what a tool is, in the words the model gets */
const ABOUT={list_files:'list_files(): names and sizes of the files',read_file:'read_file(file): the text of one file',search:'search(find): which files have this text',edit_file:'edit_file(file, from, to): replace old text with new text',delete_file:'delete_file(file): remove one file',run_tests:'run_tests(): run test.js and return the result'};
/* a move of the model: words, and maybe one tool call */
const move=(say,tool,args={})=>{const a=Object.entries(args).map(([k,x])=>`${k}: ${JSON.stringify(x)}`).join(', ');return{k:'answer',say,tool,...args,args,text:say+(tool?`\n${tool}(${a})`:'')}};
const RULES='You are a coding agent. Work on the project in small steps. Read a file before you change it. Change only what the job needs. Say when you are done.';
/* a fresh run */
const make=o=>({turn:0,tokens:0,sent:0,cost:0,fails:0,retried:0,fixes:0,flaky:0,history:[],log:[],notes:{done:[],todo:[],tests:''},window:1500,maxTurns:14,maxCost:2,price:100,...o,files:{...o.files},first:{...o.files},
 fixed:[{k:'rules',name:'Rules',text:RULES},{k:'tools',name:'Tool list',text:(o.tools||[]).map(t=>ABOUT[t]).join('\n')||'No tools.'}],goal:{k:'chat',id:'goal',name:'The goal',text:o.job}});
/* the view, gathered into the coloured parts of B.win */
const parts=view=>{const g=(k,name,f=()=>true)=>{const l=view.filter(m=>m.k===k&&f(m));return l.length&&{k,name,text:l.map(m=>m.text).join('\n\n'),n:l.reduce((a,m)=>a+count(m.text),0)}};
 return[g('rules','Rules'),g('tools','Tool list'),g('memory','Notes (memory)'),g('chat','The goal'),g('answer','Its own steps so far'),g('docs','What the tools gave back')].filter(Boolean)};
/* run a harness to the end in one go. ask(move, run) gives {ok, why}; tests go through the same runner, kept for speed */
const kept=new Map(),testNow=files=>{const k=JSON.stringify(files);let r=kept.get(k);if(!r)kept.set(k,r=runTests(files,'test.js'));return r};
const all=(run,model,ask,see)=>{const g=loop(run,model);let send;for(;;){const{value:x,done}=g.next(send);send=undefined;if(done)return x;if(x.ask)send=ask(x.ask,run);else if(x.tests)send=testNow(x.tests);else see?.(x)}};

const S=f=>f.toString();
window.HX={loop,make,move,parts,diff,count,sandbox,runTests,testNow,all,tools,notes,
 src:{loop:S(loop),context:S(buildContext),tools:`const tools = {\n${Object.entries(tools).map(([k,f])=>`  ${k}: ${S(f)}`).join(',\n')}\n};`,ask:S(permission),box:S(sandbox),memory:S(remember),retry:S(useTool),money:S(budget),logs:S(log),stop:S(stopRule),review:S(review)}};
})();
