// 비밀번호 변경 완료 (시안 'PasswordDone').
// TODO: 비밀번호 재설정 API 없음 — 정적 화면.
import { View } from 'react-native';
import { BottomArea, ICON, Icon, PrimaryButton, Screen, Txt, colors } from '../../src/ui/kit';

export default function PasswordDone() {
  return (
    <Screen>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 300, alignItems: 'center', gap: 8 }}>
        {/* 완료 체크 */}
        <View style={{ width: 72, height: 72, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 20 }}>
          <Icon d={ICON.check} size={34} color="#000000" />
        </View>
        <Txt face="display" size={24} align="center" style={{ lineHeight: 32 }}>비밀번호를 바꿨습니다</Txt>
        <Txt size={14} color={colors.textSecondary} lh={1.6} align="center">
          준비가 끝났습니다. 새 비밀번호로 로그인하면{'\n'}하던 곳에서 이어서 할 수 있습니다.
        </Txt>
      </View>
      <BottomArea>
        <PrimaryButton label="로그인으로 돌아가기" to="SignIn" replace />
      </BottomArea>
    </Screen>
  );
}
