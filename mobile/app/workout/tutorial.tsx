// 운동 튜토리얼 (시안 'Tutorial'). F-10 / US-01
// 2026-12-07: 15종으로 넓힘. 스쿼트 외 운동은 src/workout/catalog.ts의 촬영 방향·인정 기준 안내를 쓴다 (숫자 없음, 기준값이 [가정]이라).
// 판정 기준·촬영 각도는 운동 목록(API-018) 값을 쓴다. 값이 없으면 숫자 없이 일반 안내만 보여 준다
// (2026-12-02 이시은: '[팀 확정 전]' 같은 자리 표시가 사용자에게 보이지 않게).
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { game } from '../../src/auth/session';
import { exerciseName } from '../../src/game/rules';
import { SQUAT_CFG } from '../../src/workout/squatCounter';
import { useLoad } from '../../src/game/useLoad';
import { findExercise, josa, viewHint } from '../../src/workout/catalog';
import { BackButton, ErrorState, ICON, Icon, Loading, PrimaryButton, Screen, Txt, colors } from '../../src/ui/kit';

export default function Tutorial() {
  const params = useLocalSearchParams<{ exerciseCode?: string }>();
  const code = params.exerciseCode ?? 'SQUAT';
  const { data, error, errorKind, loading, reload } = useLoad(() => game.exercises(), []);

  const exercise = data?.items.find((e) => e.code === code) ?? null;
  // 서버 값이 없으면 앱 판정기 기준값을 쓴다. 스쿼트 판정기는 서버 재계산(ai/ 카탈로그)과 같은 값이다 (squatCounter.ts)
  const knee = exercise?.criteria.kneeAngleMax ?? (code === 'SQUAT' ? SQUAT_CFG.depthAcceptAngle : null);
  const angle = exercise?.recommendedCameraAngle;
  const info = findExercise(code);
  const squat = code === 'SQUAT';
  // 안내 카드 3개. 서버 값이 없으면 숫자 없는 일반 안내
  const steps: [string, string, string][] = [
    ['1', '인정 기준', squat && knee != null
      ? `무릎이 ${knee}° 이하로 굽을 때까지 앉았다가 끝까지 일어나야 1회로 셉니다. 덜 내려간 동작은 화면에 미인정으로 표시돼요.`
      : `${info?.how ?? '동작을 끝까지 해야 1회로 셉니다.'} 덜 된 동작은 화면에 미인정으로 표시돼요.`],
    ['2', '폰 놓는 법', angle
      ? `전신이 화면에 다 들어오게 세워 두십시오. 권장 각도: ${angle}`
      : squat
        ? '머리부터 발끝까지 화면에 다 들어오게 세워 두십시오. 시작할 때 손 들기는 정면으로, 스쿼트는 무릎이 굽는 모습이 보이도록 옆으로 비스듬히 서서 합니다.'
        : `폰을 세워 두고, 시작할 때 손 들기는 서서 정면으로 합니다. 그다음 ${viewHint(info)}.`],
    ['3', '영상은 저장하지 않습니다', squat
      ? '폰 안에서만 세고, 얼굴을 뺀 관절 정보만 보냅니다.'
      : '영상은 폰 밖으로 나가지 않아요. 얼굴을 뺀 관절 정보만 보내고, 운동 중 횟수는 서버 AI가 몇 초마다 세어 알려 줍니다.'],
  ];

  return (
    <Screen>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, paddingTop: 48, paddingHorizontal: 20, paddingBottom: 48, gap: 18 }}>
        {/* 상단: 뒤로 + 제목 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <BackButton fallback="WorkoutSelectCard" style={{ position: 'relative', left: 0, top: 0 }} />
          <Txt face="display" size={24} accessibilityRole="header">{josa(exerciseName(code), '은', '는')} 이렇게 셉니다</Txt>
        </View>

        {!data ? (
          loading ? <Loading label="판정 기준을 불러오는 중" /> : <ErrorState message={error ?? '판정 기준을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />
        ) : (
          <>
            {/* 선 자세 → 앉은 자세 그림 (스쿼트만. 다른 운동은 그림이 없어 시작 자세만 글로) */}
            {!squat ? (
              <View style={{ height: 120, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 16 }}>
                <Txt w={700} size={18} color={colors.accent}>{info?.pose ?? ''} 시작</Txt>
                <Txt size={13} color={colors.textSecondary} align="center">{info?.view === 'FRONT' ? '카메라에 정면' : '카메라에 옆모습'}이 보이게 · 단련 부위 {info?.part ?? ''}</Txt>
              </View>
            ) : <View style={{ height: 220, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28 }}>
              <Svg width={70} height={140} viewBox="0 0 120 240" accessibilityLabel="선 자세">
                <Circle cx={60} cy={22} r={16} fill="#98989F" />
                <Rect x={40} y={42} width={40} height={98} rx={14} fill="#98989F" />
                <Rect x={42} y={142} width={16} height={86} rx={8} fill="#98989F" />
                <Rect x={62} y={142} width={16} height={86} rx={8} fill="#98989F" />
              </Svg>
              <Icon d={ICON.arrowRight} size={24} color="#98989F" />
              <Svg width={90} height={140} viewBox="0 0 150 240" accessibilityLabel="앉은 자세: 인정 기준까지 내려감">
                <Circle cx={70} cy={70} r={16} fill="#98989F" />
                <Rect x={50} y={90} width={40} height={70} rx={14} fill="#98989F" />
                <Rect x={60} y={160} width={70} height={18} rx={9} fill={colors.accent} />
                <Rect x={112} y={160} width={18} height={70} rx={9} fill={colors.accent} />
                <Line x1={20} y1={169} x2={146} y2={169} stroke={colors.accent} strokeWidth={2} strokeDasharray="6 6" />
              </Svg>
            </View>}

            {/* 안내 카드 */}
            <View style={{ gap: 12 }}>
              {steps.map(([n, title, desc]) => (
                <View key={n} style={{ flexDirection: 'row', gap: 12, padding: 16, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
                  <Txt w={600} size={18} color={colors.accent}>{n}</Txt>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Txt w={600} size={14}>{title}</Txt>
                    <Txt size={13} color={colors.textSecondary} style={{ lineHeight: 19.5 }}>{desc}</Txt>
                  </View>
                </View>
              ))}
            </View>

            {/* 확인 버튼 (margin-top: auto → 아래로) */}
            <PrimaryButton
              label="확인했습니다" to="GoalSetupCard" params={{ exerciseCode: code }} disabled={!exercise}
              style={{ alignSelf: 'center', marginTop: 'auto' }}
            />
          </>
        )}
      </View>
    </Screen>
  );
}
