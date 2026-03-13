const nxPreset = require('@nx/jest/preset').default;

module.exports = {
  ...nxPreset,
  setupFiles: [
    ...(nxPreset.setupFiles ?? []),
    require.resolve('./jest.setup-env.cjs'),
  ],
};
