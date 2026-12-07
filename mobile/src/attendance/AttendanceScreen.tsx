// 출석 현황 화면 (시안 Attendance · AttendanceNoGuild 공용). 출석 기록은 기기 저장 (src/attendance/store.ts).
// 길드 소속 여부는 내 계정(API-005), 캐릭터 얼굴은 내 캐릭터(API-007).
// 출석 체크는 앱 진입 팝업(AttendancePopup)에서만 한다. 이 화면은 기록 확인 전용 (2026-12-02).
// 주간 목표는 온보딩 질문 3 답을 쓰고, 없거나 바꾸고 싶으면 아래 시트에서 고른다 (2026-12-06).
import { useState } from 'react';
import { View } from 'react-native';
import { game } from '../auth/session';
import { useLoad } from '../game/useLoad';
import { AttendanceBody, CloseX, Sheet, abs, avatarImg } from '../home/design';
import { Scrim, Tap, Txt, colors } from '../ui/kit';
import { TabBar } from '../ui/TabBar';
import { GOAL_ANSWERS } from './rules';
import { useAttendance } from './useAttendance';

const GOAL_DESC: Record<string, string> = {
  '1~2회': '가볍게 시작하고 싶어요',
  '3~4회': '꾸준히 습관을 만들고 싶어요',
  '5회 이상': '매일 가까이 하고 싶어요',
};

export function AttendanceScreen({ forceNoGuild = false }: { forceNoGuild?: boolean }) {
  const { data, setGoal } = useAttendance();
  const { data: character } = useLoad(() => game.myCharacter(), []);
  const [picking, setPicking] = useState(false);
  // 2026-12-07: Screen(바깥 스크롤) 대신 화면 높이 View → 버튼은 고정, 안쪽 내용만 스크롤
  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <AttendanceBody
        noGuild={forceNoGuild || (!!data && !data.me.guildId)}
        guildId={data?.me.guildId}
        summary={data?.summary}
        goal={data?.goal}
        goalAnswer={data?.goalAnswer}
        onEditGoal={() => setPicking(true)}
        avatar={character ? avatarImg(character.avatarId) : undefined}
      />
      <TabBar active="attendance" />

      {picking && (
        <View style={abs({ left: 0, right: 0, top: 0, bottom: 0 })}>
          <Tap label="닫기" onPress={() => setPicking(false)} style={abs({ left: 0, right: 0, top: 0, bottom: 0 })}><Scrim /></Tap>
          <Sheet label="주간 목표 정하기">
            <CloseX onPress={() => setPicking(false)} />
            <Txt face="display" size={20} align="center" style={{ marginTop: 8 }}>일주일에 몇 번 운동할까요?</Txt>
            <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 6 }}>출석 현황의 목표 달성률에 쓰여요.</Txt>
            <View style={{ marginTop: 20, gap: 10 }}>
              {GOAL_ANSWERS.map((a) => {
                const on = data?.goalAnswer === a;
                return (
                  <Tap key={a} label={`주 ${a}`} onPress={() => { void setGoal(a); setPicking(false); }}
                    style={{ minHeight: 60, paddingHorizontal: 18, borderRadius: 16, borderWidth: 1.5, borderColor: on ? colors.accent : colors.border, backgroundColor: on ? colors.accentTint : colors.surface, justifyContent: 'center', gap: 2 }}>
                    <Txt w={700} size={16} color={on ? colors.accent : colors.text}>주 {a}</Txt>
                    <Txt size={13} color={colors.textSecondary}>{GOAL_DESC[a]}</Txt>
                  </Tap>
                );
              })}
            </View>
          </Sheet>
        </View>
      )}
    </View>
  );
}
