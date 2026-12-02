import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { ActivityIndicator, Platform, View } from 'react-native';
import { DraftProvider } from '../src/onboarding/draft';
import { colors, fonts } from '../src/theme/theme';

// 팝업·메뉴: 아래 화면이 비쳐 보이도록 배경을 투명하게 둔다 (기본 contentStyle의 검정 배경을 덮어씀).
const MODAL = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const;

// 모든 화면이 자기 상단 바를 그리므로 기본 헤더를 끈다.
// 시안 글꼴(Pretendard·G마켓 산스·Black Han Sans·나눔손글씨 펜)은 여기서 한 번만 불러온다.
export default function Layout() {
  const [loaded] = useFonts({
    [fonts.regular]: require('../assets/fonts/Pretendard-Regular.ttf'),
    [fonts.semibold]: require('../assets/fonts/Pretendard-SemiBold.ttf'),
    [fonts.bold]: require('../assets/fonts/Pretendard-Bold.ttf'),
    [fonts.display]: require('../assets/fonts/GmarketSans-Bold.otf'),
    [fonts.logo]: require('../assets/fonts/BlackHanSans-Regular.ttf'),
    // 길드 상세의 손글씨 문구 (theme.ts에는 없는 시안 글꼴)
    'NanumPenScript-Regular': require('../assets/fonts/NanumPenScript-Regular.ttf'),
  });
  if (!loaded) {
    return <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}><ActivityIndicator color={colors.accent} /></View>;
  }
  return (
    <WebPhoneFrame>
    <DraftProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        <Stack.Screen name="workout/camera" options={{ gestureEnabled: false }} />
        <Stack.Screen name="submission/[id]/replay" options={{ animation: 'fade' }} />
        {/* 운동 검색: 홈 검색창에서 이어지는 화면이라 옆으로 밀지 않고 겹쳐 바꾼다 */}
        <Stack.Screen name="home/search" options={{ animation: 'fade' }} />
        {/* 사이드 메뉴: 홈 위에 투명하게 띄우고, 밀려나는 움직임은 화면 안에서 직접 그린다 */}
        <Stack.Screen name="home/menu" options={{ ...MODAL, animation: 'none' }} />
        {/* 팝업 화면들: 아래 화면 위에 어둡게 겹친다 */}
        <Stack.Screen name="workout/consent" options={MODAL} />
        <Stack.Screen name="workout/guide" options={MODAL} />
        <Stack.Screen name="home/attendance-popup" options={MODAL} />
        <Stack.Screen name="home/attendance-done" options={MODAL} />
        <Stack.Screen name="home/notify" options={MODAL} />
        <Stack.Screen name="guild/[id]/join-confirm" options={MODAL} />
        <Stack.Screen name="guild/invite" options={MODAL} />
      </Stack>
    </DraftProvider>
    </WebPhoneFrame>
  );
}

/**
 * 웹 미리보기 전용: PC 브라우저에서도 폰 폭(시안 390)으로 가운데에 보여 준다.
 * 화면들이 390 폭 기준 좌표로 그려져 있어 넓은 창에서는 그림·제목이 어긋나 보이기 때문. 폰(Android·iOS)에는 영향 없음.
 */
function WebPhoneFrame({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'web') return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: '#111111', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 390, backgroundColor: colors.bg, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}
