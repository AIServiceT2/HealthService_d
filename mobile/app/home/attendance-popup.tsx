// 출석 알림 팝업 (앱 진입 시). 홈 위에 transparentModal로 뜬다. 뒤의 홈은 실제 이전 화면이 비치므로 어둡게만 덮는다.
// 2026-12-02: 여기서 '출석 체크하기'를 누르는 순간 오늘 출석이 완료된다 → 출석 현황 + '출석 완료' 팝업으로 바꿔 확인하게 한다.
// 홈에 들어올 때 하루 한 번 자동으로 뜬다 (app/home/index.tsx). 출석 기록은 기기 저장 (src/attendance/store.ts).
// 2026-12-05: 처음 들어왔을 때(이 기기에서 출석 기록 없음)는 닫기·나중에 없이 '출석 체크하기'만 둔다.
// 2026-12-07 이시은 요청: 참고 이미지('출석부' 팝업)처럼 리본 제목 + 이번 주 요일을 꾸불꾸불한 길로 이은 모양. 색은 우리 검정·라임.
// 보상 아이템은 우리 서비스에 없어 넣지 않았다. 칸에는 캐릭터 얼굴 대신 불꽃 아이콘 (2026-12-07 이시은 요청: 출석한 날 = 채운 라임 불꽃, 나머지 = 선 불꽃).
// 2026-12-07: 첫 진입에도 '나중에'·닫기를 둔다 (로그인하자마자 홈을 가려 첫 데모 흐름을 막았음).
//   출석 체크 뒤에는 출석 현황으로 보내지 않고 홈 위에 '출석 완료' 시트만 띄운다 (확인하면 바로 홈).
// 출석 정보를 받기 전에는 팝업 내용을 그리지 않는다 (글자·버튼이 바뀌며 깜박이지 않게).
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Stack, useRouter } from 'expo-router';
import { useAttendance } from '../../src/attendance/useAttendance';
import type { DayState } from '../../src/attendance/rules';
import { FLAME, FLAME_LINE } from '../../src/home/design';
import { ICON, Icon, PopIn, PopupLayer, Spinner, Tap, Txt, colors, radius, size, useGo } from '../../src/ui/kit';

const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const CHIP = 58; // 요일 동그라미
const CARD_W = 340;
const INNER = CARD_W - 40; // 카드 안쪽 폭 (좌우 여백 20)
const COL = INNER / 4; // 4칸 격자
const ROW_H = 96; // 한 줄 높이 (동그라미 + 글자)
// 길: 1줄 월·화·수(왼→오) → 오른쪽에서 꺾어 → 2줄 목·금·토·일(오→왼)
const SLOTS = [[0, 0], [0, 1], [0, 2], [1, 3], [1, 2], [1, 1], [1, 0]] as const;
const cx = (col: number) => COL * col + COL / 2;
const cy = (row: number) => row * ROW_H + CHIP / 2;

