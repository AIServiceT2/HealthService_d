// [개발용] 화면 목록. 시작 화면의 '화면 목록 (개발용)'에서 들어온다. 개발 빌드에서만 열린다.
// [id]가 필요한 화면은 아래 입력칸의 제출건·길드 id로 연다 (없으면 화면이 '찾을 수 없음'을 보여 준다).
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Redirect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ROUTES, type ScreenName } from '../../src/ui/routes';
import { Tap, Txt, colors, familyOf } from '../../src/ui/kit';

const SECTIONS: [string, ScreenName[]][] = [
  ['01 시작', ['Start', 'Intro1', 'Intro2', 'Intro3', 'SignIn', 'ForgotPassword', 'VerifyCode', 'ResetPassword', 'PasswordDone']],
  ['01 시작 · 가입', ['AgeStep', 'UnderAge', 'GenderStep', 'Login', 'OnboardQ1', 'OnboardQ2', 'OnboardQ3', 'CharacterCreate', 'NameStep', 'GuildJoin']],
  ['02 홈', ['Home', 'HomeMenu', 'WorkoutProgress', 'WorkoutRecord', 'Attendance', 'AttendanceDone', 'AttendanceNoGuild', 'AttendancePopup', 'CharacterStats', 'NotifyRequest', 'ExerciseSearch', 'Settings']],
  ['02 홈 · 길드', ['GuildDetail', 'GuildJoinConfirm', 'GuildJoinDone', 'GuildHome', 'GuildChat', 'GuildRaid', 'GuildRaidSuccess', 'GuildRaidFail', 'GuildInvite', 'GuildCreate', 'FriendAdd']],
  ['03 운동', ['WorkoutSelectCard', 'Tutorial', 'GoalSetupCard', 'CameraConsent', 'CameraGuide', 'CameraSession']],
  ['04 결과 (제출건 id 필요)', ['Preview', 'Replay', 'ResultCard', 'BodyMap']],
  ['디자인 시스템', ['DesignSystem']],
];

export default function DevIndex() {
  const insets = useSafeAreaInsets();
  const [id, setId] = useState('');
  if (!__DEV__) return <Redirect href="/" />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ paddingTop: insets.top + 40, paddingBottom: insets.bottom + 40, paddingHorizontal: 24 }}>
      <Txt w={700} size={24} style={{ marginBottom: 8 }}>화면 목록 (개발용)</Txt>
      <Txt size={13} color={colors.textSecondary}>누르면 그 화면이 열립니다. 서버가 필요한 화면은 로그인과 서버 주소(EXPO_PUBLIC_API_URL)가 있어야 내용이 나옵니다.</Txt>
      <TextInput
        value={id} onChangeText={setId} placeholder="[id] 자리에 넣을 값 (제출건·길드 id)" placeholderTextColor={colors.textTertiary}
        autoCapitalize="none" autoCorrect={false}
        style={{ marginTop: 16, height: 46, borderRadius: 12, backgroundColor: colors.surface, color: colors.text, paddingHorizontal: 14, fontFamily: familyOf('body', 400) }}
      />
      {SECTIONS.map(([title, names]) => (
        <View key={title}>
          <Txt w={700} size={17} color={colors.accent} style={{ marginTop: 32, marginBottom: 12 }}>{title}</Txt>
          <View style={{ gap: 8 }}>
            {names.map((name) => (
              <Tap key={name} to={name} params={ROUTES[name].includes('[id]') ? { id: id || 'demo' } : undefined}
                style={{ paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, backgroundColor: colors.surface }}>
                <Txt size={15}>{name}</Txt>
                <Txt size={12} color={colors.textTertiary}>{ROUTES[name]}</Txt>
              </Tap>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );
}
