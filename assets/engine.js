// Runs the Code nodes from the exported n8n workflows on an in-memory copy of the Google Sheet.
// Google, Gmail and Gemini are simulated here. The checking, planning, grading and report code is the workflow's own.
(() => {
  const flows = globalThis.MOZAKRA_FLOWS;
  const codeOf = name => {
    for (const f of flows) { const n = f.nodes.find(n => n.name === name && n.code); if (n) return n.code; }
    throw new Error('No Code node called ' + name);
  };
  const wrap = rows => rows.map(json => ({ json }));
  const list = items => ({ first: () => items[0], all: () => items });

  function run(name, { input = [{}], refs = {}, now = Date.now() } = {}) {
    class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }
    const $ = ref => { if (!(ref in refs)) throw new Error(`${name} reads "${ref}", which the demo did not provide`); return list(wrap(refs[ref])); };
    return new Function('$input', '$', 'Date', codeOf(name))(list(wrap(input)), $, Clock).map(i => i.json);
  }

  const DAY = 864e5;
  function createWorld({ start = Date.now(), students = [{ student_id: 'STU-001', name: 'Mona', email: 'mona@example.com', active: 'TRUE' }], perQuiz = 5 } = {}) {
    const t = {
      Settings: [['teacher_email', 'teacher@example.com'], ['quiz_form_url', 'https://your-n8n.example.com/form/quiz'], ['course_name', 'n8n Automation'], ['questions_per_quiz', String(perQuiz)]].map(([key, value]) => ({ key, value })),
      Students: students, Lectures: [], Questions: [], Cards: [], Quizzes: [],
    };
    const world = { now: start, tables: t, nextDay() { world.now += DAY; } };

    world.lecture = gemini => {
      const at = { now: world.now };
      const checked = run('Validate Questions', { ...at, input: [gemini], refs: { 'Upload Lecture': [{ name: 'Lecture.pdf' }] } })[0];
      const lecture_id = 'LEC-' + world.now;
      t.Lectures.push({ lecture_id, title: checked.lecture_title, created_at: new Date(world.now).toISOString() });
      const questions = run('Prepare Question Rows', { ...at, refs: { 'Validate Questions': [checked], 'Save Lecture Record': [{ lecture_id }] } });
      t.Questions.push(...questions);
      t.Cards.push(...run('Build Student Cards', { ...at, input: t.Students, refs: { 'Prepare Question Rows': questions } }));
      return checked;
    };

    world.morning = () => {
      const at = { now: world.now };
      const plans = run('Plan Quizzes', { ...at, refs: { 'Read Settings': t.Settings, 'Read Students': t.Students, 'Read Cards': t.Cards, 'Read Questions': t.Questions, 'Read Past Quizzes': t.Quizzes } })
        .map((q, i) => ({ ...q, token: `demo${world.now}${String(i).padStart(4, '0')}` }));
      for (const { quiz_id, student_id, token, questions_json, score, status, created_at } of plans) t.Quizzes.push({ quiz_id, student_id, token, questions_json, score, status, created_at });
      return run('Write Quiz Emails', { ...at, refs: { 'Make Secret Token': plans } }).map((mail, i) => ({ ...mail, token: plans[i].token }));
    };

    world.open = token => run('Build Quiz Page', { now: world.now, refs: { 'Open Quiz Link': [{ t: token }], 'Find Quiz': t.Quizzes.filter(q => q.token === token), 'Read Quiz Questions': t.Questions } })[0];

    world.submit = (page, letters) => {
      const answers = Object.fromEntries(page.questions.map((q, i) => [q.label, letters[i] && `${letters[i]}) ${q.options[letters[i]]}`]));
      const graded = run('Grade Quiz', { now: world.now, refs: { 'Build Quiz Page': [page], 'Quiz Page': [answers], 'Check Quiz Again': t.Quizzes.filter(q => q.token === page.token), 'Read My Cards': t.Cards.filter(c => c.student_id === page.student_id) } })[0];
      if (!graded?.open) return graded;
      Object.assign(t.Quizzes.find(q => q.token === page.token), { score: graded.score, status: graded.status });
      for (const m of graded.moves) Object.assign(t.Cards.find(c => c.card_id === m.card_id), m);
      return graded;
    };

    world.report = () => run('Build Weekly Report', { now: world.now, refs: { 'Get Report Settings': t.Settings, 'Get Report Students': t.Students, 'Get Quizzes': t.Quizzes, 'Get Cards': t.Cards, 'Get Questions': t.Questions, 'Get Lectures': t.Lectures } })[0];
    return world;
  }

  // One question through the real checker. Eight good ones go with it, because the node needs at least 8 to pass.
  function check(question, good) {
    const r = run('Validate Questions', { input: [{ questions: [...good.slice(0, 8), question] }], refs: { 'Upload Lecture': [{ name: 'x' }] } })[0];
    return r.rejected_questions.at(-1)?.reason ?? null;
  }

  globalThis.Mozakra = { run, createWorld, check, flows };
})();
