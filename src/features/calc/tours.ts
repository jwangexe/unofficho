/** First-visit tutorials for Mechanisms, presented by Rad. Calculations uses the hints in onboarding.ts. */
import type { TourStep } from '@/ui/Tutorial';
import { tr } from '@/i18n';

const INTRO: TourStep[] = [
  {
    pose: 'idle',
    title: tr('Mechanisms'),
    text: tr('Here you derive rate laws from elementary steps.'),
  },
  {
    pose: 'pointing',
    target: 'scheme',
    title: tr('The mechanism'),
    text: tr('These are the elementary steps, with rate constants on the arrows. Each step’s rate is k times the reaction concentrations.'),
  },
];

export const MECHANISMS_TOUR: TourStep[] = [
  ...INTRO,
  {
    pose: 'pointing',
    target: 'style',
    title: tr('Derive it, or pick it'),
    text: tr(
      'Derive it walks you through the algebra. Pick the rate law is the quick version, for when you just want to check you know the answer.',
    ),
  },
  {
    pose: 'thinking',
    target: 'equations',
    title: tr('1. Write the equations'),
    text: tr(
      'For each intermediate in steady state, give every step’s rate a coefficient: + if the step forms it, − if it uses it up, ×2 if two form or go at once.',
    ),
  },
  {
    pose: 'thinking',
    title: tr('2. Solve by substitution'),
    text: tr(
      'Pick an intermediate and tap terms onto the top or bottom of its fraction. I’ll circle anything in the wrong place, then substitute your result into whatever is left.',
    ),
  },
  {
    pose: 'correct',
    title: tr('3. The rate law'),
    text: tr('Finally choose the simplified rate law.'),
  },
  {
    pose: 'celebrating',
    target: 'modes',
    title: tr('Then explore'),
    text: tr('You can switch the approximations to see how the rate law and its limiting cases change.'),
  },
];

/** The same, for a mechanism derived with blocks on a canvas. */
export const MECHANISMS_BLOCKS_TOUR: TourStep[] = [
  ...INTRO,
  {
    pose: 'thinking',
    target: 'mech-blocks',
    title: tr('1. Build the equations'),
    text: tr(
      'Add a Steady state block for each intermediate in steady state, or a Pre-equilibrium block for a fast step, and choose which.',
    ),
  },
  {
    pose: 'pointing',
    target: 'mech-canvas',
    title: tr('2. Connect the rates'),
    text: tr(
      'Each step’s rate is a block. Drag from its dot to a gap, such as Formed by or Used up by. Tap ×1 on the arrow to make it ×2 if two form or go at once.',
    ),
  },
  {
    pose: 'thinking',
    target: 'mech-check',
    title: tr('3. Check, then solve'),
    text: tr(
      'Tap Check whenever you like, and I’ll mark anything wrong. Connect each correct equation to a Solve block and put its terms on the top or bottom.',
    ),
  },
  {
    pose: 'correct',
    target: 'mech-canvas',
    title: tr('4. The rate law'),
    text: tr('Connect what you’ve solved to the Rate block, check it, and choose the simplified rate law.'),
  },
];
