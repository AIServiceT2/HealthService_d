// 카메라 사용 동의 팝업 (시안 'CameraConsent'). F-11 / US-01, 03 R11
// transparentModal이라 뒤에 실제 목표 설정 화면이 보인다. 여기서는 어둡게 + 팝업만 그린다.
// 목표 설정에서 받은 값(운동·횟수·세트·공략 대상)을 그대로 촬영 안내 → 카메라로 넘긴다.
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ICON, Icon, Screen, Scrim, Tap, Txt, colors, useGo, PopIn } from '../../src/ui/kit';
import { workoutParams } from '../../src/workout/params';

const CAMERA = 'M2 6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zm3-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1zm11 2a1 1 0 0 1 1-1h1a1 1 0 1 1 0 2h-1a1 1 0 0 1-1-1m-7 5a3 3 0 1 1 6 0 3 3 0 0 1-6 0m3-5a5 5 0 1 0 0 10 5 5 0 0 0 0-10';
const POINTS = ['영상은 저장하거나 밖으로 보내지 않습니다', '폰 안에서 얼굴을 뺀 관절 위치만 읽습니다', '설정에서 언제든 권한을 끌 수 있습니다'];

const btn = { flex: 1, height: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center' } as const;

export default function CameraConsent() {
  const router = useRouter();
  const go = useGo();
  const params = workoutParams(useLocalSearchParams());

  // 허용 안 함: 목표 설정으로 돌아간다 (시안 링크 GoalSetupCard)
  const decline = () => (router.canGoBack() ? router.back() : go('GoalSetupCard', { exerciseCode: params.exerciseCode }, { replace: true }));

  return (
    <Screen bg="transparent">
      <Scrim color="rgba(0, 0, 0, 0.72)" />

      <PopIn kind="card"
        accessibilityViewIsModal accessibilityLabel="카메라 사용 동의"
        style={{ position: 'absolute', left: 24, right: 24, top: 210, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 20, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }}
      >
        <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: colors.accentTint, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={CAMERA} size={32} color={colors.accent} />
        </View>
        <Txt w={700} size={20} align="center" accessibilityRole="header" style={{ marginTop: 16 }}>카메라 사용을 허용하시겠습니까?</Txt>
        <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 8, lineHeight: 21.7 }}>운동 횟수를 세려면 카메라가 필요합니다.</Txt>

        <View style={{ marginTop: 18, paddingVertical: 14, paddingHorizontal: 16, alignSelf: 'stretch', borderRadius: 14, backgroundColor: colors.surface2, gap: 10 }}>
          {POINTS.map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
              <Icon d={ICON.check} size={18} color={colors.accent} />
              <Txt size={13} color="#D1D1D6" style={{ flex: 1, lineHeight: 19.5 }}>{t}</Txt>
            </View>
          ))}
        </View>

        <View style={{ marginTop: 20, alignSelf: 'stretch', flexDirection: 'row', gap: 8 }}>
          <Tap label="허용 안 함" onPress={decline} style={[btn, { backgroundColor: colors.surface2 }]}>
            <Txt w={700} size={15}>허용 안 함</Txt>
          </Tap>
          {/* 허용: 이 팝업을 촬영 안내 팝업으로 바꾼다 (뒤로가기는 목표 설정으로) */}
          <Tap label="허용" to="CameraGuide" params={params} replace style={[btn, { backgroundColor: colors.accent }]}>
            <Txt w={700} size={15} color={colors.onAccent}>허용</Txt>
          </Tap>
        </View>
      </PopIn>
    </Screen>
  );
}
