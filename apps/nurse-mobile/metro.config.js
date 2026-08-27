// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const { withUniwindConfig } = require('uniwind/metro');
const path = require('path');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Watch the root node_modules so that hoisted packages can be found.
const workspaceRoot = path.resolve(__dirname, '../..');
config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(__dirname, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
// Disable caching of monorepo packages to avoid staleness issues
// Removed disableHierarchicalLookup because it breaks pnpm symlinks in .pnpm

module.exports = withUniwindConfig(config, {
  dtsFile: './src/uniwind.d.ts',
  cssEntryFile: './src/global.css'
});
