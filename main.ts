// wifi-99-excuse-20261227
//
// One line, 1-180 characters: a Wi-Fi router's excuse as a download
// hits 99% and drops. Built for the make.fun bounty
// u-anhtan7d123-wi-fi-drops-at-99-percent-the-router-s-ba189c73
// (program/v1, no entry fee).
//
// Method: a small deterministic tournament. 26 candidate excuses from
// 8 comic families are scored on 5 axes computed from the text itself
// (specificity, blame-shift, router voice, punch, freshness). The
// highest total wins and is written as the single entry line.
// No network, no randomness, no clock: same output every run.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Family =
  | "microwave-interference"
  | "isp-blame"
  | "hardware-fatigue"
  | "neighbor"
  | "bureaucratic"
  | "existential"
  | "weather-and-walls"
  | "household-chaos";

interface Candidate {
  family: Family;
  line: string;
}

const CANDIDATES: Candidate[] = [
  // --- microwave-interference: the classic 2.4 GHz feud ---
  {
    family: "microwave-interference",
    line: "I carried 99% of that download; the last percent is between you and the microwave I share a wall with.",
  },
  {
    family: "microwave-interference",
    line: "Sorry, the microwave started reheating soup at 99% and it outranks me in this kitchen.",
  },
  {
    family: "microwave-interference",
    line: "At 99% the microwave woke up and started shouting over me on my own frequency.",
  },
  {
    family: "microwave-interference",
    line: "I got you to 99%, then someone pressed popcorn and my signal became seasoning.",
  },
  // --- isp-blame: pass the packet upstream ---
  {
    family: "isp-blame",
    line: "I delivered 99% faithfully; your provider kept the last percent as a handling fee.",
  },
  {
    family: "isp-blame",
    line: "Blame the street cabinet: I had 99% in my hands when the line outside went quiet.",
  },
  {
    family: "isp-blame",
    line: "The last percent is still in a van somewhere between the exchange and your wall.",
  },
  // --- hardware-fatigue: an old router, tired ---
  {
    family: "hardware-fatigue",
    line: "I am nine years old, I carried 99% uphill, and my little fan has filed for rest.",
  },
  {
    family: "hardware-fatigue",
    line: "At 99% my capacitors remembered every summer since 2016 and simply sat down.",
  },
  {
    family: "hardware-fatigue",
    line: "I blinked all night for that 99%; even routers need one dramatic faint.",
  },
  // --- neighbor: the flat next door did it ---
  {
    family: "neighbor",
    line: "Your neighbor's baby monitor and I have been feuding since 99% of your download.",
  },
  {
    family: "neighbor",
    line: "I had 99% until next door turned on every smart bulb they own at once.",
  },
  {
    family: "neighbor",
    line: "Ask the flat above: their new router moved into my channel at exactly 99%.",
  },
  // --- bureaucratic: paperwork, but packets ---
  {
    family: "bureaucratic",
    line: "Your download reached 99% and is now pending approval from a department I invented.",
  },
  {
    family: "bureaucratic",
    line: "Form 99-B was missing, so the final percent has been returned to sender.",
  },
  {
    family: "bureaucratic",
    line: "I processed 99% today; the last percent requires a signature and three business days.",
  },
  // --- existential: a router questions the download ---
  {
    family: "existential",
    line: "At 99% I wondered whether you truly needed the file, and the wondering cost us both.",
  },
  {
    family: "existential",
    line: "I carried 99% and then asked what any of us are downloading toward, really.",
  },
  {
    family: "existential",
    line: "The last percent is where I keep my doubts about being a box that blinks.",
  },
  // --- weather-and-walls: physics as alibi ---
  {
    family: "weather-and-walls",
    line: "Rain hit the roof at 99% and the old wiring in these walls took it personally.",
  },
  {
    family: "weather-and-walls",
    line: "I pushed 99% through two brick walls; the last percent is still in the brick.",
  },
  {
    family: "weather-and-walls",
    line: "A thunderstorm two streets away sneezed at 99% and I lost my grip on the rest.",
  },
  // --- household-chaos: pets, people, plugs ---
  {
    family: "household-chaos",
    line: "The cat sat on me at 99% with the confidence of a landlord collecting rent.",
  },
  {
    family: "household-chaos",
    line: "Someone unplugged me at 99% to charge a phone that was already at 100%.",
  },
  {
    family: "household-chaos",
    line: "I survived the vacuum, the toddler, and 99% of your download before giving up.",
  },
  {
    family: "household-chaos",
    line: "At 99% the whole house streamed at once and I chose peace over your progress bar.",
  },
];

// ---------------------------------------------------------------------
// Five-axis scoring. Every axis is computed from the line's own text,
// so the tournament is auditable: change a line and its score moves.
//
//   1. specificity  - anchored to the brief (99%) and to a concrete,
//                     physical detail rather than a vague failure.
//   2. blameShift   - a real excuse deflects: it names who or what
//                     else owns the last percent.
//   3. routerVoice  - first person, the router speaking for itself,
//                     with a verb of effort (carried, pushed, blinked).
//   4. punch        - length in the quotable band, a turn in the
//                     middle, and an ending that lands on a concrete
//                     word instead of trailing off.
//   5. freshness    - penalises stock router-speak (sorry, buffering,
//                     weak signal, please restart) that any error
//                     page could have written.
// ---------------------------------------------------------------------

