import { D, type Dim, dimKey, divDim, eqDim, formatDim, isDimensionless, mulDim, powDim, superscript } from './dims';

export interface Unit {
  id: string;
  /** Unicode display symbol. */
  symbol: string;
  latex: string;
  dim: Dim;
  /** SI value = display value × factor (+ offset for absolute temperatures). */
  factor: number;
  /** Only for absolute temperature scales (°C). Ignored for temperature differences. */
  offset?: number;
  /** Never chosen automatically for a computed value (e.g. % would make K = 1.8×10⁻⁵ read "0.0018 %"). */
  explicitOnly?: boolean;
  /** Belongs to one formula's answer, so it is not offered when converting. */
  notOffered?: boolean;
}

const u = (id: string, symbol: string, latex: string, dim: Dim, factor: number, offset?: number): Unit => ({
  id, symbol, latex, dim, factor, ...(offset !== undefined && { offset }),
});

/**
 * Unit table. Within a dimension, earlier entries are preferred when the engine picks a
 * display unit for a computed result.
 */
export const UNITS: readonly Unit[] = [
  u('1', '', '', D.none, 1),
  { ...u('%', '%', '\\%', D.none, 0.01), explicitOnly: true },
  { ...u('g/100g', 'g per 100 g', '\\mathrm{g\\ per\\ 100\\,g}', D.none, 0.01), explicitOnly: true, notOffered: true },
  // energy
  u('kJ', 'kJ', '\\mathrm{kJ}', D.energy, 1e3),
  u('J', 'J', '\\mathrm{J}', D.energy, 1),
  u('eV', 'eV', '\\mathrm{eV}', D.energy, 1.602176634e-19),
  u('kJ/mol', 'kJ mol⁻¹', '\\mathrm{kJ\\,mol^{-1}}', D.molarEnergy, 1e3),
  u('J/mol', 'J mol⁻¹', '\\mathrm{J\\,mol^{-1}}', D.molarEnergy, 1),
  u('J/K', 'J K⁻¹', '\\mathrm{J\\,K^{-1}}', D.entropy, 1),
  u('kJ/K', 'kJ K⁻¹', '\\mathrm{kJ\\,K^{-1}}', D.entropy, 1e3),
  u('J/(K mol)', 'J K⁻¹ mol⁻¹', '\\mathrm{J\\,K^{-1}\\,mol^{-1}}', D.molarEntropy, 1),
  u('kJ/(K mol)', 'kJ K⁻¹ mol⁻¹', '\\mathrm{kJ\\,K^{-1}\\,mol^{-1}}', D.molarEntropy, 1e3),
  u('J/(g K)', 'J g⁻¹ K⁻¹', '\\mathrm{J\\,g^{-1}\\,K^{-1}}', D.specificHeat, 1e3),
  u('J/(kg K)', 'J kg⁻¹ K⁻¹', '\\mathrm{J\\,kg^{-1}\\,K^{-1}}', D.specificHeat, 1),
  // temperature
  u('K', 'K', '\\mathrm{K}', D.temperature, 1),
  u('degC', '°C', '{}^\\circ\\mathrm{C}', D.temperature, 1, 273.15),
  // pressure
  u('kPa', 'kPa', '\\mathrm{kPa}', D.pressure, 1e3),
  u('Pa', 'Pa', '\\mathrm{Pa}', D.pressure, 1),
  u('bar', 'bar', '\\mathrm{bar}', D.pressure, 1e5),
  u('atm', 'atm', '\\mathrm{atm}', D.pressure, 101325),
  u('mmHg', 'mmHg', '\\mathrm{mmHg}', D.pressure, 101325 / 760),
  // powers of pressure, for Kp with units (A-level); kPa first, as A-level questions mostly use it
  u('1/kPa', 'kPa⁻¹', '\\mathrm{kPa^{-1}}', powDim(D.pressure, -1), 1e-3),
  u('kPa2', 'kPa²', '\\mathrm{kPa^{2}}', powDim(D.pressure, 2), 1e6),
  u('1/kPa2', 'kPa⁻²', '\\mathrm{kPa^{-2}}', powDim(D.pressure, -2), 1e-6),
  u('kPa3', 'kPa³', '\\mathrm{kPa^{3}}', powDim(D.pressure, 3), 1e9),
  u('1/kPa3', 'kPa⁻³', '\\mathrm{kPa^{-3}}', powDim(D.pressure, -3), 1e-9),
  u('1/Pa', 'Pa⁻¹', '\\mathrm{Pa^{-1}}', powDim(D.pressure, -1), 1),
  u('Pa2', 'Pa²', '\\mathrm{Pa^{2}}', powDim(D.pressure, 2), 1),
  u('1/Pa2', 'Pa⁻²', '\\mathrm{Pa^{-2}}', powDim(D.pressure, -2), 1),
  u('Pa3', 'Pa³', '\\mathrm{Pa^{3}}', powDim(D.pressure, 3), 1),
  u('1/Pa3', 'Pa⁻³', '\\mathrm{Pa^{-3}}', powDim(D.pressure, -3), 1),
  // volume
  u('dm3', 'dm³', '\\mathrm{dm^3}', D.volume, 1e-3),
  u('cm3', 'cm³', '\\mathrm{cm^3}', D.volume, 1e-6),
  u('m3', 'm³', '\\mathrm{m^3}', D.volume, 1),
  // amount, mass, molar mass
  u('mol', 'mol', '\\mathrm{mol}', D.amount, 1),
  u('mmol', 'mmol', '\\mathrm{mmol}', D.amount, 1e-3),
  u('umol', 'µmol', '\\mathrm{\\mu mol}', D.amount, 1e-6),
  u('g', 'g', '\\mathrm{g}', D.mass, 1e-3),
  u('kg', 'kg', '\\mathrm{kg}', D.mass, 1),
  u('mg', 'mg', '\\mathrm{mg}', D.mass, 1e-6),
  u('g/mol', 'g mol⁻¹', '\\mathrm{g\\,mol^{-1}}', D.molarMass, 1e-3),
  // Ar and Mr: the number of a molar mass in g/mol, shown without units because a relative mass has none
  { ...u('rel', '', '', D.molarMass, 1e-3), explicitOnly: true, notOffered: true },
  u('g/dm3', 'g dm⁻³', '\\mathrm{g\\,dm^{-3}}', D.massConcentration, 1),
  u('g/cm3', 'g cm⁻³', '\\mathrm{g\\,cm^{-3}}', D.massConcentration, 1e3),
  // concentration (mol dm⁻³ is 1000 mol m⁻³ in SI)
  u('mol/dm3', 'mol dm⁻³', '\\mathrm{mol\\,dm^{-3}}', D.concentration, 1e3),
  u('mmol/dm3', 'mmol dm⁻³', '\\mathrm{mmol\\,dm^{-3}}', D.concentration, 1),
  u('umol/dm3', 'µmol dm⁻³', '\\mathrm{\\mu mol\\,dm^{-3}}', D.concentration, 1e-3),
  u('mol/m3', 'mol m⁻³', '\\mathrm{mol\\,m^{-3}}', D.concentration, 1),
  // powers of concentration, for Kc with units (A-level)
  u('dm3/mol', 'mol⁻¹ dm³', '\\mathrm{mol^{-1}\\,dm^{3}}', powDim(D.concentration, -1), 1e-3),
  u('mol2/dm6', 'mol² dm⁻⁶', '\\mathrm{mol^{2}\\,dm^{-6}}', powDim(D.concentration, 2), 1e6),
  u('dm6/mol2', 'mol⁻² dm⁶', '\\mathrm{mol^{-2}\\,dm^{6}}', powDim(D.concentration, -2), 1e-6),
  u('mol3/dm9', 'mol³ dm⁻⁹', '\\mathrm{mol^{3}\\,dm^{-9}}', powDim(D.concentration, 3), 1e9),
  u('dm9/mol3', 'mol⁻³ dm⁹', '\\mathrm{mol^{-3}\\,dm^{9}}', powDim(D.concentration, -3), 1e-9),
  // time
  u('s', 's', '\\mathrm{s}', D.time, 1),
  u('min', 'min', '\\mathrm{min}', D.time, 60),
  u('h', 'h', '\\mathrm{h}', D.time, 3600),
  u('d', 'd', '\\mathrm{d}', D.time, 86400),
  u('yr', 'yr', '\\mathrm{yr}', D.time, 365.25 * 86400),
  // rate constants and rates
  u('1/s', 's⁻¹', '\\mathrm{s^{-1}}', D.frequency, 1),
  u('1/min', 'min⁻¹', '\\mathrm{min^{-1}}', D.frequency, 1 / 60),
  u('1/h', 'h⁻¹', '\\mathrm{h^{-1}}', D.frequency, 1 / 3600),
  u('1/d', 'd⁻¹', '\\mathrm{d^{-1}}', D.frequency, 1 / 86400),
  u('1/yr', 'yr⁻¹', '\\mathrm{yr^{-1}}', D.frequency, 1 / (365.25 * 86400)),
  u('Hz', 'Hz', '\\mathrm{Hz}', D.frequency, 1),
  u('dm3/(mol s)', 'dm³ mol⁻¹ s⁻¹', '\\mathrm{dm^3\\,mol^{-1}\\,s^{-1}}', D.rateConst2, 1e-3),
  u('m3/(mol s)', 'm³ mol⁻¹ s⁻¹', '\\mathrm{m^3\\,mol^{-1}\\,s^{-1}}', D.rateConst2, 1),
  u('mol/(dm3 s)', 'mol dm⁻³ s⁻¹', '\\mathrm{mol\\,dm^{-3}\\,s^{-1}}', D.rate, 1e3),
  // molar gas volume (GCSE)
  { ...u('dm3 per mol', 'dm³ mol⁻¹', '\\mathrm{dm^3\\,mol^{-1}}', powDim(D.concentration, -1), 1e-3), explicitOnly: true, notOffered: true },
  // mean rates (GCSE)
  u('g/s', 'g s⁻¹', '\\mathrm{g\\,s^{-1}}', divDim(D.mass, D.time), 1e-3),
  u('g/min', 'g min⁻¹', '\\mathrm{g\\,min^{-1}}', divDim(D.mass, D.time), 1e-3 / 60),
  u('cm3/s', 'cm³ s⁻¹', '\\mathrm{cm^3\\,s^{-1}}', divDim(D.volume, D.time), 1e-6),
  u('cm3/min', 'cm³ min⁻¹', '\\mathrm{cm^3\\,min^{-1}}', divDim(D.volume, D.time), 1e-6 / 60),
  // electrochemistry
  u('V', 'V', '\\mathrm{V}', D.potential, 1),
  u('mV', 'mV', '\\mathrm{mV}', D.potential, 1e-3),
  u('C', 'C', '\\mathrm{C}', D.charge, 1),
  u('A', 'A', '\\mathrm{A}', D.current, 1),
  u('mA', 'mA', '\\mathrm{mA}', D.current, 1e-3),
  u('C/mol', 'C mol⁻¹', '\\mathrm{C\\,mol^{-1}}', D.chargePerAmount, 1),
  // length, spectroscopy
  u('nm', 'nm', '\\mathrm{nm}', D.length, 1e-9),
  u('cm', 'cm', '\\mathrm{cm}', D.length, 1e-2),
  u('m', 'm', '\\mathrm{m}', D.length, 1),
  u('pm', 'pm', '\\mathrm{pm}', D.length, 1e-12),
  u('dm3/(mol cm)', 'dm³ mol⁻¹ cm⁻¹', '\\mathrm{dm^3\\,mol^{-1}\\,cm^{-1}}', D.molarAbsorptivity, 0.1),
  u('m2/mol', 'm² mol⁻¹', '\\mathrm{m^2\\,mol^{-1}}', D.molarAbsorptivity, 1),
  // units past IChO papers use: shown where a question states one, never picked or offered
  ...[
    u('mg/dm3', 'mg dm⁻³', '\\mathrm{mg\\,dm^{-3}}', D.massConcentration, 1e-3),
    u('ug/cm3', 'µg cm⁻³', '\\mathrm{\\mu g\\,cm^{-3}}', D.massConcentration, 1e-3),
    u('nmol', 'nmol', '\\mathrm{nmol}', D.amount, 1e-9),
    u('pmol', 'pmol', '\\mathrm{pmol}', D.amount, 1e-12),
    u('nmol/dm3', 'nmol dm⁻³', '\\mathrm{nmol\\,dm^{-3}}', D.concentration, 1e-6),
    u('ug', 'µg', '\\mathrm{\\mu g}', D.mass, 1e-9),
    u('kg/mol', 'kg mol⁻¹', '\\mathrm{kg\\,mol^{-1}}', D.molarMass, 1),
    u('dm6/(mol2 s)', 'dm⁶ mol⁻² s⁻¹', '\\mathrm{dm^{6}\\,mol^{-2}\\,s^{-1}}', divDim(powDim(D.concentration, -2), D.time), 1e-6),
    u('dm6/(mol2 min)', 'dm⁶ mol⁻² min⁻¹', '\\mathrm{dm^{6}\\,mol^{-2}\\,min^{-1}}', divDim(powDim(D.concentration, -2), D.time), 1e-6 / 60),
    u('dm3/(mol min)', 'dm³ mol⁻¹ min⁻¹', '\\mathrm{dm^{3}\\,mol^{-1}\\,min^{-1}}', D.rateConst2, 1e-3 / 60),
    u('mol/min', 'mol min⁻¹', '\\mathrm{mol\\,min^{-1}}', divDim(D.amount, D.time), 1 / 60),
    u('mmol/min', 'mmol min⁻¹', '\\mathrm{mmol\\,min^{-1}}', divDim(D.amount, D.time), 1e-3 / 60),
    u('mol/s', 'mol s⁻¹', '\\mathrm{mol\\,s^{-1}}', divDim(D.amount, D.time), 1),
    u('nmol/s', 'nmol s⁻¹', '\\mathrm{nmol\\,s^{-1}}', divDim(D.amount, D.time), 1e-9),
    u('W', 'W', '\\mathrm{W}', divDim(D.energy, D.time), 1),
    u('mW', 'mW', '\\mathrm{mW}', divDim(D.energy, D.time), 1e-3),
    u('W/m2', 'W m⁻²', '\\mathrm{W\\,m^{-2}}', divDim(divDim(D.energy, D.time), powDim(D.length, 2)), 1),
    u('mW/cm2', 'mW cm⁻²', '\\mathrm{mW\\,cm^{-2}}', divDim(divDim(D.energy, D.time), powDim(D.length, 2)), 10),
    u('A/cm2', 'A cm⁻²', '\\mathrm{A\\,cm^{-2}}', divDim(D.current, powDim(D.length, 2)), 1e4),
    u('mA/cm2', 'mA cm⁻²', '\\mathrm{mA\\,cm^{-2}}', divDim(D.current, powDim(D.length, 2)), 10),
    u('C/cm2', 'C cm⁻²', '\\mathrm{C\\,cm^{-2}}', divDim(D.charge, powDim(D.length, 2)), 1e4),
    u('mA h', 'mA h', '\\mathrm{mA\\,h}', D.charge, 3.6),
    u('A h', 'A h', '\\mathrm{A\\,h}', D.charge, 3600),
    u('m2/g', 'm² g⁻¹', '\\mathrm{m^{2}\\,g^{-1}}', divDim(powDim(D.length, 2), D.mass), 1e3),
    u('cm3/g', 'cm³ g⁻¹', '\\mathrm{cm^{3}\\,g^{-1}}', divDim(D.volume, D.mass), 1e-3),
    u('m2/s', 'm² s⁻¹', '\\mathrm{m^{2}\\,s^{-1}}', divDim(powDim(D.length, 2), D.time), 1),
    u('cm2/s', 'cm² s⁻¹', '\\mathrm{cm^{2}\\,s^{-1}}', divDim(powDim(D.length, 2), D.time), 1e-4),
    u('1/cm', 'cm⁻¹', '\\mathrm{cm^{-1}}', powDim(D.length, -1), 100),
    u('1/m2', 'm⁻²', '\\mathrm{m^{-2}}', powDim(D.length, -2), 1),
    u('mol/m2', 'mol m⁻²', '\\mathrm{mol\\,m^{-2}}', divDim(D.amount, powDim(D.length, 2)), 1),
    u('mol/(m2 s)', 'mol m⁻² s⁻¹', '\\mathrm{mol\\,m^{-2}\\,s^{-1}}', divDim(divDim(D.amount, powDim(D.length, 2)), D.time), 1),
    u('nmol/(cm2 s)', 'nmol cm⁻² s⁻¹', '\\mathrm{nmol\\,cm^{-2}\\,s^{-1}}', divDim(divDim(D.amount, powDim(D.length, 2)), D.time), 1e-5),
    u('Bq', 'Bq', '\\mathrm{Bq}', D.frequency, 1),
    u('MBq', 'MBq', '\\mathrm{MBq}', D.frequency, 1e6),
    u('GBq', 'GBq', '\\mathrm{GBq}', D.frequency, 1e9),
    u('MPa', 'MPa', '\\mathrm{MPa}', D.pressure, 1e6),
    u('hPa', 'hPa', '\\mathrm{hPa}', D.pressure, 100),
    u('um', 'µm', '\\mathrm{\\mu m}', D.length, 1e-6),
    u('km', 'km', '\\mathrm{km}', D.length, 1e3),
    u('V/s', 'V s⁻¹', '\\mathrm{V\\,s^{-1}}', divDim(D.potential, D.time), 1),
    u('mV/s', 'mV s⁻¹', '\\mathrm{mV\\,s^{-1}}', divDim(D.potential, D.time), 1e-3),
    u('ohm', 'Ω', '\\mathrm{\\Omega}', divDim(D.potential, D.current), 1),
    u('m2', 'm²', '\\mathrm{m^{2}}', powDim(D.length, 2), 1),
    u('cm2', 'cm²', '\\mathrm{cm^{2}}', powDim(D.length, 2), 1e-4),
    u('nm2', 'nm²', '\\mathrm{nm^{2}}', powDim(D.length, 2), 1e-18),
    u('nm3', 'nm³', '\\mathrm{nm^{3}}', D.volume, 1e-27),
    u('1/cm3', 'cm⁻³', '\\mathrm{cm^{-3}}', powDim(D.volume, -1), 1e6),
    u('1/m3', 'm⁻³', '\\mathrm{m^{-3}}', powDim(D.volume, -1), 1),
    u('mol/kg', 'mol kg⁻¹', '\\mathrm{mol\\,kg^{-1}}', divDim(D.amount, D.mass), 1),
    u('K kg/mol', 'K kg mol⁻¹', '\\mathrm{K\\,kg\\,mol^{-1}}', divDim(D.temperature, divDim(D.amount, D.mass)), 1),
    u('cm3 per mol', 'cm³ mol⁻¹', '\\mathrm{cm^{3}\\,mol^{-1}}', powDim(D.concentration, -1), 1e-6),
    u('J/g', 'J g⁻¹', '\\mathrm{J\\,g^{-1}}', divDim(D.energy, D.mass), 1e3),
    u('kJ/g', 'kJ g⁻¹', '\\mathrm{kJ\\,g^{-1}}', divDim(D.energy, D.mass), 1e6),
    u('kJ/kg', 'kJ kg⁻¹', '\\mathrm{kJ\\,kg^{-1}}', divDim(D.energy, D.mass), 1e3),
    u('m3/s', 'm³ s⁻¹', '\\mathrm{m^{3}\\,s^{-1}}', divDim(D.volume, D.time), 1),
    u('dm3/min', 'dm³ min⁻¹', '\\mathrm{dm^{3}\\,min^{-1}}', divDim(D.volume, D.time), 1e-3 / 60),
    u('dm3/h', 'dm³ h⁻¹', '\\mathrm{dm^{3}\\,h^{-1}}', divDim(D.volume, D.time), 1e-3 / 3600),
    u('mg/m3', 'mg m⁻³', '\\mathrm{mg\\,m^{-3}}', D.massConcentration, 1e-6),
    u('ug/m3', 'µg m⁻³', '\\mathrm{\\mu g\\,m^{-3}}', D.massConcentration, 1e-9),
    u('ug/dm3', 'µg dm⁻³', '\\mathrm{\\mu g\\,dm^{-3}}', D.massConcentration, 1e-6),
    u('t', 't', '\\mathrm{t}', D.mass, 1e3),
    u('MJ', 'MJ', '\\mathrm{MJ}', D.energy, 1e6),
    u('GJ', 'GJ', '\\mathrm{GJ}', D.energy, 1e9),
    u('kW', 'kW', '\\mathrm{kW}', divDim(D.energy, D.time), 1e3),
    u('MW', 'MW', '\\mathrm{MW}', divDim(D.energy, D.time), 1e6),
    u('ns', 'ns', '\\mathrm{ns}', D.time, 1e-9),
    u('us', 'µs', '\\mathrm{\\mu s}', D.time, 1e-6),
    u('ms', 'ms', '\\mathrm{ms}', D.time, 1e-3),
    u('mol/(dm3 min)', 'mol dm⁻³ min⁻¹', '\\mathrm{mol\\,dm^{-3}\\,min^{-1}}', D.rate, 1e3 / 60),
    u('m K', 'm K', '\\mathrm{m\\,K}', mulDim(D.length, D.temperature), 1),
    u('cm/s', 'cm s⁻¹', '\\mathrm{cm\\,s^{-1}}', D.velocity, 1e-2),
    u('m/s2', 'm s⁻²', '\\mathrm{m\\,s^{-2}}', divDim(D.velocity, D.time), 1),
    u('kg/m3', 'kg m⁻³', '\\mathrm{kg\\,m^{-3}}', D.massConcentration, 1),
    u('J/m2', 'J m⁻²', '\\mathrm{J\\,m^{-2}}', divDim(D.energy, powDim(D.length, 2)), 1),
    u('mg/cm3', 'mg cm⁻³', '\\mathrm{mg\\,cm^{-3}}', D.massConcentration, 1),
    u('nmol/(dm3 s)', 'nmol dm⁻³ s⁻¹', '\\mathrm{nmol\\,dm^{-3}\\,s^{-1}}', D.rate, 1e-6),
    u('cm3/(mol s)', 'cm³ mol⁻¹ s⁻¹', '\\mathrm{cm^{3}\\,mol^{-1}\\,s^{-1}}', D.rateConst2, 1e-6),
    u('N/m', 'N m⁻¹', '\\mathrm{N\\,m^{-1}}', divDim(D.energy, powDim(D.length, 2)), 1),
    u('mmHg/s', 'mmHg s⁻¹', '\\mathrm{mmHg\\,s^{-1}}', divDim(D.pressure, D.time), 101325 / 760),
    u('1/(mmHg s)', 'mmHg⁻¹ s⁻¹', '\\mathrm{mmHg^{-1}\\,s^{-1}}', divDim(powDim(D.pressure, -1), D.time), 760 / 101325),
    u('1/(mmHg2 s)', 'mmHg⁻² s⁻¹', '\\mathrm{mmHg^{-2}\\,s^{-1}}', divDim(powDim(D.pressure, -2), D.time), (760 / 101325) ** 2),
    u('Pa/s', 'Pa s⁻¹', '\\mathrm{Pa\\,s^{-1}}', divDim(D.pressure, D.time), 1),
    u('mm3', 'mm³', '\\mathrm{mm^{3}}', D.volume, 1e-9),
    u('Bq/g', 'Bq g⁻¹', '\\mathrm{Bq\\,g^{-1}}', divDim(D.frequency, D.mass), 1e3),
    u('mol/(dm3 atm)', 'mol dm⁻³ atm⁻¹', '\\mathrm{mol\\,dm^{-3}\\,atm^{-1}}', divDim(D.concentration, D.pressure), 1e3 / 101325),
    u('mol/(dm3 bar)', 'mol dm⁻³ bar⁻¹', '\\mathrm{mol\\,dm^{-3}\\,bar^{-1}}', divDim(D.concentration, D.pressure), 1e-2),
    u('mol/(dm3 Pa)', 'mol dm⁻³ Pa⁻¹', '\\mathrm{mol\\,dm^{-3}\\,Pa^{-1}}', divDim(D.concentration, D.pressure), 1e3),
    u('Ci', 'Ci', '\\mathrm{Ci}', D.frequency, 3.7e10),
    u('kWh', 'kWh', '\\mathrm{kWh}', D.energy, 3.6e6),
    u('Wh/kg', 'Wh kg⁻¹', '\\mathrm{Wh\\,kg^{-1}}', divDim(D.energy, D.mass), 3600),
    u('V/K', 'V K⁻¹', '\\mathrm{V\\,K^{-1}}', divDim(D.potential, D.temperature), 1),
    u('mV/K', 'mV K⁻¹', '\\mathrm{mV\\,K^{-1}}', divDim(D.potential, D.temperature), 1e-3),
    u('Bq/kg', 'Bq kg⁻¹', '\\mathrm{Bq\\,kg^{-1}}', divDim(D.frequency, D.mass), 1),
    u('Bq/mmol', 'Bq mmol⁻¹', '\\mathrm{Bq\\,mmol^{-1}}', divDim(D.frequency, D.amount), 1e3),
    u('nmol/min', 'nmol min⁻¹', '\\mathrm{nmol\\,min^{-1}}', divDim(D.amount, D.time), 1e-9 / 60),
    u('ng', 'ng', '\\mathrm{ng}', D.mass, 1e-12),
    u('W/(m K)', 'W m⁻¹ K⁻¹', '\\mathrm{W\\,m^{-1}\\,K^{-1}}', divDim(divDim(divDim(D.energy, D.time), D.length), D.temperature), 1),
    u('MHz', 'MHz', '\\mathrm{MHz}', D.frequency, 1e6),
  ].map((x) => ({ ...x, explicitOnly: true, notOffered: true })),
  // constants' units
  u('J s', 'J s', '\\mathrm{J\\,s}', D.energyTime, 1),
  u('m/s', 'm s⁻¹', '\\mathrm{m\\,s^{-1}}', D.velocity, 1),
  u('1/mol', 'mol⁻¹', '\\mathrm{mol^{-1}}', D.perAmount, 1),
];

