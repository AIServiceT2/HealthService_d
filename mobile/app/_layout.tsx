import '../global.css';
import { useEffect, useRef } from 'react';
import { Stack, router, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { Platform, View } from 'react-native';
import { http } from '../src/auth/session';
import { DraftProvider } from '../src/onboarding/draft';
import { colors, fonts } from '../src/theme/theme';
import { SnackHost } from '../src/ui/interaction';
import { Splash } from '../src/ui/Splash';

// 팝업·메뉴: 아래 화면이 비쳐 보이도록 배경을 투명하게 둔다 (기본 contentStyle의 검정 배경을 덮어씀).
const MODAL = { presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } } as const;

// 로그인 없이 보는 화면 (시작·소개·로그인·비밀번호 찾기·가입 단계·개발용 목록)
const PUBLIC = /^\/($|intro-|sign-in|forgot-password|verify-code|reset-password|password-done|onboarding|dev)/;

/** 로그인이 풀리면(재발급 실패) 로그인이 필요한 화면에서 시작 화면으로 보낸다 (2026-12-06) */
function useSignedOutRedirect() {
  const path = usePathname();
  const pathRef = useRef(path);
  pathRef.current = path;
  useEffect(() => {
    http.onSignedOut(() => {
      if (PUBLIC.test(pathRef.current)) return;
      if (router.canDismiss()) router.dismissAll();
      setTimeout(() => router.replace('/'), 0);
    });
    return () => http.onSignedOut(null);
  }, []);
}

// 모든 화면이 자기 상단 바를 그리므로 기본 헤더를 끈다.
// 글꼴(IBM Plex Sans KR 4가지 굵기)은 여기서 한 번만 불러온다 (2026-12-06).
export default function Layout() {
  useSignedOutRedirect();
  const [loaded] = useFonts({
    [fonts.regular]: require('../assets/fonts/IBMPlexSansKR_400Regular.ttf'),
    [fonts.medium]: require('../assets/fonts/IBMPlexSansKR_500Medium.ttf'),
    [fonts.semibold]: require('../assets/fonts/IBMPlexSansKR_600SemiBold.ttf'),
    [fonts.bold]: require('../assets/fonts/IBMPlexSansKR_700Bold.ttf'),
  });
  // 글꼴을 불러오는 동안과 앱을 켠 직후에는 로고 화면(Splash)을 덮어 보여 준다 (2026-12-07). 화면들은 글꼴이 준비된 뒤에 그린다
  // 같은 Splash가 계속 붙어 있도록 화면 구조는 그대로 두고, 글꼴 전에는 화면 대신 빈 바탕만 둔다
  return (
    <WebPhoneFrame>
    <DraftProvider>
      <StatusBar style="light" />
      {!loaded ? <View style={{ flex: 1, backgroundColor: colors.bg }} /> : <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg }, animation: 'slide_from_right' }}>
        {/* 소개 1~3: 화면 전환은 없애고(none), 카드·제목·설명이 함께 옆에서 밀려 들어온다 (Push, IntroFrame이 그림).
            아래 줄(건너뛰기·점·다음)만 제자리에 둔다 (2026-12-06 이시은 요청) */}
        {['(auth)/intro-1', '(auth)/intro-2', '(auth)/intro-3'].map((name) => (
          <Stack.Screen key={name} name={name} options={{ animation: 'none' }} />
        ))}
        {/* 아래 내비게이션 바가 있는 화면(홈·운동·길드·내 정보): 탭을 바꿀 때 화면 전환 효과 없이 바로 바꾼다.
            전에는 겹쳐 바꾸기(fade)라 하단 바까지 깜박였다 → 하단 바는 그대로, 내용만 바뀐다 (2026-12-07) */}
        {['home/index', 'home/character', 'home/mypage', 'home/records', 'workout/setup', 'guild/home', 'guild/[id]/index', 'home/attendance', 'home/attendance-no-guild'].map((name) => (
          <Stack.Screen key={name} name={name} options={{ animation: 'none' }} />
        ))}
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
        {/* 친구 초대: 화면 전환은 없애고(none) 시트가 아래에서 바로 올라오게 한다 (팝업 안에서 그림) */}
        <Stack.Screen name="guild/invite" options={{ ...MODAL, animation: 'none' }} />
      </Stack>}
      {/* 스낵바: 모든 화면 위에 뜬다 (src/ui/snack.ts의 snack()) */}
      <SnackHost />
      <Splash ready={loaded} />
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
    <View style={{ flex: 1, backgroundColor: '#000000', alignItems: 'center' }}>
      <View style={{ flex: 1, width: '100%', maxWidth: 390, backgroundColor: colors.bg, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}
