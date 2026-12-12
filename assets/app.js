(() => {
  const { createWorld, check, flows } = globalThis.Mozakra, LECTURE = globalThis.MOZAKRA_LECTURE;
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, calm ? 0 : ms));
  const good = LECTURE.questions.filter(q => q.topic !== 'Weak');
  const topicOf = new Map(LECTURE.questions.map(q => [q.question_text, q.topic]));
  let ar = false;
  const t = (en, arabic) => ar ? arabic : en;

  /* language: the English lives in the HTML, the Arabic in data-ar */
  const texts = [...document.querySelectorAll('[data-ar]')].map(el => [el, el.innerHTML, el.dataset.ar]);
  function setLang(on) {
    ar = on;
    document.documentElement.lang = on ? 'ar' : 'en'; document.documentElement.dir = on ? 'rtl' : 'ltr';
    for (const [el, en, arabic] of texts) el.innerHTML = on ? arabic : en;
    $('lang').textContent = on ? 'English' : 'عربي'; $('lang').lang = on ? 'en' : 'ar';
    try { localStorage.mozakraLang = on ? 'ar' : 'en'; } catch { /* private window */ }
    drawPipe(); if (pack) drawPack(); drawQuizBoxes(); drawSim(); drawPresets(); judge(); drawTabs();
  }

  const WAITS = [['every day', 'كل يوم'], ['3 days', '3 أيام'], ['7 days', '7 أيام'], ['14 days', '14 يوم']];
  const boxes = cards => WAITS.map(([en, a], i) => `<div class="box"><b>${i + 1}</b><span>${t(en, a)}</span>${cards.filter(c => Number(c.box) === i + 1).map(c => `<i class="chip" style="font-style:normal">Q${c.n}</i>`).join('')}</div>`).join('');
  const numbered = w => { const n = new Map(w.tables.Questions.map((q, i) => [q.question_id, i + 1])); return w.tables.Cards.map(c => ({ ...c, n: n.get(c.question_id) })); };

  /* flashcard */
  let fi = 0;
  const face = (sel, small, text) => { const f = $('flash').querySelector(sel); f.querySelector('small').textContent = small; f.querySelector('b').textContent = text; };
  function card() { const q = good[fi % good.length]; face('.front', q.topic, q.question_text); setTimeout(() => face('.back', q.topic, q['option_' + q.correct_answer.toLowerCase()]), calm ? 0 : 300); }
  $('flash').onclick = () => { const back = $('flash').classList.toggle('flip'); if (!back) { fi++; card(); } };

  /* 1. lecture */
  const PIPE = [
    ['PDF', 'Upload Lecture', 'Upload Lecture', 'n8n sees a new file in the folder', 'n8n يلاحظ ملف جديد في الفولدر'],
    ['TXT', 'Extract and check the text', 'قراءة النص', 'A scanned PDF with no text stops here', 'الملف الممسوح ضوئيًا من غير نص يقف هنا'],
    ['AI', 'Gemini writes the study pack', 'Gemini يكتب المذكرة', 'Summary, key terms and 14 questions', 'ملخص ومصطلحات و14 سؤال'],
    ['{ }', 'Code checks every question', 'الكود يراجع كل سؤال', 'Weak questions are dropped', 'الأسئلة الضعيفة تتشال'],
    ['DOC', 'Study pack and question bank', 'المذكرة وبنك الأسئلة', 'A Google Doc, plus a card per student for each question', 'ملف Google Doc، وكارت لكل طالب عن كل سؤال'],
    ['@', 'The teacher gets an email', 'إيميل للمدرس', 'With the link to the study pack', 'وفيه لينك المذكرة'],
  ];
  let stage = -1, pack = null;
  function drawPipe() {
    $('pipe').innerHTML = PIPE.map(([k, en, a, den, da], i) => {
      let d = t(den, da);
      if (pack && i === 3) d = t(`${pack.valid_questions_count} kept, ${pack.rejected_questions_count} dropped`, `${pack.valid_questions_count} اتقبلوا و${pack.rejected_questions_count} اترفضوا`);
      return `<li class="${i < stage ? 'ok' : i === stage ? 'run' : ''}"><em dir="ltr">${k}</em><div><b>${t(en, a)}</b><span>${d}</span></div></li>`;
    }).join('');
  }
  const REASONS = [['hasAllFour', false, 'An option is missing', 'فيه اختيار ناقص'], ['hasDuplicateOptions', true, 'Two options are the same', 'فيه اختيارين زي بعض'], ['hasForbiddenOption', true, 'Uses an “all of the above” kind of option', 'فيه اختيار من نوع "كل ما سبق"'], ['hasValidAnswer', false, 'The answer is not A, B, C or D', 'الإجابة مش A أو B أو C أو D'], ['isDuplicateQuestion', true, 'The question is empty or repeated', 'السؤال فاضي أو متكرر']];
  const reasons = r => REASONS.filter(([k, bad]) => r[k] === bad).map(([, , en, a]) => t(en, a));
  function drawPack() {
    $('pack').hidden = false;
    $('pack').innerHTML = `<div class="paper" dir="ltr" lang="en"><h3>${esc(pack.lecture_title)}</h3><p>${esc(pack.summary)}</p></div>
      <div class="terms" dir="ltr" lang="en">${pack.key_terms.map(k => `<div><b>${esc(k.term)}</b>${esc(k.definition)}</div>`).join('')}</div>
      <div class="dropped"><h3>${t('Dropped by the checker', 'أسئلة رفضها الكود')}</h3><ul class="dropped">${pack.rejected_questions.map(q => `<li><bdi lang="en">${esc(q.question_text)}</bdi><span>${reasons(q.reason).join(t(', ', '، '))}</span></li>`).join('')}</ul></div>`;
  }
  $('drop').onclick = async () => {
    $('drop').disabled = true; pack = null; $('pack').hidden = true; document.querySelector('.pdf').classList.add('in');
    for (stage = 0; stage < PIPE.length; stage++) { if (stage === 4) pack = createWorld().lecture(LECTURE); drawPipe(); await wait(650); }
    drawPipe(); drawPack(); document.querySelector('.pdf').classList.remove('in'); $('drop').disabled = false;
  };

  /* 2. today's quiz */
  let world, page, picks, at, graded;
  function newQuiz() {
    world = createWorld(); world.lecture(LECTURE);
    const mail = world.morning()[0];
    page = world.open(mail.token); picks = []; at = 0; graded = null;
    $('mailMeta').textContent = '07:00 · ' + mail.to; $('mailSubject').textContent = mail.subject;
    $('mailBody').innerHTML = mail.html; $('mailBody').querySelector('a').href = '#qcard';
    drawQuiz(); drawQuizBoxes();
  }
  function drawQuizBoxes() { $('quizBoxes').innerHTML = boxes(numbered(world)); }
  function drawQuiz() {
    const q = page.questions[at], last = at === page.questions.length - 1;
    const dots = page.questions.map((x, i) => `<i class="${graded ? (picks[i] === x.correct_answer ? 'r' : 'w') : i === at ? 'on' : ''}"></i>`).join('');
    const opts = Object.entries(q.options).map(([l, text]) => {
      const c = graded ? (l === q.correct_answer ? 'right' : l === picks[at] ? 'wrong' : '') : l === picks[at] ? 'pick' : '';
      return `<button type="button" class="opt ${c}" data-l="${l}" ${graded ? 'disabled' : `aria-pressed="${l === picks[at]}"`}><b>${l}</b>${esc(text)}</button>`;
    }).join('');
    $('qcard').innerHTML = `<div class="dots">${dots}</div><h3>${esc(q.label)}</h3>${opts}${graded ? `<p class="explain">${esc(q.explanation)}</p>` : ''}
      <div class="qnav"><button type="button" class="btn o" id="qb" ${at ? '' : 'disabled'}>Back</button>${graded ? `<strong>${graded.score}</strong>` : `<span>${picks.filter(Boolean).length} of ${page.questions.length}</span>`}<button type="button" class="btn y" id="qn" ${!graded && (last ? picks.filter(Boolean).length < page.questions.length : !picks[at]) ? 'disabled' : ''}>${graded ? (last ? 'New quiz' : 'Next') : last ? 'Check my answers' : 'Next'}</button></div>`;
    $('qcard').querySelectorAll('.opt').forEach(b => b.onclick = () => { picks[at] = b.dataset.l; drawQuiz(); $('qcard').querySelector(`[data-l=${b.dataset.l}]`).focus(); });
    $('qb').onclick = () => { at--; drawQuiz(); };
    $('qn').onclick = () => {
      if (!last) { at++; drawQuiz(); return; }
      if (graded) { newQuiz(); return; }
      graded = world.submit(page, picks); at = 0; drawQuiz(); drawQuizBoxes();
    };
  }

  /* 3. thirty days */
  let sim, hist, playing = false;
  function resetSim() { playing = false; sim = createWorld(); sim.lecture(LECTURE); hist = []; drawSim(); }
  function simDay() {
    const mail = sim.morning()[0]; let asked = 0;
    if (mail) {
      const p = sim.open(mail.token), skill = $('skill').value / 100; asked = p.questions.length;
      sim.submit(p, p.questions.map(q => Math.random() < skill ? q.correct_answer : 'ABCD'.replace(q.correct_answer, '')[0]));
    }
    hist.push({ asked, known: sim.tables.Cards.filter(c => c.box >= 3).length }); sim.nextDay();
  }
  function drawSim() {
    $('simBoxes').innerHTML = boxes(numbered(sim));
    const total = sim.tables.Cards.length, x = i => 34 + i * 16.2, y = v => 200 - v * 180 / total;
    $('simDay').textContent = hist.length; $('simKnown').textContent = `${hist.at(-1)?.known ?? 0}/${total}`; $('simAsked').textContent = hist.reduce((n, h) => n + h.asked, 0);
    $('skillOut').textContent = $('skill').value + '%';
    $('play').textContent = playing ? t('Pause', 'إيقاف') : hist.length >= 30 ? t('Play again', 'تشغيل تاني') : t('Play 30 days', 'تشغيل 30 يوم');
    $('chart').innerHTML = [0, total / 2, total].map(v => `<line x1="34" x2="516" y1="${y(v)}" y2="${y(v)}" stroke="#47439A"/><text x="26" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join('')
      + [1, 10, 20, 30].map(d => `<text x="${x(d - 1) + 6}" y="221" text-anchor="middle">${d}</text>`).join('')
      + hist.map((h, i) => `<rect x="${x(i)}" y="${y(h.asked)}" width="12" height="${200 - y(h.asked)}" rx="3" fill="#6b67c0"/>`).join('')
      + (hist.length ? `<polyline points="${hist.map((h, i) => `${x(i) + 6},${y(h.known)}`).join(' ')}" fill="none" stroke="#7EF0C8" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>` : '');
  }
  $('play').onclick = async () => {
    if (playing) { playing = false; drawSim(); return; }
    if (hist.length >= 30) resetSim();
    playing = true;
    while (playing && hist.length < 30) { simDay(); drawSim(); await wait(260); }
    playing = false; drawSim();
  };
  $('reset').onclick = resetSim; $('skill').oninput = () => { $('skillOut').textContent = $('skill').value + '%'; };

  /* 4. checker */
  const base = good[0], PRESETS = [['Good question', 'سؤال سليم', {}], ['Missing option', 'اختيار ناقص', { option_d: '' }], ['Repeated option', 'اختيار متكرر', { option_c: base.option_a }], ['All of the above', 'كل ما سبق', { option_d: 'All of the above', correct_answer: 'D' }], ['Answer E', 'الإجابة E', { correct_answer: 'E' }]];
  let preset = 3;
  const form = $('chk'), fill = i => { preset = i; for (const k of ['question_text', 'option_a', 'option_b', 'option_c', 'option_d', 'correct_answer']) form.elements[k].value = { ...base, ...PRESETS[i][2] }[k]; drawPresets(); judge(); };
  function drawPresets() { $('presets').innerHTML = PRESETS.map(([en, a], i) => `<button type="button" aria-pressed="${i === preset}">${t(en, a)}</button>`).join(''); [...$('presets').children].forEach((b, i) => b.onclick = () => { fill(i); $('presets').children[i].focus(); }); }
  function judge() {
    const r = check(Object.fromEntries(new FormData(form)), good.slice(1)), bad = r && reasons(r);
    $('stamp').className = 'stamp' + (r ? '' : ' ok'); $('stamp').textContent = r ? t('Dropped', 'مرفوض') : t('Kept', 'مقبول');
    $('why').innerHTML = (bad ?? [t('Goes into the question bank, with a card for every student.', 'يدخل بنك الأسئلة، ومعاه كارت لكل طالب.')]).map(x => `<li>${x}</li>`).join('');
  }
  form.oninput = () => { if (preset !== -1) { preset = -1; drawPresets(); } judge(); }; form.onsubmit = e => e.preventDefault();

  /* 5. Friday report, from a made-up week */
  function drawReport() {
    const names = ['Mona', 'Omar', 'Salma', 'Karim'], skills = [.9, .75, .6, .45];
    const w = createWorld({ start: Date.now() - 6 * 864e5, students: names.map((name, i) => ({ student_id: 'STU-' + i, name, email: name.toLowerCase() + '@example.com', active: 'TRUE' })) });
    w.lecture(LECTURE);
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let d = 0; d < 7; d++) {
      for (const mail of w.morning()) { const p = w.open(mail.token); if (rnd() > .85) continue; const s = skills[p.student_id.at(-1)]; w.submit(p, p.questions.map(q => rnd() < s ? q.correct_answer : 'ABCD'.replace(q.correct_answer, '')[0])); }
      if (d < 6) w.nextDay();
    }
    $('reportMail').innerHTML = w.report().html;
  }

  /* 6. workflow maps */
  const KIND = { googleDriveTrigger: ['Drive', 'Starts when a new file lands in the Lectures folder.'], googleDrive: ['Drive', 'Downloads the file.'], extractFromFile: ['PDF', 'Turns the PDF into plain text.'], httpRequest: ['Gemini', 'Asks Gemini for the study pack as JSON.'], code: ['Code', 'Runs the code below.'], if: ['IF', 'Sends the run down one of two paths.'], googleDocs: ['Docs', 'Creates or fills the study pack document.'], gmail: ['Gmail', 'Sends the email.'], scheduleTrigger: ['Timer', 'Starts on a schedule, in Cairo time.'], crypto: ['Crypto', 'Makes the secret code in each student’s link.'], formTrigger: ['Form', 'The page a quiz link opens. It reads the secret code from the link.'], form: ['Form', 'A page the student sees.'], stopAndError: ['Stop', 'Fails on purpose, so the error workflow tells the teacher.'], errorTrigger: ['Error', 'Starts when any Mozakra workflow fails.'] };
  const about = n => n.type === 'googleSheets' ? ['Sheets', `${{ append: 'Adds rows to', update: 'Updates rows in' }[n.op] ?? 'Reads'} the ${n.tab} tab.`] : KIND[n.type] ?? [n.type, ''];
  const TABS = [['Teacher side', 'المدرس'], ['Student side', 'الطالب'], ['Report and errors', 'التقرير والأخطاء']];
  let flow = 1, selected = 'Grade Quiz';
  function drawTabs() {
    $('tabs').innerHTML = TABS.map(([en, a], i) => `<button type="button" role="tab" aria-selected="${i === flow}">${i + 1} · ${t(en, a)}</button>`).join('');
    [...$('tabs').children].forEach((b, i) => b.onclick = () => { flow = i; selected = ['Validate Questions', 'Grade Quiz', 'Build Weekly Report'][i]; drawTabs(); drawMap(); $('tabs').children[i].focus(); });
  }
  function drawMap() {
    const f = flows[flow], W = 136, H = 62, xs = f.nodes.map(n => n.x), ys = f.nodes.map(n => n.y), k = flow === 1 ? .84 : 1, sy = flow === 1 ? .8 : 1;
    const px = n => (n.x - Math.min(...xs)) * k + 24, py = n => (n.y - Math.min(...ys)) * sy + 24, by = Object.fromEntries(f.nodes.map(n => [n.name, n]));
    const w = Math.max(...f.nodes.map(px)) + W + 24, h = Math.max(...f.nodes.map(py)) + H + 24;
    const lines = name => { const out = ['']; for (const word of name.split(' ')) { if ((out.at(-1) + ' ' + word).length > 18 && out.at(-1)) out.push(word); else out[out.length - 1] = (out.at(-1) + ' ' + word).trim(); } return out.slice(0, 2).map((l, i) => i === 1 && out.length > 2 ? l + '…' : l); };
    $('canvas').innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">` + f.links.map(([a, b]) => { const A = by[a], B = by[b], x1 = px(A) + W, y1 = py(A) + H / 2, x2 = px(B), y2 = py(B) + H / 2, c = Math.max(16, (x2 - x1) / 2); return `<path d="M${x1} ${y1}C${x1 + c} ${y1} ${x2 - c} ${y2} ${x2} ${y2}"/>`; }).join('')
      + f.nodes.map((n, i) => `<g role="button" tabindex="0" data-i="${i}" aria-label="${esc(n.name)}" class="${n.code ? 'code' : ''} ${n.name === selected ? 'sel' : ''}" transform="translate(${px(n)} ${py(n)})"><rect width="${W}" height="${H}" rx="12"/><text class="k" x="12" y="18">${esc(about(n)[0])}</text>${lines(n.name).map((l, j) => `<text x="12" y="${35 + j * 15}">${esc(l)}</text>`).join('')}</g>`).join('') + '</svg>';
    $('canvas').querySelectorAll('g').forEach(g => { const pick = () => { selected = f.nodes[g.dataset.i].name; $('canvas').querySelector('.sel')?.classList.remove('sel'); g.classList.add('sel'); inspect(); }; g.onclick = pick; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }; });
    const s = f.nodes.find(n => n.name === selected); $('canvas').scrollLeft = px(s) - $('canvas').clientWidth / 2 + W / 2;
    inspect();
  }
  function inspect() { const n = flows[flow].nodes.find(n => n.name === selected); $('inspect').innerHTML = `<h3>${esc(n.name)}</h3><p>${esc(about(n)[1])}</p>${n.code ? `<pre tabindex="0">${esc(n.code)}</pre>` : ''}`; }

  /* GitHub link, worked out from the Pages address */
  const host = /^([\w-]+)\.github\.io$/.exec(location.hostname), repo = location.pathname.split('/')[1];
  if (host && repo) { $('repo').href = `https://github.com/${host[1]}/${repo}`; $('repo').hidden = false; }

  card(); newQuiz(); resetSim(); fill(3); drawReport(); drawMap();
  let saved; try { saved = localStorage.mozakraLang; } catch { /* private window */ }
  setLang(saved === 'ar'); $('lang').onclick = () => setLang(!ar);
})();
