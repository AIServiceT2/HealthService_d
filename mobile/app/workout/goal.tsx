// 목표 설정 (시안 'GoalSetupCard'). F-02·F-10 / US-01
// 일일 상한(API-019), 공략 대상(API-045·046). 공략 대상 선택은 시안에 없지만 세션 시작(API-020)에 쓰므로 횟수·세트 아래에 둔다.
// '운동 시작' → 카메라 동의 팝업(CameraConsent) → 촬영 안내(CameraGuide) → 카메라. 이 화면이 두 팝업 뒤에 깔린다.
import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { api, game } from '../../src/auth/session';
import { DEMO_DUNGEON_ID, exerciseName } from '../../src/game/rules';
import { useLoad } from '../../src/game/useLoad';
import { BackButton, ErrorState, ICON, Icon, Img, Loading, PrimaryButton, Screen, Tap, Txt, colors } from '../../src/ui/kit';
import type { WorkoutParams } from '../../src/workout/params';

type TargetChoice = 'DUNGEON' | 'BOSS' | 'NONE';

export default function GoalSetupCard() {
  const params = useLocalSearchParams<{ exerciseCode?: string }>();
  const code = params.exerciseCode ?? 'SQUAT';
  const [reps, setReps] = useState(30);
  const [sets, setSets] = useState(1);
  const [target, setTarget] = useState<TargetChoice>('DUNGEON');

  const { data, error, loading, reload } = useLoad(async () => {
    const [caps, me] = await Promise.all([game.dailyCaps(), api.me()]);
    // 공략 대상 조회가 실패해도 운동은 시작할 수 있게 따로 처리
    const [dungeon, boss] = await Promise.all([
      game.dungeon(DEMO_DUNGEON_ID).catch(() => null),
      me.guildId ? game.guildBoss(me.guildId).catch(() => null) : Promise.resolve(null),
    ]);
    return { caps: caps.items, dungeon, boss };
  }, []);

  if (!data) {
    return (
      <Screen>
        <BackButton fallback="Tutorial" />
        <View style={{ position: 'absolute', left: 0, right: 0, top: 100, bottom: 0 }}>
          {loading ? <Loading label="목표 설정을 준비하는 중" /> : <ErrorState message={error ?? '설정을 불러오지 못했어요'} onRetry={reload} />}
        </View>
      </Screen>
    );
  }

  const cap = data.caps.find((c) => c.exerciseCode === code);
  const effective: TargetChoice = target === 'DUNGEON' && !data.dungeon ? 'NONE' : target === 'BOSS' && !data.boss ? 'NONE' : target;
  const targetId = effective === 'DUNGEON' ? data.dungeon?.id : effective === 'BOSS' ? data.boss?.bossId : undefined;
  const targetName = effective === 'DUNGEON' ? data.dungeon?.enemy.name : effective === 'BOSS' ? '길드 주간 보스' : undefined;
  const next: WorkoutParams = {
    exerciseCode: code, reps: String(reps), sets: String(sets),
    targetType: targetId ? effective : '', targetId: targetId ?? '', targetName: targetId ? targetName ?? '' : '',
  };

  return (
    <Screen>
      <BackButton fallback="Tutorial" />
      <View style={{ position: 'absolute', left: 20, top: 100, gap: 8 }}>
        <Txt face="display" size={24} accessibilityRole="header" style={{ lineHeight: 32 }}>목표 설정</Txt>
        <Txt size={14} color={colors.textSecondary}>오늘 할 횟수와 세트를 정합니다</Txt>
      </View>

      {/* 선택된 운동 카드 */}
      <View style={{ position: 'absolute', left: 0, right: 0, top: 186, alignItems: 'center' }}>
        <View style={{ width: 230, height: 330, borderRadius: 22, borderWidth: 2, borderColor: colors.accent, overflow: 'hidden', backgroundColor: colors.surface }}>
          <Img src="g_lower" fit="cover" style={{ width: '100%', height: 200, backgroundColor: '#000000' }} />
          <View style={{ position: 'absolute', right: 12, top: 12, width: 30, height: 30, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ICON.check} size={16} color="#000000" />
          </View>
          <View style={{ flexGrow: 1, paddingVertical: 12, paddingHorizontal: 14, alignItems: 'center', gap: 6 }}>
            <Txt face="display" size={17} align="center">{exerciseName(code)}</Txt>
            {/* 난이도 점 5개 (값은 팀 확정 전) TODO: 값 미정 */}
            <View accessibilityLabel="난이도 [팀 확정 전]" style={{ flexDirection: 'row', gap: 5 }}>
              {[true, true, false, false, false].map((on, i) => (
                <View key={i} style={{ width: 7, height: 7, borderRadius: 999, backgroundColor: on ? colors.accent : '#3A3A3C' }} />
              ))}
            </View>
            <Txt size={13} color={colors.textSecondary} align="center">{reps}회 / {sets}세트</Txt>
            <Txt size={13} color={colors.textSecondary} align="center">하체 · 허벅지 앞</Txt>
          </View>
        </View>
      </View>

      {/* 횟수·세트 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 536, gap: 10 }}>
        <StepperRow label="횟수" unit="회" value={reps} onChange={setReps} max={200} />
        <StepperRow label="세트" unit="세트" value={sets} onChange={setSets} max={10} />
      </View>

      {/* 오늘 상한 · 공략 대상 (시안 밖 추가 블록) */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 690, gap: 6 }}>
        {cap && (
          <Txt size={13} color={cap.remaining === 0 ? colors.warning : colors.textSecondary}>
            오늘 {exerciseName(cap.exerciseCode)} 상한 {cap.reserved} / {cap.cap}회{cap.remaining === 0 ? ' · 오늘은 보상이 더 쌓이지 않아요' : ''}
          </Txt>
        )}
        <View accessibilityLabel="공략 대상" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          <Pill label={data.dungeon ? `던전 · ${data.dungeon.enemy.name}` : '던전 · 불러오지 못함'} on={effective === 'DUNGEON'} disabled={!data.dungeon} onPress={() => setTarget('DUNGEON')} />
          {/* 길드가 없으면 비활성. 안내 문구 자리가 없어 읽어 주는 이름에 넣는다 */}
          <Pill label="길드 주간 보스" a11y={data.boss ? undefined : '길드 주간 보스, 길드에 가입하면 공략할 수 있어요'} on={effective === 'BOSS'} disabled={!data.boss} onPress={() => setTarget('BOSS')} />
          <Pill label="선택 안 함" on={effective === 'NONE'} onPress={() => setTarget('NONE')} />
        </View>
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 48 }}>
        <PrimaryButton label="운동 시작" to="CameraConsent" params={next} style={{ alignSelf: 'center' }} />
      </View>
    </Screen>
  );
}

