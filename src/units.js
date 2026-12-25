// How heights and distances are written. Speed is always in knots. The switch is in touch.js, the setting is saved there
export const units = { metric: false, get tall() { return units.metric ? 'M' : 'FT' }, height: m => m * (units.metric ? 1 : 3), far: m => (m / (units.metric ? 1000 : 1609)).toFixed(1) }
