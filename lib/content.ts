import type { PhaseId } from "./cycle.ts";

export type Level = "low" | "rising" | "peaking" | "steady" | "falling" | "surging";

export type HormoneId = "estrogen" | "progesterone" | "testosterone" | "fsh" | "lh";

export interface HormoneInfo {
  name: string;
  role: string;
  /** Mood-shaping hormones are shown first and prominently; FSH/LH sit in the background. */
  moodShaping: boolean;
}

export const HORMONES: Record<HormoneId, HormoneInfo> = {
  estrogen: {
    name: "Estrogen",
    role: "Builds the womb lining. Linked to energy, mood and confidence.",
    moodShaping: true,
  },
  progesterone: {
    name: "Progesterone",
    role: "Prepares the body for a possible pregnancy after ovulation. Can feel calming, but also sleepy or bloated.",
    moodShaping: true,
  },
  testosterone: {
    name: "Testosterone",
    role: "A small bump around ovulation. Linked to drive and libido.",
    moodShaping: true,
  },
  fsh: {
    name: "FSH",
    role: "Starts eggs maturing early in the cycle.",
    moodShaping: false,
  },
  lh: {
    name: "LH",
    role: "Its surge triggers ovulation.",
    moodShaping: false,
  },
};

export interface HormoneToday {
  level: Level;
  /** What this level may mean for how you feel today. */
  mood: string;
}

export interface PhaseContent {
  name: string; // subphase name
  weather: string; // weather label
  season: string; // short poetic tag
  feel: string; // one-line note on how you might feel
  help: string[]; // "What might help today": tiny, low-effort tips
  reassurance?: string; // shown on low days only
  hormones: Record<HormoneId, HormoneToday>;
}

export const LEVEL_LABEL: Record<Level, string> = {
  low: "Low",
  rising: "Rising",
  peaking: "Peaking",
  steady: "Steady",
  falling: "Falling",
  surging: "Surging",
};

/** Rough 0–1 height for the little level bars. */
export const LEVEL_HEIGHT: Record<Level, number> = {
  low: 0.18,
  falling: 0.4,
  steady: 0.5,
  rising: 0.68,
  peaking: 0.95,
  surging: 1,
};

