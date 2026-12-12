// Runs the real Code nodes from workflows/.  node --test tests/workflows.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../assets/data.js';
import '../assets/lecture.js';
import '../assets/engine.js';
const { createWorld, check, flows } = globalThis.Mozakra;
const lecture = globalThis.MOZAKRA_LECTURE;
const good = lecture.questions.filter(q => q.topic !== 'Weak');
const start = Date.parse('2026-12-12T05:00:00Z'); // 07:00 in Cairo
const fresh = opts => { const w = createWorld({ start, ...opts }); w.lecture(lecture); return w; };
const key = page => page.questions.map(q => q.correct_answer);
const wrong = page => page.questions.map(q => 'ABCD'.replace(q.correct_answer, '')[0]);

test('the checker drops weak questions and keeps the rest', () => {
  const r = createWorld({ start }).lecture(lecture);
  assert.equal(r.valid_questions_count, 12); assert.equal(r.rejected_questions_count, 2);
  assert.equal(check(good[0], good.slice(1)), null);
  assert.equal(check({ ...good[0], option_d: '' }, good.slice(1)).hasAllFour, false);
  assert.equal(check({ ...good[0], option_d: good[0].option_a }, good.slice(1)).hasDuplicateOptions, true);
  assert.equal(check({ ...good[0], option_d: 'All of the above' }, good.slice(1)).hasForbiddenOption, true);
  assert.equal(check({ ...good[0], correct_answer: 'E' }, good.slice(1)).hasValidAnswer, false);
});
test('fewer than 8 good questions stops the lecture', () => {
  assert.throws(() => createWorld({ start }).lecture({ ...lecture, questions: good.slice(0, 7) }), /Quality gate/);
});
test('a student gets one quiz a day, and inactive students get none', () => {
  const w = fresh({ students: [{ student_id: 'S1', name: 'A', email: 'a@example.com', active: 'TRUE' }, { student_id: 'S2', name: 'B', email: 'b@example.com', active: 'FALSE' }] });
  const mails = w.morning();
  assert.deepEqual(mails.map(m => m.to), ['a@example.com']); assert.equal(w.morning().length, 0);
});
test('right answers move up a box, wrong answers go to box 1 and come back tomorrow', () => {
  const w = fresh();
  let page = w.open(w.morning()[0].token);
  assert.equal(page.questions.length, 5);
  const answers = key(page); answers[0] = wrong(page)[0];
  const r = w.submit(page, answers);
  assert.equal(r.score, '4/5');
  assert.deepEqual(r.moves.map(m => [m.box, m.next_review]), [[1, '2026-12-13'], ...Array(4).fill([2, '2026-12-15'])]);
  w.nextDay(); page = w.open(w.morning()[0].token);
  assert.equal(page.questions[0].question_id, w.tables.Cards.find(c => c.wrong_count === 1).question_id, 'the missed question comes first');
});
test('boxes wait 1, 3, 7 and 14 days and stop at box 4', () => {
  const w = fresh({ perQuiz: 12 }), id = w.tables.Cards[0].card_id, seen = [];
  for (let d = 0; d < 45; d++, w.nextDay()) {
    const mail = w.morning()[0]; if (!mail) continue;
    const page = w.open(mail.token), m = w.submit(page, key(page)).moves.find(m => m.card_id === id);
    if (m) seen.push([d, m.box]);
  }
  assert.deepEqual(seen, [[0, 2], [3, 3], [10, 4], [24, 4], [38, 4]]);
});
test('a finished quiz, a second tab and a wrong link are all refused', () => {
  const w = fresh(), { token } = w.morning()[0], tab1 = w.open(token), tab2 = w.open(token);
  w.submit(tab1, key(tab1));
  const cards = JSON.stringify(w.tables.Cards);
  assert.equal(w.submit(tab2, wrong(tab2)).open, false); assert.equal(JSON.stringify(w.tables.Cards), cards);
  assert.match(w.open(token).title, /already finished/); assert.match(w.open('nope').title, /does not work/);
});
test('an unanswered page changes nothing', () => {
  const w = fresh(), page = w.open(w.morning()[0].token);
  assert.equal(w.submit(page, []), undefined); assert.equal(w.tables.Quizzes[0].status, 'PENDING');
});
test('the Friday report counts scores and finds the hardest question', () => {
  const w = fresh(), page = w.open(w.morning()[0].token), a = key(page); a[2] = wrong(page)[2];
  w.submit(page, a);
  const r = w.report();
  assert.deepEqual([r.sent, r.done, r.average], [1, 1, 80]);
  assert.equal(r.hardest[0].question, page.questions[2].question_text); assert.equal(r.weakest[0].title, lecture.lecture_title);
});
test('assets/data.js matches the workflow files, and they hold no private data', () => {
  for (const f of flows) {
    const raw = fs.readFileSync(new URL(`../workflows/${f.file}.json`, import.meta.url), 'utf8'), w = JSON.parse(raw);
    for (const n of f.nodes.filter(n => n.code)) assert.equal(n.code, w.nodes.find(x => x.name === n.name).parameters.jsCode);
    assert.doesNotMatch(raw, /[\w.+-]+@[\w-]+\.\w+|ngrok|"credentials"|AIza|spreadsheets\/d/);
    assert.match(raw, /YOUR_GOOGLE_SHEET_ID/);
  }
});
