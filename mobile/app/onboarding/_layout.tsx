import { Stack } from 'expo-router';
import { colors } from '../../src/theme/theme';

// 가입 단계 화면 묶음. 각 화면이 자기 상단을 그리므로 헤더를 끈다.
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }} />;
}
