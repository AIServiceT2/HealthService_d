// 출석 현황 화면 (시안 Attendance · AttendanceNoGuild 공용). 출석 기록은 기기 저장 (src/attendance/store.ts).
// 길드 소속 여부는 내 계정(API-005), 캐릭터 얼굴은 내 캐릭터(API-007).
// 출석 체크는 앱 진입 팝업(AttendancePopup)에서만 한다. 이 화면은 기록 확인 전용 (2026-12-02).
import { game } from '../auth/session';
import { useLoad } from '../game/useLoad';
import { AttendanceBody, avatarImg } from '../home/design';
import { Screen } from '../ui/kit';
import { useAttendance } from './useAttendance';

export function AttendanceScreen({ forceNoGuild = false }: { forceNoGuild?: boolean }) {
  const { data } = useAttendance();
  const { data: character } = useLoad(() => game.myCharacter(), []);
  return (
    <Screen>
      <AttendanceBody
        noGuild={forceNoGuild || (!!data && !data.me.guildId)}
        guildId={data?.me.guildId}
        summary={data?.summary}
        goal={data?.goal}
        avatar={character ? avatarImg(character.avatarId) : undefined}
      />
    </Screen>
  );
}
