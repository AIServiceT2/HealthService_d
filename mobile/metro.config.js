const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);
// 폰 자세 모델(MoveNet .tflite)을 앱에 넣는다 (react-native-fast-tflite 설치 안내)
config.resolver.assetExts.push('tflite');

module.exports = withNativeWind(config, { input: './global.css' });
