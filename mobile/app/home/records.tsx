// 운동 기록 (시안 design 2/screens/WorkoutRecord.html · 02 홈 · 운동 기록). API-029 (from·to KST 기간 조회)
// 주 단위로 운동 기록을 모아 요일별 막대·하루 평균·오늘 기록을 보여 준다. 달 이동은 4주씩 옮긴다.
// 2026-12-07: 스쿼트만 → 15종. 분야 탭(전체·하체·상체·코어·유산소)으로 거른다 (분야는 src/workout/catalog.ts).
// 막대·평균은 운동이 달라도 횟수를 그냥 더한다 (운동마다 1회의 무게가 달라 단순 합은 참고값) [제안].
// 막대: 확정 = 지급 완료(REWARDED), 확정 대기 = 승인·지급 전 처리 중(SUBMITTED·PREPARED·PENDING_REVIEW·APPROVED) [제안]
// 취소·반려·종료 건은 막대와 평균에서 뺀다.
// 2026-12-07 이시은 요청: 하단 바 '길드' 탭 자리를 '운동 기록'으로 → 이 화면은 탭 화면(뒤로 버튼 없음, 아래 하단 바).
import { useMemo, useState } from 'react';
import { RefreshControl, ScrollView, View, useWindowDimensions } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import type { Submission } from '../../src/api/game';
import { exerciseName, skillName, statusCopy } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { home } from '../../src/home/api';
import { TAB_SPACE, TabBar } from '../../src/ui/TabBar';
import { findExercise, type ExerciseCategory } from '../../src/workout/catalog';
import { NEXT, RecordRow, TONE_COLOR, abs, kstDateKey, kstTime, kstWeek, weekOfMonth, ymd } from '../../src/home/design';
import { ErrorState, FRAME, ICON, Icon, Loading, Tap, Txt, colors, useGo } from '../../src/ui/kit';

const TABS: { label: string; category: ExerciseCategory | null }[] = [
  { label: '전체', category: null }, { label: '하체', category: 'LOWER' }, { label: '상체', category: 'UPPER' },
  { label: '코어', category: 'CORE' }, { label: '유산소', category: 'CARDIO' },
];
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const DAY_NAMES = ['월요일', '화요일', '수요일', '목요일', '금요일', '토요일', '일요일'];
const PENDING = ['SUBMITTED', 'PREPARED', 'PENDING_REVIEW', 'APPROVED'];
const CHART_H = 180; // 막대 최대 높이 (시안 점선 0·90·180)
const CHART_W = 350 - 36; // 축 숫자 자리 36을 뺀 막대 영역
const BUBBLE_W = 84;

/** 점선 가로줄 (시안 border-top: 1px dashed #3A3A3C) */
function Dashed({ top }: { top: number }) {
  return (
    <Svg width={CHART_W} height={1} style={abs({ left: 0, top })}>
      <Line x1={0} y1={0.5} x2={CHART_W} y2={0.5} stroke="#3A3A3C" strokeWidth={1} strokeDasharray="3,3" />
    </Svg>
  );
}

