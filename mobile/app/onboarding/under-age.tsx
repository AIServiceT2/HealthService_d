// 만 14세 미만 (시안 'UnderAge'). 서버에 아무것도 보내지 않는다.
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackButton, ICON, Icon, PrimaryButton, Screen, SecondaryButton, Txt, colors, useGo } from '../../src/ui/kit';

// MingCute 방패
const SHIELD = 'M11.298 2.195a2 2 0 0 1 1.232-.055l.172.055 7 2.625a2 2 0 0 1 1.291 1.708l.007.165v5.363a9 9 0 0 1-4.709 7.911l-.266.139-3.354 1.677a1.5 1.5 0 0 1-1.198.062l-.144-.062-3.354-1.677a9 9 0 0 1-4.97-7.75l-.005-.3V6.693a2 2 0 0 1 1.145-1.808l.153-.065zM12 4.068 5 6.693v5.363a7 7 0 0 0 3.635 6.138l.235.123L12 19.882l3.13-1.565a7 7 0 0 0 3.865-5.997l.005-.264V6.693zm-.492 3.448a1.4 1.4 0 0 1 .846-.043l.138.043 2.8 1.05a1.4 1.4 0 0 1 .902 1.178l.006.133v2.145a4.2 4.2 0 0 1-2.131 3.655l-.19.102-1.342.67a1.2 1.2 0 0 1-.944.056l-.13-.055-1.341-.671a4.2 4.2 0 0 1-2.316-3.54l-.006-.217V9.877a1.4 1.4 0 0 1 .786-1.258l.122-.053zM12 9.468l-2.2.825v1.73a2.2 2.2 0 0 0 1.07 1.887l.146.08.984.492.984-.492a2.2 2.2 0 0 0 1.21-1.802l.006-.166v-1.729z';

const NOTES = ['입력한 생년월일은 저장하지 않았습니다', '만 14세가 되면 다시 가입할 수 있습니다'];

export default function UnderAge() {
  const router = useRouter();
  const go = useGo();
  // 생년월일 단계로 돌아간다 (쌓인 화면이 없으면 새로 연다)
  const retry = () => (router.canGoBack() ? router.back() : go('AgeStep', undefined, { replace: true }));
  // 처음(시작 화면)까지 되돌린다
  const restart = () => (router.canDismiss() ? router.dismissTo('/') : go('Start', undefined, { replace: true }));

  return (
    <Screen>
      <BackButton fallback="AgeStep" />

      <View style={{ position: 'absolute', left: 20, right: 20, top: 120, gap: 20 }}>
        <View style={{ width: 72, height: 72, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={SHIELD} size={51} color={colors.accent} />
        </View>
        <View style={{ gap: 8 }}>
          <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32.4 }}>만 14세 미만은{'\n'}지금 가입할 수 없습니다</Txt>
          {/* 시안 끝의 <br><br> 만큼 아래 빈 줄 2개 */}
          <Txt size={14} color={colors.textSecondary} style={{ lineHeight: 22.4 }}>
            개인정보 보호법에 따라 만 14세 미만의 개인정보를 받으려면 부모님 등 법정대리인의 동의가 필요합니다.{'\n​'}
          </Txt>
        </View>
        <View style={{ padding: 18, borderRadius: 16, backgroundColor: colors.surface2, gap: 12 }}>
          {NOTES.map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
              <View style={{ marginTop: 1 }}><Icon d={ICON.check} size={20} color={colors.accent} /></View>
              <Txt size={14} lh={1.5}>{t}</Txt>
            </View>
          ))}
        </View>
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 48, gap: 10, alignItems: 'center' }}>
        <PrimaryButton label="생년월일 다시 입력" onPress={retry} />
        <SecondaryButton label="처음으로" onPress={restart} />
      </View>
    </Screen>
  );
}
