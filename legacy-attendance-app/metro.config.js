const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver = config.resolver || {};
config.resolver.useWatchman = false;

const escape = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const root = escape(path.resolve(__dirname));

config.resolver.blockList = [
  new RegExp(`^${root}[\\\\/]android[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]ios[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]web[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]functions[\\\\/].*`),
  new RegExp(`^${root}[\\\\/]\\.git[\\\\/].*`),
];

module.exports = config;
