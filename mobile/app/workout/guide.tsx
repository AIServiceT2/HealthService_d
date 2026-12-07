// 촬영 안내 팝업 (시안 'CameraGuide'). F-11 / US-01
// transparentModal이라 뒤에 실제 목표 설정 화면이 보인다. 여기서는 어둡게 + 바텀시트만 그린다.
// '확인했습니다' → 카메라 화면 (이 팝업을 바꿔치기해서, 카메라에서 뒤로가면 목표 설정으로 간다).
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Icon, PrimaryButton, Screen, Scrim, Txt, colors, PopIn } from '../../src/ui/kit';
import { workoutParams } from '../../src/workout/params';
import { findExercise, josa, viewHint } from '../../src/workout/catalog';

// 안내 4줄 (시안 아이콘·문구. 정해지지 않은 각도 값은 사용자에게 보이지 않게 뺌, 2026-12-02)
const TIPS: { d: string; title: string; desc: string }[] = [
  {
    d: 'M7.121 5.293 3.414 9l1.478 1.478.788-1.052c.598-.797 1.867-.339 1.817.657l-.393 7.867A1 1 0 0 0 8.102 19h7.796a1 1 0 0 0 .998-1.05l-.393-7.867c-.05-.996 1.219-1.454 1.817-.657l.788 1.052L20.586 9l-3.707-3.707C16.5 4.915 15.95 5 15.465 5A3.998 3.998 0 0 1 12 7a3.998 3.998 0 0 1-3.465-2c-.486 0-1.036-.085-1.414.293M5.707 3.879A3 3 0 0 1 7.828 3H9.1c.472 0 .872.297 1.03.71a2.001 2.001 0 0 0 3.74 0c.158-.413.558-.71 1.03-.71h1.272a3 3 0 0 1 2.12.879L22 7.586a2 2 0 0 1 0 2.828l-1.478 1.478c-.52.52-1.246.689-1.9.526l.272 5.432A3 3 0 0 1 15.898 21H8.102a3 3 0 0 1-2.996-3.15l.272-5.432a1.996 1.996 0 0 1-1.9-.526L2 10.414a2 2 0 0 1 0-2.828z',
    title: '몸에 붙는 옷', desc: '두꺼운 외투나 헐렁한 옷은 관절이 가려집니다',
  },
  {
    d: 'M17 2a2 2 0 0 1 1.995 1.85L19 4v16a2 2 0 0 1-1.85 1.995L17 22H7a2 2 0 0 1-1.995-1.85L5 20V4a2 2 0 0 1 1.85-1.995L7 2zm0 2H7v16h10zm-4.5 12a.5.5 0 0 1 .492.41l.008.09v1a.5.5 0 0 1-.41.492L12.5 18h-1a.5.5 0 0 1-.492-.41L11 17.5v-1a.5.5 0 0 1 .41-.492L11.5 16z',
    title: '폰을 세우고 뒤로 물러서기', desc: '머리부터 발끝까지 화면에 다 들어와야 합니다', // 거리 값은 미정이라 숫자를 쓰지 않음 (2026-12-07)
  },
  {
    d: 'M5 3a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h5a2 2 0 0 0 2-2v-7h7a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm2 2v1a1 1 0 0 0 2 0V5h2v1a1 1 0 1 0 2 0V5h2v1a1 1 0 0 0 2 0V5h2v5h-7.5a1.5 1.5 0 0 0-1.5 1.5V19H5v-2h1a1 1 0 1 0 0-2H5v-2h1a1 1 0 1 0 0-2H5V9h1a1 1 0 0 0 0-2H5V5z',
    title: '손 들기는 정면, 스쿼트는 옆으로', desc: '시작할 때 손 들기는 카메라를 정면으로 보고 하고, 스쿼트는 조금 옆으로 서서 무릎이 굽는 모습이 보이게 합니다',
    // 손 들기 확인은 어깨 너비로 판정해 정면이어야 통과한다 (src/workout/liveness.ts). 전에는 '옆으로'만 안내해 확인 실패가 났다 (2026-12-07). 정확한 각도는 카메라 테스트 후 정함
  },
  {
    d: 'M12 19a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0v-1a1 1 0 0 1 1-1m6.364-2.05.707.707a1 1 0 0 1-1.414 1.414l-.707-.707a1 1 0 0 1 1.414-1.414m-12.728 0a1 1 0 0 1 1.497 1.32l-.083.094-.707.707a1 1 0 0 1-1.497-1.32l.083-.094zM12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12m0 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8m-8 3a1 1 0 0 1 .117 1.993L4 13H3a1 1 0 0 1-.117-1.993L3 11zm17 0a1 1 0 1 1 0 2h-1a1 1 0 1 1 0-2zM4.929 4.929a1 1 0 0 1 1.32-.083l.094.083.707.707a1 1 0 0 1-1.32 1.497l-.094-.083-.707-.707a1 1 0 0 1 0-1.414m14.142 0a1 1 0 0 1 0 1.414l-.707.707a1 1 0 1 1-1.414-1.414l.707-.707a1 1 0 0 1 1.414 0M12 2a1 1 0 0 1 1 1v1a1 1 0 1 1-2 0V3a1 1 0 0 1 1-1',
    title: '밝고 정리된 곳', desc: '역광을 피하고, 화면에 다른 사람이 들어오지 않게 합니다',
  },
];

export default function CameraGuide() {
  const params = workoutParams(useLocalSearchParams());
  // 2026-12-07: 스쿼트 외 운동은 세 번째 안내를 그 운동의 촬영 방향으로 바꾼다 (src/workout/catalog.ts)
  const info = findExercise(params.exerciseCode);
  const tips = params.exerciseCode === 'SQUAT' || !info ? TIPS : TIPS.map((t, i) => (i !== 2 ? t : {
    ...t, title: `손 들기는 정면, ${info.view === 'FRONT' ? `${info.name}도 정면` : `${josa(info.name, '은', '는')} 옆모습`}`,
    desc: `시작할 때 손 들기는 서서 카메라를 정면으로 보고 합니다. 그다음 ${viewHint(info)}`,
  }));
  return (
    <Screen bg="transparent">
      <Scrim color="rgba(0, 0, 0, 0.72)" />

      {/* 촬영 안내 바텀시트 */}
      <PopIn kind="sheet"
        accessibilityViewIsModal accessibilityLabel="촬영 안내"
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingTop: 12, paddingHorizontal: 20, paddingBottom: 48, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}
      >
        <View style={{ alignSelf: 'center', width: 40, height: 4, marginBottom: 18, borderRadius: 999, backgroundColor: colors.borderStrong }} />
        <Txt w={700} size={20} accessibilityRole="header">이렇게 하면 잘 인식됩니다</Txt>
        <Txt size={13} color={colors.textSecondary} style={{ marginTop: 6 }}>시작하기 전에 한 번만 확인해 주십시오</Txt>

        <View style={{ marginTop: 20, gap: 16 }}>
          {tips.map((t) => (
            <View key={t.title} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                <Icon d={t.d} size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Txt w={700} size={15}>{t.title}</Txt>
                <Txt size={13} color={colors.textSecondary} style={{ lineHeight: 18.85 }}>{t.desc}</Txt>
              </View>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 24, alignItems: 'center' }}>
          <PrimaryButton label="확인했습니다" to="CameraSession" params={params} replace />
        </View>
      </PopIn>
    </Screen>
  );
}
