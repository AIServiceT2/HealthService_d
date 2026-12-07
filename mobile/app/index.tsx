// 시작 화면 (시안 'Start'). 저장된 로그인이 살아 있으면 바로 홈(또는 캐릭터 만들기)으로 보낸다.
// 시작하기 → 소개 1(Intro1), 로그인 → 로그인 화면(SignIn).
// 2026-12-06 이시은 요청(참고 이미지 1): 큰 제목 3줄(마지막 줄 라임), 별자리 곡선, 몸 + 관절선, 아래로 갈수록 회색 그라데이션,
// 라임 알약 버튼(흰 동그라미 화살표) · '또는' · 로그인.
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, G, Line, Path, RadialGradient, Stop } from 'react-native-svg';
import { api, tokenStore } from '../src/auth/session';
import { HttpError } from '../src/api/http';
import { Gradient, ICON, Icon, Img, Screen, Tap, Txt, colors, useGo, Spinner, space } from '../src/ui/kit';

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
      {/* 바탕: 위는 검정, 아래로 갈수록 회색 (참고 이미지 1) */}
      <Gradient stops={[[0, '#000000'], [0.55, '#050505'], [1, '#3A3A3C']]} />

      {/* 별자리처럼 이어진 가는 곡선과 점 */}
      <Svg width={390} height={520} viewBox="0 0 390 520" style={{ position: 'absolute', left: 0, top: 0 }} pointerEvents="none">
        <G stroke="#3A3A3C" strokeWidth={0.8} fill="none">
          <Path d="M-10 70 C 60 30, 120 120, 190 60 S 330 20, 400 90" />
          <Path d="M-20 210 C 50 150, 110 260, 175 190 S 300 120, 410 230" />
          <Path d="M60 -10 C 90 90, 30 170, 80 300 S 60 420, 110 520" />
          <Path d="M330 -10 C 300 100, 360 190, 300 300 S 340 420, 290 520" />
          <Path d="M150 0 C 170 60, 130 120, 200 170" />
          <Path d="M240 0 C 220 80, 270 130, 230 210" />
        </G>
        <G fill="#6E6E73">
          {[[52, 58], [190, 60], [338, 42], [86, 236], [175, 190], [300, 158], [72, 330], [318, 300], [200, 170], [232, 205], [30, 140], [372, 120]].map(([cx, cy], i) => (
            <Circle key={i} cx={cx} cy={cy} r={2.2} />
          ))}
        </G>
      </Svg>

      {/* 제목 3줄 (마지막 줄만 라임) */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 74, alignItems: 'center' }}>
        <Txt accessibilityRole="header" w={700} size={34} lh={1.18} ls={1} color="#F7F7F7" align="center">
          전지적{'\n'}운동 시점{'\n'}<Txt w={700} size={34} ls={1} color={colors.accent}>AI 자세 인식</Txt>
        </Txt>
      </View>

      {/* 몸 그림 뒤 라임 빛 */}
      <Svg width={390} height={520} style={{ position: 'absolute', left: 0, top: 220 }} pointerEvents="none">
        <Defs>
          <RadialGradient id="startGlow" cx={195} cy={250} r={210} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={colors.accent} stopOpacity={0.16} />
            <Stop offset={1} stopColor={colors.accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={195} cy={250} r={210} fill="url(#startGlow)" />
      </Svg>

      {/* 몸 그림 + 관절선 */}
      <Img src="start_body_3d" style={{ position: 'absolute', left: 35, top: 222, width: 320, height: 513 }} />
      <Svg
        width={320} height={513} viewBox="30 110 540 865" style={{ position: 'absolute', left: 35, top: 222 }}
        accessibilityLabel="카메라가 관절 위치를 인식해 몸 위에 관절선을 그린 모습. 얼굴은 인식하지 않음"
      >
        <G stroke={colors.accent} strokeWidth={4} strokeLinecap="round" fill="none">
          {BONES.map(([x1, y1, x2, y2], i) => <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
        </G>
        <G fill={colors.accent} opacity={0.3}>{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={17} />)}</G>
        <G fill={colors.accent}>{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={8} />)}</G>
      </Svg>

      {/* 그림 아래쪽이 바탕 회색으로 스며들게 */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 600, bottom: 0 }}>
        <Gradient stops={[[0, '#1E1E20', 0], [0.6, '#2A2A2C', 0.95], [1, '#3A3A3C', 1]]} />
      </View>

      {/* 버튼 (로그인 상태를 확인하는 동안은 돌림표) */}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: space.bottomButton, height: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 22 }}>
        {checking ? (
          <Spinner size={28} />
        ) : (
          <>
            <Tap to="Intro1" label="시작하기"
              style={{ width: 200, height: 56, borderRadius: 999, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 30, paddingRight: 10 }}>
              <Txt w={700} size={16} color={colors.onAccent}>시작하기</Txt>
              <View style={{ width: 34, height: 34, borderRadius: 999, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={ICON.arrowRight} size={18} color="#000000" />
              </View>
            </Tap>
            <Txt size={14} color="#6E6E73">또는</Txt>
            <Tap to="SignIn" label="로그인" style={{ height: 44, justifyContent: 'center' }}>
              <Txt w={600} size={16}>로그인</Txt>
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
