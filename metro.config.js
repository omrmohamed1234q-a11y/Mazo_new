const { getDefaultConfig } = require("expo/metro-config");
const { withRorkMetro } = require("@rork-ai/toolkit-sdk/metro");
const path = require("path");

const config = getDefaultConfig(__dirname);

config.watchFolders = [__dirname];

config.resolver = {
  ...config.resolver,
  blockList: [
    /node_modules\/.*\/android\/.*/,
    /node_modules\/.*\/ios\/.*/,
    /node_modules\/@react-native\/debugger-frontend\/.*/,
    /node_modules\/@react-native\/gradle-plugin\/.*/,
    /node_modules\/@react-native\/codegen\/node_modules\/.*/,
  ],
};

config.watcher = {
  ...config.watcher,
  additionalExts: [],
};

module.exports = withRorkMetro(config);
