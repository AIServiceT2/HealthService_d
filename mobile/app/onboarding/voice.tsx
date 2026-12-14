// 음성 안내 목소리 고르기 (2026-12-14 이시은 요청). 프로필 설정(NameStep) 다음, 길드 가입(GuildJoin) 전.
// 카드를 옆으로 넘기면 그 목소리로 '세트 완료' 멘트를 미리 들려준다. 고른 목소리는 이 기기에만 저장한다 (voicePref, API-071).
// 목소리 목록·이름은 서버(API-071 voices)에서 받는다. 서버에 목소리 설명(톤)이 없어 이름과 미리 듣기 문장만 보여 준다.
// 목록을 못 불러와도 가입 흐름은 막지 않는다: 기본 목소리(voice1)로 두고 다음으로 갈 수 있다. 설정 화면에서 나중에 바꿀 수 있다.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, ScrollView, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { setAudioModeAsync } from 'expo-audio';
import { QuietLink } from '../../src/onboarding/design';
import { BottomArea, Icon, PrimaryButton, Screen, SecondaryButton, Spinner, Tap, Txt, colors, useGo } from '../../src/ui/kit';
import { DEFAULT_VOICE_ID, fetchVoiceCues, voicePref, type VoiceCue, type VoiceOption } from '../../src/workout/voice';
import { VoicePlayer } from '../../src/workout/voicePlayer';

const CARD_W = 260;
const CARD_GAP = 16;
const STEP = CARD_W + CARD_GAP;
const PREVIEW_CODE = 'SET_DONE';
// 소리 모양 아이콘 (막대 5개)
const WAVE = 'M4 10h2v4H4zM8 7h2v10H8zM12 4h2v16h-2zM16 7h2v10h-2zM20 10h2v4h-2z';
const PLAY = 'M8 5v14l11-7z';

