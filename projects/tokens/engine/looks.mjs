/**
 * The neutral surfaces of the two looks (Warm, the base in theme.css, and Calm, presets/calm.css),
 * which the seed engine solves an accent against so one seed reads on either look. The look owns
 * these values; test/looks.spec.mjs fails when they drift from the stylesheets.
 */
export const LOOK_SURFACES = Object.freeze({
  light: Object.freeze([
    '#faf9f5', // warm ground
    '#ffffff', // warm card
    '#f0eee6', // warm raised
    '#fcfcfc', // calm ground
    '#eeeef0', // calm raised
  ]),
  dark: Object.freeze([
    '#262624', // warm ground
    '#30302e', // warm card
    '#3a3a37', // warm raised
    '#0f1011', // calm ground
    '#151618', // calm card
    '#202226', // calm raised
  ]),
});
