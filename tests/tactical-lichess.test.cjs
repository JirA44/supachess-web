'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../TACTICAL_MASTERY.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const script = scripts.find(s => s.includes('const LICHESS_THEMES='));
assert.ok(script, 'lesson script exists');
new vm.Script(script);
const { data, themes } = vm.runInNewContext(script.split('let track=')[0] + '\n;({data:DATA,themes:LICHESS_THEMES})');

test('each lesson has a unique Lichess theme and complete attack and defense quizzes', () => {
  assert.equal(new Set(data.map(d => d.id)).size, data.length);
  assert.equal(Object.keys(themes).length, data.length);
  for (const lesson of data) {
    assert.match(themes[lesson.id], /^[a-zA-Z]+$/);
    for (const mode of ['attack', 'defense']) {
      const section = lesson[mode];
      assert.ok(section.lesson && section.steps.length >= 3, lesson.id + ':' + mode);
      assert.equal(section.quiz.length, 3);
      for (const [question, choices, correct, explanation] of section.quiz) {
        assert.ok(question && explanation);
        assert.equal(choices.length, 3);
        assert.equal(new Set(choices).size, 3);
        assert.ok(Number.isInteger(correct) && correct >= 0 && correct < choices.length);
      }
    }
  }
});

test('lesson links target available local puzzle themes and Lichess resources', () => {
  const tactics = fs.readFileSync(path.join(__dirname, '../TRAINING_TACTICS.html'), 'utf8');
  for (const lesson of data) {
    assert.ok(tactics.includes('"theme": "' + lesson.id + '"'), lesson.id);
    assert.ok(tactics.includes("get('theme')"), 'local theme query is supported');
  }
  assert.ok(script.includes('LICHESS_THEMES[d.id]'));
  assert.ok(script.includes('TRAINING_TACTICS.html?theme='));
  assert.ok(html.includes('https://github.com/lichess-org/lila'));
});

test('quizzes keep independent answers and validate both tracks', () => {
  const elements = new Map(), pending = [];
  function element() {
    return { textContent:'', innerHTML:'', style:{}, dataset:{}, children:[],
      setAttribute(){}, replaceChildren(){this.children=[];},
      appendChild(child){this.children.push(child);},
      addEventListener(type, fn){this[type]=fn;} };
  }
  const document = {
    getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id);},
    querySelector(){return element();}, querySelectorAll(){return [];},
    createElement(){return element();}
  };
  const storage = new Map();
  const context = vm.createContext({document, localStorage:{
    getItem:k=>storage.get(k)||null, setItem:(k,v)=>storage.set(k,v)
  }, setTimeout:fn=>pending.push(fn), confirm:()=>true});
  vm.runInContext(script,context);
  function correct(id) {
    const index=vm.runInContext('quizSessions.get('+JSON.stringify(id)+').displayedCorrect',context);
    elements.get('answers-'+id).children[index].click();
  }
  correct('fork');
  correct('pin');
  while(pending.length)pending.shift()();
  correct('fork');
  while(pending.length)pending.shift()();
  correct('fork');
  assert.ok(JSON.parse(storage.get('supachess-tactical-mastery-v1')).mastered.includes('fork:attack'));
  vm.runInContext('setTrack("defense")',context);
  for(let i=0;i<3;i++){correct('xray');while(pending.length)pending.shift()();}
  assert.ok(JSON.parse(storage.get('supachess-tactical-mastery-v1')).mastered.includes('xray:defense'));
});
