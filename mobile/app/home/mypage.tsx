// 마이페이지 (시안 없음, 2026-12-07 이시은 요청: 참고 이미지 '프로필' 화면 배치를 다크·라임 테마로).
// 왼쪽 메뉴의 '마이페이지'와 하단 바의 '내 정보' 탭이 여기로 온다. 설정은 왼쪽 위 톱니바퀴로 들어간다.
// 데이터: 내 계정(API-005) + 기기 출석 기록(src/attendance) · 내 캐릭터(API-007) · 길드(API-010).
// 참고 이미지의 코인·승률·친구 접속 수·상점은 우리 서비스에 없어 레벨·출석·길드로 바꿨다.
import { ScrollView, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { game } from '../../src/auth/session';
import { useAttendance } from '../../src/attendance/useAttendance';
import { useLoad } from '../../src/game/useLoad';
import { home } from '../../src/home/api';
import { FLAME, USERS, abs, kstWeek, ymd } from '../../src/home/design';
import { ProfileAvatar } from '../../src/home/ProfileAvatar';
import { ErrorState, Icon, Img, Loading, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';

// Material Symbols 'settings' (Apache 2.0)
const GEAR = 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z';
const BELL = 'M12 2a7 7 0 0 0-7 7v3.528a1 1 0 0 1-.105.447l-1.717 3.433A1.1 1.1 0 0 0 4.162 18h15.676a1.1 1.1 0 0 0 .984-1.592l-1.716-3.433a1 1 0 0 1-.106-.447V9a7 7 0 0 0-7-7m0 19a3.001 3.001 0 0 1-2.83-2h5.66A3.001 3.001 0 0 1 12 21'; // app/home/notify.tsx와 같음
const STAR = 'M10.92 2.868a1.25 1.25 0 0 1 2.16 0l2.795 4.798 5.428 1.176a1.25 1.25 0 0 1 .667 2.054l-3.7 4.141.56 5.525a1.25 1.25 0 0 1-1.748 1.27L12 19.592l-5.082 2.24a1.25 1.25 0 0 1-1.748-1.27l.56-5.525-3.7-4.14a1.25 1.25 0 0 1 .667-2.055l5.428-1.176z'; // MingCute star_fill
const CALENDAR = 'M16 3a1 1 0 0 1 1 1v1h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2V4a1 1 0 0 1 2 0v1h6V4a1 1 0 0 1 1-1M5 10v9h14v-9zm2 2h2v2H7zm4 0h2v2h-2zm4 0h2v2h-2z';
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];

function IconButton({ label, d, to, dot }: { label: string; d: string; to: 'Settings' | 'NotifyRequest'; dot?: boolean }) {
  return (
    <Tap label={label} to={to} style={{ width: 40, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center' }}>
      <Icon d={d} size={24} color={colors.text} />
      {dot ? <View style={abs({ right: 8, top: 8, width: 7, height: 7, borderRadius: 999, backgroundColor: colors.accent })} /> : null}
    </Tap>
  );
}

function Stat({ icon, value, label }: { icon: string; value: string; label: string }) {
  return (
    <View accessible accessibilityLabel={`${label} ${value}`} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Icon d={icon} size={20} color={colors.accent} />
        <Txt w={700} size={18}>{value}</Txt>
      </View>
      <Txt size={13} color={colors.textTertiary}>{label}</Txt>
    </View>
  );
}

export default function MyPage() {
  const { data: att, error, reload } = useAttendance();
  const me = att?.me;
  const { data: extra } = useLoad(async () => {
    if (!me) return null;
    const [character, guild] = await Promise.all([
      game.myCharacter().catch(() => null),
      me.guildId ? home.guild(me.guildId).catch(() => null) : Promise.resolve(null),
    ]);
    return { character, guild };
  }, [me?.id, me?.guildId], { key: `mypage:${me?.guildId ?? 'none'}` });

  if (!att || !me) {
    return (
      <Screen>
        {error ? <ErrorState message={error} onRetry={reload} /> : <Loading label="마이페이지를 불러오는 중" />}
        <TabBar active="me" />
      </Screen>
    );
  }

  const s = att.summary;
  const week = kstWeek(0);
  const character = extra?.character ?? null;
  const guild = extra?.guild ?? null;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 52, paddingHorizontal: 20, paddingBottom: TAB_SPACE + 16, gap: 20 }} showsVerticalScrollIndicator={false}>
        {/* 위쪽: 설정·알림 / 레벨 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', marginLeft: -8 }}>
            <IconButton label="설정" d={GEAR} to="Settings" />
            <IconButton label="알림" d={BELL} to="NotifyRequest" />
          </View>
          <View style={{ height: 34, paddingLeft: 12, paddingRight: 4, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt w={700} size={14}>Lv. {character?.level ?? '—'}</Txt>
            <View style={{ width: 26, height: 26, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={STAR} size={14} color={colors.onAccent} />
            </View>
          </View>
        </View>

        {/* 프로필: 라임 점선 테두리 사진 + 닉네임 + 길드 */}
        <View style={{ alignItems: 'center', gap: 10 }}>
          <View style={{ padding: 5, borderRadius: 999, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.accent }}>
            <ProfileAvatar userId={me.id} avatarId={character?.avatarId} size={84} editable />
          </View>
          <View style={{ alignItems: 'center', gap: 2 }}>
            <Txt face="display" size={24} accessibilityRole="header">{me.nickname}</Txt>
            <Txt size={14} color={colors.textTertiary}>{guild ? guild.name : me.guildId ? '길드 불러오는 중' : '소속 길드 없음'}</Txt>
          </View>
        </View>

        {/* 숫자 3칸 */}
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Stat icon={FLAME} value={`${s.streak}일`} label="연속 출석" />
          <View style={{ width: 1, height: 34, backgroundColor: colors.border }} />
          <Stat icon={STAR} value={character ? String(character.level) : '—'} label="레벨" />
          <View style={{ width: 1, height: 34, backgroundColor: colors.border }} />
          <Stat icon={CALENDAR} value={`${s.monthCount}일`} label="이번 달 출석" />
        </View>

        {/* 이번 주 월~일 (오늘 라임 테두리, 출석한 날 라임 점) */}
        <Tap label={`이번 주 출석 ${s.weekCount}일, 출석 현황 보기`} to={me.guildId ? 'Attendance' : 'AttendanceNoGuild'} style={{ flexDirection: 'row', gap: 6 }}>
          {week.map((key, i) => {
            const state = s.week[i];
            const isToday = key === s.today;
            return (
              <View key={key} style={{
                flex: 1, height: 84, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 6,
                backgroundColor: colors.surface, borderWidth: isToday ? 1.5 : 0, borderColor: colors.accent,
              }}>
                <View style={{ width: 6, height: 6, borderRadius: 999, backgroundColor: state === 'done' ? colors.accent : state === 'future' ? 'transparent' : colors.surface2 }} />
                <Txt size={13} color={isToday ? colors.text : colors.textTertiary}>{DAYS[i]}</Txt>
                <Txt w={700} size={16} color={state === 'future' ? colors.textTertiary : colors.text}>{ymd(key)[2]}</Txt>
              </View>
            );
          })}
        </Tap>

        {/* 카드 2개: 내 길드 / 계속 이어가요.
            2026-12-07 이시은 요청: 하단 바 '길드' 탭이 '운동 기록'으로 바뀌어, 길드는 여기 '내 길드'로 들어간다 (없으면 길드 홈 → 길드 찾아보기) */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Tap label={guild ? `내 길드 ${guild.name}, 길드원 ${guild.memberCount}명` : '길드 찾기'}
            to={me.guildId ? 'GuildDetail' : 'GuildHome'} params={me.guildId ? { id: me.guildId } : undefined}
            style={{ width: 128, height: 120, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <View style={{ width: 48, height: 48, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={USERS} size={24} color={colors.accent} />
            </View>
            <Txt w={700} size={16}>{me.guildId ? '내 길드' : '길드 찾기'}</Txt>
            <Txt w={600} size={13} color={colors.accent}>{guild ? `${guild.memberCount}명` : me.guildId ? '—' : '함께 운동해요'}</Txt>
          </Tap>
          <Tap label={`계속 이어가요, ${s.streak}일째 연속 출석. 출석 현황 보기`} to={me.guildId ? 'Attendance' : 'AttendanceNoGuild'}
            style={{ flex: 1, height: 120, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, padding: 16, overflow: 'hidden', justifyContent: 'space-between' }}>
            <View style={{ gap: 4, paddingRight: 56 }}>
              <Txt w={700} size={17}>계속 이어가요!</Txt>
              <Txt size={13} color={colors.textSecondary}>{s.streak > 0 ? `${s.streak}일째 연속 출석 중` : '오늘부터 연속 출석 시작'}</Txt>
            </View>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {s.week.map((st, i) => (
                <View key={DAYS[i]} style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: st === 'done' ? colors.accent : colors.surface2 }} />
              ))}
            </View>
            <View style={abs({ right: -6, top: 18 })} aria-hidden>
              <Icon d={FLAME} size={72} color={colors.accent} />
            </View>
          </Tap>
        </View>

        {/* 라임 배너: 오늘 운동하러 가기 */}
        <Tap label="오늘 운동하러 가기" to="WorkoutSelectCard" pressScale={0.97}
          style={{ height: 112, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ width: 120, height: '100%', backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'flex-end', overflow: 'hidden' }}>
            <Img src="boss_reaper" style={{ width: 104, height: 112, marginBottom: -10 }} />
          </View>
          <View style={{ flex: 1, paddingHorizontal: 16, gap: 4 }}>
            <Txt w={700} size={17}>오늘 운동하러 가기</Txt>
            <Txt size={13} lh={1.45} color={colors.textSecondary}>운동한 횟수만큼{'\n'}캐릭터가 보스를 공격해요</Txt>
          </View>
          <Svg width={20} height={20} viewBox="0 0 24 24" style={{ marginRight: 16 }} aria-hidden>
            <Path d="M15.707 11.293a1 1 0 0 1 0 1.414l-5.657 5.657a1 1 0 1 1-1.414-1.414l4.95-4.95-4.95-4.95a1 1 0 0 1 1.414-1.414l5.657 5.657Z" fill={colors.textTertiary} />
          </Svg>
        </Tap>
      </ScrollView>
      <TabBar active="me" guildId={me.guildId} />
    </Screen>
  );
}
