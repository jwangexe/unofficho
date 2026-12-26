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

describe('charges and mass numbers', () => {
  const plain = (s: string) => mathTextToPlain(`$${s}$`);
  it('are raised, however they are written', () => {
    expect(plain('\\ce{H+} + \\ce{Cl-}')).toBe('H⁺ + Cl⁻');
    expect(plain('\\ce{2H+ + 2e- -> H2}')).toBe('2H⁺ + 2e⁻ → H₂');
    expect(plain('[\\ce{H3O+}][\\ce{HCO3-(aq)}]')).toBe('[H₃O⁺][HCO₃⁻(aq)]');
    expect(plain('\\ce{CH3CH(NH3+)COO-}')).toBe('CH₃CH(NH₃⁺)COO⁻');
    expect(plain('\\ce{Py + HI -> PyH+I-}')).toBe('Py + HI → PyH⁺I⁻');
    expect(plain('\\ce{Fe^3+}, \\ce{Fe^{2+}}, \\mathrm{Fe}^{3+}')).toBe('Fe³⁺, Fe²⁺, Fe³⁺');
    expect(plain('\\ce{SO4^2-}, \\ce{[TcO4]^-}')).toBe('SO₄²⁻, [TcO₄]⁻');
    expect(plain('\\ce{[Co(en)3]}^{3+/2+}')).toBe('[Co(en)₃]³⁺/²⁺');
    expect(plain('\\ce{S3^{.-}} and \\ce{A^{*}}')).toBe('S₃•⁻ and A*');
    expect(plain('\\ce{^{13}CO2}, \\ce{^1H}, \\ce{^{99m}TcO4^-}, \\ce{^{12}C^{16}O}')).toBe('¹³CO₂, ¹H, ⁹⁹ᵐTcO₄⁻, ¹²C¹⁶O');
  });
  it('are not confused with bonds and signs', () => {
    expect(plain('\\ce{HOOC-(CH2)4-COOH}')).toBe('HOOC-(CH₂)₄-COOH');
    expect(plain('\\ce{HO-R^2-OH}')).toBe('HO-R²-OH');
    expect(plain('\\ce{A + B <=> C}')).toBe('A + B ⇌ C');
    expect(plain('p(\\ce{H2})^{1/2}')).toBe('p(H₂)^(1/2)');
  });
  it('leave no braces in a formula', () => {
    expect(plain('\\ce{C_{x}H_{y}}')).toBe('CxHy');
    expect(plain('\\ce{(Fe^{III})2Tf}')).toBe('(Fe^(III))₂Tf');
  });
});

describe('powers with no Unicode form', () => {
  it('keep a caret', () => {
    expect(mathTextToPlain('$K_\\mathrm{sp} = (xs)^x(ys)^y$')).toBe('Ksp = (xs)^x(ys)^y');
    expect(mathTextToPlain('$\\Delta G^\\ddagger$')).toBe('ΔG‡');
  });
});
