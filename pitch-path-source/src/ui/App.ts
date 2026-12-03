// App.ts: screens and navigation. Holds no music logic; it calls the engine and the ledger.
import { synth } from "../audio/Synth.js";
import { GLOSSARY } from "../data/glossary.js";
import { LESSONS, getLesson, type Lesson } from "../data/lessons.js";
import { getConfig, type Difficulty } from "../engine/Difficulty.js";
import { GameSession, type GameResult } from "../engine/Minigame.js";
import type { ChoiceQuestion, PlayerAnswer, Question, SequenceQuestion } from "../engine/Question.js";
import { LADDER_LABELS, type PitchClass } from "../engine/noteMath.js";
import { Ledger, StorageError } from "../state/Ledger.js";
import { loadSettings, saveSettings, type SettingsData, type ThemeChoice } from "../state/Settings.js";
import { h, richText } from "./dom.js";
import { renderLadder } from "./Ladder.js";

type View =
  | { name: "home" }
  | { name: "lesson"; id: string }
  | { name: "game"; id: string }
  | { name: "results"; id: string; result: GameResult; newlyUnlocked: Lesson | null }
  | { name: "history" }
  | { name: "glossary" }
  | { name: "settings" };

/** State of the question on screen. */
interface Turn {
  question: Question;
  tapped: PitchClass[];
  answered: boolean;
  correct: boolean;
  chosen: PlayerAnswer | null;
  replaysUsed: number;
}

export class App {
  private view: View = { name: "home" };
  private settings: SettingsData = loadSettings();
  private ledger = new Ledger();
  private main!: HTMLElement;
  private nav!: HTMLElement;
  private xpBadge!: HTMLElement;
  private muteBtn!: HTMLButtonElement;

  // game state
  private session: GameSession | null = null;
  private questions: Question[] = [];
  private index = 0;
  private turn: Turn | null = null;
  private timerId: number | null = null;
  private timerEnd = 0;
  private toast: string | null = null;
  private lastScreenKey = "";

  constructor(private readonly root: HTMLElement) {}

