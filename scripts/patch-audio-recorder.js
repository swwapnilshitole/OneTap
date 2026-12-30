#!/usr/bin/env node
// Patches react-native-audio-recorder-player for RN 0.86 New Architecture.
// Fixes "Unresolved reference: currentActivity / applicationContext".
const fs = require('fs');
const path = require('path');

const file = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-audio-recorder-player',
  'android',
  'src',
  'main',
  'java',
  'com',
  'dooboolab.audiorecorderplayer',
  'RNAudioRecorderPlayerModule.kt',
);

if (!fs.existsSync(file)) {
  console.log('[patch] react-native-audio-recorder-player not found, skipping.');
  process.exit(0);
}

let src = fs.readFileSync(file, 'utf8');
const original = src;

src = src.replace(
  /ActivityCompat\.requestPermissions\(\(currentActivity\)!!/g,
  'ActivityCompat.requestPermissions((reactApplicationContext.currentActivity)!!',
);
src = src.replace(
  /currentActivity!!\.applicationContext/g,
  'reactApplicationContext.applicationContext',
);

if (src !== original) {
  fs.writeFileSync(file, src, 'utf8');
  console.log('[patch] react-native-audio-recorder-player patched for New Architecture.');
} else {
  console.log('[patch] react-native-audio-recorder-player already patched.');
}