export default function WorkoutRecord() {
  const go = useGo();
  const { height } = useWindowDimensions();
  const [offset, setOffset] = useState(0);
  const week = useMemo(() => kstWeek(offset), [offset]);
  const today = kstDateKey(new Date());

  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const list = await home.submissionsBetween(week[0], week[6]);
    return { ...list, week };
  }, [week]);
  const [picked, setPicked] = useState<number | null>(null);
  const [tab, setTab] = useState(0);

  const move = (weeks: number) => { setPicked(null); setOffset((o) => Math.min(0, o + weeks)); };
  const [y, m] = ymd(week[0]);
  const [, , d1] = ymd(week[0]);
  const [, m2, d2] = ymd(week[6]);
  const range = m2 === m ? `${m}월 ${d1}–${d2}일` : `${m}월 ${d1}일–${m2}월 ${d2}일`;

  // ── 집계 ──
  const category = TABS[tab].category;
  const label = category ? `${TABS[tab].label} 운동` : '운동';
  const records = data?.items.filter((x) => category == null || findExercise(x.exerciseCode)?.category === category) ?? [];
  const byDay = (data?.week ?? week).map((day) => {
    const ofDay = records.filter((x) => kstDateKey(new Date(x.startedAt)) === day);
    const sum = (list: Submission[]) => list.reduce((n, x) => n + x.countedReps, 0);
    return { day, confirmed: sum(ofDay.filter((x) => x.status === 'REWARDED')), pending: sum(ofDay.filter((x) => PENDING.includes(x.status))) };
  });
  const totals = byDay.map((d) => d.confirmed + d.pending);
  const activeDays = totals.filter((n) => n > 0).length;
  const average = activeDays > 0 ? Math.round(totals.reduce((a, b) => a + b, 0) / activeDays) : 0;
  const max = Math.max(...totals, 0);
  const scale = max > 0 ? Math.ceil(max / 2 / 5) * 5 * 2 : 0; // 눈금 2칸이 5의 배수가 되게
  const todayIndex = week.indexOf(today);
  const sel = picked ?? (todayIndex >= 0 ? todayIndex : 6);
  const todays = records.filter((x) => kstDateKey(new Date(x.startedAt)) === today);
  // '이번 주 운동 부위 보기'는 이번 주 가장 최근 지급 완료 건의 부위 화면으로 간다
  const bodyTarget = records.find((x) => x.status === 'REWARDED');

  const colW = CHART_W / 7;
  const lineX = colW * sel + colW / 2; // 차트 안 x
  const bubbleLeft = Math.min(Math.max(20 + lineX - BUBBLE_W / 2, 20), 20 + CHART_W + 20 - BUBBLE_W);
  const h = (n: number) => (scale > 0 ? (n / scale) * CHART_H : 0);
  const [, sm, sd] = ymd(week[sel]);

  const listTop = 610;
  const rows = Math.max(todays.length, 1);
  const contentH = Math.max(height, FRAME.height, listTop + rows * 64 + 52 + 48 + TAB_SPACE);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} contentContainerStyle={{ height: contentH }} bounces={false}
      refreshControl={<RefreshControl refreshing={!!data && loading} onRefresh={reload} tintColor={colors.accent} />}>

      {/* 운동 분야 탭: 받은 이번 주 기록을 앱에서 분야별로 거른다 */}
      <View accessibilityRole="tablist" style={abs({ left: 16, right: 16, top: 50, flexDirection: 'row', justifyContent: 'space-around' })}>
        {TABS.map((t, i) => (
          <Tap key={t.label} label={t.label} onPress={() => { setTab(i); setPicked(null); }}
            style={{ height: 44, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <View accessibilityRole="tab" accessibilityState={{ selected: i === tab }} style={{ alignItems: 'center', gap: 6 }}>
              <Txt w={i === tab ? 700 : 500} size={14} color={i === tab ? colors.text : colors.textTertiary}>{t.label}</Txt>
              <View style={{ width: 28, height: 3, borderRadius: 999, backgroundColor: i === tab ? colors.accent : 'transparent' }} />
            </View>
          </Tap>
        ))}
      </View>
      <View style={abs({ left: 0, right: 0, top: 100, height: 1, backgroundColor: colors.border })} />

      {/* 달 이동 (4주씩) */}
      <View style={abs({ left: 8, right: 8, top: 108, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' })}>
        <Tap label="이전 달" onPress={() => move(-4)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Icon d={ICON.back} size={20} /></Tap>
        <Txt w={700} size={17}>{y}년 {m}월</Txt>
        <Tap label="다음 달" disabled={offset >= 0} onPress={() => move(4)} style={[{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }, offset >= 0 && { opacity: 0.3 }]}><Icon d={NEXT} size={20} /></Tap>
      </View>

      {/* 주 이동 */}
      <View style={abs({ left: 20, right: 20, top: 156, height: 40, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' })}>
        <Tap label="이전 주" onPress={() => move(-1)} style={{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }}><Icon d={ICON.back} size={20} /></Tap>
        <Txt w={600} size={14}>{weekOfMonth(week[0])}주차 · {range}</Txt>
        <Tap label="다음 주" disabled={offset >= 0} onPress={() => move(1)} style={[{ width: 44, height: 40, alignItems: 'center', justifyContent: 'center' }, offset >= 0 && { opacity: 0.3 }]}><Icon d={NEXT} size={20} /></Tap>
      </View>

      {!data && loading && <View style={abs({ left: 0, right: 0, top: 212, height: 400 })}><Loading /></View>}
      {!data && !loading && (
        <View style={abs({ left: 0, right: 0, top: 212, height: 400 })}>
          <ErrorState message={error ?? '운동 기록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />
        </View>
      )}

      {data && (
        <>
          {/* 하루 평균 */}
          <View style={abs({ left: 20, right: 20, top: 212, gap: 2 })}>
            <Txt w={600} size={13} color={colors.textTertiary}>하루 평균</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Txt w={700} size={34} ls={-0.5}>{average}</Txt>
              <Txt w={600} size={17} color={colors.textTertiary}>회</Txt>
            </View>
            {!data.complete && <Txt size={13} color={colors.warning}>기록이 많아 이번 주 일부만 집계했어요.</Txt>}
            {error && <Txt size={13} color={TONE_COLOR.danger}>최신 기록을 불러오지 못했어요. 아래로 당겨 다시 불러오세요.</Txt>}
          </View>

          {/* 요일별 막대 그래프 */}
          <View accessibilityLabel={`요일별 ${label} 횟수. ${byDay.map((_, i) => `${DAY_NAMES[i]} ${totals[i]}회`).join(', ')}`}
            style={abs({ left: 20, right: 20, top: 316, height: 210 })}>
            <Dashed top={0} />
            <Txt size={13} color={colors.textTertiary} style={abs({ right: 0, top: -9 })}>{scale}</Txt>
            <Dashed top={90} />
            <Txt size={13} color={colors.textTertiary} style={abs({ right: 0, top: 81 })}>{scale / 2}</Txt>
            <Dashed top={180} />
            <Txt size={13} color={colors.textTertiary} style={abs({ right: 0, top: 171 })}>0</Txt>
            <View style={abs({ left: 0, right: 36, top: 0, flexDirection: 'row' })}>
              {byDay.map((d, i) => {
                const on = sel === i;
                const empty = totals[i] === 0;
                return (
                  <Tap key={d.day} label={`${DAY_NAMES[i]} ${label} ${totals[i]}회${d.pending > 0 ? `, 그중 확정 대기 ${d.pending}회` : ''}`}
                    onPress={() => setPicked(i)} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 22, height: CHART_H, justifyContent: 'flex-end' }}>
                      {empty ? (
                        <View style={{ height: 3, borderRadius: 2, backgroundColor: '#3A3A3C' }} />
                      ) : (
                        <>
                          {d.pending > 0 && <View style={[{ height: h(d.pending), borderWidth: 1.5, borderColor: colors.accent, borderTopLeftRadius: 4, borderTopRightRadius: 4 }]} />}
                          {d.confirmed > 0 && <View style={[{ height: h(d.confirmed), backgroundColor: colors.accent }, d.pending === 0 && { borderTopLeftRadius: 4, borderTopRightRadius: 4 }]} />}
                        </>
                      )}
                    </View>
                    <Txt w={on ? 600 : 400} size={13} color={on ? colors.text : colors.textTertiary}>{DAYS[i]}</Txt>
                  </Tap>
                );
              })}
            </View>
            <View pointerEvents="none" style={abs({ left: lineX, top: -40, width: 1, height: 109, backgroundColor: colors.textDisabled })} />
          </View>

          {/* 선택한 날 합계 말풍선 */}
          <View accessibilityLiveRegion="polite" style={abs({ left: bubbleLeft, top: 258, width: BUBBLE_W, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.surface2, gap: 1 })}>
            <Txt w={600} size={13} color={colors.textTertiary}>합계</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
              <Txt w={700} size={20}>{totals[sel]}</Txt>
              <Txt size={13} color={colors.textTertiary}>회</Txt>
            </View>
            <Txt size={13} color={colors.textTertiary}>{sm}월 {sd}일</Txt>
          </View>

          {/* 범례 */}
          <View style={abs({ left: 20, top: 546, flexDirection: 'row', gap: 16 })}>
            {([['확정', true], ['확정 대기', false]] as const).map(([t, filled]) => (
              <View key={t} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {/* 확정 = 라임 채움, 확정 대기 = 라임 테두리 */}
                <View style={{ width: 9, height: 9, borderRadius: 999, backgroundColor: filled ? colors.accent : 'transparent', borderWidth: 1.5, borderColor: colors.accent }} />
                <Txt size={13} color={colors.textTertiary}>{t}</Txt>
              </View>
            ))}
          </View>

          <Txt w={600} size={13} color={colors.textTertiary} accessibilityRole="header" style={abs({ left: 36, top: 586 })}>오늘</Txt>

          {/* 오늘 기록 */}
          <View style={abs({ left: 20, right: 20, top: listTop, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' })}>
            {todays.length === 0 ? (
              <View style={{ height: 60, paddingHorizontal: 16, justifyContent: 'center' }}>
                <Txt size={14} color={colors.textSecondary}>오늘은 아직 {category ? `${TABS[tab].label} ` : ''}운동 기록이 없어요.</Txt>
              </View>
            ) : todays.map((x, i) => {
              const copy = x.status === 'REWARDED' && x.approvalPath === 'AI_AUTO' ? { chip: '자동 승인', tone: 'lime' as const } : statusCopy(x.status);
              const skill = x.reservedReps > 0 ? ` · ${skillName(x.exerciseCode)} ×${x.reservedReps}` : '';
              return (
                <RecordRow key={x.id} divider={i > 0}
                  title={`${exerciseName(x.exerciseCode)} ${x.countedReps}회`} sub={`${kstTime(x.startedAt)}${skill}`}
                  chip={copy.chip} chipColor={TONE_COLOR[copy.tone]}
                  label={`${exerciseName(x.exerciseCode)} ${x.countedReps}회, ${copy.chip}`}
                  onPress={() => go('Preview', { id: x.id })} />
              );
            })}
            {bodyTarget && (
              <>
                <View style={{ height: 1, marginLeft: 16, backgroundColor: colors.border }} />
                <Tap to="BodyMap" params={{ id: bodyTarget.id }} style={{ height: 52, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Txt size={15}>이번 주 운동 부위 보기</Txt>
                  <Icon d={NEXT} size={16} color={colors.textDisabled} />
                </Tap>
              </>
            )}
          </View>
        </>
      )}
    </ScrollView>
    <TabBar active="records" />
    </View>
  );
}
