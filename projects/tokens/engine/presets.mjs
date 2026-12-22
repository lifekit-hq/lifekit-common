/**
 * The app seeds and the picker's presets. A theme is one seed colour; everything else is derived
 * from it.
 */

/** Each app's shipped seed: what the app looks like until a user picks another. */
export const APP_SEEDS = Object.freeze({
  fs: Object.freeze({name: 'Finance Sentry', seed: '#175a6d'}),
  lk: Object.freeze({name: 'Lifekit', seed: '#4f46e5'}),
  dc: Object.freeze({name: 'devclaw', seed: '#8e3b8a'}),
  // Velvet-curtain wine, the backstage of a theatre; the hue sits clear of the status colours.
  bs: Object.freeze({name: 'Backstage', seed: '#8a2a5c'}),
  // The Violet preset, so the app default and the picker's Violet are the same colour.
  bk: Object.freeze({name: 'basket', seed: '#7c3aed'}),
});

/**
 * The colours the picker offers next to the app default and a custom colour. None sits within
 * `NEAR_HUE_DEGREES` of the error or success hue, so an accent never reads as a loss or a gain, and
 * none is a grey, so a link and a selected state never read as body text
 * (test/fixed-colours.spec.mjs).
 */
export const PRESETS = Object.freeze(
  [
    {id: 'petrol', name: 'Petrol', seed: '#175a6d'},
    {id: 'indigo', name: 'Indigo', seed: '#4f46e5'},
    {id: 'plum', name: 'Plum', seed: '#8e3b8a'},
    {id: 'ocean', name: 'Ocean', seed: '#1f5fbf'},
    {id: 'violet', name: 'Violet', seed: '#7c3aed'},
  ].map(preset => Object.freeze(preset))
);
