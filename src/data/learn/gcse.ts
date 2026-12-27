import type { GcseSkill } from '../levels/courses';
import type { Lesson } from './types';

/**
 * Learn mode at GCSE: one lesson for each type of calculation, in the order they build on each other. Keep numbers out of
 * the text where they change with the question. tests/learn.test.ts builds each example from its own instructions.
 */
export const GCSE_LESSONS: readonly Lesson[] = [
  {
    id: 'learn-formula-mass',
    skill: 'formula-mass',
    idea: 'The relative formula mass, $M_\\mathrm{r}$, is the relative atomic masses of all the atoms in a formula added together. The skill is counting the atoms.',
    examples: [
      {
        template: 'calc-gc-mr-nitrate',
        say: {
          Mr: 'Count the atoms first. The small 2 outside the bracket doubles everything inside it, so there is 1 metal atom, 2 N and 6 O. Multiply each $A_\\mathrm{r}$ by its count and add them up.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-isotopes',
    skill: 'isotopes',
    idea: 'Isotopes are atoms of one element with different masses. The relative atomic mass is their average, but the more common isotope counts for more.',
    examples: [
      {
        template: 'calc-gc-isotopes-two',
        say: {
          one: 'Find how much the first isotope adds to the average: its mass number times its abundance. The app reads the percentage as a fraction, so you do not divide by 100 yourself.',
          two: 'Do the same for the second isotope, with its own abundance.',
          Ar: 'Add the two shares together. The answer should lie between the two mass numbers, nearer to the more common one.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-percentage-by-mass',
    skill: 'percentage-by-mass',
    idea: 'This asks what share of a compound’s mass comes from one element: the mass of that element in the formula, divided by the mass of the whole formula.',
    examples: [
      {
        template: 'calc-gc-percent-oxygen',
        say: {
          Mr: 'Start with the mass of the whole formula. A carbonate has 1 metal atom, 1 C and 3 O.',
          P: 'Now compare the oxygen with the whole. There are 3 oxygen atoms, so all 3 count. On paper, multiply by 100 to get a percentage. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-moles-mass',
    skill: 'moles-mass',
    idea: 'A mole is a fixed number of particles. One mole of a substance has a mass equal to its $M_\\mathrm{r}$ in grams, so dividing a mass by $M_\\mathrm{r}$ tells you how many moles you have.',
    examples: [
      {
        template: 'calc-gc-moles-from-mass',
        say: {
          'g.Mr': 'You need the mass of one mole, so add up the $M_\\mathrm{r}$ of $\\ce{CaCO3}$: 1 Ca, 1 C and 3 O.',
          n: 'Divide the mass you have by the mass of one mole.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-particles',
    skill: 'particles',
    idea: 'One mole of anything contains $6.02 \\times 10^{23}$ particles. That is the Avogadro constant, and it turns moles into a number of particles.',
    examples: [
      {
        template: 'calc-gc-particles-from-moles',
        say: {
          N: 'Multiply the moles by the Avogadro constant, which is already in the formula. The question asks for molecules, so there is no need to count the atoms in each one.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-empirical',
    skill: 'empirical',
    idea: 'The empirical formula is the simplest whole-number ratio of atoms in a compound. Masses cannot be compared directly, because atoms of different elements have different masses. Turn them into moles first.',
    examples: [
      {
        template: 'calc-gc-empirical-chloride',
        say: {
          nT: 'Divide the mass of titanium by its $A_\\mathrm{r}$ to get moles of titanium atoms.',
          nC: 'Do the same for chlorine, with its own $A_\\mathrm{r}$.',
          x: 'Divide the chlorine by the titanium to see how many Cl atoms go with each Ti atom. It should come out close to a whole number.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-molecular',
    skill: 'molecular',
    idea: 'The empirical formula gives only the ratio of atoms. The $M_\\mathrm{r}$ tells you how many times that unit repeats in the real molecule.',
    examples: [
      {
        template: 'calc-gc-molecular-formula',
        say: {
          nC: 'Find the empirical formula first. Divide the mass of carbon by its $A_\\mathrm{r}$.',
          nH: 'Then do the same for hydrogen.',
          y: 'Divide the hydrogen by the carbon to get the number of H atoms for each C atom.',
          hs: 'Now find the mass of one empirical unit. Start with its hydrogen: the $A_\\mathrm{r}$ of H times the number you just found.',
          unit: 'Add the one carbon atom to finish the mass of the unit.',
          N: 'Divide the $M_\\mathrm{r}$ of the molecule by the mass of one unit. Each unit has one carbon atom, so this is also the number of carbon atoms.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-reacting-masses',
    skill: 'reacting-masses',
    idea: 'A balanced equation tells you how the amounts of the substances compare. Use what you know about one substance to find the mass of another.',
    examples: [
      {
        template: 'calc-gc-reacting-magnesium',
        say: {
          n: 'Equations count moles, not grams, so turn the mass of magnesium into moles. The equation has 2 Mg and 2 MgO, so you get the same number of moles of $\\ce{MgO}$.',
          'g.P': 'To get back to a mass you need the $M_\\mathrm{r}$ of $\\ce{MgO}$.',
          p: 'Multiply the moles of $\\ce{MgO}$ by its $M_\\mathrm{r}$ to get its mass.',
        },
      },
      {
        template: 'calc-gc-scale-limestone',
        say: {
          k: 'The two masses always stay in the same ratio. Divide the new mass of calcium carbonate by the old one to see how many times bigger it is.',
          p2: 'The calcium oxide gets bigger by the same number of times, so multiply its first mass by that.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-limiting',
    skill: 'limiting',
    idea: 'When two reactants are mixed, one usually runs out first. That is the limiting reactant, and it decides how much product you can make. The other is in excess.',
    examples: [
      {
        template: 'calc-gc-limiting-acid',
        say: {
          nM: 'Find how many moles of magnesium there are. The moles of acid are given.',
          need: 'Now ask how much magnesium the acid could use up. Each Mg needs 2 HCl, so halve the moles of acid. That is less magnesium than there is, so the acid runs out first and is limiting.',
          'g.M':
            'The acid decides the amount of product. Each Mg used makes one $\\ce{MgCl2}$, so you already know its moles. Find its $M_\\mathrm{r}$ next.',
          m: 'Multiply the moles of $\\ce{MgCl2}$ by its $M_\\mathrm{r}$. Use the moles from the acid, not all of the magnesium.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-balancing',
    skill: 'balancing',
    idea: 'The big numbers in a balanced equation are a ratio of moles. If you know the masses that react, you can turn them into moles and find the numbers yourself.',
    examples: [
      {
        template: 'calc-gc-balance-combustion',
        say: {
          'g.M': 'You need moles of both substances. Start with the $M_\\mathrm{r}$ of the fuel.',
          n: 'Divide the mass of the fuel by its $M_\\mathrm{r}$.',
          'g.O': 'Oxygen gas is $\\ce{O2}$, so its $M_\\mathrm{r}$ is two oxygen atoms, not one.',
          nO: 'Divide the mass of oxygen by that.',
          x: 'Divide the moles of oxygen by the moles of fuel. The answer is close to a whole number: that is the number in front of $\\ce{O2}$.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-conc-mass',
    skill: 'conc-mass',
    idea: 'Concentration tells you how much solute there is in each $\\mathrm{dm^3}$ of solution. In $\\mathrm{g/dm^3}$, it is the mass divided by the volume. $\\mathrm{g\\,dm^{-3}}$ means the same as $\\mathrm{g/dm^3}$.',
    examples: [
      {
        template: 'calc-gc-concentration-mass',
        say: {
          c: 'Divide the mass of solute by the volume of solution. On paper, change $\\mathrm{cm^3}$ into $\\mathrm{dm^3}$ first by dividing by 1000. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-conc-mol',
    skill: 'conc-mol',
    idea: 'Concentration in $\\mathrm{mol/dm^3}$ is the number of moles of solute in each $\\mathrm{dm^3}$ of solution: moles divided by volume. $\\mathrm{mol\\,dm^{-3}}$ means the same as $\\mathrm{mol/dm^3}$.',
    examples: [
      {
        template: 'calc-gc-concentration-moles',
        say: {
          c: 'Divide the moles by the volume. On paper, change $\\mathrm{cm^3}$ into $\\mathrm{dm^3}$ first by dividing by 1000. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-titration',
    skill: 'titration',
    idea: 'A titration finds an unknown concentration by reacting it exactly with a solution you know. Start with the known solution, use the equation, then finish with the unknown one.',
    examples: [
      {
        template: 'calc-gc-titration-carbonate',
        say: {
          n: 'You know both the concentration and the volume of the sodium carbonate, so find its moles: concentration times volume.',
          nA: 'Look at the equation: 1 $\\ce{Na2CO3}$ reacts with 2 HCl. So there are twice as many moles of acid.',
          c: 'Divide the moles of acid by the volume of acid. Take care to use its own volume, not the sodium carbonate’s.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-gas-volume',
    skill: 'gas-volume',
    idea: 'At room temperature and pressure, one mole of any gas takes up $24\\,\\mathrm{dm^3}$. It does not matter which gas it is.',
    examples: [
      {
        template: 'calc-gc-gas-volume-from-moles',
        say: {
          V: 'Multiply the moles of gas by the volume of one mole, which is already in the formula. You do not need the $M_\\mathrm{r}$ of the gas.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-yield',
    skill: 'yield',
    idea: 'Reactions rarely give all the product they could. The percentage yield compares what was collected with the most that could be made.',
    examples: [
      {
        template: 'calc-gc-yield',
        say: {
          Y: 'Divide the mass that was collected by the most that could be made. An answer over 100% usually means they are the wrong way round. On paper, multiply by 100 to get a percentage. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-atom-economy',
    skill: 'atom-economy',
    idea: 'Atom economy is the share of the reactants’ mass that ends up in the product you want. It comes from the balanced equation, not from an experiment.',
    examples: [
      {
        template: 'calc-gc-atom-economy-oxide',
        say: {
          want: 'Start with the product you want. The equation makes 2 atoms of the metal, so double its $A_\\mathrm{r}$.',
          all: 'Now find the mass of all the reactants. The oxide has 2 metal atoms and 3 O, and there are 2 Al as well.',
          AE: 'Divide the mass you want by the mass of all the reactants. On paper, multiply by 100 to get a percentage. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-bond-energies',
    skill: 'bond-energies',
    idea: 'Breaking bonds takes energy in, and making bonds gives energy out. The energy change of a reaction is the energy taken in minus the energy given out.',
    examples: [
      {
        template: 'calc-gc-bond-ammonia',
        say: {
          in: 'List the bonds that break: one $\\ce{N#N}$ and three $\\ce{H-H}$, because the equation has $\\ce{3H2}$. Add up their energies.',
          out: 'Now the bonds that are made. Each $\\ce{NH3}$ has 3 N–H bonds and the equation makes 2 of them, so that is 6 bonds.',
          dH: 'Start with the energy taken in, then subtract the energy given out. A negative answer means the reaction is exothermic.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-mean-rate',
    skill: 'mean-rate',
    idea: 'The mean rate tells you how fast a reaction went on average: how much reactant was used, or product formed, divided by the time it took.',
    examples: [
      {
        template: 'calc-gc-mean-rate-mass',
        say: {
          loss: 'The flask gets lighter because gas escapes. Take the final mass away from the starting mass to find the mass of gas.',
          rate: 'Divide the mass of gas by the time taken.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-rate-from-time',
    skill: 'rate-from-time',
    idea: 'Sometimes you only measure how long a reaction takes to reach the same point. A shorter time means a faster reaction, so the rate is taken as 1 divided by the time.',
    examples: [
      {
        template: 'calc-gc-rate-from-time',
        say: { rate: 'Divide 1 by the time. The unit is $\\mathrm{s^{-1}}$, which means “per second”.' },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-rf',
    skill: 'rf',
    idea: 'In chromatography, the $R_\\mathrm{f}$ value says how far a spot moved compared with the solvent. It is always between 0 and 1.',
    examples: [
      {
        template: 'calc-gc-rf-value',
        say: {
          Rf: 'Divide the distance the spot moved by the distance the solvent moved. Both are measured from the start line, and the units cancel, so $R_\\mathrm{f}$ has none.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-heat',
    skill: 'heat',
    idea: 'The heat needed to warm something depends on its mass, what it is made of, and how much its temperature rises. That gives $Q = mc\\Delta T$.',
    examples: [
      {
        template: 'calc-gc-heat-water',
        say: {
          q: 'Multiply the mass of water, its specific heat capacity and the temperature rise. Use the mass of the water, because the water is what gets hotter. This gives joules, and the question asks for kJ, so on paper divide by 1000. Here you can submit the answer in joules: the app accepts either.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-molar-enthalpy',
    skill: 'molar-enthalpy',
    idea: 'The molar enthalpy change is the heat given out or taken in for each mole. Dividing by the moles lets you compare different fuels fairly.',
    examples: [
      {
        template: 'calc-gc-molar-enthalpy',
        say: {
          'g.M': 'You will need the moles of fuel, so start with its $M_\\mathrm{r}$.',
          n: 'Divide the mass of fuel by its $M_\\mathrm{r}$.',
          dH: 'Divide the heat by the moles. The formula adds the minus sign, because burning gives out heat and is exothermic.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-water',
    skill: 'water',
    idea: 'Hydrated crystals have water as part of their structure, in a fixed ratio to the salt. Heating drives it off, so the mass that is lost is the mass of the water.',
    examples: [
      {
        template: 'calc-gc-percent-water',
        say: {
          w: 'Take the mass left at the end away from the mass at the start. The difference is the water.',
          P: 'Divide the mass of water by the mass of the crystals you started with. The app reads the fraction as a percentage.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-purity',
    skill: 'purity',
    idea: 'A sample is often a mixture. Its percentage purity is the share of its mass that is the substance you want.',
    examples: [
      {
        template: 'calc-gc-purity',
        say: {
          P: 'Divide the mass of pure copper by the mass of the whole sample. The larger mass goes on the bottom. On paper, multiply by 100 to get a percentage. Here the app does that for you.',
        },
      },
    ],
    reviewed: false,
  },
  {
    id: 'learn-solubility',
    skill: 'solubility',
    idea: 'Solubility is the most solute that dissolves in 100 g of water at one temperature. A solution that holds that much is saturated.',
    examples: [
      {
        template: 'calc-gc-solubility',
        say: {
          S: 'Divide the mass of salt by the mass of water, then scale it up to 100 g of water. The formula does the × 100. Use the mass of the water, not of the whole solution.',
        },
      },
    ],
    reviewed: false,
  },
];

/** The parts of the roadmap, in order. Between them they hold every lesson once, in the lessons' own order. */
export const GCSE_SECTIONS: readonly { name: string; skills: readonly GcseSkill[] }[] = [
  {
    name: 'Formulas and moles',
    skills: ['formula-mass', 'isotopes', 'percentage-by-mass', 'moles-mass', 'particles', 'empirical', 'molecular'],
  },
  { name: 'Reacting amounts', skills: ['reacting-masses', 'limiting', 'balancing'] },
  { name: 'Solutions and gases', skills: ['conc-mass', 'conc-mol', 'titration', 'gas-volume'] },
  { name: 'Yield and atom economy', skills: ['yield', 'atom-economy'] },
  { name: 'Energy and rates', skills: ['bond-energies', 'mean-rate', 'rate-from-time'] },
  { name: 'Practical calculations', skills: ['rf', 'heat', 'molar-enthalpy', 'water', 'purity', 'solubility'] },
];
