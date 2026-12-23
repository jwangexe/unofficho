# Translating the interface

**Why.** UnoffIChO is used by olympiad students outside the UK. The author asked for the interface first; the chemistry can wait.

**Goals.** Menus, buttons, hints, feedback, settings and sign-in in Simplified Chinese, Traditional Chinese, Spanish and French.
Anything without a translation shows in English.

**Not now.** Questions, formula names, reagent cards, Book pages, guides, About, Privacy, What's new, emails, the author's own tools
(review, inbox, stats), and separate web addresses per language. All stay in English.

**Approaches.**

1. *English text as the key* (chosen): `tr('Sign in')`, with one JSON file per language. The code stays readable, and English is the
   fallback with nothing extra to maintain. Cost: rewording the English means updating the key in each file; a test catches it.
2. Named keys (`tr('auth.signIn')`) with an English file too: rewording is free, but the author would edit copy in a different file
   from the screen it is on.
3. A library (i18next, FormatJS): plural rules and tooling the app does not need, for more to download.

**How it works.**

- `src/i18n/index.ts` picks the language: the student's choice, else the first of the browser's languages the app has, else English.
- `src/main.tsx` loads that language's file before the app, so `tr` works anywhere, including constants. Changing language reloads the page.
- The choice is kept on the device, like the theme.
- `tests/i18n.test.ts` fails if a string has no translation in some language, a translation is unused, or its placeholders differ.