const CONCRETE = [
  "microwave", "wall", "kitchen", "soup", "popcorn", "cabinet", "van",
  "fan", "capacitors", "monitor", "bulb", "channel", "form", "signature",
  "roof", "brick", "wiring", "cat", "vacuum", "toddler", "phone", "box",
  "fee", "rent", "percent",
];

const BLAME_MARKERS = [
  "between you and", "blame", "ask the", "your provider", "your neighbor",
  "next door", "someone", "the cat", "pending approval", "returned to sender",
];

const EFFORT_VERBS = [
  "carried", "delivered", "pushed", "processed", "survived", "blinked",
  "had", "got you", "feuding",
];

const CLICHES = [
  "sorry", "buffering", "weak signal", "please restart", "connection lost",
  "try again", "giving up", "simply sat down", "peace over",
];

function countHits(text: string, needles: string[]): number {
  const lower = text.toLowerCase();
  return needles.filter((n) => lower.includes(n)).length;
}

interface Axes {
  specificity: number;
  blameShift: number;
  routerVoice: number;
  punch: number;
  freshness: number;
}

function score(line: string): Axes {
  const lower = line.toLowerCase();
  const words = line.trim().split(/\s+/);

  // 1. Specificity: the 99% anchor is the brief itself; a second
  //    number or a spelled-out "last percent" sharpens it further,
  //    and concrete physical nouns ground the scene.
  let specificity = 0;
  if (lower.includes("99%")) specificity += 4;
  if (lower.includes("last percent") || lower.includes("final percent")) {
    specificity += 2;
  }
  specificity += Math.min(3, countHits(line, CONCRETE));

  // 2. Blame-shift: explicit deflection markers, plus addressing the
  //    human directly ("you") so the excuse has someone to land on.
  let blameShift = Math.min(6, countHits(line, BLAME_MARKERS) * 3);
  if (/\byou\b/i.test(line)) blameShift += 2;
  if (/\byour\b/i.test(line)) blameShift += 1;

  // 3. Router voice: first-person pronouns and a verb of effort.
  let routerVoice = 0;
  if (/^I\b/.test(line)) routerVoice += 3;
  else if (/\bI\b/.test(line)) routerVoice += 2;
  if (/\b(my|me)\b/i.test(line)) routerVoice += 2;
  routerVoice += Math.min(3, countHits(line, EFFORT_VERBS) * 2);

  // 4. Punch: quotable length band, a mid-line turn (semicolon or
  //    comma pivot), and a concrete final word.
  let punch = 0;
  const len = line.length;
  if (len >= 80 && len <= 115) punch += 4;
  else if (len >= 60 && len < 80) punch += 2;
  else if (len > 115 && len <= 140) punch += 1;
  if (line.includes(";")) punch += 2;
  const lastWord = words[words.length - 1].replace(/[^a-z]/gi, "").toLowerCase();
  if (CONCRETE.includes(lastWord) || lastWord === "with") punch += 2;

  // 5. Freshness: start clean, lose points for stock phrases.
  const freshness = Math.max(0, 6 - countHits(line, CLICHES) * 3);

  return { specificity, blameShift, routerVoice, punch, freshness };
}

function total(axes: Axes): number {
  return (
    axes.specificity +
    axes.blameShift +
    axes.routerVoice +
    axes.punch +
    axes.freshness
  );
}

// ---------------------------------------------------------------------
// Tournament: score every candidate, keep the best. Ties break toward
// the earlier candidate, so the result is fully deterministic.
// ---------------------------------------------------------------------

interface Ranked {
  candidate: Candidate;
  axes: Axes;
  total: number;
}

function runTournament(candidates: Candidate[]): Ranked[] {
  return candidates
    .map((candidate, index) => {
      const axes = score(candidate.line);
      return { candidate, axes, total: total(axes), index };
    })
    .sort((a, b) => b.total - a.total || a.index - b.index)
    .map(({ candidate, axes, total: t }) => ({ candidate, axes, total: t }));
}

// ---------------------------------------------------------------------
// Validation: the brief is one line of 1-180 characters. Every
// candidate must satisfy it before it may compete, and the winner is
// checked again before anything is written.
// ---------------------------------------------------------------------

function validate(line: string): void {
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (line.length < 1 || line.length > 180) {
    throw new Error(`entry must be 1-180 characters, got ${line.length}`);
  }
  if (line.trim() !== line) {
    throw new Error("entry must not have leading or trailing whitespace");
  }
}

function main(): void {
  const families = new Set(CANDIDATES.map((c) => c.family));
  if (CANDIDATES.length < 24) {
    throw new Error(`tournament needs >=24 candidates, got ${CANDIDATES.length}`);
  }
  if (families.size < 6) {
    throw new Error(`tournament needs >=6 families, got ${families.size}`);
  }
  for (const c of CANDIDATES) validate(c.line);

  const ranked = runTournament(CANDIDATES);
  const winner = ranked[0];
  validate(winner.candidate.line);

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "./output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");
  writeFileSync(outPath, winner.candidate.line + "\n", "utf8");

  console.log(
    `tournament: ${CANDIDATES.length} candidates, ${families.size} families`,
  );
  for (const r of ranked.slice(0, 5)) {
    const a = r.axes;
    console.log(
      `  ${r.total} [${r.candidate.family}] ` +
        `spec=${a.specificity} blame=${a.blameShift} voice=${a.routerVoice} ` +
        `punch=${a.punch} fresh=${a.freshness} :: ${r.candidate.line}`,
    );
  }
  console.log(`winner (${winner.candidate.line.length} chars) -> ${outPath}`);
  console.log(winner.candidate.line);
}

main();
