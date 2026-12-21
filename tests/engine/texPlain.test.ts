import { describe, expect, it } from 'vitest';
import { mathTextToPlain } from '@/engine/texPlain';

describe('maths as plain text', () => {
  it('turns common question maths into Unicode', () => {
    expect(mathTextToPlain('Rearrange $\\Delta G^\\circ = -RT \\ln K$ to find $K$.')).toBe('Rearrange ΔG° = −RT ln K to find K.');
    expect(mathTextToPlain('$\\ce{Fe2O3 + 3CO -> 2Fe + 3CO2}$')).toBe('Fe₂O₃ + 3CO → 2Fe + 3CO₂');
    expect(mathTextToPlain('$\\ce{H2 + I2 <=> 2HI}$ and $\\ce{Cu^2+}$')).toBe('H₂ + I₂ ⇌ 2HI and Cu²⁺');
    expect(mathTextToPlain('$K_\\mathrm{c}$ in $\\mathrm{J\\,mol^{-1}}$')).toBe('Kc in J mol⁻¹');
    expect(mathTextToPlain('$t_{1/2} = \\frac{\\ln 2}{k}$')).toBe('t½ = (ln 2)/k');
  });
});

describe('powers with no Unicode form', () => {
  it('keep a caret', () => {
    expect(mathTextToPlain('$K_\\mathrm{sp} = (xs)^x(ys)^y$')).toBe('Ksp = (xs)^x(ys)^y');
    expect(mathTextToPlain('$\\Delta G^\\ddagger$')).toBe('ΔG‡');
  });
});