/** 카드 가운데 빛나는 원. 고른 카드는 숨 쉬듯 커졌다 작아진다 */
function Orb({ id, active }: { id: string; active: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!active) { pulse.stopAnimation(); pulse.setValue(0); return; }
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [active, pulse]);
  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  return (
    <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center' }}>
      {/* 바깥 빛 */}
      <Animated.View style={{ position: 'absolute', width: 200, height: 200, transform: [{ scale }], opacity: active ? 1 : 0.45 }}>
        <Svg width={200} height={200}>
          <Defs>
            <RadialGradient id={`glow-${id}`} cx={100} cy={100} r={100} gradientUnits="userSpaceOnUse">
              <Stop offset={0.35} stopColor={colors.accent} stopOpacity={0.35} />
              <Stop offset={1} stopColor={colors.accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={200} height={200} fill={`url(#glow-${id})`} />
        </Svg>
      </Animated.View>
      {/* 안쪽 원 */}
      <View style={{ width: 112, height: 112, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', opacity: active ? 1 : 0.6 }}>
        <Svg width={112} height={112} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id={`core-${id}`} cx={44} cy={40} r={80} gradientUnits="userSpaceOnUse">
              <Stop offset={0} stopColor="#EFFFD6" stopOpacity={1} />
              <Stop offset={0.45} stopColor={colors.accent} stopOpacity={1} />
              <Stop offset={1} stopColor="#5E8F1A" stopOpacity={1} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={112} height={112} fill={`url(#core-${id})`} />
        </Svg>
        <Icon d={WAVE} size={40} color="#000000" />
      </View>
    </View>
  );
}

function VoiceCard({ voice, index, total, active, sample, playable, onPlay }: {
  voice: VoiceOption; index: number; total: number; active: boolean; sample: string | null; playable: boolean; onPlay: () => void;
}) {
  return (
    <View
      accessible accessibilityRole="radio" accessibilityState={{ checked: active }}
      accessibilityLabel={`${voice.name}, ${total}개 중 ${index + 1}번째`}
      style={{
        width: CARD_W, height: 400, borderRadius: 28, backgroundColor: colors.surface, alignItems: 'center', paddingTop: 28, paddingHorizontal: 20,
        borderWidth: active ? 2 : 1, borderColor: active ? colors.accent : colors.surface2, opacity: active ? 1 : 0.55,
      }}
    >
      <Orb id={voice.id} active={active} />
      <Txt face="display" size={26} style={{ marginTop: 20 }} align="center">{voice.name}</Txt>
      <Txt size={14} color={colors.textSecondary} align="center" style={{ marginTop: 8 }}>
        {sample ? `“${sample}”` : '미리 듣기 문장을 불러오는 중'}
      </Txt>
      <Tap
        label={`${voice.name} 미리 듣기`} onPress={onPlay} disabled={!active || !playable}
        style={{
          marginTop: 20, height: 44, paddingHorizontal: 18, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6,
          backgroundColor: colors.surface2, opacity: active && playable ? 1 : 0.5,
        }}
      >
        <Icon d={PLAY} size={18} color={colors.accent} />
        <Txt w={600} size={14}>{playable ? '다시 듣기' : '녹음 준비 중'}</Txt>
      </Tap>
    </View>
  );
}

export default function VoiceStep() {
  const go = useGo();
  const { width } = useWindowDimensions();
  const [voices, setVoices] = useState<VoiceOption[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [index, setIndex] = useState(0);
  const [cues, setCues] = useState<Record<string, VoiceCue | null>>({});
  const [busy, setBusy] = useState(false);
  const player = useRef<VoicePlayer | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  const load = useCallback(async () => {
    setLoadError(false); setVoices(null);
    try {
      const [res, saved] = await Promise.all([fetchVoiceCues(DEFAULT_VOICE_ID), voicePref.getVoice()]);
      setVoices(res.voices);
      setCues((c) => ({ ...c, [res.voiceId]: res.cues.find((q) => q.code === PREVIEW_CODE) ?? null }));
      const start = Math.max(0, res.voices.findIndex((v) => v.id === saved));
      setIndex(start);
      requestAnimationFrame(() => scroll.current?.scrollTo({ x: start * STEP, animated: false }));
    } catch {
      setLoadError(true);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined); }, []);
  useEffect(() => () => { player.current?.dispose(); player.current = null; }, []);

  // 그 목소리의 '세트 완료' 멘트를 받아 바로 들려준다
  const preview = useCallback(async (voiceId: string) => {
    try {
      let cue = cues[voiceId];
      if (cue === undefined) {
        const res = await fetchVoiceCues(voiceId);
        cue = res.cues.find((q) => q.code === PREVIEW_CODE) ?? null;
        setCues((c) => ({ ...c, [voiceId]: cue ?? null }));
      }
      player.current?.dispose();
      player.current = cue ? new VoicePlayer([cue]) : null;
      player.current?.say([PREVIEW_CODE]);
    } catch {
      // 미리 듣기를 못 해도 고를 수는 있다
    }
  }, [cues]);

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!voices) return;
    const next = Math.min(voices.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.x / STEP)));
    if (next === index) return;
    setIndex(next);
    void preview(voices[next].id);
  };
  const jump = (i: number) => {
    if (!voices || i === index) return;
    scroll.current?.scrollTo({ x: i * STEP, animated: true });
    setIndex(i);
    void preview(voices[i].id);
  };

  const toGuild = () => go('GuildJoin', undefined, { replace: true });
  const choose = async () => {
    if (busy) return;
    setBusy(true);
    const id = voices?.[index]?.id ?? DEFAULT_VOICE_ID;
    await voicePref.setVoice(id).catch(() => undefined);
    player.current?.dispose(); player.current = null;
    toGuild();
  };

  const side = Math.max(16, (width - CARD_W) / 2);
  const current = voices?.[index];

  return (
    <Screen>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 96, gap: 8 }}>
        <Txt accessibilityRole="header" face="display" size={24} style={{ lineHeight: 32 }}>운동을 함께할{'\n'}목소리를 골라 주세요</Txt>
        <Txt size={14} color={colors.textSecondary} lh={1.5}>옆으로 넘기면 미리 들을 수 있어요. 운동 중에 횟수와 자세를 이 목소리로 알려 드려요.</Txt>
      </View>

      <View style={{ position: 'absolute', left: 0, right: 0, top: 236, height: 440 }}>
        {voices ? (
          <>
            <ScrollView
              ref={scroll} horizontal showsHorizontalScrollIndicator={false}
              snapToInterval={STEP} decelerationRate="fast" disableIntervalMomentum
              contentContainerStyle={{ paddingHorizontal: side, gap: CARD_GAP }}
              onMomentumScrollEnd={onScrollEnd}
            >
              {voices.map((v, i) => (
                <Tap key={v.id} label={v.name} onPress={() => (i === index ? void preview(v.id) : jump(i))} pressScale={1}>
                  <VoiceCard
                    voice={v} index={i} total={voices.length} active={i === index}
                    sample={cues[v.id]?.text ?? (cues[v.id] === null ? '한 세트 완료!' : null)}
                    playable={cues[v.id] === undefined || !!cues[v.id]?.audioUrl}
                    onPlay={() => void preview(v.id)}
                  />
                </Tap>
              ))}
            </ScrollView>
            {/* 페이지 점 */}
            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginTop: 20 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {voices.map((v, i) => (
                <Tap key={v.id} label={`${v.name}로 이동`} onPress={() => jump(i)} style={{ padding: 4 }}>
                  <View style={{ width: i === index ? 20 : 8, height: 8, borderRadius: 999, backgroundColor: i === index ? colors.accent : colors.surface2 }} />
                </Tap>
              ))}
            </View>
          </>
        ) : loadError ? (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 20 }} accessibilityLiveRegion="polite">
            <Txt w={600} size={16} align="center">목소리 목록을 불러오지 못했어요</Txt>
            <Txt size={13} color={colors.textSecondary} align="center" lh={1.5}>기본 목소리로 시작하고, 나중에 설정에서 바꿀 수 있어요.</Txt>
            <SecondaryButton label="다시 불러오기" onPress={() => void load()} />
          </View>
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
            <Spinner />
            <Txt size={14} color={colors.textSecondary}>목소리를 불러오는 중</Txt>
          </View>
        )}
      </View>

      {/* 버튼 + '나중에' 링크가 카드 점과 겹치지 않게 아래로 (기본 64 → 24) */}
      <BottomArea style={{ bottom: 24 }}>
        <PrimaryButton label={current ? `${current.name}로 할게요` : '기본 목소리로 할게요'} onPress={() => void choose()} loading={busy} disabled={!voices && !loadError} />
        <QuietLink label="나중에 고를게요" onPress={toGuild} />
      </BottomArea>
    </Screen>
  );
}