export const PHASES: Record<PhaseId, PhaseContent> = {
  menstrual: {
    name: "Menstrual",
    weather: "Rain",
    season: "Inner winter",
    feel: "Rain day. Estrogen and progesterone are both low, so you may feel tired and want to turn inward.",
    help: [
      "Have a glass of water now.",
      "A hot water bottle on your tummy for cramps.",
      "Try gentle movement and an easier to-do list.",
    ],
    reassurance:
      "This is a rainy phase. It's hormonal, it will pass, and you're still capable.",
    hormones: {
      estrogen: { level: "low", mood: "Low estrogen can mean low energy and a wish to rest." },
      progesterone: { level: "low", mood: "Its drop is what started your period. Little effect on mood now." },
      testosterone: { level: "low", mood: "Drive may feel quieter than usual." },
      fsh: { level: "rising", mood: "Quietly getting the next cycle going. Little direct mood effect." },
      lh: { level: "low", mood: "Resting for now. Little direct mood effect." },
    },
  },
  earlyFollicular: {
    name: "Early follicular",
    weather: "Sunrise",
    season: "Inner spring",
    feel: "Sky clearing. Estrogen is starting to rise, so energy and mood often lift a little each day.",
    help: [
      "A good moment to plan. Jot down one thing you'd like to start this week.",
      "Try a short walk in daylight.",
    ],
    hormones: {
      estrogen: { level: "rising", mood: "Rising estrogen often brings a gradual lift in energy and optimism." },
      progesterone: { level: "low", mood: "Still low, so no sleepy, heavy feeling from it." },
      testosterone: { level: "rising", mood: "Slowly building, with curiosity and drive coming back." },
      fsh: { level: "rising", mood: "Maturing eggs. Little direct mood effect; rising estrogen does the lifting." },
      lh: { level: "low", mood: "Low and steady. Little direct mood effect." },
    },
  },
  lateFollicular: {
    name: "Late follicular",
    weather: "Sunny spells",
    season: "Late spring",
    feel: "Sunny spells. Estrogen is climbing fast, so you may feel sharper, chattier and more motivated.",
    help: [
      "Use the momentum: tackle the big task or book the tricky conversation.",
      "Keep water and a snack nearby so you don't run on empty.",
    ],
    hormones: {
      estrogen: { level: "rising", mood: "Climbing towards its peak, often lifting mood, focus and confidence." },
      progesterone: { level: "low", mood: "Still low." },
      testosterone: { level: "rising", mood: "Building, with more drive and get-up-and-go." },
      fsh: { level: "falling", mood: "Easing off as one egg takes the lead. Little direct mood effect." },
      lh: { level: "rising", mood: "Building up to its surge. Little direct mood effect." },
    },
  },
  ovulation: {
    name: "Ovulation",
    weather: "Full sun",
    season: "Inner summer",
    feel: "Full sun today. Estrogen is at its peak with a little testosterone boost, so you may feel more confident, social and full of energy.",
    help: [
      "A good day to present, network or ask for something.",
      "Pause and drink water in between all the doing.",
    ],
    hormones: {
      estrogen: { level: "peaking", mood: "At its peak: you may feel confident, social and upbeat." },
      progesterone: { level: "rising", mood: "Just starting to rise after the egg is released." },
      testosterone: { level: "peaking", mood: "A small peak, which can add boldness and libido." },
      fsh: { level: "surging", mood: "A small surge alongside LH. Little direct mood effect." },
      lh: {
        level: "surging",
        mood: "Its surge triggers ovulation. Little direct mood effect, but it coincides with the estrogen peak, when many feel confident and upbeat.",
      },
    },
  },
  earlyLuteal: {
    name: "Early luteal",
    weather: "Golden afternoon",
    season: "Inner autumn",
    feel: "Golden afternoon. Progesterone is rising, so you may feel calmer and more settled, and maybe a little sleepier.",
    help: [
      "Good for steady, focused work and finishing things off.",
      "Try an earlier night if you feel drowsy.",
    ],
    hormones: {
      estrogen: { level: "steady", mood: "Dips after ovulation, then a second, gentler rise keeps mood fairly even." },
      progesterone: { level: "rising", mood: "Rising towards its peak. It can feel calming, but also sleepy or bloated." },
      testosterone: { level: "falling", mood: "Easing off after its peak." },
      fsh: { level: "low", mood: "Low. Little direct mood effect." },
      lh: { level: "low", mood: "Back to low after the surge. Little direct mood effect." },
    },
  },
  lateLuteal: {
    name: "Late luteal",
    weather: "Clouds drifting in",
    season: "Late autumn",
    feel: "Clouds drifting in. Estrogen and progesterone are both falling, so you may feel low, gloomy or drained, even if nothing has gone wrong.",
    help: [
      "Have a glass of water now.",
      "Eat something with protein and step outside for ten minutes.",
      "Keep tomorrow's list short.",
    ],
    reassurance:
      "This is a cloudy phase. It's hormonal, it will pass, and you're still capable.",
    hormones: {
      estrogen: { level: "falling", mood: "Falling estrogen can bring low or gloomy moods with no obvious cause." },
      progesterone: { level: "falling", mood: "Its fall can affect sleep and make you feel more on edge or tearful." },
      testosterone: { level: "low", mood: "Lower, so drive may dip." },
      fsh: { level: "low", mood: "Low, starting to stir for the next cycle. Little direct mood effect." },
      lh: { level: "low", mood: "Low. Little direct mood effect." },
    },
  },
};

export const MOOD_SHAPING: HormoneId[] = ["estrogen", "progesterone", "testosterone"];
export const BACKGROUND: HormoneId[] = ["fsh", "lh"];
