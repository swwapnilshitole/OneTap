const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');
const path = require('path');

// Empty shim for Node.js built-ins not available in React Native
const emptyShim = path.resolve(__dirname, 'shims/empty.js');

const config = {
  resolver: {
    extraNodeModules: {
      '@app': `${__dirname}/src/app`,
      '@features': `${__dirname}/src/features`,
      '@shared': `${__dirname}/src/shared`,
      '@store': `${__dirname}/src/store`,
      '@services': `${__dirname}/src/services`,
      '@i18n': `${__dirname}/src/i18n`,
      '@assets': `${__dirname}/assets`,
    },
    // Intercept node:* built-ins so transitive deps (e.g. jose) don't crash Metro
    resolveRequest: (context, moduleName, platform) => {
      if (moduleName.startsWith('node:') || moduleName === 'crypto') {
        return { type: 'sourceFile', filePath: emptyShim };
      }
      return context.resolveRequest(context, moduleName, platform);
    },
  },
};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