const byId = new Map(UNITS.map((x) => [x.id, x]));

/** Ad hoc unit for a dimension with no named unit, expressed in SI base units. */
function siUnit(d: Dim): Unit {
  const symbol = formatDim(d);
  return { id: `si:${dimKey(d)}`, symbol, latex: `\\mathrm{${symbol}}`, dim: d, factor: 1 };
}

/** A unit's symbol taken apart: "mol dm⁻³" → mol 1, dm −3. */
function parts(symbol: string): Map<string, number> {
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const out = new Map<string, number>();
  for (const word of symbol.split(' ').filter(Boolean)) {
    const [, name, power] = /^(.*?)([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]*)$/u.exec(word)!;
    const exponent = power ? Number([...power].map((c) => (c === '⁻' ? '-' : digits.indexOf(c))).join('')) : 1;
    out.set(name!, (out.get(name!) ?? 0) + exponent);
  }
  return out;
}

const sameParts = (a: Map<string, number>, b: Map<string, number>) => a.size === b.size && [...a].every(([k, n]) => b.get(k) === n);

/** The unit in the table written with exactly these parts. */
const named = (p: Map<string, number>) => UNITS.find((x) => x.symbol && sameParts(parts(x.symbol), p));

/** Raise a unit's parts to a power; undefined if that leaves a fractional one. */
function powParts(symbol: string, p: number): Map<string, number> | undefined {
  const out = new Map<string, number>();
  for (const [k, n] of parts(symbol)) {
    const e = Math.round(n * p);
    if (Math.abs(n * p - e) > 1e-9) return undefined;
    out.set(k, e);
  }
  return out;
}