/** 횟수·세트 한 줄 (라벨 + − 값 +). 시안 button 44×44, 1.5px #636366 테두리 */
function StepperRow({ label, unit, value, onChange, min = 1, max }: {
  label: string; unit: string; value: number; onChange: (v: number) => void; min?: number; max: number;
}) {
  const btn = { width: 44, height: 44, borderRadius: 999, borderWidth: 1.5, borderColor: colors.textDisabled, alignItems: 'center', justifyContent: 'center' } as const;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surface }}>
      <Txt size={14} color={colors.textSecondary}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Tap label={`${label} 줄이기`} disabled={value <= min} onPress={() => onChange(Math.max(min, value - 1))} style={[btn, value <= min && { opacity: 0.4 }]}>
          <Txt size={20}>−</Txt>
        </Tap>
        <Txt face="display" size={22} align="center" accessibilityLabel={`${label} ${value}${unit}`} style={{ minWidth: 54 }}>
          {value}<Txt size={13} color={colors.textSecondary}> {unit}</Txt>
        </Txt>
        <Tap label={`${label} 늘리기`} disabled={value >= max} onPress={() => onChange(Math.min(max, value + 1))} style={[btn, value >= max && { opacity: 0.4 }]}>
          <Txt size={20}>+</Txt>
        </Tap>
      </View>
    </View>
  );
}

/** 선택 알약 (DESIGN.md 1절: 선택 = 라임 배경·검정 글자, 미선택 = surface 배경·흰 글자·테두리) */
function Pill({ label, a11y, on, disabled, onPress }: { label: string; a11y?: string; on: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Tap
      label={a11y ?? label} onPress={onPress} disabled={disabled}
      style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', borderWidth: 1, borderColor: on ? colors.accent : colors.borderStrong, backgroundColor: on ? colors.accent : colors.surface, opacity: disabled ? 0.4 : 1 }}
    >
      <View accessibilityState={{ selected: on }}>
        <Txt w={600} size={13} color={on ? colors.onAccent : colors.text}>{label}</Txt>
      </View>
    </Tap>
  );
}
