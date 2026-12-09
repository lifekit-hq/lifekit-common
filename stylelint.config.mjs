import preset from '@lifekit-hq/config/stylelint';

export default {
  ...preset,
  ignoreFiles: [
    // Generated, header says "do not edit": the generators own their notation (`#ffffff`, comment
    // spacing), and `npm run test:tokens` rebuilds them. Fix the generator, not the output.
    'projects/tokens/seeds/*.css',
    'projects/tokens/carbon-bridge.css',
  ],
};