/**
 * The unit of a power or root, kept in the unit it came from: cm → cm³ (not dm³), pm² → pm. One that is not in the
 * table is made up as 'pow:<unit>^<power>', which getUnit understands.
 */
export function powUnit(id: string, p: number): string | undefined {
  const unit = getUnit(id);
  if (p === 0 || isDimensionless(unit.dim)) return '1';
  // °C has no powers.
  if (unit.offset !== undefined) return powUnit('K', p);
  const inner = /^pow:(.*)\^([^^]*)$/.exec(id);
  if (inner) return powUnit(inner[1]!, p * Number(inner[2]));
  const wanted = powParts(unit.symbol, p);
  return wanted && (named(wanted)?.id ?? `pow:${id}^${p}`);
}

/** The table's unit for a product (sign 1) or quotient (−1) of two units exactly as they are: g and cm³ → g cm⁻³. */
export function combinedUnit(a: string, b: string, sign: 1 | -1): Unit | undefined {
  const out = parts(getUnit(a).symbol);
  for (const [k, n] of parts(getUnit(b).symbol)) out.set(k, (out.get(k) ?? 0) + sign * n);
  for (const [k, n] of out) if (n === 0) out.delete(k);
  return named(out);
}

/** Is a value easy to read in this unit (10⁻³…10⁴)? */
export function isComfortable(siValue: number, unit: Unit): boolean {
  const m = Math.abs(siValue / unit.factor);
  return m >= 1e-3 && m < 1e4;
}

