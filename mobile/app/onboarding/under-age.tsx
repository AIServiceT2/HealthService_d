// 만 14세 미만 (시안 'UnderAge'). 서버에 아무것도 보내지 않는다.
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { BackButton, ICON, Icon, PrimaryButton, Screen, SecondaryButton, Txt, colors, useGo, space } from '../../src/ui/kit';

// MingCute 방패
const SHIELD = 'm9 9.693 3-1.125 3 1.125v2.335a3 3 0 0 1-1.658 2.683L12 15.382l-1.342-.67A3 3 0 0 1 9 12.027z M12.702 2.195a2 2 0 0 0-1.404 0l-7 2.625A2 2 0 0 0 3 6.693v5.363a9 9 0 0 0 4.975 8.05l3.354 1.676a1.5 1.5 0 0 0 1.342 0l3.354-1.677A9 9 0 0 0 21 12.055V6.694a2 2 0 0 0-1.298-1.873zm-.175 4.435a1.5 1.5 0 0 0-1.054 0l-3.5 1.312A1.5 1.5 0 0 0 7 9.347v2.68A5 5 0 0 0 9.764 16.5l1.677.838a1.25 1.25 0 0 0 1.118 0l1.677-.838A5 5 0 0 0 17 12.028V9.347a1.5 1.5 0 0 0-.973-1.405z';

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

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: space.bottomButton, gap: 10, alignItems: 'center' }}>
        <PrimaryButton label="생년월일 다시 입력" onPress={retry} />
        <SecondaryButton label="처음으로" onPress={restart} />
      </View>
    </Screen>
  );
}
