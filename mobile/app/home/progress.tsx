// 내 운동 (시안 design 2/screens/WorkoutProgress.html · 02 홈 · 내 운동).
// 오늘 남은 보상과 스쿼트 진행률은 내 일일 상한(API-019)의 스쿼트 값(cap·reserved·remaining)을 쓴다.
// 진행률 = 오늘 예약된 인정량 ÷ 일일 상한 [제안]. 푸시업·윗몸운동은 MVP 밖이라 빈 상태로 둔다 (mvp-scope.md 제외 표).
import { View } from 'react-native';
import { game } from '../../src/auth/session';
import { useLoad } from '../../src/game/useLoad';
import Svg, { Path } from 'react-native-svg';
import { IMG, Icon, Img, Screen, Tap, Txt, colors } from '../../src/ui/kit';

const BOLT = 'M13.232 1.36c.632-.758 1.863-.24 1.763.742L14.289 9H20a1 1 0 0 1 .768 1.64l-10 12c-.632.758-1.863.24-1.763-.742L9.711 15H4a1 1 0 0 1-.768-1.64zM6.135 13h5.348a.4.4 0 0 1 .398.44l-.553 5.405L17.865 11h-5.348a.4.4 0 0 1-.398-.44l.553-5.404z';

type Row = { img: keyof typeof IMG; name: string; goal: string; pct: number | null };

export default function WorkoutProgress() {
  // 실패하거나 불러오는 중이면 숫자는 '—'
  const { data: caps } = useLoad(() => game.dailyCaps(), []);
  const squat = caps?.items.find((c) => c.exerciseCode === 'SQUAT');
  const remaining = squat ? String(squat.remaining) : '—';
  const rows: Row[] = [
    {
      img: 'g_lower', name: '스쿼트',
      goal: squat ? `하루 최대 ${squat.cap}회 · 오늘 ${squat.reserved}회` : '—',
      pct: squat && squat.cap > 0 ? Math.min(100, Math.round((squat.reserved / squat.cap) * 100)) : null,
    },
    // TODO(API 없음): 푸시업·윗몸운동은 판정 기준·일일 상한이 없다 (MVP 밖). 운동이 추가되면 API-019 값으로 채운다
    { img: 'g_upper', name: '푸시업', goal: '준비 중인 운동이에요', pct: null },
    { img: 'g_core', name: '윗몸운동', goal: '준비 중인 운동이에요', pct: null },
  ];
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

      <View style={{ position: 'absolute', left: 18, right: 18, top: 160, gap: 5 }}>
        {rows.map((r) => {
          const pctText = r.pct == null ? '—' : `${r.pct}%`;
          // 막대가 짧으면 글자가 막대 밖(왼쪽)에 놓인다
          const inside = r.pct != null && r.pct >= 20;
          return (
            <View key={r.name} style={{ height: 110, padding: 10, borderRadius: 18, backgroundColor: '#FFFFFF', flexDirection: 'row', gap: 12 }}>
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
      </View>

      {/* 주간 보스 공략하기 */}
      <Tap to="WorkoutSelectCard" style={{ position: 'absolute', left: 18, right: 18, top: 524, height: 160, borderRadius: 28, backgroundColor: colors.accent, overflow: 'hidden' }}>
        <Svg width={354} height={160} viewBox="0 0 354 160" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Path d="M254 160 L354 40 L354 160 Z" fill={colors.accentDark} />
        </Svg>
        <Img src="boss_attack" style={{ position: 'absolute', right: -6, bottom: -10, width: 170, height: 170 }} />
        <Txt face="display" size={20} lh={1.2} color="#000000" style={{ position: 'absolute', left: 22, top: 22 }}>주간 보스{'\n'}공략하기</Txt>
        <View style={{ position: 'absolute', left: 22, bottom: 22, flexDirection: 'row', gap: 14 }}>
          <Txt w={700} size={13} color="#000000">하체 · 스쿼트</Txt>
          {/* TODO(API 없음): 보스 이름이 길드 보스 응답(API-046)에 없다 */}
          <Txt w={700} size={13} color="#000000">보스 —</Txt>
        </View>
      </Tap>
    </Screen>
  );
}