export function getUnit(id: string): Unit {
  const found = byId.get(id);
  if (found) return found;
  if (id.startsWith('pow:')) {
    const at = id.lastIndexOf('^');
    const base = getUnit(id.slice(4, at));
    const p = Number(id.slice(at + 1));
    const raised = [...powParts(base.symbol, p)!];
    return {
      id,
      symbol: raised.map(([k, n]) => (n === 1 ? k : k + superscript(String(n)))).join(' '),
      latex: `\\mathrm{${raised.map(([k, n]) => (n === 1 ? k : `${k}^{${n}}`).replace('µ', '\\mu ')).join('\\,')}}`,
      dim: base.dim.map((x) => Math.round(x * p)) as unknown as Dim,
      factor: base.factor ** p,
    };
  }
  if (id.startsWith('si:')) {
    return siUnit(id.slice(3).split(',').map(Number) as unknown as Dim);
  }
  throw new Error(`Unknown unit "${id}"`);
}

export const unitsForDim = (d: Dim): Unit[] => UNITS.filter((x) => eqDim(x.dim, d));

/** Units to offer for converting to: the table's, or for a power it lacks (an area), that power of each simple unit. */
export function unitChoices(d: Dim): Unit[] {
  const known = unitsForDim(d).filter((x) => x.symbol && !x.notOffered);
  const powers = d.filter((x) => x !== 0);
  if (known.length > 0 || powers.length !== 1) return known;
  const simple = d.map((x) => (x === 0 ? 0 : 1)) as unknown as Dim;
  return unitsForDim(simple)
    .filter((x) => x.offset === undefined)
    .map((x) => getUnit(powUnit(x.id, powers[0]!)!));
}

/**
 * Pick a display unit for a computed SI value: the first preferred unit for that dimension
 * whose displayed magnitude is comfortable (10⁻³…10⁴), else the first one, else SI base units.
 */
export function unitForDim(d: Dim, siValue?: number): Unit {
  const candidates = unitsForDim(d).filter((x) => x.offset === undefined && !x.explicitOnly);
  if (candidates.length === 0) return siUnit(d);
  if (siValue !== undefined && siValue !== 0 && Number.isFinite(siValue)) {
    const comfy = candidates.find((x) => isComfortable(siValue, x));
    if (comfy) return comfy;
  }
  return candidates[0]!;
}