export default function AttendancePopup() {
  const router = useRouter();
  const go = useGo();
  const close = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));
  const { data, busy, checkIn } = useAttendance();
  const done = !!data?.summary.attendedToday;
  // 출석 체크 → 팝업을 '출석 완료' 시트로 바꾼다. 뒤는 홈이라 확인하면 홈으로 돌아간다
  const onCheckIn = async () => {
    if (!(await checkIn())) return;
    go('AttendanceDone', undefined, { replace: true });
  };
  const streak = data ? (done ? data.summary.streak : data.summary.streak + 1) : null;
  const mustCheckIn = false; // 2026-12-07: 처음에도 닫을 수 있게 함 (위 머리 주석)
  const btn = { flex: 1, height: size.button.height, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center' } as const;
  // 길 모양: 줄 → 오른쪽 반원 → 줄
  const track = `M ${cx(0)} ${cy(0)} H ${cx(2)} C ${cx(3) + COL * 0.55} ${cy(0)}, ${cx(3) + COL * 0.55} ${cy(1)}, ${cx(3)} ${cy(1)} H ${cx(0)}`;

  return (
    <View style={{ flex: 1 }}>
      {/* _layout의 기본 contentStyle(검정 바탕)을 지워 이전 화면이 비치게 한다 */}
      <Stack.Screen options={{ contentStyle: { backgroundColor: 'transparent' }, gestureEnabled: !mustCheckIn }} />
      <PopupLayer onDismiss={mustCheckIn || !data ? undefined : close}>
        {!data ? null : (
          <PopIn accessibilityViewIsModal accessibilityLabel="출석부" style={{ width: CARD_W, marginTop: 24, borderRadius: radius.dialog, backgroundColor: colors.popup, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 20, paddingTop: 44, paddingBottom: 20, alignItems: 'center' }}>
            <Ribbon />
            <View style={{ height: 30, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.surface2, justifyContent: 'center' }}>
              <Txt w={600} size={13} color={colors.textSecondary}>이번 주 출석부</Txt>
            </View>
            <Txt face="display" size={24} align="center" style={{ marginTop: 14 }}>{done ? `${streak}일차 출석 완료!` : `오늘 출석하면 ${streak}일차!`}</Txt>
            <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 6 }}>
              {done ? '내일도 출석하고 기록을 이어가요' : '출석 체크하고 연속 기록을 이어가요'}
            </Txt>

            {/* 꾸불꾸불한 길 + 요일 동그라미 */}
            <View accessible accessibilityLabel={`이번 주 7일 중 ${data.summary.weekCount}일 출석`} style={{ width: INNER, height: ROW_H + CHIP + 26, marginTop: 24 }}>
              <Svg width={INNER} height={ROW_H + CHIP} style={{ position: 'absolute', left: 0, top: 0 }}>
                <Path d={track} stroke={colors.surface2} strokeWidth={10} fill="none" strokeLinecap="round" />
              </Svg>
              {SLOTS.map(([row, col], i) => (
                <DayChip key={DAYS[i]} label={DAYS[i]} state={data.summary.week[i]}
                  style={{ position: 'absolute', left: cx(col) - (CHIP + 12) / 2, top: row * ROW_H }} />
              ))}
            </View>

            {/* 버튼: 처음이면 출석만, 아니면 연한 라임 '나중에' + 라임 확인 (팝업 통일 모양) */}
            <View style={{ alignSelf: 'stretch', flexDirection: 'row', gap: 10, marginTop: 12 }}>
              {!mustCheckIn && (
                <Tap label="나중에" onPress={close} pressScale={0.96} style={[btn, { backgroundColor: colors.accentSoft }]}>
                  <Txt w={700} size={16} color={colors.accent}>나중에</Txt>
                </Tap>
              )}
              {done ? (
                <Tap label="출석 현황 보기" to="Attendance" replace pressScale={0.96} style={[btn, { backgroundColor: colors.accent }]}>
                  <Txt w={700} size={16} color={colors.onAccent}>출석 현황 보기</Txt>
                </Tap>
              ) : (
                <Tap label="출석 체크하기" onPress={() => void onCheckIn()} disabled={busy} pressScale={0.96} style={[btn, { backgroundColor: colors.accent }]}>
                  {busy ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={16} color={colors.onAccent}>출석 체크하기</Txt>}
                </Tap>
              )}
            </View>
          </PopIn>
        )}
      </PopupLayer>
    </View>
  );
}

/** 카드 위쪽에 걸친 라임 리본 '출석부' */
function Ribbon() {
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: -26, alignSelf: 'center', width: 230, height: 56, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={230} height={56} viewBox="0 0 230 56" style={{ position: 'absolute', left: 0, top: 0 }}>
        {/* 양 끝 꼬리 (조금 어둡게) */}
        <Path d="M0 18 H34 V50 H0 L12 34 Z" fill="#7FAF2E" />
        <Path d="M230 18 H196 V50 H230 L218 34 Z" fill="#7FAF2E" />
        {/* 가운데 띠 (살짝 휜 모양) */}
        <Path d="M22 6 Q115 -4 208 6 V44 Q115 34 22 44 Z" fill={colors.accent} />
      </Svg>
      {/* 글자를 띠 가운데보다 조금 위로 (2026-12-07 이시은 요청) */}
      <Txt face="display" size={20} color={colors.onAccent} style={{ marginTop: -14 }}>출석부</Txt>
    </View>
  );
}

/** 요일 동그라미: 출석 = 라임 테두리 + 체크 배지, 오늘(아직) = 라임 점선, 지난 날 = 회색, 앞으로 = 회색 점선 */
function DayChip({ label, state, style }: { label: string; state: DayState; style: object }) {
  const done = state === 'done';
  const text = { done: '출석', miss: '출석 안 함', today: '오늘, 아직 출석 안 함', future: '아직 오지 않은 날' }[state];
  return (
    <View accessible accessibilityLabel={`${label}요일 ${text}`} style={[{ width: CHIP + 12, alignItems: 'center', gap: 6 }, style]}>
      <View style={{
        width: CHIP, height: CHIP, borderRadius: 999, alignItems: 'center', justifyContent: 'center',
        backgroundColor: done ? colors.accentSoft : colors.popup,
        borderWidth: 2, borderColor: done || state === 'today' ? colors.accent : colors.textDisabled,
        borderStyle: state === 'today' || state === 'future' ? 'dashed' : 'solid',
      }}>
        <Icon d={done ? FLAME : FLAME_LINE} size={28} color={done || state === 'today' ? colors.accent : colors.textDisabled} />
        {done ? (
          <View style={{ position: 'absolute', right: -4, bottom: -4, width: 24, height: 24, borderRadius: 999, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.popup, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ICON.check} size={13} color={colors.onAccent} />
          </View>
        ) : null}
      </View>
      <Txt w={state === 'today' ? 700 : 600} size={13} color={state === 'today' ? colors.accent : done ? colors.text : colors.textTertiary}>{state === 'today' ? '오늘' : label}</Txt>
    </View>
  );
}
