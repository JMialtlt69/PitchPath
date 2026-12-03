// Ladder.ts: the pitch ladder, 12 steps from C (bottom) to B (top).
// Naturals sit in the main column; sharps/flats sit slightly to the right.
import { LADDER_LABELS, isNatural, type PitchClass } from "../engine/noteMath.js";
import { h } from "./dom.js";

export interface LadderOptions {
  highlight?: PitchClass[];
  tapped?: PitchClass[];
  hideLabels?: boolean;
  correct?: PitchClass[] | null;   // shown after checking a sequence
  onTap?: (pc: PitchClass) => void;
}

export function renderLadder(opts: LadderOptions): HTMLElement {
  const { highlight = [], tapped = [], hideLabels = false, correct = null, onTap } = opts;
  const ladder = h("div", { class: "pitch-ladder", role: "group", "aria-label": "Pitch ladder" });
  for (let pc = 11; pc >= 0; pc--) {
    const order = tapped.indexOf(pc);
    const classes = ["step", isNatural(pc) ? "natural" : "accidental"];
    if (highlight.includes(pc)) classes.push("lit");
    if (order >= 0) classes.push("tapped");
    if (correct?.includes(pc)) classes.push("answer");
    const label = hideLabels && highlight.includes(pc) ? "?" : hideLabels ? "" : LADDER_LABELS[pc];
    const btn = h(
      "button",
      {
        class: classes.join(" "),
        type: "button",
        disabled: !onTap,
        "aria-label": hideLabels ? `Step ${pc + 1}` : `${LADDER_LABELS[pc]}`,
        onclick: () => onTap?.(pc),
      },
      h("span", { class: "step-label" }, label ?? ""),
      order >= 0 ? h("span", { class: "step-order" }, String(order + 1)) : null,
    );
    ladder.append(btn);
  }
  return ladder;
}
