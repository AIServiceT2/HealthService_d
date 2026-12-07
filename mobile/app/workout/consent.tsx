// 카메라 사용 동의 팝업 (시안 'CameraConsent'). F-11 / US-01, 03 R11
// transparentModal이라 뒤에 실제 목표 설정 화면이 보인다. 여기서는 어둡게 + 팝업만 그린다.
// 목표 설정에서 받은 값(운동·횟수·세트·공략 대상)을 그대로 촬영 안내 → 카메라로 넘긴다.
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ICON, Icon, PopupCard, PopupLayer, Screen, Txt, colors, useGo } from '../../src/ui/kit';
import { workoutParams } from '../../src/workout/params';

const CAMERA = 'M19 3a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm-7 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10m0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6m7-3h-1a1 1 0 0 0-.117 1.993L18 8h1a1 1 0 0 0 .117-1.993z';
const POINTS = ['영상은 저장하거나 밖으로 보내지 않습니다', '폰 안에서 얼굴을 뺀 관절 위치만 읽습니다', '설정에서 언제든 권한을 끌 수 있습니다'];

export default function CameraConsent() {
  const router = useRouter();
  const go = useGo();
  const params = workoutParams(useLocalSearchParams());

  // 허용 안 함: 목표 설정으로 돌아간다 (시안 링크 GoalSetupCard)
  const decline = () => (router.canGoBack() ? router.back() : go('GoalSetupCard', { exerciseCode: params.exerciseCode }, { replace: true }));

  // 2026-12-07 이시은 요청: 팝업 모양 통일 (src/ui/kit.tsx PopupCard)
  return (
    <Screen bg="transparent">
      <PopupLayer onDismiss={decline}>
        <PopupCard
          art={(
            <View style={{ width: 120, height: 120, borderRadius: 999, backgroundColor: colors.popup, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={CAMERA} size={54} color={colors.accent} />
            </View>
          )}
          eyebrow="카메라 사용 동의"
          title="카메라를 허용해 주세요"
          message="운동 횟수를 세려면 카메라가 필요해요."
          cancelLabel="허용 안 함" onCancel={decline}
          // 허용: 이 팝업을 촬영 안내 팝업으로 바꾼다 (뒤로가기는 목표 설정으로)
          confirmLabel="허용" onConfirm={() => go('CameraGuide', params, { replace: true })}
        >
          <View style={{ marginTop: 16, paddingVertical: 14, paddingHorizontal: 16, alignSelf: 'stretch', borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
            {POINTS.map((t) => (
              <View key={t} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                <Icon d={ICON.check} size={18} color={colors.accent} />
                <Txt size={13} color="#D1D1D6" style={{ flex: 1, lineHeight: 19.5 }}>{t}</Txt>
              </View>
            ))}
          </View>
        </PopupCard>
      </PopupLayer>
    </Screen>
  );
}
