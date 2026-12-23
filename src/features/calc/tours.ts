/** First-visit tutorial for Mechanisms, presented by Rad. Calculations uses the hints in onboarding.ts. */
import type { TourStep } from '@/ui/Tutorial';
import { tr } from '@/i18n';

export const MECHANISMS_TOUR: TourStep[] = [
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
