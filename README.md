# HerRhythm

*Understand the weather within.*

HerRhythm shows where you are in your cycle today, which of six subphases you're in, what your hormones are typically doing, and why you might feel the way you do, plus small, doable tips for the day. The aim: help women understand the rhythm of their moods so they can self-regulate, rather than be labelled.

## Version 1

- Enter your period start date (day 1, your choice), end date and usual cycle length; edit any time, with no nagging about logging late.
- Six subphases: menstrual, early follicular, late follicular, ovulation, early luteal, late luteal. Luteal phases count back ~14 days from the next expected period.
- Main screen: cycle day, subphase with a weather visual, a one-line "how you might feel", "What might help today", and a reassuring note on low days.
- "Hormones in play today": estrogen, progesterone and testosterone first, FSH and LH in the background, each with its role and likely mood effect. Typical patterns, not measured levels.
- Tap the cycle strip to peek at other phases.
- **Device-only:** data lives in the browser's local storage. No server, database or accounts. Export/Import backup in Settings.

## Run locally

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # cycle maths tests
```

Deployed on Vercel. Not medical advice or contraception.
