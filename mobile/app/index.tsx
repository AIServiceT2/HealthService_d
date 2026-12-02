// 시작 화면 (시안 'Start'). 저장된 로그인이 살아 있으면 바로 홈(또는 캐릭터 만들기)으로 보낸다.
// 시작하기 → 소개 1(Intro1), 로그인 → 로그인 화면(SignIn).
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import { api, tokenStore } from '../src/auth/session';
import { HttpError } from '../src/api/http';
import { Gradient, Img, PrimaryButton, Screen, Tap, Txt, colors, useGo } from '../src/ui/kit';

// 관절선 (시안 svg, viewBox 30 110 540 865)
const BONES: [number, number, number, number][] = [
  [300, 262, 215, 295], [300, 262, 385, 295], [215, 295, 150, 420], [150, 420, 85, 560], [385, 295, 450, 420],
  [450, 420, 515, 560], [215, 295, 255, 525], [385, 295, 345, 525], [255, 525, 345, 525], [255, 525, 240, 730],
  [240, 730, 238, 915], [345, 525, 360, 730], [360, 730, 362, 915],
];
const JOINTS: [number, number][] = [
  [300, 262], [215, 295], [385, 295], [150, 420], [450, 420], [85, 560], [515, 560],
  [255, 525], [345, 525], [240, 730], [360, 730], [238, 915], [362, 915],
];

export default function Start() {
  const go = useGo();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (await tokenStore.get()) {
          const me = await api.me();
          if (!alive) return;
          if (me.hasCharacter) go('Home', undefined, { replace: true });
          else go('CharacterCreate', { existing: '1' }, { replace: true });
          return;
        }
      } catch (error) {
        // 토큰이 만료·폐기됐으면 지우고 시작 화면을 보여 준다. 네트워크 오류면 토큰은 둔다
        if (error instanceof HttpError && error.status === 401) await tokenStore.clear();
      }
      if (alive) setChecking(false);
    })();
    return () => { alive = false; };
    // 처음 한 번만 확인한다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Screen>
      {/* 배경 곡선 */}
      <Svg width={390} height={420} viewBox="0 0 390 420" style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        <G stroke="#2E2E2E" strokeWidth={1} fill="none">
          <Path d="M-20 40 C 80 120, 140 20, 220 110 S 360 60, 420 150" />
          <Path d="M-10 160 C 60 90, 150 200, 240 130 S 330 230, 410 180" />
          <Path d="M40 -10 C 70 80, 20 160, 90 240" />
          <Path d="M330 -10 C 300 90, 370 170, 310 260" />
        </G>
      </Svg>

      {/* 페이지 점 */}
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 28, top: 56, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <View style={{ width: 18, height: 3, borderRadius: 999, backgroundColor: colors.accent }} />
        <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: '#F7F7F7' }} />
        <View style={{ width: 3, height: 3, borderRadius: 999, backgroundColor: '#F7F7F7' }} />
      </View>

      {/* 제목 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 84, alignItems: 'center', gap: 2 }}>
        <Txt w={600} size={14} ls={2} color="#CCCCCC" align="center">전지적 운동 시점</Txt>
        <Txt accessibilityRole="header" face="display" size={30} lh={1.25} ls={-0.5} color="#F7F7F7" align="center" style={{ marginTop: 6 }}>
          운동한 만큼{'\n'}<Txt face="display" size={30} color={colors.accent}>캐릭터가 싸운다</Txt>
        </Txt>
      </View>

      {/* 몸 그림 + 관절선 */}
      <Img src="start_body_3d" style={{ position: 'absolute', left: 45, top: 200, width: 300, height: 481 }} />
      <Svg
        width={300} height={481} viewBox="30 110 540 865" style={{ position: 'absolute', left: 45, top: 200 }}
        accessibilityLabel="카메라가 관절 위치를 인식해 몸 위에 관절선을 그린 모습. 얼굴은 인식하지 않음"
      >
        <G stroke={colors.accent} strokeWidth={4} strokeLinecap="round" fill="none">
          {BONES.map(([x1, y1, x2, y2], i) => <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </G>
        <G fill={colors.accent} opacity={0.25}>{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={16} />)}</G>
        <G fill={colors.accent}>{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={7} />)}</G>
      </Svg>

      {/* 아래쪽 어둡게 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 560, height: 160 }}>
        <Gradient stops={[[0, '#000000', 0], [1, '#000000', 1]]} />
      </View>

      {/* 버튼 (로그인 상태를 확인하는 동안은 돌림표) */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 48, height: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        {checking ? (
          <ActivityIndicator color={colors.accent} accessibilityLabel="로그인 상태 확인 중" />
        ) : (
          <>
            <PrimaryButton label="시작하기" to="Intro1" arrow />
            <Txt size={13} color={colors.textTertiary}>또는</Txt>
            <Tap to="SignIn" label="로그인" style={{ height: 44, justifyContent: 'center' }}>
              <Txt w={600} size={15}>로그인</Txt>
            </Tap>
          </>
        )}
      </View>

      {/* [개발용] 화면 목록. 개발 빌드에서만 보이고 시연 APK(release)에는 나오지 않는다 */}
      {__DEV__ && !checking && (
        <Tap to="DevIndex" label="화면 목록 (개발용)" style={{ position: 'absolute', left: 0, right: 0, bottom: 12, height: 28, alignItems: 'center', justifyContent: 'center' }}>
          <Txt size={12} color={colors.textTertiary}>화면 목록 (개발용)</Txt>
        </Tap>
      )}
    </Screen>
  );
}
