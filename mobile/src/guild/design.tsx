// 길드 화면 공통 부품 (시안 design 2 '02 길드' 묶음, src/publish/parts/d.tsx에서 옮김).
// 값이 있으면 실제 값, 서버에 없는 값은 빈 상태('—' 또는 짧은 안내)로 보여 준다. 자리표시 글자는 보이지 않는다.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Image, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { StyleProp, ViewStyle } from 'react-native';
import { BackButton, BottomArea, Gradient, ICON, Icon, Img, PrimaryButton, Spinner, Tap, Txt, colors, fonts, radius, size, useGo } from '../ui/kit';
import type { GuildBoss } from '../api/game';
import { UserAvatar } from './UserAvatar';
import type { GuildMember } from '../home/api';

/** 길드 화면에서 쓰는 MingCute 경로 (시안에서 복사). chat·send는 시안에 없어 MingCute chat_2_line·send_plane_line을 씀. */
export const DICON = {
  // 카메라 (길드 대표 사진 바꾸기, 2026-12-07). evenodd로 그린 단순한 모양
  camera: 'M9 4a1 1 0 0 0-.832.445L7.13 6H5a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3V9a3 3 0 0 0-3-3h-2.13l-1.038-1.555A1 1 0 0 0 15 4zm.535 2h4.93l1.037 1.555A1 1 0 0 0 16.334 8H19a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1h2.666a1 1 0 0 0 .832-.445zM12 9.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7m0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3',
  userAdd: 'M16 14a5 5 0 0 1 5 5v2a1 1 0 1 1-2 0v-2a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v2a1 1 0 1 1-2 0v-2a5 5 0 0 1 5-5zm4-6a1 1 0 0 1 1 1v1h1a1 1 0 1 1 0 2h-1v1a1 1 0 1 1-2 0v-1h-1a1 1 0 1 1 0-2h1V9a1 1 0 0 1 1-1m-8-6a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
  bookmarkFill: 'M4 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v16.028c0 1.22-1.38 1.93-2.372 1.221L12 18.229l-5.628 4.02c-.993.71-2.372 0-2.372-1.22z', // MingCute bookmark_fill
  bookmark: 'M4 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v16.028c0 1.22-1.38 1.93-2.372 1.221L12 18.229l-5.628 4.02c-.993.71-2.372 0-2.372-1.22zm3-1a1 1 0 0 0-1 1v15.057l5.128-3.663a1.5 1.5 0 0 1 1.744 0L18 20.057V5a1 1 0 0 0-1-1z',
  chevronRight: 'M15.707 11.293a1 1 0 0 1 0 1.414l-5.657 5.657a1 1 0 1 1-1.414-1.414l4.95-4.95-4.95-4.95a1 1 0 0 1 1.414-1.414l5.657 5.657Z',
  trophy: 'M16.617 3a2 2 0 0 1 1.985 1.752L18.758 6h.668a2.29 2.29 0 0 1 2.246 2.74l-.201 1.005a4.05 4.05 0 0 1-2.972 3.13 7.184 7.184 0 0 1-5.5 4.056V19h3a1 1 0 1 1 0 2H8a1 1 0 1 1 0-2h3v-2.069a7.184 7.184 0 0 1-5.498-4.056 4.05 4.05 0 0 1-2.972-3.13l-.201-1.006A2.29 2.29 0 0 1 4.574 6h.668l.156-1.248A2 2 0 0 1 7.383 3zm0 2H7.383L6.86 9.178a5.18 5.18 0 1 0 10.28 0zm2.81 3h-.42l.117.93c.05.406.067.808.05 1.203.13-.183.23-.388.294-.61l.042-.17.2-1.006a.29.29 0 0 0-.217-.34zM4.991 8h-.418a.29.29 0 0 0-.285.347l.201 1.005c.058.289.174.553.336.78-.017-.394 0-.796.05-1.202z',
  gift: 'M9 2a3.99 3.99 0 0 1 3 1.354A3.99 3.99 0 0 1 15 2h.5A1.5 1.5 0 0 1 17 3.5V4c0 .729-.195 1.412-.535 2H19a2 2 0 0 1 2 2v3a2 2 0 0 1-1 1.732V18a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5.268A2 2 0 0 1 3 11V8a2 2 0 0 1 2-2h2.535A3.982 3.982 0 0 1 7 4v-.5A1.5 1.5 0 0 1 8.5 2zm9 11h-5v6h4l.117-.007a1 1 0 0 0 .876-.876L18 18zm-7 0H6v5a1 1 0 0 0 .883.993L7 19h4zm8-5h-6v3h6zm-8 0H5v3h6zM9 4a2 2 0 0 0 2 2 2 2 0 0 0-2-2m6 0a2 2 0 0 0-2 2 2 2 0 0 0 2-2',
  info: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16m-.01 6c.558 0 1.01.452 1.01 1.01v5.124A1 1 0 0 1 12.5 18h-.49A1.01 1.01 0 0 1 11 16.99V12a1 1 0 1 1 0-2zM12 7a1 1 0 1 1 0 2 1 1 0 0 1 0-2',
  link: 'M10.232 10.231a5 5 0 0 1 6.89-.172l.181.172 2.828 2.829a5 5 0 0 1-6.89 7.243l-.18-.172-2.122-2.122a1 1 0 0 1 1.32-1.497l.094.083 2.122 2.122a3 3 0 0 0 4.377-4.1l-.135-.143-2.828-2.828a3 3 0 0 0-4.243 0 1 1 0 0 1-1.414-1.415M3.868 3.867a5 5 0 0 1 6.89-.172l.181.172L13.06 5.99a1 1 0 0 1-1.32 1.497l-.094-.083-2.121-2.121A3 3 0 0 0 5.147 9.38l.135.144 2.829 2.829a3 3 0 0 0 4.242 0 1 1 0 1 1 1.415 1.414 5 5 0 0 1-6.89.172l-.182-.172-2.828-2.829a5 5 0 0 1 0-7.07Z',
  close: 'm12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414z',
  copy: 'M9 2a2 2 0 0 0-2 2v2h2V4h11v11h-2v2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM4 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm0 2h11v11H4z',
  plus: 'M11 20a1 1 0 1 0 2 0v-7h7a1 1 0 1 0 0-2h-7V4a1 1 0 1 0-2 0v7H4a1 1 0 1 0 0 2h7z',
  menu: 'M20 18a1 1 0 0 1 .117 1.993L20 20H4a1 1 0 0 1-.117-1.993L4 18zm0-7a1 1 0 1 1 0 2H4a1 1 0 1 1 0-2zm0-7a1 1 0 1 1 0 2H4a1 1 0 0 1 0-2z',
  search: 'M10.5 2a8.5 8.5 0 1 0 5.262 15.176l3.652 3.652a1 1 0 0 0 1.414-1.414l-3.652-3.652A8.5 8.5 0 0 0 10.5 2M4 10.5a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0',
  qr: 'M14 13a1 1 0 0 1 .993.883L15 14v6a1 1 0 0 1-1.993.117L13 20v-6a1 1 0 0 1 1-1m3 4.5a1 1 0 0 1 1 1V20a1 1 0 1 1-2 0v-1.5a1 1 0 0 1 1-1m3-4.5a1 1 0 0 1 .993.883L21 14v6a1 1 0 0 1-1.993.117L19 20v-6a1 1 0 0 1 1-1M9 13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2zm0 2H5v4h4zm8-2a1 1 0 0 1 .993.883L18 14v1.5a1 1 0 0 1-1.993.117L16 15.5V14a1 1 0 0 1 1-1M9 3a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm10 0a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 5H5v4h4zm10 0h-4v4h4z',
  // MingCute chat_2_line (2026-12-06: 직접 그린 모양 → 공식 MingCute)
  chat: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10a9.95 9.95 0 0 1-5.168-1.438l-3.032.892A1.01 1.01 0 0 1 2.546 20.2l.892-3.032A9.958 9.958 0 0 1 2 12C2 6.477 6.477 2 12 2m0 2a8 8 0 0 0-6.759 12.282c.227.357.305.807.177 1.24l-.441 1.501 1.501-.441c.433-.128.883-.05 1.24.177A8 8 0 1 0 12 4m-3.5 6.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3m7 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3',
  // MingCute send_plane_line
  send: 'M20.25 3.532a1 1 0 0 1 1.183 1.329l-6 15.5a1 1 0 0 1-1.624.362l-3.382-3.235-1.203 1.202c-.636.636-1.724.186-1.724-.714v-3.288L2.309 9.723a1 1 0 0 1 .442-1.691l17.5-4.5Zm-2.114 4.305-7.998 6.607 3.97 3.798zm-1.578-1.29L4.991 9.52l3.692 3.53 7.875-6.505Z',
} as const;


