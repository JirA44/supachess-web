(() => {
  "use strict";
  const T = window.SupaProgression, L = window.SupaProgressionLessons.lessons;
  const U = window.SupaProgressionUci, Chess = window.SupaChessRules;
  const R = window.SupaProgressionRecall, P = window.SupaProgressionPeriods;
  const Recognition = window.SupaProgressionRecognition;
  const Remediation = window.SupaProgressionRemediation;
  const $ = id => document.getElementById(id);
  const make = (tag, text, cls) => {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  let storage;
  try { storage = window.localStorage; } catch (_) { storage = null; }
  if (window.SupaChessSiteThemes) {
    const themes = window.SupaChessSiteThemes;
    themes.applyTheme(document.documentElement, themes.readStoredThemeId(storage));
  }
  const state = T.read(storage);
  let data = { allGames: [] };
  try { data = window.SupaPlayerAnalysisData.loadLocalAnalysis(storage, Chess); } catch (_) {}
  const personal = T.personalExercises(data, Chess);
  let tab = "lesson", lesson = L[0], step = 0, practicing = false, quizDone = false;
  let game = null, selected = null, flipped = false, personalItem = null;
  let personalDone = false, pendingMove = null, started = Date.now();
  let candidates = [], compareFen = L[0].fen, request = 0;
  let recallQueue = [], recallIndex = 0, recallDone = false, recallPending = null, recallStarted = 0, recallCorrect = 0;
  let recognitionQueue = [], recognitionIndex = 0, recognitionDone = false, recognitionStarted = 0, recognitionCorrect = 0;
  let transferPlaying = false, transferPending = null, transferStarted = 0, transferCorrect = 0;
  const squareNames = { k: "roi", q: "dame", r: "tour", b: "fou", n: "cavalier", p: "pion" };
  const now = () => new Date().toISOString();
  function persist() {
    if (!T.save(storage, state)) {
      $("storage-status").hidden = false;
      $("storage-status").textContent = "Le stockage local est indisponible. Les progrès de cette session ne seront pas conservés.";
    }
  }
  function record(id, kind, skill, success, assisted = false) {
    T.recordAttempt(state, { id, kind, skill, success, assisted, seconds: (Date.now() - started) / 1000 }, now());
    persist();
  }
  function option(value, label) {
    const el = make("option", label);
    el.value = value;
    return el;
  }
  function resetBoard(fen) {
    try { game = new Chess(fen); } catch (_) { game = null; }
    selected = null;
    flipped = game ? game.turn() === "b" : false;
    $("promotion-label").hidden = true;
    renderBoard();
  }
  function renderBoard() {
    const board = $("board");
    board.replaceChildren();
    if (!game) { $("board-status").textContent = "Position indisponible."; return; }
    const active = tab === "recall" ? !!recallQueue[recallIndex] && !recallDone && !recallPending :
      tab === "remediation" ? transferPlaying && !transferPending :
      tab === "personal" ? !!personalItem && !personalDone :
      tab === "compare" ? candidates.length < 3 : tab === "lesson" && practicing;
    const legal = selected && active ? game.moves({ square: selected, verbose: true }) : [];
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const file = flipped ? 7 - f : f, rank = flipped ? r + 1 : 8 - r;
      const square = "abcdefgh"[file] + rank, piece = game.get(square);
      const btn = make("button", undefined, (file + rank) % 2 ? "dark" : "light");
      btn.type = "button";
      btn.dataset.square = square;
      btn.setAttribute("aria-label", square + (piece ? " " + squareNames[piece.type] + (piece.color === "w" ? " blanc" : " noir") : " vide"));
      if (square === selected) btn.classList.add("selected");
      if (legal.some(m => m.to === square)) btn.classList.add("legal");
      if (piece) {
        const img = make("img");
        img.alt = "";
        img.src = "assets/chess-pieces/" + piece.color + piece.type.toUpperCase() + ".svg";
        btn.append(img);
      }
      if (r === 7 || f === 0) btn.append(make("span", square, "coord"));
      board.append(btn);
    }
    if (active && selected) $("promotion-label").hidden = !legal.some(m => m.flags.includes("p"));
  }
  function applyUci(board, uci) {
    if (!uci) return null;
    try { return board.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || "q" }); }
    catch (_) { return null; }
  }
  function uciOf(move) { return move.from + move.to + (move.promotion || ""); }
  function sanFor(fen, uci) {
    try { return applyUci(new Chess(fen), uci)?.san || uci; } catch (_) { return uci; }
  }
  function canMove() {
    return (tab === "lesson" && practicing) || (tab === "recall" && recallQueue[recallIndex] && !recallDone && !recallPending) ||
      (tab === "remediation" && transferPlaying && !transferPending) ||
      (tab === "personal" && personalItem && !personalDone) ||
      (tab === "compare" && candidates.length < 3);
  }
  $("board").addEventListener("click", event => {
    const btn = event.target.closest("[data-square]");
    if (!btn || !game || !canMove()) return;
    const square = btn.dataset.square, piece = game.get(square);
    if (selected) {
      const moves = game.moves({ square: selected, verbose: true }).filter(m => m.to === square);
      if (moves.length) {
        const move = moves.find(m => !m.promotion || m.promotion === $("promotion").value) || moves[0];
        const uci = uciOf(move);
        selected = null;
        if (tab === "compare") {
          if (!candidates.includes(uci)) candidates.push(uci);
          request++;
          $("compare-result").replaceChildren();
          resetBoard(compareFen);
          renderCandidates();
          $("board-status").textContent = "Coup ajouté. Choisis un autre candidat ou lance l’analyse.";
        } else if (tab === "remediation") {
          const card = recognitionQueue[recognitionIndex];
          game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
          renderBoard();
          if (move.san === card.move) finishTransfer(true, false, "Coup de référence retrouvé.");
          else {
            transferPending = uci;
            $("transfer-check").hidden = false;
            $("recognition-feedback").textContent = "Ton coup diffère de la référence. Vérifie sa valeur ou consulte la solution.";
          }
        } else if (tab === "recall") {
          const card = recallQueue[recallIndex];
          game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
          renderBoard();
          if (move.san === card.move) finishRecall(true, false, "Coup de référence retrouvé.");
          else {
            recallPending = uci;
            $("recall-check").hidden = false;
            $("recall-feedback").textContent = "Ton coup diffère de la référence. Vérifie sa valeur avec Stockfish ou consulte la solution.";
          }
        } else if (tab === "personal") {
          pendingMove = uci;
          game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
          renderBoard();
          personalDone = true;
          $("personal-check").hidden = true;
          if (uci === personalItem.uci) finishPersonal(true, false, "Coup moteur retrouvé.");
          else {
            $("personal-feedback").textContent = "Ce coup diffère du coup enregistré. Vérifie sa valeur avec Stockfish ou affiche la solution.";
            $("personal-check").hidden = false;
          }
        } else {
          const expected = lesson.line[step];
          const played = game.move({ from: move.from, to: move.to, promotion: move.promotion || "q" });
          if (!played || played.san !== expected) {
            renderPractice();
            $("board-status").textContent = "Ce coup diffère de l’exemple. Une autre idée peut être valable. Réessaie la notion.";
            return;
          }
          step++;
          while (step < lesson.line.length && game.turn() !== "w") {
            if (!game.move(lesson.line[step])) break;
            step++;
          }
          if (step === lesson.line.length) {
            practicing = false;
            $("board-status").textContent = "Suite de l’exemple réussie. " + lesson.explanation;
          } else $("board-status").textContent = "Réponse adverse jouée. Trouve le prochain coup.";
          renderBoard();
          renderPlayback();
        }
        return;
      }
    }
    selected = piece && piece.color === game.turn() && square !== selected ? square : null;
    renderBoard();
    if (selected) $("board-status").textContent = "Pièce " + selected + " sélectionnée.";
  });
  function setTab(value) {
    tab = value;
    request++;
    document.querySelectorAll("[data-tab]").forEach(b => {
      if (b.dataset.tab === value) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    for (const id of ["lesson", "recall", "recognition", "personal", "compare", "program"])
      $(id + "-panel").hidden = id !== (value === "remediation" ? "recognition" : value);
    $("work-area").hidden = value === "program";
    $("playback").hidden = value !== "lesson";
    $("promotion-label").hidden = true;
    if (value === "lesson") showLesson(lesson.id);
    if (value === "recall") startRecall();
    if (value === "recognition" || value === "remediation") startRecognition();
    if (value === "personal") showPersonal(personalItem?.id);
    if (value === "compare") showCompare();
    if (value === "program") renderProgram();
  }
  document.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => setTab(b.dataset.tab)));
  const groups = [...new Set(L.map(l => l.group))];
  groups.forEach(g => $("group-filter").append(option(g, g)));
  function filteredLessons() {
    const group = $("group-filter").value, level = $("level-filter").value, due = $("due-filter").checked;
    return L.filter(l => (!group || l.group === group) && (!level || l.level === +level) &&
      (!due || (state.lessons[l.id] && T.isDue(state.lessons[l.id], now()))));
  }
  function fillLessons(preferred) {
    const list = filteredLessons(), select = $("lesson-select");
    select.replaceChildren(...list.map(l => option(l.id, l.title + (state.lessons[l.id]?.learned ? " ✓" : ""))));
    select.disabled = !list.length;
    if (!list.length) {
      $("lesson-content").replaceChildren(make("p", "Aucune leçon ne correspond aux filtres."));
      $("quiz").replaceChildren();
      game = null;
      $("board").replaceChildren();
      $("playback").hidden = true;
      return;
    }
    select.value = list.some(l => l.id === preferred) ? preferred : list[0].id;
    showLesson(select.value);
  }
  for (const id of ["group-filter", "level-filter", "due-filter"]) $(id).addEventListener("change", () => fillLessons(lesson.id));
  $("lesson-select").addEventListener("change", e => showLesson(e.target.value));
  function showLesson(id) {
    lesson = L.find(l => l.id === id) || L[0];
    step = 0; practicing = false; quizDone = false; started = Date.now();
    $("playback").hidden = false;
    const content = $("lesson-content");
    const record = state.lessons[lesson.id];
    const cues = make("ul", undefined, "cues");
    lesson.cues.forEach(c => cues.append(make("li", c)));
    content.replaceChildren(make("span", lesson.group + " · " + (lesson.level === 1 ? "Fondamentaux" : "Approfondissement"), "tag"),
      make("h2", lesson.title), make("p", lesson.definition), make("h3", "Comment le reconnaître"), cues,
      make("p", record?.nextReview ? "Prochaine révision le " + new Date(record.nextReview).toLocaleDateString("fr-FR") + "." : "Leçon à découvrir."));
    renderQuiz();
    renderExample();
  }
  function renderQuiz() {
    const host = $("quiz"), answers = make("div", undefined, "answers"), feedback = make("p");
    feedback.setAttribute("role", "status");
    host.replaceChildren(make("h3", "Vérifier la compréhension"), make("p", lesson.question), answers, feedback);
    lesson.answers.forEach((answer, i) => {
      const b = make("button", answer);
      b.addEventListener("click", () => {
        if (quizDone) return;
        quizDone = true;
        const success = i === lesson.correct;
        record(lesson.id, "lesson", lesson.group, success);
        [...answers.children].forEach((el, j) => {
          el.disabled = true;
          if (j === lesson.correct) el.classList.add("correct");
          else if (j === i) el.classList.add("incorrect");
        });
        feedback.textContent = (success ? "Bonne réponse. " : "Réponse à revoir. ") + lesson.explanation +
          " Révision prévue le " + new Date(state.lessons[lesson.id].nextReview).toLocaleDateString("fr-FR") + ".";
        const next = make("button", "Leçon suivante");
        next.addEventListener("click", () => {
          const list = filteredLessons();
          const target = list[(list.findIndex(l => l.id === lesson.id) + 1) % list.length];
          if (target) { $("lesson-select").value = target.id; showLesson(target.id); }
        });
        host.append(next);
        const opt = [...$("lesson-select").options].find(o => o.value === lesson.id);
        if (opt && state.lessons[lesson.id].learned) opt.textContent = lesson.title + " ✓";
      });
      answers.append(b);
    });
  }
  function renderExample() {
    const board = new Chess(lesson.fen);
    for (let i = 0; i < step; i++) board.move(lesson.line[i]);
    game = board; selected = null; flipped = false;
    $("board-title").textContent = "Exemple sur l’échiquier";
    $("board-help").textContent = "Avance dans la suite pour observer le concept.";
    $("board-status").textContent = step === lesson.line.length ? lesson.explanation :
      "Demi-coup " + step + " / " + lesson.line.length + ".";
    renderBoard(); renderPlayback();
  }
  function renderPlayback() {
    $("step-back").disabled = practicing || step === 0;
    $("step-forward").disabled = practicing || step >= lesson.line.length;
    $("practice").hidden = !lesson.line.length;
    $("practice").disabled = practicing;
    $("return-example").hidden = !practicing && step === 0;
  }
  function renderPractice() {
    step = 0; practicing = true;
    resetBoard(lesson.fen);
    $("board-title").textContent = "Appliquer la notion";
    $("board-help").textContent = "Joue la suite de l’exemple avec les blancs. Les réponses adverses sont automatiques.";
    $("board-status").textContent = "Sélectionne une pièce puis sa case de destination.";
    renderPlayback();
  }
  $("step-back").onclick = () => { if (!practicing && step > 0) { step--; renderExample(); } };
  $("step-forward").onclick = () => { if (!practicing && step < lesson.line.length) { step++; renderExample(); } };
  $("practice").onclick = renderPractice;
  $("return-example").onclick = () => { practicing = false; step = 0; renderExample(); };
  function startRecall() {
    request++;
    recallQueue = T.recallQueue(R.cards, state, now(), 5);
    recallIndex = 0; recallCorrect = 0;
    showRecall();
  }
  function showRecall() {
    request++;
    recallDone = false; recallPending = null; recallStarted = Date.now();
    $("recall-check").hidden = true;
    $("recall-lesson").hidden = true;
    $("recall-restart").hidden = true;
    $("recall-feedback").textContent = "";
    $("recall-next").disabled = true;
    $("recall-reveal").disabled = true;
    const card = recallQueue[recallIndex];
    if (!card) {
      game = null; $("board").replaceChildren();
      $("board-title").textContent = "Séance terminée";
      $("board-help").textContent = "";
      $("board-status").textContent = "";
      $("recall-progress").textContent = recallQueue.length
        ? "Séance terminée · " + recallCorrect + "/" + recallQueue.length + " réussites sans aide."
        : "Aucune position à réviser pour le moment.";
      $("recall-prompt").textContent = recallQueue.length ? "Tu peux commencer une nouvelle séance." :
        "Reviens à la prochaine échéance ou consulte les leçons de concepts.";
      $("recall-restart").hidden = !recallQueue.length;
      return;
    }
    $("recall-progress").textContent = "Position " + (recallIndex + 1) + " / " + recallQueue.length;
    $("recall-prompt").textContent = card.prompt;
    $("recall-reveal").disabled = false;
    $("board-title").textContent = "Position de rappel";
    $("board-help").textContent = "Sélectionne une pièce puis sa destination.";
    resetBoard(card.fen);
    $("board-status").textContent = "Cherche le coup qui réalise la notion.";
  }
  function finishRecall(success, assisted, message) {
    const card = recallQueue[recallIndex];
    if (!card || recallDone) return;
    const l = L.find(x => x.id === card.lessonId);
    const rec = T.recordAttempt(state, { id: card.id, kind: "recall", lessonId: card.lessonId,
      skill: l?.group || "Rappel", success, assisted, seconds: (Date.now() - recallStarted) / 1000 }, now());
    persist();
    if (success && !assisted) recallCorrect++;
    recallDone = true; recallPending = null;
    resetBoard(card.fen);
    game.move(card.move);
    renderBoard();
    $("recall-feedback").textContent = message + " Référence : " + card.move + ". " + card.explanation +
      " Révision le " + new Date(rec.nextReview).toLocaleDateString("fr-FR") + ".";
    $("board-status").textContent = "Variante de référence affichée.";
    $("recall-check").hidden = true;
    $("recall-reveal").disabled = true;
    $("recall-next").disabled = false;
    $("recall-lesson").hidden = false;
  }
  $("recall-reveal").onclick = () => finishRecall(false, true, "Solution consultée.");
  $("recall-next").onclick = () => {
    if (!recallDone) return;
    recallIndex++; showRecall();
  };
  $("recall-restart").onclick = startRecall;
  $("recall-lesson").onclick = () => {
    const target = L.find(l => l.id === recallQueue[recallIndex]?.lessonId);
    if (!target) return;
    $("group-filter").value = ""; $("level-filter").value = ""; $("due-filter").checked = false;
    lesson = target; setTab("lesson"); fillLessons(target.id);
  };
  $("recall-check").onclick = async () => {
    const card = recallQueue[recallIndex], chosen = recallPending;
    if (!card || !chosen || recallDone) return;
    const ref = new Chess(card.fen).move(card.move);
    const reference = ref.from + ref.to + (ref.promotion || "");
    const token = ++request;
    $("recall-check").disabled = true;
    $("recall-feedback").textContent = "Analyse locale en cours…";
    try {
      const result = await analyze(card.fen, [chosen, reference]);
      if (token !== request || tab !== "recall") return;
      const a = result.lines.find(x => x.moves[0] === reference);
      const b = result.lines.find(x => x.moves[0] === chosen);
      if (!a || !b) throw new Error("Variante indisponible.");
      const close = U.withinTolerance(a, b);
      finishRecall(close === true, false, close ? "Alternative proche de la référence selon Stockfish. Vérifie aussi le concept." :
        "Alternative moins bien évaluée que la référence.");
    } catch (e) {
      if (token === request && tab === "recall") $("recall-feedback").textContent = e.message + " Tu peux voir la solution.";
    } finally { $("recall-check").disabled = false; }
  };
  function startRecognition() {
    const targeted = tab === "remediation";
    transferCorrect = 0;
    $("recognition-title").textContent = targeted ? "Remédiation ciblée" : "Identifier le concept";
    $("remediation-note").hidden = !targeted;
    recognitionQueue = targeted ? Remediation.queue(state, now(), 5) :
      T.recallQueue(R.cards, { recalls: state.recognitions }, now(), 5);
    recognitionIndex = 0; recognitionCorrect = 0;
    showRecognition();
  }
  function showRecognition() {
    recognitionDone = false; recognitionStarted = Date.now();
    transferPlaying = false; transferPending = null;
    $("transfer-reveal").hidden = true; $("transfer-check").hidden = true;
    $("recognition-reveal").hidden = false;
    $("recognition-options").replaceChildren();
    $("recognition-feedback").textContent = "";
    $("recognition-next").disabled = true;
    $("recognition-reveal").disabled = true;
    $("recognition-restart").hidden = true;
    const card = recognitionQueue[recognitionIndex];
    if (!card) {
      game = null; $("board").replaceChildren();
      $("board-title").textContent = "Séance terminée";
      $("board-help").textContent = ""; $("board-status").textContent = "";
      $("recognition-progress").textContent = recognitionQueue.length
        ? "Séance terminée · " + recognitionCorrect + "/" + recognitionQueue.length + " concepts identifiés." +
          (tab === "remediation" ? " " + transferCorrect + "/" + recognitionQueue.length + " coups réussis." : "")
        : "Aucune identification à réviser pour le moment.";
      $("recognition-restart").hidden = !recognitionQueue.length;
      return;
    }
    $("recognition-progress").textContent = "Position " + (recognitionIndex + 1) + " / " + recognitionQueue.length;
    $("recognition-reveal").disabled = false;
    $("board-title").textContent = "Position à observer";
    $("board-help").textContent = "Repère la notion tactique ou la technique recherchée.";
    resetBoard(card.fen);
    $("board-status").textContent = "Choisis le concept ciblé dans la liste.";
    for (const id of Recognition.options(card, L)) {
      const button = make("button", L.find(l => l.id === id).title);
      button.onclick = () => finishRecognition(id === card.lessonId, false);
      $("recognition-options").append(button);
    }
  }
  function finishRecognition(success, assisted) {
    const card = recognitionQueue[recognitionIndex];
    if (!card || recognitionDone) return;
    recognitionDone = true;
    const target = L.find(l => l.id === card.lessonId);
    const rec = T.recordAttempt(state, { id: card.id, kind: "recognition", lessonId: card.lessonId,
      skill: "Identification · " + target.title, success, assisted, seconds: (Date.now() - recognitionStarted) / 1000 }, now());
    persist();
    if (success && !assisted) recognitionCorrect++;
    $("recognition-options").querySelectorAll("button").forEach(b => { b.disabled = true; });
    $("recognition-reveal").disabled = true;
    if (tab === "remediation") {
      transferPlaying = true; transferStarted = Date.now();
      $("recognition-reveal").hidden = true;
      $("transfer-reveal").hidden = false;
      $("recognition-feedback").textContent = (assisted ? "Concept consulté. " : success ? "Concept identifié. " : "Concept ciblé différent. ") +
        target.title + " · " + target.definition + " Joue maintenant le coup qui réalise cette notion.";
      resetBoard(card.fen);
      $("board-title").textContent = "Appliquer le concept";
      $("board-help").textContent = "Sélectionne une pièce puis sa destination.";
      $("board-status").textContent = "Trouve le coup qui réalise la notion.";
      return;
    }
    $("recognition-next").disabled = false;
    resetBoard(card.fen); game.move(card.move); renderBoard();
    $("board-status").textContent = "Variante de référence affichée.";
    $("recognition-feedback").textContent = (assisted ? "Réponse consultée. " : success ? "Concept identifié. " : "Concept ciblé différent. ") +
      target.title + " · " + card.move + ". " + card.explanation + " Révision le " +
      new Date(rec.nextReview).toLocaleDateString("fr-FR") + ".";
  }
  function finishTransfer(success, assisted, message) {
    const card = recognitionQueue[recognitionIndex];
    if (!card || !transferPlaying) return;
    transferPlaying = false; transferPending = null;
    const target = L.find(l => l.id === card.lessonId);
    const rec = T.recordAttempt(state, { id: card.id, kind: "recall", lessonId: card.lessonId,
      skill: "Application · " + target.title, success, assisted, seconds: (Date.now() - transferStarted) / 1000 }, now());
    persist();
    if (success && !assisted) transferCorrect++;
    resetBoard(card.fen); game.move(card.move); renderBoard();
    $("board-status").textContent = "Variante de référence affichée.";
    $("recognition-feedback").textContent = message + " Référence : " + card.move + ". " + card.explanation +
      " Révision le " + new Date(rec.nextReview).toLocaleDateString("fr-FR") + ".";
    $("transfer-reveal").hidden = true; $("transfer-check").hidden = true;
    $("recognition-next").disabled = false;
  }
  $("transfer-reveal").onclick = () => finishTransfer(false, true, "Coup consulté.");
  $("transfer-check").onclick = async () => {
    const card = recognitionQueue[recognitionIndex], chosen = transferPending;
    if (!card || !chosen || !transferPlaying) return;
    const ref = new Chess(card.fen).move(card.move);
    const reference = uciOf(ref), token = ++request;
    $("transfer-check").disabled = true;
    $("recognition-feedback").textContent = "Analyse locale en cours…";
    try {
      const result = await analyze(card.fen, [chosen, reference]);
      if (token !== request || tab !== "remediation" || !transferPlaying) return;
      const a = result.lines.find(x => x.moves[0] === reference);
      const b = result.lines.find(x => x.moves[0] === chosen);
      if (!a || !b) throw new Error("Variante indisponible.");
      const close = U.withinTolerance(a, b);
      finishTransfer(close === true, false, close ? "Alternative proche selon Stockfish. Vérifie le concept." :
        "Alternative moins bien évaluée que la référence.");
    } catch (e) {
      if (token === request && tab === "remediation") $("recognition-feedback").textContent = e.message + " Tu peux voir le coup.";
    } finally { $("transfer-check").disabled = false; }
  };
  $("recognition-reveal").onclick = () => finishRecognition(false, true);
  $("recognition-next").onclick = () => { if (recognitionDone) { recognitionIndex++; showRecognition(); } };
  $("recognition-restart").onclick = startRecognition;
  function showPersonal(id) {
    const due = T.nextPersonal(personal, state, now());
    const list = [...due, ...personal.filter(p => !due.includes(p))];
    const select = $("personal-select");
    select.replaceChildren(...list.map(p => option(p.id, p.skill + " · " + (p.ply ? "demi-coup " + p.ply : "position") +
      (due.includes(p) ? " · à travailler" : " · déjà planifiée"))));
    select.disabled = !list.length;
    personalItem = list.find(p => p.id === id) || list[0] || null;
    if (personalItem) select.value = personalItem.id;
    personalDone = false; pendingMove = null; started = Date.now();
    $("personal-check").hidden = true;
    $("personal-reveal").disabled = !personalItem;
    $("personal-next").disabled = list.length < 2;
    $("personal-feedback").textContent = "";
    $("board-title").textContent = "Position à résoudre";
    $("board-help").textContent = "Cherche le meilleur coup avant de consulter la solution.";
    $("personal-info").textContent = personalItem ? personalItem.skill + " · coup joué " + personalItem.played +
      (personalItem.opponent ? " · " + personalItem.opponent : "") : "Aucune position exploitable pour le moment. Une analyse enregistrée doit contenir la position et le meilleur coup moteur.";
    $("personal-lesson").hidden = !personalItem?.motifs?.length;
    if (personalItem) resetBoard(personalItem.fen);
    else { game = null; $("board").replaceChildren(); $("board-status").textContent = "Analyse une partie pour commencer."; }
    if (personalItem) $("board-status").textContent = "Sélectionne une pièce puis sa destination.";
  }
  function finishPersonal(success, assisted, message) {
    if (!personalItem) return;
    record(personalItem.id, "personal", personalItem.skill, success, assisted);
    personalDone = true;
    pendingMove = null;
    $("personal-check").hidden = true;
    $("personal-feedback").textContent = message + " Coup enregistré par le moteur " + personalItem.san +
      ". Révision le " + new Date(state.reviews[personalItem.id].nextReview).toLocaleDateString("fr-FR") + ".";
    $("board-status").textContent = "Passe à la position suivante.";
    renderBoard();
  }
  $("personal-select").onchange = e => showPersonal(e.target.value);
  $("personal-lesson").onclick = () => {
    const target = L.find(l => personalItem?.motifs?.includes(l.id));
    if (!target) return;
    $("group-filter").value = ""; $("level-filter").value = ""; $("due-filter").checked = false;
    lesson = target; setTab("lesson"); fillLessons(target.id);
  };
  $("personal-next").onclick = () => {
    const select = $("personal-select"), i = select.selectedIndex;
    showPersonal(select.options[(i + 1) % select.options.length]?.value);
  };
  $("personal-reveal").onclick = () => {
    if (!personalItem) return;
    resetBoard(personalItem.fen);
    applyUci(game, personalItem.uci);
    if (!personalDone || pendingMove) finishPersonal(false, true, "Solution consultée.");
    pendingMove = null;
    renderBoard();
  };
  async function analyze(fen, moves) {
    return U.analyze({ fen, selected: moves, engineUrl: new URL("stockfish.js", location.href).href });
  }
  $("personal-check").onclick = async () => {
    if (!personalItem || !pendingMove) return;
    const token = ++request, item = personalItem, move = pendingMove;
    $("personal-feedback").textContent = "Analyse locale en cours…";
    $("personal-check").disabled = true;
    try {
      const result = await analyze(item.fen, [move]);
      if (token !== request || tab !== "personal" || personalItem !== item) return;
      const candidate = result.lines.find(l => l.moves[0] === move);
      if (!candidate) throw new Error("Variante du coup absent de l’analyse.");
      const acceptable = U.withinTolerance(result.lines[0], candidate);
      pendingMove = null;
      finishPersonal(acceptable === true, false, acceptable ? "Autre coup dans la tolérance de 25 centipions." : "Coup à revoir selon l’analyse.");
    } catch (e) {
      if (token === request && tab === "personal") $("personal-feedback").textContent = e.message + " Tu peux consulter la solution.";
    } finally { $("personal-check").disabled = false; }
  };
  function showCompare() {
    const select = $("compare-select");
    select.replaceChildren(...L.map(l => option("l:" + l.id, "Leçon · " + l.title)),
      ...personal.map((p, i) => option("p:" + i, "Partie · " + p.skill + " · " + (i + 1))));
    select.value = "l:" + lesson.id;
    changeCompare();
  }
  function changeCompare() {
    request++;
    const value = $("compare-select").value;
    const item = value.startsWith("l:") ? L.find(l => l.id === value.slice(2)) : personal[+value.slice(2)];
    compareFen = item?.fen || L[0].fen;
    candidates = [];
    $("compare-result").replaceChildren();
    $("board-title").textContent = "Choisir les candidats";
    $("board-help").textContent = "Sélectionne jusqu’à trois coups différents. L’échiquier revient à la position initiale après chaque choix.";
    resetBoard(compareFen); renderCandidates();
    $("board-status").textContent = "Sélectionne une pièce puis sa destination.";
  }
  function renderCandidates() {
    const host = $("candidate-list");
    host.replaceChildren();
    candidates.forEach((uci, i) => {
      const b = make("button", sanFor(compareFen, uci) + " ×");
      b.setAttribute("aria-label", "Retirer " + sanFor(compareFen, uci));
      b.onclick = () => { candidates.splice(i, 1); request++; $("compare-result").replaceChildren(); resetBoard(compareFen); renderCandidates(); };
      host.append(b);
    });
    $("compare-run").disabled = !candidates.length;
    $("compare-clear").disabled = !candidates.length;
  }
  $("compare-select").onchange = changeCompare;
  $("compare-clear").onclick = changeCompare;
  $("compare-run").onclick = async () => {
    if (!candidates.length) return;
    const token = ++request, fen = compareFen, chosen = [...candidates];
    $("compare-run").disabled = true;
    $("compare-result").textContent = "Analyse locale en cours…";
    try {
      const result = await analyze(fen, chosen);
      if (token !== request || tab !== "compare") return;
      const list = make("ul");
      for (const line of result.lines) {
        const move = line.moves[0], score = line.type === "mate" ? "mat " + line.value :
          (line.value > 0 ? "+" : "") + (line.value / 100).toFixed(2);
        list.append(make("li", sanFor(fen, move) + " · " + score + " · profondeur " + line.depth +
          (chosen.includes(move) ? " · ton choix" : " · moteur")));
      }
      $("compare-result").replaceChildren(make("p", "Évaluations du point de vue du camp au trait. Une valeur positive favorise ce camp."), list,
        make("p", "Les évaluations à profondeur limitée restent approximatives. Compare aussi les réponses adverses."));
    } catch (e) {
      if (token === request && tab === "compare") $("compare-result").textContent = e.message;
    } finally { if (token === request) renderCandidates(); }
  };
  function renderProgram() {
    const plan = $("plan"), list = make("ol");
    T.plan($("minutes").value).forEach(p => list.append(make("li", p.title + " · " + p.minutes + " min")));
    plan.replaceChildren(list);
    $("ranking").replaceChildren(...T.RANKING.map(([title, score]) => make("li", title + " · " + score + "/10")));
    $("module-links").replaceChildren(...T.LINKS.map(([title, href]) => {
      const li = make("li"), a = make("a", title); a.href = href; li.append(a); return li;
    }));
    const metrics = T.eventMetrics(state.events), learned = L.filter(l => state.lessons[l.id]?.learned).length;
    const host = $("metrics"), grid = make("div", undefined, "metric-grid");
    function metric(title, value) {
      const box = make("div", undefined, "metric");
      box.append(make("strong", title), make("span", value)); grid.append(box);
    }
    metric("Leçons comprises", learned + " / " + L.length);
    metric("Révisions de leçons dues", L.filter(l => state.lessons[l.id] && T.isDue(state.lessons[l.id], now())).length);
    metric("Rappels à travailler", T.recallQueue(R.cards, state, now(), 20).length + " (max. 20 affichés)");
    metric("Positions de rappel réussies", R.cards.filter(c => state.recalls[c.id]?.learned).length + " / " + R.cards.length);
    metric("Concepts identifiés", R.cards.filter(c => state.recognitions[c.id]?.learned).length + " / " + R.cards.length);
    metric("Variantes de remédiation identifiées", Remediation.cards.filter(c => state.recognitions[c.id]?.learned).length + " / " + Remediation.cards.length);
    metric("Variantes de remédiation appliquées", Remediation.cards.filter(c => state.recalls[c.id]?.learned).length + " / " + Remediation.cards.length);
    metric("Positions personnelles dues", T.nextPersonal(personal, state, now()).length);
    metric("Essais enregistrés", state.events.length);
    if (metrics.firstAttempts) metric("Réussite au premier essai",
      Math.round(100 * metrics.firstCorrect / metrics.firstAttempts) + " % (" + metrics.firstCorrect + "/" + metrics.firstAttempts + ")");
    host.replaceChildren(grid);
    if (metrics.skills.length) {
      host.append(make("h3", "Réussite par thème"));
      for (const row of metrics.skills) {
        const pct = Math.round(100 * row.correct / row.attempts);
        host.append(make("p", row.skill + " · " + pct + " % sans aide (" + row.correct + "/" + row.attempts + ")"));
        const bar = make("span", undefined, "bar"), fill = make("i");
        fill.style.width = pct + "%"; bar.append(fill); host.append(bar);
      }
      host.append(make("h3", "Par semaine"));
      metrics.weeks.forEach(w => host.append(make("p", "Semaine du " + w.week + " · " + w.correct + "/" + w.attempts + " sans aide")));
    } else host.append(make("p", "Les résultats apparaîtront après tes premiers essais."));
    const m = T.gameMetrics(data, Chess), g = $("game-metrics");
    g.replaceChildren();
    function summary(label, row) {
      return label + " · " + row.games + " partie(s), " + row.errors + " erreur(s) ou gaffes sur " + row.moves +
        " coups notés" + (row.per100 === null ? "" : " · " + row.per100.toFixed(1) + " pour 100 coups");
    }
    g.append(make("p", summary("Dernières parties", m.recent)), make("p", summary("Parties précédentes", m.previous)));
    if (m.recent.games >= 5 && m.previous.games >= 5) {
      const delta = m.recent.per100 - m.previous.per100;
      g.append(make("p", "Variation observée : " + (delta > 0 ? "+" : "") + delta.toFixed(1) + " erreur(s) pour 100 coups."));
    } else g.append(make("p", "Il faut au moins dix parties datées avec des coups notés pour comparer deux périodes."));
    const phaseLabels = { opening: "Ouverture", middle: "Milieu de partie", endgame: "Finale", unknown: "Phase inconnue" };
    for (const phase of Object.keys(phaseLabels)) {
      const a = m.recent.phases[phase], b = m.previous.phases[phase];
      if (!a && !b) continue;
      const rate = row => row ? row.errors + "/" + row.moves + " coups (" + (100 * row.errors / row.moves).toFixed(1) + " %)" : "aucun coup";
      g.append(make("p", phaseLabels[phase] + " · récent " + rate(a) + " · précédent " + rate(b)));
    }
    const motifIds = new Set([...Object.keys(m.recent.motifs), ...Object.keys(m.previous.motifs)]);
    if (motifIds.size) {
      g.append(make("h3", "Motifs possibles dans les erreurs"));
      for (const id of motifIds) {
        const title = L.find(l => l.id === id)?.title || id;
        g.append(make("p", title + " · récent " + (m.recent.motifs[id] || 0) + " · précédent " + (m.previous.motifs[id] || 0)));
      }
      g.append(make("p", "Détection géométrique sur " + m.recent.covered + " et " + m.previous.covered +
        " erreurs avec une variante exploitable. Les motifs demandent une vérification de la suite."));
    }
    g.append(make("p", "Les résultats dépendent des analyses enregistrées. Les essais répétés ne mesurent pas à eux seuls la maîtrise sur des positions inédites."));
    const recommended = $("recommended");
    recommended.replaceChildren();
    for (const item of T.recommendLessons(L, state, personal, now()).slice(0, 5)) {
      const b = make("button", item.lesson.title + " · " + item.reason);
      b.onclick = () => {
        $("group-filter").value = ""; $("level-filter").value = ""; $("due-filter").checked = false;
        lesson = item.lesson; setTab("lesson"); fillLessons(lesson.id);
      };
      recommended.append(b);
    }
    if (!recommended.children.length) recommended.append(make("p", "Commence par les fondamentaux pour établir ton parcours."));
    renderQuality();
  }
  function renderQuality() {
    const host = $("quality-report"), report = P.report(data, $("quality-period").value, new Date());
    host.replaceChildren();
    if (!report.total.moves) {
      host.append(make("p", "Aucun coup daté et noté pour cette période."));
      return;
    }
    host.append(make("p", report.total.games + " partie(s) · " + report.total.moves + " coups du joueur notés."));
    const table = make("table"), body = make("tbody"), head = make("thead"), row = make("tr");
    ["Qualité", "Coups", "Part"].forEach(t => row.append(make("th", t)));
    head.append(row); table.append(head, body);
    for (const [key, title] of P.QUALITY) {
      const count = report.total.counts[key], tr = make("tr");
      tr.append(make("td", title), make("td", String(count)),
        make("td", (100 * count / report.total.moves).toFixed(1) + " %"));
      body.append(tr);
    }
    host.append(table, make("h3", "Erreurs et gaffes dans le temps"));
    for (const bucket of report.buckets) {
      const errors = bucket.counts.mistake + bucket.counts.blunder;
      const pct = 100 * errors / bucket.moves;
      const bar = make("span", undefined, "bar"), fill = make("i");
      bar.setAttribute("aria-hidden", "true");
      fill.style.width = pct + "%"; bar.append(fill);
      host.append(make("p", bucket.key + " · " + errors + "/" + bucket.moves + " (" + pct.toFixed(1) + " %)"), bar);
    }
    host.append(make("p", "Seuls les coups notés du joueur et les parties datées sont comptés. Les dates sont regroupées en UTC."));
  }
  $("quality-period").onchange = renderQuality;
  $("minutes").onchange = renderProgram;
  fillLessons(lesson.id);
  const initial = new URLSearchParams(location.search).get("tab");
  setTab(["lesson", "recall", "recognition", "remediation", "personal", "compare", "program"].includes(initial) ? initial : "lesson");
})();
