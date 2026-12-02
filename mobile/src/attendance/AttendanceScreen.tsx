// 출석 현황 화면 (시안 Attendance · AttendanceNoGuild 공용). 출석 기록은 기기 저장 (src/attendance/store.ts).
// 길드 소속 여부는 내 계정(API-005), 캐릭터 얼굴은 내 캐릭터(API-007).
// '오늘 출석하기'를 누르면 출석 체크 후 시안의 '출석 완료' 시트(AttendanceDone)를 연다. 이미 했으면 '오늘 출석 완료'.
import { game } from '../auth/session';
import { useLoad } from '../game/useLoad';
import { AttendanceBody, avatarImg } from '../home/design';
import { Screen, useGo } from '../ui/kit';
import { useAttendance } from './useAttendance';

export function AttendanceScreen({ forceNoGuild = false }: { forceNoGuild?: boolean }) {
  const go = useGo();
  const { data, busy, checkIn } = useAttendance();
  const { data: character } = useLoad(() => game.myCharacter(), []);
  const onCheckIn = async () => {
    const done = await checkIn();
    if (done) go('AttendanceDone');
  };
  return (
    <Screen>
      <AttendanceBody
        noGuild={forceNoGuild || (!!data && !data.me.guildId)}
        guildId={data?.me.guildId}
        summary={data?.summary}
        goal={data?.goal}
        avatar={character ? avatarImg(character.avatarId) : undefined}
        onCheckIn={() => void onCheckIn()}
        busy={busy}
      />
    </Screen>
  );
}
