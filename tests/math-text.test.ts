import { describe, expect, it } from 'vitest';
import { breakEquation } from '@/ui/breakEquation';

describe('breakEquation', () => {
  it('breaks a long equation after its arrow, so it can wrap on a phone', () => {
    expect(breakEquation('\\ce{B2H6(g) + 6H2O(l) -> 2H3BO3(s) + 6H2(g)}')).toEqual([
      '\\ce{B2H6(g) + 6H2O(l) ->}',
      '\\ce{2H3BO3(s) + 6H2(g)}',
    ]);
    expect(breakEquation('\\ce{AgCl(s) + n NH3(aq) <=> [Ag(NH3)_n]+(aq) + Cl-(aq)}')).toEqual([
      '\\ce{AgCl(s) + n NH3(aq) <=>}',
      '\\ce{[Ag(NH3)_n]+(aq) + Cl-(aq)}',
    ]);
  });
  it('breaks a side that is still too long at its last plus sign', () => {
    expect(breakEquation('\\ce{Na2SiF6 + 4H2O -> 2CeF3 + Si(OH)4 + Na2SO4 + 2H2SO4}')).toEqual([
      '\\ce{Na2SiF6 + 4H2O ->}',
      '\\ce{2CeF3 + Si(OH)4 + Na2SO4} {}+{}',
      '\\ce{2H2SO4}',
    ]);
  });
  it('leaves short equations and other maths whole', () => {
    for (const tex of ['\\ce{HA <=> A- + H+}', '\\ce{H2SO4}', 'K = \\dfrac{[\\ce{H2}][\\ce{D2}]}{[\\ce{HD}]^2}']) {
      expect(breakEquation(tex)).toEqual([tex]);
    }
  });
});