  start(): void {
    this.applySettings();
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.applyTheme());
    document.addEventListener("keydown", (e) => this.onKey(e));
    this.root.replaceChildren(this.shell());
    if (this.ledger.lastWarning) this.toast = this.ledger.lastWarning;
    this.render();
  }

  // ---------- shell ----------

  private shell(): HTMLElement {
    this.nav = h("nav", { class: "sidebar-nav", "aria-label": "Main" });
    this.main = h("main", { class: "content", id: "main", tabindex: "-1" });
    this.xpBadge = h("span", { class: "xp-badge" });
    this.muteBtn = h("button", {
      class: "icon-btn",
      type: "button",
      onclick: () => {
        this.settings.muted = !this.settings.muted;
        this.persist();
      },
    });
    return h(
      "div",
      { class: "window" },
      h(
        "header",
        { class: "titlebar" },
        h("div", { class: "lights", "aria-hidden": "true" },
          h("span", { class: "light red" }), h("span", { class: "light yellow" }), h("span", { class: "light green" })),
        h("div", { class: "window-title" }, "Pitch Path"),
        h("div", { class: "titlebar-right" }, this.xpBadge, this.muteBtn),
      ),
      h("div", { class: "window-body" }, h("aside", { class: "sidebar" }, this.nav), this.main),
    );
  }

  private renderNav(): void {
    const item = (label: string, icon: string, view: View, active: boolean) =>
      h("button", {
        class: `nav-item${active ? " active" : ""}`,
        type: "button",
        "aria-current": active ? "page" : undefined,
        onclick: () => this.go(view),
      }, h("span", { class: "nav-icon", "aria-hidden": "true" }, icon), label);
    const v = this.view.name;
    const inPath = v === "home" || v === "lesson" || v === "game" || v === "results";
    this.nav.replaceChildren(
      h("div", { class: "nav-section" }, "Learn"),
      item("Learning Path", "♪", { name: "home" }, inPath),
      item("Glossary", "Aa", { name: "glossary" }, v === "glossary"),
      h("div", { class: "nav-section" }, "Progress"),
      item("History", "☰", { name: "history" }, v === "history"),
      item("Settings", "⚙", { name: "settings" }, v === "settings"),
      h("div", { class: "nav-footer" }, `Level: ${cap(this.settings.difficulty)}`),
    );
    this.xpBadge.textContent = `${this.ledger.totalXp()} XP`;
    this.muteBtn.textContent = this.settings.muted ? "🔇" : "🔊";
    this.muteBtn.setAttribute("aria-label", this.settings.muted ? "Unmute sound" : "Mute sound");
  }

  private go(view: View): void {
    this.stopTimer();
    this.view = view;
    this.render();
    this.main.focus({ preventScroll: true });
  }

  private render(): void {
    this.renderNav();
    let screen: HTMLElement;
    switch (this.view.name) {
      case "home": screen = this.homeView(); break;
      case "lesson": screen = this.lessonView(this.view.id); break;
      case "game": screen = this.gameView(); break;
      case "results": screen = this.resultsView(this.view); break;
      case "history": screen = this.historyView(); break;
      case "glossary": screen = this.glossaryView(); break;
      case "settings": screen = this.settingsView(); break;
    }
    // Fade in only when the screen changes, not on every re-render.
    const key = `${this.view.name}:${"id" in this.view ? this.view.id : ""}:${this.view.name === "game" ? this.index : ""}`;
    if (key !== this.lastScreenKey) screen.classList.add("enter");
    this.lastScreenKey = key;
    const children: HTMLElement[] = [];
    if (this.toast) {
      children.push(h("div", { class: "toast", role: "status" }, this.toast));
      this.toast = null;
    }
    children.push(screen);
    this.main.replaceChildren(...children);
  }

  // ---------- home ----------

  private isUnlocked(lesson: Lesson): boolean {
    return this.settings.unlockAll || lesson.requires === null || this.ledger.isCompleted(lesson.requires);
  }

  private homeView(): HTMLElement {
    const done = LESSONS.filter((l) => this.ledger.isCompleted(l.id)).length;
    const current = LESSONS.find((l) => this.isUnlocked(l) && !this.ledger.isCompleted(l.id));
    return h("section", { class: "screen" },
      h("h1", {}, "Learning Path"),
      h("p", { class: "muted" }, `${done} of ${LESSONS.length} units completed`),
      h("div", { class: "meter", role: "progressbar", "aria-valuenow": done, "aria-valuemax": LESSONS.length },
        h("div", { class: "meter-fill", style: `width:${(done / LESSONS.length) * 100}%` })),
      h("ol", { class: "unit-list" }, ...LESSONS.map((l) => {
        const unlocked = this.isUnlocked(l);
        const completed = this.ledger.isCompleted(l.id);
        const best = this.ledger.bestScore(l.id);
        const state = completed ? "completed" : l === current ? "current" : unlocked ? "open" : "locked";
        const badge = completed ? "✓ Done" : state === "current" ? "Up next" : unlocked ? "Open" : "🔒 Locked";
        return h("li", {},
          h("button", {
            class: `unit-card ${state}`,
            type: "button",
            disabled: !unlocked,
            onclick: () => this.go({ name: "lesson", id: l.id }),
          },
            h("span", { class: "unit-num" }, l.number),
            h("span", { class: "unit-text" },
              h("span", { class: "unit-title" }, l.title),
              h("span", { class: "unit-sub" }, `${l.summary} · ${l.gameTitle}`)),
            h("span", { class: "unit-meta" },
              h("span", { class: `badge ${state}` }, badge),
              best ? h("span", { class: "best" }, `Best ${best.correct}/${best.total}`) : null)));
      })),
    );
  }

  // ---------- lesson ----------

  private lessonView(id: string): HTMLElement {
    const lesson = getLesson(id);
    if (!lesson) return h("section", { class: "screen" }, h("p", {}, "Lesson not found."));
    return h("section", { class: "screen narrow" },
      h("button", { class: "link-btn", type: "button", onclick: () => this.go({ name: "home" }) }, "‹ Learning Path"),
      h("p", { class: "eyebrow" }, `Unit ${lesson.number}`),
      h("h1", {}, lesson.title),
      h("article", { class: "card article" }, ...lesson.article.map((p) => h("p", {}, richText(p)))),
      h("div", { class: "row end" },
        h("span", { class: "muted" }, `Practice: ${lesson.gameTitle} · ${cap(this.settings.difficulty)}`),
        h("button", { class: "btn primary", type: "button", onclick: () => this.startGame(lesson.id) }, "Start practice")),
    );
  }

  // ---------- game ----------

  private startGame(id: string): void {
    const lesson = getLesson(id);
    if (!lesson) return;
    this.session = new GameSession(lesson.game);
    this.questions = this.session.start(getConfig(this.settings.difficulty));
    this.index = 0;
    this.newTurn();
    this.go({ name: "game", id });
    this.startTimer();
    this.render();
    this.playCue();
  }

  private newTurn(): void {
    const q = this.questions[this.index];
    if (!q) return;
    this.turn = {
      question: q,
      tapped: q.kind === "sequence" ? [...q.given] : [],
      answered: false,
      correct: false,
      chosen: null,
      replaysUsed: 0,
    };
  }

  private playCue(): void {
    const q = this.turn?.question;
    if (q?.kind === "choice" && q.audio) synth.play(q.audio);
  }

  private gameView(): HTMLElement {
    const lesson = this.view.name === "game" ? getLesson(this.view.id) : undefined;
    const turn = this.turn;
    if (!lesson || !turn || !this.session) return h("section", { class: "screen" }, "No game running.");
    const q = turn.question;
    const cfg = getConfig(this.settings.difficulty);
    const total = this.session.total;

    const header = h("div", { class: "game-header" },
      h("button", { class: "link-btn", type: "button", onclick: () => this.go({ name: "lesson", id: lesson.id }) }, "‹ Quit"),
      h("span", { class: "game-title" }, `${lesson.gameTitle}`),
      h("span", { class: "chip" }, cap(cfg.level)),
      h("span", { class: "muted" }, `${this.index + 1} / ${total}`));

    const progress = h("div", { class: "meter" },
      h("div", { class: "meter-fill", style: `width:${(this.index / total) * 100}%` }));

    const remaining = Math.max(0, (this.timerEnd - Date.now()) / 1000);
    const timer = cfg.timerSeconds && !turn.answered
      ? h("div", { class: "timer", "aria-hidden": "true" },
          h("div", {
            class: "timer-fill",
            style: `--from:${(remaining / cfg.timerSeconds) * 100}%;animation-duration:${remaining}s`,
          }))
      : null;

    const card = h("div", { class: "card question-card" }, h("p", { class: "prompt" }, q.prompt));

    const audio = q.kind === "choice" ? q.audio : turn.answered ? q.playback : undefined;
    if (audio) {
      const left = cfg.replayLimit === null ? null : cfg.replayLimit - turn.replaysUsed;
      const canReplay = turn.answered || left === null || left > 0;
      card.append(h("button", {
        class: "btn ghost play-btn",
        type: "button",
        disabled: !canReplay,
        onclick: () => {
          if (!turn.answered) turn.replaysUsed++;
          synth.play(audio);
          this.render();
        },
      }, "▶ Play", left !== null && !turn.answered ? h("span", { class: "muted small" }, ` (${left} left)`) : null));
    }
    if (q.kind === "sequence" && q.pattern) {
      card.append(h("p", { class: "pattern" }, q.pattern));
    }

    const body = h("div", { class: "game-body" });
    const showLadder = q.kind === "sequence" || (q.highlight && q.highlight.length > 0);
    if (showLadder) {
      body.append(q.kind === "sequence" ? this.sequenceLadder(q, turn) : renderLadder({
        highlight: q.highlight ?? [],
        hideLabels: (q.hideLabels ?? false) && !turn.answered,
      }));
    }
    body.append(q.kind === "choice" ? this.choicePanel(q, turn) : this.sequencePanel(q, turn));

    return h("section", { class: "screen" }, header, progress, timer ?? "", card, body,
      turn.answered ? this.feedback(q, turn) : "");
  }

  private choicePanel(q: ChoiceQuestion, turn: Turn): HTMLElement {
    return h("div", { class: "options" }, ...q.options.map((opt, i) => {
      const classes = ["option"];
      if (turn.answered && opt === q.answer) classes.push("right");
      if (turn.answered && opt === turn.chosen && opt !== q.answer) classes.push("wrong");
      return h("button", {
        class: classes.join(" "),
        type: "button",
        disabled: turn.answered,
        onclick: () => this.submit(opt),
      }, h("kbd", {}, String(i + 1)), cap(opt));
    }));
  }

  private sequenceLadder(q: SequenceQuestion, turn: Turn): HTMLElement {
    return renderLadder({
      highlight: q.given,
      tapped: turn.tapped,
      correct: turn.answered && !turn.correct ? q.expected : null,
      onTap: turn.answered ? undefined : (pc) => {
        if (turn.tapped.includes(pc)) return;
        turn.tapped.push(pc);
        synth.tone(60 + pc, 0, 0.4);
        if (turn.tapped.length === q.expected.length) this.submit([...turn.tapped]);
        else this.render();
      },
    });
  }

  private sequencePanel(q: SequenceQuestion, turn: Turn): HTMLElement {
    const slots = q.expected.map((_, i) => {
      const pc = turn.tapped[i];
      return h("span", { class: `slot${pc === undefined ? " empty" : ""}` }, pc === undefined ? "·" : LADDER_LABELS[pc] ?? "");
    });
    return h("div", { class: "sequence-panel" },
      h("p", { class: "muted small" }, "Tap steps on the ladder. The ladder wraps: after B comes C."),
      h("div", { class: "slots" }, ...slots),
      h("button", {
        class: "btn ghost",
        type: "button",
        disabled: turn.answered || turn.tapped.length <= q.given.length,
        onclick: () => { turn.tapped.pop(); this.render(); },
      }, "↶ Undo"));
  }

  private submit(answer: PlayerAnswer): void {
    const turn = this.turn;
    if (!turn || turn.answered || !this.session) return;
    this.stopTimer();
    turn.chosen = answer;
    turn.correct = this.session.answer(turn.question, answer);
    turn.answered = true;
    synth.feedback(turn.correct);
    if (turn.question.kind === "sequence") {
      const playback = turn.question.playback;
      window.setTimeout(() => synth.play(playback), 350);
    }
    this.render();
  }

  private feedback(q: Question, turn: Turn): HTMLElement {
    const last = this.index + 1 >= this.questions.length;
    const timedOut = turn.chosen === "" || (Array.isArray(turn.chosen) && turn.chosen.length === 0);
    return h("div", { class: `feedback ${turn.correct ? "good" : "bad"}`, role: "status" },
      h("span", { class: "fb-icon", "aria-hidden": "true" }, turn.correct ? "✓" : "✕"),
      h("div", { class: "fb-text" },
        h("strong", {}, turn.correct ? "Correct" : timedOut ? "Time's up" : "Not quite"),
        h("p", {}, q.explain)),
      h("button", { class: "btn primary", type: "button", id: "next-btn", onclick: () => this.next() },
        last ? "See results" : "Next"));
  }

  private next(): void {
    if (!this.session || this.view.name !== "game") return;
    this.index++;
    if (this.index >= this.questions.length) {
      this.finish(this.view.id);
      return;
    }
    this.newTurn();
    this.startTimer();
    this.render();
    this.playCue();
  }

  private finish(id: string): void {
    const lesson = getLesson(id);
    if (!lesson || !this.session) return;
    const result = this.session.end();
    const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1] ?? null;
    const wasUnlocked = nextLesson ? this.isUnlocked(nextLesson) : true;
    try {
      this.ledger.add({
        unitId: lesson.id,
        unitTitle: lesson.title,
        correct: result.correct,
        total: result.total,
        xp: result.xp,
        passed: result.passed,
        difficulty: this.settings.difficulty,
      });
    } catch (err) {
      this.toast = err instanceof StorageError ? err.message : "Could not save this attempt.";
    }
    const newlyUnlocked = nextLesson && !wasUnlocked && this.isUnlocked(nextLesson) ? nextLesson : null;
    this.session = null;
    this.go({ name: "results", id, result, newlyUnlocked });
  }

  // ---------- timer ----------

  private startTimer(): void {
    this.stopTimer();
    const secs = getConfig(this.settings.difficulty).timerSeconds;
    if (!secs || !this.turn) return;
    const q = this.turn.question;
    this.timerEnd = Date.now() + secs * 1000;
    this.timerId = window.setTimeout(() => this.submit(q.kind === "choice" ? "" : []), secs * 1000);
  }

  private stopTimer(): void {
    if (this.timerId !== null) window.clearTimeout(this.timerId);
    this.timerId = null;
  }

  // ---------- results ----------

  private resultsView(v: Extract<View, { name: "results" }>): HTMLElement {
    const lesson = getLesson(v.id);
    const { result } = v;
    const pct = Math.round((result.correct / result.total) * 100);
    const nextLesson = lesson ? LESSONS[LESSONS.indexOf(lesson) + 1] : undefined;
    return h("section", { class: "screen narrow center" },
      h("div", { class: `score-ring ${result.passed ? "good" : "bad"}`, style: `--pct:${pct}` },
        h("span", {}, `${result.correct}/${result.total}`)),
      h("h1", {}, result.passed ? "Nice work!" : "Keep practicing"),
      h("p", { class: "muted" },
        result.passed ? `You completed Unit ${lesson?.number ?? ""}: ${lesson?.title ?? ""}` : "Score 60% or more to complete the unit."),
      h("div", { class: "stat-row" },
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, `+${result.xp}`), h("span", {}, "XP earned")),
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, `${pct}%`), h("span", {}, "Score")),
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, cap(this.settings.difficulty)), h("span", {}, "Level"))),
      v.newlyUnlocked ? h("p", { class: "unlock" }, `🔓 Unit ${v.newlyUnlocked.number} unlocked: ${v.newlyUnlocked.title}`) : "",
      h("div", { class: "row center" },
        h("button", { class: "btn ghost", type: "button", onclick: () => this.startGame(v.id) }, "Try again"),
        nextLesson && this.isUnlocked(nextLesson)
          ? h("button", { class: "btn primary", type: "button", onclick: () => this.go({ name: "lesson", id: nextLesson.id }) }, "Next unit")
          : h("button", { class: "btn primary", type: "button", onclick: () => this.go({ name: "home" }) }, "Learning Path")),
      h("p", { class: "muted small" }, "Saved to your history."),
    );
  }

  // ---------- history (the ledger) ----------

  private historyFilter = "";
  private confirmReset = false;

  private historyView(): HTMLElement {
    const records = this.ledger.list(this.historyFilter || undefined);
    const all = this.ledger.list();
    const completed = LESSONS.filter((l) => this.ledger.isCompleted(l.id)).length;
    const select = h("select", {
      "aria-label": "Filter by unit",
      onchange: (e: Event) => { this.historyFilter = (e.target as HTMLSelectElement).value; this.render(); },
    }, h("option", { value: "" }, "All units"),
      ...LESSONS.map((l) => h("option", { value: l.id, selected: this.historyFilter === l.id }, `Unit ${l.number}: ${l.title}`)));

    const rows = records.map((r) => h("tr", {},
      h("td", {}, new Date(r.timestamp).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })),
      h("td", {}, r.unitTitle),
      h("td", {}, `${r.correct}/${r.total}`),
      h("td", {}, cap(r.difficulty)),
      h("td", {}, `+${r.xp}`),
      h("td", {}, h("span", { class: `badge ${r.passed ? "completed" : "open"}` }, r.passed ? "✓ Passed" : "Retry")),
      h("td", {}, h("button", {
        class: "icon-btn danger",
        type: "button",
        "aria-label": `Delete attempt from ${new Date(r.timestamp).toLocaleString()}`,
        onclick: () => { this.ledger.remove(r.id); this.render(); },
      }, "🗑"))));

    return h("section", { class: "screen" },
      h("h1", {}, "History"),
      h("div", { class: "stat-row left" },
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, String(this.ledger.totalXp())), h("span", {}, "Total XP")),
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, String(all.length)), h("span", {}, "Attempts")),
        h("div", { class: "stat" }, h("span", { class: "stat-num" }, `${completed}/${LESSONS.length}`), h("span", {}, "Units done"))),
      h("div", { class: "row between" }, select,
        h("button", {
          class: `btn ${this.confirmReset ? "danger" : "ghost"}`,
          type: "button",
          disabled: all.length === 0,
          onclick: () => {
            if (this.confirmReset) { this.ledger.reset(); this.confirmReset = false; this.toast = "All progress was reset."; }
            else this.confirmReset = true;
            this.render();
          },
        }, this.confirmReset ? "Click again to confirm reset" : "Reset all progress")),
      records.length === 0
        ? h("div", { class: "card empty" }, "No attempts yet. Finish a practice round and it will appear here.")
        : h("div", { class: "card table-wrap" }, h("table", {},
            h("thead", {}, h("tr", {}, ...["Date", "Unit", "Score", "Level", "XP", "Result", ""].map((t) => h("th", {}, t)))),
            h("tbody", {}, ...rows))),
    );
  }

  // ---------- glossary ----------

  private glossaryView(): HTMLElement {
    return h("section", { class: "screen narrow" },
      h("h1", {}, "Glossary"),
      h("dl", { class: "card glossary" }, ...GLOSSARY.flatMap((g) => [h("dt", {}, g.term), h("dd", {}, g.definition)])));
  }

  // ---------- settings ----------

  private settingsView(): HTMLElement {
    this.confirmReset = false;
    const segmented = <T extends string>(label: string, values: readonly T[], current: T, set: (v: T) => void) =>
      h("div", { class: "setting" }, h("span", { class: "setting-label" }, label),
        h("div", { class: "segmented", role: "radiogroup", "aria-label": label }, ...values.map((v) =>
          h("button", {
            type: "button",
            role: "radio",
            "aria-checked": v === current ? "true" : "false",
            class: v === current ? "on" : "",
            onclick: () => { set(v); this.persist(); },
          }, cap(v)))));
    const toggle = (label: string, value: boolean, set: (v: boolean) => void, hint?: string) =>
      h("label", { class: "setting" },
        h("span", { class: "setting-label" }, label, hint ? h("span", { class: "muted small block" }, hint) : null),
        h("input", { type: "checkbox", class: "switch", checked: value, onchange: (e: Event) => { set((e.target as HTMLInputElement).checked); this.persist(); } }));
    const cfg = getConfig(this.settings.difficulty);
    return h("section", { class: "screen narrow" },
      h("h1", {}, "Settings"),
      h("div", { class: "card settings" },
        segmented<ThemeChoice>("Theme", ["system", "light", "dark"], this.settings.theme, (v) => (this.settings.theme = v)),
        segmented<Difficulty>("Difficulty", ["easy", "medium", "hard"], this.settings.difficulty, (v) => (this.settings.difficulty = v)),
        h("p", { class: "muted small" },
          `${cfg.optionCount} answer options · timer ${cfg.timerSeconds ? cfg.timerSeconds + "s" : "off"} · replays ${cfg.replayLimit ?? "unlimited"} · keys ${cfg.keys.join(", ")}`),
        h("label", { class: "setting" }, h("span", { class: "setting-label" }, "Volume"),
          h("input", { type: "range", min: 0, max: 1, step: 0.05, value: this.settings.volume,
            oninput: (e: Event) => { this.settings.volume = Number((e.target as HTMLInputElement).value); synth.setVolume(this.settings.volume); saveSettings(this.settings); },
            onchange: () => synth.tone(69, 0, 0.4) })),
        toggle("Mute", this.settings.muted, (v) => (this.settings.muted = v)),
        toggle("Reduce motion", this.settings.reduceMotion, (v) => (this.settings.reduceMotion = v)),
        toggle("Unlock all units", this.settings.unlockAll, (v) => (this.settings.unlockAll = v), "For learners who want to skip ahead"),
      ),
      h("p", { class: "muted small" }, "Lesson articles are the same on every level. Only the practice changes."),
    );
  }

  private persist(): void {
    saveSettings(this.settings);
    this.applySettings();
    this.render();
  }

  private applySettings(): void {
    synth.setVolume(this.settings.volume);
    synth.setMuted(this.settings.muted);
    document.documentElement.dataset.reduceMotion = String(this.settings.reduceMotion);
    this.applyTheme();
  }

  private applyTheme(): void {
    const t = this.settings.theme;
    const dark = t === "dark" || (t === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }

  // ---------- keyboard ----------

  private onKey(e: KeyboardEvent): void {
    if (this.view.name !== "game" || !this.turn) return;
    const q = this.turn.question;
    if (!this.turn.answered && q.kind === "choice") {
      const n = Number(e.key);
      const opt = q.options[n - 1];
      if (opt !== undefined) this.submit(opt);
    } else if (this.turn.answered && e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
      this.next();
    }
  }
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
