// 캐릭터 모습 선택 (시안 'CharacterCreate', 두 번째를 고른 상태는 'CharacterCreate2').
// 옆으로 넘기거나 눌러서 고른다. 3번째는 잠긴 캐릭터라 고를 수 없다.
// ?existing=1: 이미 로그인했지만 캐릭터가 없는 계정 → 여기서 바로 캐릭터를 만든다 (API-006) → 길드가 없으면 길드 가입, 있으면 홈.
import { useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Path } from 'react-native-svg';
import { api } from '../../src/auth/session';
import { HttpError } from '../../src/api/http';
import { AVATARS, useDraft } from '../../src/onboarding/draft';
import { CharDots, CharTitle, ErrorLine, ICON_B, ProgressRing } from '../../src/onboarding/design';
import { BottomArea, FRAME, Img, PrimaryButton, Screen, Txt, colors, useGo } from '../../src/ui/kit';

const ITEM_W = 225; // 시안: 가운데 캐릭터와 옆 캐릭터의 중심 간격
const ROW_TOP = 263; // 캐릭터 줄 위치 (시안: 고른 캐릭터 top 266, 높이 362)
const ROW_H = 370;
const BOY_NUDGE = 14;
// 시안 그림: 바지 캐릭터 = char_boy, 치마 캐릭터 = char_girl
const IMAGE_OF = { AVATAR_PANTS: 'char_boy_chibi', AVATAR_SKIRT: 'char_girl_chibi' } as const;
const SLOTS = [
  ...AVATARS.map((a) => ({ id: a.id as string, label: a.label as string, src: IMAGE_OF[a.id], locked: false })),
  { id: 'LOCKED', label: '잠긴 캐릭터', src: 'char_boy_chibi' as const, locked: true },
];

export default function Avatar() {
  const go = useGo();
  const { existing } = useLocalSearchParams<{ existing?: string }>();
  const { draft, update } = useDraft();
  const { width } = useWindowDimensions();
  const frameW = Math.min(width, FRAME.width);
  const scroller = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(Math.max(0, AVATARS.findIndex((a) => a.id === draft.avatarId)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slot = SLOTS[index];
  const side = (frameW - ITEM_W) / 2;

  // 처음에 고른 캐릭터 자리로 옮겨 둔다
  useEffect(() => {
    scroller.current?.scrollTo({ x: index * ITEM_W, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const goTo = (i: number) => { setIndex(i); scroller.current?.scrollTo({ x: i * ITEM_W, animated: true }); };

  // 선택은 스크롤이 멈춘 뒤 한 번만 바꾼다. 스크롤 중에 바꾸면 그림 크기·버튼이 계속 다시 그려져 깜박인다 (2026-12-02)
  const settle = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (settle.current) clearTimeout(settle.current); }, []);
  const settleAt = (x: number) => {
    if (settle.current) clearTimeout(settle.current);
    settle.current = setTimeout(() => {
      const i = Math.max(0, Math.min(SLOTS.length - 1, Math.round(x / ITEM_W)));
      setIndex((prev) => (prev === i ? prev : i));
    }, 120);
  };

  const choose = async () => {
    if (slot.locked || busy) return;
    const avatarId = AVATARS[index].id;
    update({ avatarId });
    if (existing !== '1') { go('NameStep'); return; }
    setBusy(true); setError(null);
    try {
      await api.createCharacter(avatarId);
    } catch (e) {
      if (!(e instanceof HttpError && e.status === 409)) { // 409 = 이미 캐릭터가 있음 → 그대로 진행
        setError(e instanceof Error ? e.message : '캐릭터를 만들지 못했어요.');
        setBusy(false);
        return;
      }
    }
    try {
      const me = await api.me();
      go(me.guildId ? 'Home' : 'GuildJoin', undefined, { replace: true });
    } catch {
      go('Home', undefined, { replace: true });
    }
  };

  return (
    <Screen>
      {/* 진행 원: 첫 번째 캐릭터면 1/3, 그 밖이면 2/3 (시안 CharacterCreate·CharacterCreate2) */}
      <ProgressRing dash={index === 0 ? 67 : 134} label={`가입 진행 ${index === 0 ? 1 : 2}/3단계`} />
      <CharTitle />

      {/* 캐릭터 고르기 (옆으로 넘김) */}
      <ScrollView
        ref={scroller} horizontal showsHorizontalScrollIndicator={false} snapToInterval={ITEM_W} decelerationRate="fast"
        contentOffset={{ x: index * ITEM_W, y: 0 }}
        contentContainerStyle={{ paddingHorizontal: side, alignItems: 'center' }}
        style={{ position: 'absolute', left: 0, top: ROW_TOP, width: frameW, height: ROW_H }}
        scrollEventThrottle={32}
        onScroll={(e) => settleAt(e.nativeEvent.contentOffset.x)}
      >
        {SLOTS.map((s, i) => {
          const on = i === index;
          return (
            <Pressable
              key={s.id} onPress={() => goTo(i)}
              style={{ width: ITEM_W, height: ROW_H, alignItems: 'center', justifyContent: 'center' }}
              accessibilityRole="button" accessibilityState={{ selected: on }}
              accessibilityLabel={`선택지 ${i + 1}: ${s.label}${on ? ' (선택됨)' : ''}`}
            >
              {/* 잠긴 캐릭터는 시안 filter: brightness(0) invert(0.18) → #2E2E2E 실루엣 */}
              <Img
                src={s.src}
                style={[
                  { width: on ? 232 : 192, height: on ? 362 : 320 },
                  // 시안: 바지 캐릭터 그림은 가운데에서 오른쪽으로 14 옮겨 놓여 있다 (그림 무게중심 보정)
                  s.src === 'char_boy_chibi' && { transform: [{ translateX: BOY_NUDGE }] },
                  !on && { opacity: 0.45 },
                  s.locked && { tintColor: '#2E2E2E', opacity: 1 },
                ]}
              />
              {s.locked && (
                <Svg width={26} height={26} viewBox="0 0 24 24" fill="none" style={{ position: 'absolute', left: (ITEM_W - 192) / 2 + BOY_NUDGE + 14, top: ROW_H / 2 - 13 }}>
                  <Path d={ICON_B.lock} fill="#98989F" fillRule="evenodd" />
                </Svg>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      <CharDots active={index} count={SLOTS.length} />
      <View style={{ position: 'absolute', left: 20, right: 20, top: 685, gap: 8, alignItems: 'center' }}>
        <Txt size={14} color={colors.textSecondary} lh={1.3} align="center">
          {slot.locked ? '아직 잠긴 캐릭터예요.\n다른 모습을 골라 주세요.' : '고른 모습이 전투에서\n나의 캐릭터로 등장합니다.'}
        </Txt>
        <ErrorLine align="center">{error}</ErrorLine>
      </View>

      <BottomArea>
        <PrimaryButton label="선택" onPress={choose} disabled={slot.locked} loading={busy} />
      </BottomArea>
    </Screen>
  );
}