// ── KST 날짜 (서버의 주간 보스 기간이 KST 날짜, API.md 공통 규칙) ──────────
const KST_MS = 9 * 60 * 60 * 1000;
export const kstDateKey = (d: Date) => new Date(d.getTime() + KST_MS).toISOString().slice(0, 10);
const kstTime = (iso: string) => {
  const k = new Date(new Date(iso).getTime() + KST_MS);
  return `${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`;
};
/** '11/3 09:00' (KST) */
export const kstShort = (iso: string) => {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const k = new Date(t + KST_MS);
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()} ${kstTime(iso)}`;
};
/** 보스 마감까지 남은 날 (오늘 포함, KST) */
export const bossDaysLeft = (boss: GuildBoss) =>
  Math.max(0, Math.round((Date.parse(boss.weekEnd) - Date.parse(kstDateKey(new Date()))) / 86400000) + 1);
/** 보스 남은 체력 % (0~100) */
export const bossHpPct = (boss: GuildBoss) => (boss.hpMax > 0 ? Math.round((boss.hp / boss.hpMax) * 100) : 0);
/** '11.24 ~ 11.30' */
export const bossPeriod = (boss: GuildBoss) => {
  const f = (key: string) => { const [, m, d] = key.split('-').map(Number); return `${m}.${d}`; };
  return `${f(boss.weekStart)} ~ ${f(boss.weekEnd)}`;
};

/** 뒤로가기 버튼 모양 그대로, 누르면 onPress만 실행 (한 화면 안의 단계 되돌리기용). */
/** 길드 저장(북마크) 버튼. 저장하면 라임으로 차며 통통 튄다 (마이크로 인터랙션) */
export function BookmarkButton({ on, onPress, style }: { on: boolean; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const pop = useRef(new Animated.Value(1)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    pop.setValue(0.7);
    Animated.spring(pop, { toValue: 1, useNativeDriver: false, speed: 14, bounciness: 14 }).start();
  }, [on, pop]);
  return (
    <Tap label={on ? '길드 저장 취소' : '길드 저장'} onPress={onPress} disabled={!onPress}
      style={[{ width: 48, height: 48, borderRadius: 999, backgroundColor: on ? colors.accent : '#000000', alignItems: 'center', justifyContent: 'center' }, style]}>
      <Animated.View accessibilityState={{ selected: on }} style={{ transform: [{ scale: pop }] }}>
        <Icon d={on ? DICON.bookmarkFill : DICON.bookmark} size={20} color={on ? colors.onAccent : '#FFFFFF'} />
      </Animated.View>
    </Tap>
  );
}

/** 저장한 길드 표시 (이름 옆·카드 위) */
export function BookmarkChip({ compact = false }: { compact?: boolean }) {
  return (
    <View accessible accessibilityLabel="저장한 길드" style={{ alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, height: compact ? 24 : 26, paddingHorizontal: compact ? 7 : 10, borderRadius: 999, backgroundColor: colors.accent }}>
      <Icon d={DICON.bookmarkFill} size={compact ? 12 : 13} color={colors.onAccent} />
      {!compact && <Txt w={700} size={12} color={colors.onAccent}>저장한 길드</Txt>}
    </View>
  );
}

export function BackTap({ onPress, style }: { onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap onPress={onPress} label="뒤로" style={[{
      position: 'absolute', left: 20, top: 48, width: size.backButton, height: size.backButton,
      borderRadius: radius.backButton, borderWidth: 1.5, borderColor: colors.surface2, alignItems: 'center', justifyContent: 'center',
    }, style]}>
      <Icon d={ICON.back} size={18} color={colors.text} />
    </Tap>
  );
}

/** 상단 바 가운데 제목 (시안: 17 Bold, top 60). */
export function TopTitle({ children }: { children: ReactNode }) {
  return <Txt w={700} size={17} align="center" accessibilityRole="header" numberOfLines={1} style={{ position: 'absolute', left: 76, right: 76, top: 60 }}>{children}</Txt>;
}

/** 겹친 동그라미 아바타 (시안: 28px + 2px 검정 테두리 = 32px, 왼쪽으로 10px 겹침).
 *  실제 길드원의 프로필 사진(없으면 닉네임 첫 글자). 2026-12-07 전에는 회색 자리표시였다 */
export function AvatarStack({ people, size: s = 28, overlap = 10, border = '#000000' }: {
  people: { userId: string; nickname: string }[]; size?: number; overlap?: number; border?: string;
}) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {people.map((p, i) => (
        <UserAvatar key={p.userId} userId={p.userId} name={p.nickname} size={s} border={border} style={{ marginLeft: i === 0 ? 0 : -overlap }} />
      ))}
    </View>
  );
}

/**
 * 시안 radial-gradient(circle, rgba(라임, a), rgba(라임, 0) 70%) + border-radius 999 원.
 * circle 기본 크기는 farthest-corner라 그라데이션 반지름 = 반지름 × √2.
 */
export function Glow({ size: s, alpha, color = colors.accent, style, id }: {
  size: number; alpha: number; color?: string; style?: StyleProp<ViewStyle>; /** 화면 안에서 겹치지 않는 그라데이션 id */ id: string;
}) {
  const c = s / 2;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: s, height: s }, style]}>
      <Svg width={s} height={s}>
        <Defs>
          <RadialGradient id={id} cx={c} cy={c} r={c * Math.SQRT2} gradientUnits="userSpaceOnUse">
            <Stop offset={0} stopColor={color} stopOpacity={alpha} />
            <Stop offset={0.7} stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={c} cy={c} r={c} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

/** 막대 (시안: 둥근 회색 트랙 + 라임 채움 pct%). */
export function Bar({ pct, height, track = colors.surface2, fill = colors.accent }: { pct: number; height: number; track?: string; fill?: string }) {
  return (
    <View style={{ height, borderRadius: 999, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: '100%', borderRadius: 999, backgroundColor: fill }} />
    </View>
  );
}

/** 기여 순위 한 줄 (시안: 52px, radius 14, 순위·아바타·닉네임+막대·점수). */
export function RankRow({ rank, avatar, name, pct, value = '—', rankColor = colors.accent, bg = colors.surface, outline }: {
  rank: string; avatar: string; name: string; pct: number; value?: string; rankColor?: string; bg?: string; outline?: string;
}) {
  return (
    <View style={{
      height: 52, paddingHorizontal: outline ? 12.5 : 14, borderRadius: 14, backgroundColor: bg,
      flexDirection: 'row', alignItems: 'center', gap: 12,
      ...(outline ? { borderWidth: 1.5, borderColor: outline } : { borderWidth: 1, borderColor: colors.border }),
    }}>
      <Txt face="display" size={15} color={rankColor} style={{ width: 18 }}>{rank}</Txt>
      <View style={{ width: 32, height: 32, borderRadius: 999, backgroundColor: avatar }} />
      <View style={{ flex: 1, gap: 5, minWidth: 0 }}>
        <Txt w={700} size={14}>{name}</Txt>
        <Bar pct={pct} height={4} />
      </View>
      <Txt w={700} size={14}>{value}</Txt>
    </View>
  );
}

/** 레이드 결과의 1위 MVP 카드 (시안: 라임 옅은 배경 + 1.5px 라임 테두리). */
export function MvpCard({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{
      position: 'absolute', left: 20, right: 20, paddingVertical: 12.5, paddingHorizontal: 14.5, borderRadius: 18,
      backgroundColor: colors.accentTint, borderWidth: 1.5, borderColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 14,
    }, style]}>
      {/* MVP 자리. 레이드 결과 API가 없어 사람 대신 트로피만 보인다 (2026-12-07: 회색 가짜 프로필을 뺌) */}
      <View accessibilityElementsHidden style={{ width: 52, height: 52, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={DICON.trophy} size={24} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt w={700} size={13} color={colors.accent}>1위 · 이번 주 MVP</Txt>
        {/* TODO(API 없음): 지난 주 레이드 결과(길드원별 피해·기여율·MVP) API */}
        <Txt w={700} size={16} color={colors.textSecondary}>레이드 기록이 아직 없어요</Txt>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Txt face="display" size={18} align="right">—</Txt>
        <Txt size={13} color={colors.textSecondary} align="right">기여 —%</Txt>
      </View>
    </View>
  );
}


/** 레이드 결과의 기여 순위 카드 (시안: 2·3·4위 + 내 순위). 순위 API가 없어 빈 상태. */
export function ResultRankCard({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ position: 'absolute', left: 20, right: 20, paddingTop: 14, paddingHorizontal: 8, paddingBottom: 8, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }, style]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingBottom: 8 }}>
        <Txt w={700} size={15}>기여 순위</Txt>
        <Txt size={13} color={colors.textSecondary}>피해량 · 기여율</Txt>
      </View>
      {/* TODO(API 없음): 지난 주 레이드의 길드원별 피해·기여율 순위 API. 시안의 4줄(46px × 4) 자리를 그대로 두고 안내만 보인다 */}
      <View style={{ height: 184, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 }}>
        <Txt size={14} color={colors.textSecondary} align="center">레이드 기록이 아직 없어요</Txt>
      </View>
    </View>
  );
}

// ── 길드 상세 본문 ─────────────────────────────────────────────────────
// 2026-12-07 이시은 요청(참고 이미지: 어두운 골프 클럽 앱 상세)으로 모양을 바꿈.
// 큰 그림(보스) + 라임 뒤로 버튼 → 칩 → 라임 길드 이름 → 아이콘 줄 → 알약 탭(소개·보스·길드원·채팅). 동작은 그대로.
export type GuildDetailView = {
  name?: string;
  /** 이름 아래 한 줄 (분야, 없으면 길드장 이름) */
  sub?: string;
  /** 길드 대표 사진 data URL (길드 프로필 API, 2026-12-07). 없으면 이번 주 보스 그림 */
  imageUri?: string | null;
  /** 대표 사진 바꾸기 (길드장만) */
  onChangeImage?: () => void;
  /** 사진을 올리는 중 */
  imageBusy?: boolean;
  memberCount?: number;
  boss?: GuildBoss | null;
  /** 길드 소개 (길드 프로필 API, 없으면 예전에 만든 사람 기기에 저장한 소개) */
  intro?: string | null;
  /** 친구 초대 버튼 (길드장만, API-012) */
  onInvite?: () => void;
  /** 저장한 길드인지 (이 기기, src/guild/bookmarks.ts) */
  bookmarked?: boolean;
  onBookmark?: () => void;
  /** 길드원 목록 (API-011). 소속원이 아니면 없음 → '가입하면 볼 수 있어요' */
  members?: (Pick<GuildMember, 'userId' | 'nickname'> & { role?: GuildMember['role'] })[] | null;
  /** 채팅 탭 (소속원만) */
  onChat?: () => void;
};

type DetailTab = 'intro' | 'boss' | 'members';
const HERO_H = 400;

/** 길드 상세 화면 본문 (GuildDetail). 화면 전체를 스크롤로 그리고, 아래 버튼·하단 바는 화면 쪽에서 위에 얹는다. */
export function GuildDetailBody({ name, sub, imageUri, onChangeImage, imageBusy = false, memberCount, boss, intro, onInvite, bookmarked = false, onBookmark, members, onChat }: GuildDetailView) {
  const router = useRouter();
  const go = useGo();
  const [tab, setTab] = useState<DetailTab>('intro');
  const n = memberCount != null ? String(memberCount) : '—';
  const chip = boss ? (boss.status === 'DEFEATED' ? '이번 주 보스 처치 완료' : '이번 주 보스 진행 중') : '주간 보스 레이드';
  const tabs: { id: DetailTab | 'chat'; label: string }[] = [
    { id: 'intro', label: '소개' }, { id: 'boss', label: '보스' }, { id: 'members', label: '길드원' },
    ...(onChat ? [{ id: 'chat' as const, label: '채팅' }] : []),
  ];
  const back = () => (router.canGoBack() ? router.back() : go('Home', undefined, { replace: true }));

  return (
    <ScrollView style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} contentContainerStyle={{ paddingBottom: 220 }} showsVerticalScrollIndicator={false}>
      {/* 큰 그림: 길드 대표 사진(길드 프로필 API). 없으면 이번 주 보스 그림 + 어두운 초록 */}
      <View accessibilityLabel={imageUri ? `${name ?? '길드'} 대표 사진` : `${name ?? '길드'} 대표 그림`} style={{ height: HERO_H, backgroundColor: '#13240B', overflow: 'hidden' }}>
        {imageUri ? <Image source={{ uri: imageUri }} resizeMode="cover" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} /> : (
          <>
            <Gradient stops={[[0, '#335F18'], [0.55, '#17300C'], [1, '#000000']]} />
            <Glow id="detailHeroGlow" size={360} alpha={0.22} style={{ left: 15, top: 40 }} />
            <Img src="boss_reaper" style={{ position: 'absolute', left: 45, top: 70, width: 300, height: 292 }} />
          </>
        )}
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 170 }}>
          <Gradient stops={[[0, '#000000', 0], [1, '#000000', 1]]} />
        </View>
      </View>

      {/* 위쪽 버튼: 라임 뒤로 / 오른쪽 초대·저장 */}
      <Tap label="뒤로" onPress={back} pressScale={0.92}
        style={{ position: 'absolute', left: 20, top: 52, width: 48, height: 48, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={ICON.back} size={20} color={colors.onAccent} />
      </Tap>
      {onInvite && (
        <Tap onPress={onInvite} label="친구 초대" style={{ position: 'absolute', right: 76, top: 52, width: 48, height: 48, borderRadius: 999, borderWidth: 1.5, borderColor: 'rgba(255, 255, 255, 0.35)', backgroundColor: 'rgba(0, 0, 0, 0.45)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={DICON.userAdd} size={20} color="#FFFFFF" />
        </Tap>
      )}
      {/* 길드 저장(북마크). TODO(API 없음): 이 기기에만 저장 (src/guild/bookmarks.ts) */}
      <BookmarkButton on={bookmarked} onPress={onBookmark} style={{ position: 'absolute', right: 20, top: 52 }} />
      {/* 대표 사진 바꾸기 (길드장만, 2026-12-07) */}
      {onChangeImage && (
        <Tap onPress={onChangeImage} disabled={imageBusy} label={imageUri ? '대표 사진 바꾸기' : '대표 사진 올리기'}
          style={{ position: 'absolute', right: 20, top: HERO_H - 100, height: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: 'rgba(0, 0, 0, 0.7)', borderWidth: 1, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {imageBusy ? <Spinner size={14} /> : <Icon d={DICON.camera} size={16} color="#FFFFFF" />}
          <Txt w={600} size={13}>{imageBusy ? '올리는 중' : imageUri ? '사진 바꾸기' : '사진 올리기'}</Txt>
        </Tap>
      )}

      <View style={{ marginTop: -36, paddingHorizontal: 20, gap: 14 }}>
        {/* 칩 + 인원 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ height: 30, paddingHorizontal: 12, borderRadius: 8, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
            <Txt w={600} size={12} color={colors.accent}>{chip}</Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {members && members.length > 0 && <AvatarStack size={24} overlap={8} people={members.slice(0, 3)} />}
            <Txt size={13} color={colors.textSecondary}>{n}명 참여 중</Txt>
          </View>
        </View>

        {/* 라임 길드 이름 + 길드장 */}
        <View style={{ gap: 6 }}>
          <Txt face="display" size={30} lh={1.15} color={colors.accent} accessibilityRole="header" numberOfLines={2}>{name ?? '—'}</Txt>
          {bookmarked && <BookmarkChip />}
          <Txt size={14} color={colors.textSecondary} numberOfLines={1}>{sub ?? '—'}</Txt>
        </View>

        {/* 아이콘 줄 (참고 이미지 '18 Holes · 6,735 Yards · Par 72') */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Fact icon={DICON.userAdd} text={`${n}명`} />
          <Fact icon={DICON.trophy} text="스쿼트" />
          {boss && <Fact icon={DICON.info} text={bossPeriod(boss)} />}
        </View>

        {/* 알약 탭 */}
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
          {tabs.map((t) => {
            const on = t.id === tab;
            return (
              <Tap key={t.id} label={on ? `${t.label} 탭, 선택됨` : `${t.label} 탭`}
                onPress={() => (t.id === 'chat' ? onChat?.() : setTab(t.id))}
                style={{ height: 40, paddingHorizontal: 18, borderRadius: 999, backgroundColor: on ? colors.accent : colors.surface, borderWidth: on ? 0 : 1, borderColor: colors.border, justifyContent: 'center' }}>
                <Txt w={600} size={14} color={on ? colors.onAccent : colors.text}>{t.label}</Txt>
              </Tap>
            );
          })}
        </View>

        {tab === 'intro' && (
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <Txt w={700} size={17}>길드 소개</Txt>
              {/* TODO(API 없음): 길드 소개를 서버에 저장하는 API. 지금은 만든 사람 기기에만 있다 */}
              <Txt size={14} lh={1.55} color={intro ? colors.text : colors.textSecondary}>{intro ?? '길드 소개가 아직 없어요'}</Txt>
            </View>
            <View style={{ height: 78, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center' }}>
              {[
                [`${n}명`, '길드원'], ['스쿼트', '운동'], [boss ? boss.guildTotalDamage.toLocaleString() : '—', '이번 주 피해'],
              ].map(([v, k], i) => (
                <View key={k} style={[{ flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: 4 }, i === 1 && { borderLeftWidth: 1, borderRightWidth: 1, borderColor: colors.border }]}>
                  <Txt face="display" size={18} align="center" numberOfLines={1}>{v}</Txt>
                  <Txt size={13} color={colors.textSecondary} align="center">{k}</Txt>
                </View>
              ))}
            </View>
          </View>
        )}

        {tab === 'boss' && (
          <View style={{ padding: 18, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 10 }}>
            {boss ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt w={700} size={16}>{boss.status === 'DEFEATED' ? '처치 완료' : '주간 보스'}</Txt>
                  <Txt w={600} size={13} color={colors.accent}>{bossDaysLeft(boss)}일 남음</Txt>
                </View>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt size={13} color={colors.textSecondary}>보스 체력</Txt>
                  <Txt w={700} size={13}>{bossHpPct(boss)}% · HP {boss.hp.toLocaleString()}</Txt>
                </View>
                <Bar pct={bossHpPct(boss)} height={10} />
                <Txt size={13} color={colors.textSecondary}>길드 총 피해 {boss.guildTotalDamage.toLocaleString()}</Txt>
              </>
            ) : (
              <Txt size={14} color={colors.textSecondary} align="center">{members === undefined ? '길드에 가입하면 이번 주 보스를 볼 수 있어요' : '보스 정보를 불러오지 못했어요'}</Txt>
            )}
          </View>
        )}

        {tab === 'members' && (
          <View style={{ borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
            {!members || members.length === 0 ? (
              <Txt size={14} color={colors.textSecondary} align="center" style={{ padding: 20 }}>
                {members === undefined ? '길드에 가입하면 길드원을 볼 수 있어요' : members === null ? '길드원 목록을 불러오지 못했어요' : '길드원이 아직 없어요'}
              </Txt>
            ) : members.map((m, i) => (
              <View key={m.userId} style={{ minHeight: 56, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: i > 0 ? 1 : 0, borderColor: colors.border }}>
                <UserAvatar userId={m.userId} name={m.nickname} size={32} />
                <Txt w={600} size={15} numberOfLines={1} style={{ flex: 1 }}>{m.nickname}</Txt>
                {m.role === 'LEADER' && (
                  <View style={{ height: 24, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.accent, justifyContent: 'center' }}>
                    <Txt w={700} size={12} color={colors.onAccent}>길드장</Txt>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/** 아이콘 + 짧은 글 (상세 아이콘 줄) */
function Fact({ icon, text }: { icon: string; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Icon d={icon} size={16} color={colors.accent} />
      <Txt size={14} color={colors.text}>{text}</Txt>
    </View>
  );
}

// ── 길드 홈 본문 ──────────────────────────────────────────────────────
export type GuildHomeView = {
  name?: string;
  memberCount?: number;
  /** 길드장 닉네임 (API-010 leader.nickname) */
  leaderName?: string;
  /** 분야 (예: '하체 · 코어', 길드 프로필 API) */
  fieldsLabel?: string | null;
  boss?: GuildBoss | null;
  onInvite?: () => void;
  onChat?: () => void;
};

/** 길드 홈 화면 본문 (GuildHome). 확인 요청 목록 자리는 2026-11-24 팀 결정으로 길드 채팅이 됐다. */
export function GuildHomeBody({ name, memberCount, leaderName, fieldsLabel, boss, onInvite, onChat, bottomSpace, bookmarked = false }: GuildHomeView & { bottomSpace?: number; bookmarked?: boolean }) {
  const pct = boss ? bossHpPct(boss) : 0;
  // 칩: 시안은 분야·인원·공개 여부. 분야는 길드 프로필 API(2026-12-07), 고른 분야가 없으면 빼고 인원·길드장만
  const chips = [...(fieldsLabel ? [fieldsLabel] : []), `길드원 ${memberCount ?? '—'}명`, `길드장 ${leaderName ?? '—'}`];
  return (
    <>
      {/* 상단 바 */}
      <BackButton />
      <TopTitle>{name ?? '—'}</TopTitle>
      {/* 저장한 길드면 제목 아래 북마크 표시 */}
      {bookmarked && <View style={{ position: 'absolute', left: 0, right: 0, top: 84, alignItems: 'center' }}><BookmarkChip compact /></View>}
      {onInvite && (
        <Tap onPress={onInvite} label="친구 초대" style={{ position: 'absolute', right: 12, top: 48, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={DICON.userAdd} size={22} color="#FFFFFF" />
        </Tap>
      )}

      {/* 칩 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 102, flexDirection: 'row', gap: 6 }}>
        {chips.map((c) => (
          <View key={c} style={{ height: 28, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
            <Txt size={13} style={{ lineHeight: 26 }}>{c}</Txt>
          </View>
        ))}
      </View>

      {/* 이번 주 레이드 카드 */}
      <Tap to="GuildRaid" label="이번 주 레이드 보기" style={{ position: 'absolute', left: 20, right: 20, top: 146, height: 214, padding: 18, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>
        <Glow id="homeRaidGlow" size={220} alpha={0.18} style={{ right: -30, top: -20 }} />
        <Img src="boss_reaper" style={{ position: 'absolute', right: 4, top: 10, width: 150, height: 150 }} />
        <View style={{ width: 180, gap: 6 }}>
          <Txt w={700} size={13} color={colors.accent}>이번 주 레이드</Txt>
          {/* TODO(API 없음): 보스 이름 — 이름 대신 '주간 보스'로 둔다 */}
          <Txt face="display" size={20}>{boss?.status === 'DEFEATED' ? '처치 완료' : '주간 보스'}</Txt>
          <View style={{ alignSelf: 'flex-start', marginTop: 4, height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: colors.surface2, justifyContent: 'center' }}>
            <Txt size={13} style={{ lineHeight: 26 }}>{boss ? bossDaysLeft(boss) : '—'}일 남음</Txt>
          </View>
        </View>
        <View style={{ position: 'absolute', left: 18, right: 18, bottom: 18, gap: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={13} color={colors.textSecondary}>보스 체력</Txt>
            <Txt w={700} size={13}>{boss ? `${pct}%` : '—'}</Txt>
          </View>
          <Bar pct={pct} height={10} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Txt size={13} color={colors.textSecondary}>길드 총 피해 {boss ? boss.guildTotalDamage.toLocaleString() : '—'}</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
              <Txt w={600} size={13}>레이드 보기</Txt>
              <Icon d={DICON.chevronRight} size={14} color={colors.text} />
            </View>
          </View>
        </View>
      </Tap>

      {/* 이번 주 기여 순위 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 384, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt w={700} size={17} accessibilityRole="header">이번 주 기여 순위</Txt>
        <Tap to="GuildRaid" style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Txt size={13} color={colors.textSecondary}>전체 보기</Txt><Icon d={DICON.chevronRight} size={14} color={colors.textSecondary} /></Tap>
      </View>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 418, gap: 8 }}>
        {/* TODO(API 없음): 이번 주 길드원별 피해 합계(기여 순위) API. 시안의 3줄(52px × 3 + 간격) 자리에 안내만 보인다 */}
        <View style={{ height: 172, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 }}>
          <Txt size={14} color={colors.textSecondary} align="center">기여 순위 기록이 아직 없어요</Txt>
        </View>
      </View>

      {/* 길드 채팅 (확인 요청 목록 자리, 같은 모양) */}
      <Tap onPress={onChat} to={onChat ? undefined : 'GuildChat'} label="길드 채팅 열기"
        style={{ position: 'absolute', left: 20, right: 20, top: 612, height: 64, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1.5, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 36, height: 36, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={DICON.chat} size={20} color={colors.accent} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w={700} size={14}>길드 채팅</Txt>
          <Txt size={13} color={colors.textSecondary}>길드원과 운동 이야기를 나눠 보세요</Txt>
        </View>
        <Icon d={DICON.chevronRight} size={20} color={colors.textSecondary} />
      </Tap>

      <BottomArea style={bottomSpace != null ? { bottom: bottomSpace } : undefined}>
        <PrimaryButton label="운동하러 가기" to="WorkoutSelectCard" />
      </BottomArea>
    </>
  );
}
