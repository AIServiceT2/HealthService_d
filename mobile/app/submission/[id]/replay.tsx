// 전투 리플레이 (시안 'Replay'). F-06 / US-05
// API-048. 콤보 수 = 결과 카드 타격 수, 최대 30초, 건너뛰기 가능. 모션 감소 설정이면 결과 카드로 바로 이동 (DESIGN.md 6절)
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { game } from '../../../src/auth/session';
import { ErrorState, Img, Loading, Screen, SecondaryButton, Tap, Txt, colors, useGo } from '../../../src/ui/kit';
import { BottomStack, Col } from '../../../src/submission/design';
import { REPLAY_MAX_SECONDS, scheduleHits } from '../../../src/game/rules';
import { useLoad } from '../../../src/game/useLoad';
import { attackImg } from '../../../src/home/design';

// 시안 filter: drop-shadow(0 0 14px rgba(185,253,80,0.28)) — 그림 윤곽을 따라 번지는 라임 빛 (웹·새 아키텍처 RN에서 그려짐)
const BOSS_GLOW = { filter: 'drop-shadow(0 0 14px rgba(185, 253, 80, 0.28))' } as object;

/** 시안 위쪽 줄: 공략 대상 + 건너뛰기 (220 pill, 글자는 시안처럼 왼쪽). */
function TopRow({ onSkip }: { onSkip: () => void }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      {/* TODO(API 없음): 공략 대상(던전 적·주간 보스)과 보스 이름이 리플레이 응답(API-048)·제출 상세(API-028)에 없다. 이름 대신 화면 제목을 둔다 */}
      <Txt size={14} color={colors.textSecondary} accessibilityRole="header">전투 리플레이</Txt>
      <Tap label="건너뛰기" onPress={onSkip} style={{ width: 220, height: 48, paddingHorizontal: 16, borderRadius: 999, backgroundColor: colors.surface2, flexDirection: 'row', alignItems: 'center' }}>
        <Txt w={700} size={15}>건너뛰기</Txt>
      </Tap>
    </View>
  );
}

export default function ReplayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const go = useGo();
  const toResult = () => go('ResultCard', { id }, { replace: true });
  // 내 캐릭터 그림(바지·치마)을 고르려고 캐릭터도 함께 부른다. 실패해도 리플레이는 보여 준다
  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [replay, character] = await Promise.all([game.replay(id), game.myCharacter().catch(() => null)]);
    return { ...replay, avatarId: character?.avatarId ?? null };
  }, [id]);
  const [combo, setCombo] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const done = useRef(false);
  const shake = useRef(new Animated.Value(0)).current;

  const times = useMemo(() => (data ? scheduleHits(data.events) : []), [data]);
  const total = times.length > 0 ? times[times.length - 1] + 600 : 0;

  useEffect(() => {
    if (!data) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    (async () => {
      const reduce = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
      if (cancelled) return;
      if (reduce || data.hitCount === 0) { toResult(); return; }
      times.forEach((ms, i) => timers.push(setTimeout(() => setCombo(i + 1), ms)));
      const started = Date.now();
      const tick = setInterval(() => setElapsed(Date.now() - started), 200);
      timers.push(tick as unknown as ReturnType<typeof setTimeout>);
      timers.push(setTimeout(() => { if (!done.current) { done.current = true; toResult(); } }, total + 900));
    })();
    return () => { cancelled = true; timers.forEach((t) => { clearTimeout(t); clearInterval(t as unknown as ReturnType<typeof setInterval>); }); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // 타격마다 보스가 짧게 흔들린다
  useEffect(() => {
    if (combo === 0) return;
    shake.setValue(1);
    Animated.timing(shake, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [combo, shake]);

  const skip = () => { done.current = true; toResult(); };

  if (!data) return <Screen>
    <Col pt={52} gap={20}>
      <TopRow onSkip={skip} />
      {loading
        ? <Loading label="리플레이를 준비하는 중" />
        : <ErrorState message={error ?? '리플레이를 불러오지 못했어요'} kind={errorKind} onRetry={reload} />}
      {/* 리플레이 준비 중에도 결과 보기 제공 (DESIGN.md 5절) */}
      <BottomStack><SecondaryButton label="결과 카드 보기" onPress={toResult} /></BottomStack>
    </Col>
  </Screen>;

  const hits = times.length;
  const ratio = total > 0 ? Math.min(1, elapsed / total) : 0;
  const hp = hits > 0 ? 1 - combo / hits : 1; // 리플레이 안에서 줄어드는 연출용 비율 (실제 보스 체력 아님)
  const shakeX = shake.interpolate({ inputRange: [0, 1], outputRange: [0, 8] });

  return (
    <Screen>
      <Col pt={52} gap={20}>
        <TopRow onSkip={skip} />

        {/* 적 체력 — 막대는 리플레이 연출용 비율, 실제 남은 체력은 알 수 없어 '—' */}
        <View style={{ gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={13} color={colors.textSecondary}>적 체력</Txt>
            {/* TODO(API 없음): 이 제출건의 공략 대상과 그 대상의 남은 체력(hp/hpMax)을 알 수 있는 응답이 없다 */}
            <Txt size={13} color={colors.textSecondary} accessibilityLabel="남은 체력 알 수 없음">—</Txt>
          </View>
          <View style={{ height: 10, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(hp * 100)}%`, height: '100%', backgroundColor: colors.warning }} />
          </View>
        </View>

        {/* 전투 장면 */}
        <View style={{ flexGrow: 1, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingHorizontal: 28, paddingBottom: 48 }}>
          <View accessible accessibilityLabel="내 캐릭터가 충격파 스톰프 중">
            <Img src={attackImg(data.avatarId)} style={{ width: 150, height: 132, marginLeft: -14 }} />
          </View>
          <Animated.View accessible accessibilityLabel="적" style={[{ width: 160, height: 186, marginRight: -14, transform: [{ translateX: shakeX }] }, BOSS_GLOW]}>
            <Img src="boss_reaper" style={{ width: 160, height: 186 }} />
          </Animated.View>
          {/* 장식 그림이라 읽지 않는다 (accessibilityElementsHidden은 웹에서 경고가 나서 aria-hidden 사용) */}
          <View style={{ position: 'absolute', left: 25, bottom: 30 }} aria-hidden>
            <Svg width={340} height={40} viewBox="0 0 340 40">
              <Path d="M10 30 Q 90 0 170 30 T 330 30" stroke={colors.accent} strokeWidth={3} fill="none" strokeDasharray="10 8" opacity={combo > 0 ? 1 : 0.3} />
            </Svg>
          </View>
          <View style={{ position: 'absolute', top: 40, left: 0, right: 0, alignItems: 'center', gap: 4 }}
            accessible accessibilityLiveRegion="polite" accessibilityLabel={`${combo} 콤보, 총 ${data.hitCount}`}>
            <Txt face="display" size={64} lh={1} color={colors.accent}>{combo}</Txt>
            <Txt w={600} size={20} ls={4}>COMBO</Txt>
          </View>
        </View>

        {/* 재생 진행 */}
        <View style={{ gap: 8 }}>
          <View style={{ height: 4, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}>
            <View style={{ width: `${Math.round(ratio * 100)}%`, height: '100%', backgroundColor: '#FFFFFF' }} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={13} color={colors.textSecondary}>{combo} / {data.hitCount}타</Txt>
            <Txt size={13} color={colors.textSecondary}>최대 {REPLAY_MAX_SECONDS}초</Txt>
          </View>
        </View>
      </Col>
    </Screen>
  );
}
