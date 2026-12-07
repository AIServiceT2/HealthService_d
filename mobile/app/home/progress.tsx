// 내 운동 (시안 design 2/screens/WorkoutProgress.html · 02 홈 · 내 운동).
// 진행률은 내 일일 상한(API-019)의 운동별 값(cap·reserved·remaining)을 쓴다. 진행률 = 오늘 예약된 인정량 ÷ 일일 상한 [제안].
// 2026-12-07: 스쿼트 1종 → 15종 (src/workout/catalog.ts). 오늘 한 운동이 위로 오고, 목록은 세로로 넘긴다.
// 오른쪽 위 '오늘 남은 보상'은 오늘 남은 상한의 합이 아니라 스쿼트 값 그대로다 (운동이 늘어 합은 의미가 약해서) [제안·팀 확인 필요].
import { ScrollView, View } from 'react-native';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import Svg, { Path } from 'react-native-svg';
import { IMG, Icon, Img, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import { EXERCISE_CATALOG, type ExerciseCategory } from '../../src/workout/catalog';

const BOLT = 'M13.232 1.36c.632-.758 1.863-.24 1.763.742L14.289 9H20a1 1 0 0 1 .768 1.64l-10 12c-.632.758-1.863.24-1.763-.742L9.711 15H4a1 1 0 0 1-.768-1.64zM6.135 13h5.348a.4.4 0 0 1 .398.44l-.553 5.405L17.865 11h-5.348a.4.4 0 0 1-.398-.44l.553-5.404z';

type Row = { code: string; img: keyof typeof IMG; name: string; goal: string; pct: number | null; reserved: number };
const GROUP_IMG: Record<ExerciseCategory, keyof typeof IMG> = { LOWER: 'g_lower', UPPER: 'g_upper', CORE: 'g_core', CARDIO: 'g_cardio' };

export default function WorkoutProgress() {
  // 실패하거나 불러오는 중이면 숫자는 '—'
  const { data: caps } = useLoad(() => game.dailyCaps(), []);
  const squat = caps?.items.find((c) => c.exerciseCode === 'SQUAT');
  const remaining = squat ? String(squat.remaining) : '—';
  // 운동 15종. 서버 상한(API-019)에 없는 운동은 '준비 중'. 오늘 많이 한 운동이 위로 (같으면 목록 순서)
  const rows: Row[] = EXERCISE_CATALOG.map((e) => {
    const cap = caps?.items.find((c) => c.exerciseCode === e.code);
    return {
      code: e.code, img: GROUP_IMG[e.category], name: e.name, reserved: cap?.reserved ?? 0,
      goal: !caps ? '—' : cap ? `하루 최대 ${cap.cap}회 · 오늘 ${cap.reserved}회` : '준비 중인 운동이에요',
      pct: cap && cap.cap > 0 ? Math.min(100, Math.round((cap.reserved / cap.cap) * 100)) : null,
    };
  }).sort((a, b) => b.reserved - a.reserved);
  return (
    <Screen>
      <Txt face="display" size={31} lh={1} ls={0.5} style={{ position: 'absolute', left: 18, top: 66 }}>내 운동</Txt>

      {/* 오늘 남은 보상 */}
      <View accessibilityLabel={`오늘 남은 보상 ${squat ? `${remaining}회` : '알 수 없음'}`} style={{ position: 'absolute', right: 20, top: 62, height: 40, paddingLeft: 8, paddingRight: 14, borderRadius: 999, backgroundColor: '#FFFFFF', flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <View style={{ width: 20, height: 20, borderRadius: 999, backgroundColor: colors.accent, borderWidth: 1.5, borderColor: colors.accentDark, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={BOLT} size={11} color="#000000" />
        </View>
        <Txt w={700} size={14} color="#000000">{remaining}</Txt>
      </View>

      <Txt w={700} size={16} style={{ position: 'absolute', left: 18, top: 126 }}>진행 중인 운동</Txt>

      <ScrollView style={{ position: 'absolute', left: 18, right: 18, top: 160, height: 354 }} contentContainerStyle={{ gap: 5 }}
        showsVerticalScrollIndicator={false} nestedScrollEnabled accessibilityLabel={`운동 ${rows.length}개`}>
        {rows.map((r) => {
          const pctText = r.pct == null ? '—' : `${r.pct}%`;
          // 막대가 짧으면 글자가 막대 밖(왼쪽)에 놓인다
          const inside = r.pct != null && r.pct >= 20;
          return (
            <View key={r.code} style={{ height: 110, padding: 10, borderRadius: 18, backgroundColor: '#FFFFFF', flexDirection: 'row', gap: 12 }}>
              <View style={{ position: 'absolute', right: 26, top: 0, height: 17, paddingHorizontal: 8, borderBottomLeftRadius: 6, borderBottomRightRadius: 6, backgroundColor: colors.surface2 }}>
                {/* TODO(API 없음): 운동 난이도 값이 서버(API-018)에 없다 */}
                <Txt size={13} style={{ lineHeight: 17 }}>난이도 —</Txt>
              </View>
              <Img src={r.img} fit="cover" style={{ width: 98, height: 90, borderRadius: 10, backgroundColor: '#000000' }} />
              <View style={{ flexGrow: 1, flexShrink: 1, minWidth: 0, paddingTop: 14, paddingRight: 10, paddingBottom: 4 }}>
                <Txt face="display" size={17} lh={1.1} color="#000000">{r.name}</Txt>
                <Txt size={13} color={colors.textDisabled} style={{ marginTop: 4 }} numberOfLines={1}>{r.goal}</Txt>
                <View style={{ marginTop: 'auto' }}>
                  <View accessibilityLabel={`오늘 진행률 ${r.pct == null ? '알 수 없음' : pctText}`} style={{ height: 17, borderRadius: 999, backgroundColor: '#EDEDED', overflow: 'hidden', justifyContent: 'center' }}>
                    <View style={{ width: `${r.pct ?? 0}%`, height: '100%', borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                      {inside && <Txt w={700} size={13} lh={1} color={colors.surface}>{pctText}</Txt>}
                    </View>
                    {!inside && (
                      <Txt w={700} size={13} lh={1} color={colors.textDisabled} style={{ position: 'absolute', left: `${(r.pct ?? 0)}%`, marginLeft: 8 }}>{pctText}</Txt>
                    )}
                  </View>
                </View>
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* 주간 보스 공략하기 */}
      <Tap to="WorkoutSelectCard" style={{ position: 'absolute', left: 18, right: 18, top: 524, height: 160, borderRadius: 28, backgroundColor: colors.accent, overflow: 'hidden' }}>
        <Svg width={354} height={160} viewBox="0 0 354 160" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Path d="M254 160 L354 40 L354 160 Z" fill={colors.accentDark} />
        </Svg>
        <Img src="boss_reaper" style={{ position: 'absolute', right: -6, bottom: -10, width: 170, height: 170 }} />
        <Txt face="display" size={20} lh={1.2} color="#000000" style={{ position: 'absolute', left: 22, top: 22 }}>주간 보스{'\n'}공략하기</Txt>
        <View style={{ position: 'absolute', left: 22, bottom: 22, flexDirection: 'row', gap: 14 }}>
          <Txt w={700} size={13} color="#000000">운동 {EXERCISE_CATALOG.length}종</Txt>
          {/* TODO(API 없음): 보스 이름이 길드 보스 응답(API-046)에 없다 */}
          <Txt w={700} size={13} color="#000000">보스 —</Txt>
        </View>
      </Tap>
    </Screen>
  );
}
