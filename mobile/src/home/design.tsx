// 홈 영역(app/home/) 화면이 같이 쓰는 부품. 시안 design 2/screens/Home.html · Attendance*.html에서 옮김
// (src/publish/parts/c.tsx에서 복사). 화면 로직은 각 화면 파일에 있다.
import { goalPercent, type AttendanceSummary, type DayState } from '../attendance/rules';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, ScrollView, View } from 'react-native';
import { UserAvatar } from '../guild/UserAvatar';
import { profileApi } from '../profile/api';
import Svg, { Circle, Path } from 'react-native-svg';
import { BottomArea, Icon, IMG, Img, PillButton, PrimaryButton, Tap, Txt, colors, PopIn } from '../ui/kit';
import type { Params } from '../ui/kit';
import type { ScreenName } from '../ui/routes';
import { TAB_SPACE } from '../ui/TabBar';

export const abs = (s: object) => ({ position: 'absolute' as const, ...s });
const KST_MS = 9 * 60 * 60 * 1000;

// ── 아이콘 (MingCute, 시안에서 복사) ───────────────────────────────────
export const MENU = 'M20 17.5a1.5 1.5 0 0 1 .144 2.993L20 20.5H4a1.5 1.5 0 0 1-.144-2.993L4 17.5zm0-7a1.5 1.5 0 0 1 0 3H4a1.5 1.5 0 0 1 0-3zm0-7a1.5 1.5 0 0 1 0 3H4a1.5 1.5 0 1 1 0-3z';
export const SEARCH = 'M10.5 2a8.5 8.5 0 1 0 5.262 15.176l3.652 3.652a1 1 0 0 0 1.414-1.414l-3.652-3.652A8.5 8.5 0 0 0 10.5 2M4 10.5a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0';
export const PLUS = 'M10.5 20a1.5 1.5 0 0 0 3 0v-6.5H20a1.5 1.5 0 0 0 0-3h-6.5V4a1.5 1.5 0 0 0-3 0v6.5H4a1.5 1.5 0 0 0 0 3h6.5z';
export const ARROW_UR = 'M18 4.5A1.5 1.5 0 0 1 19.5 6v8a1.5 1.5 0 0 1-3 0V9.621l-9.097 9.097a1.5 1.5 0 0 1-2.12-2.122L14.377 7.5H10a1.5 1.5 0 1 1 0-3h8Z';
export const NEXT = 'M16.06 10.94a1.5 1.5 0 0 1 0 2.12l-5.656 5.658a1.5 1.5 0 1 1-2.121-2.122L12.879 12 8.283 7.404a1.5 1.5 0 0 1 2.12-2.122l5.658 5.657Z';
export const CLOSE = 'm12 14.122 5.303 5.303a1.5 1.5 0 0 0 2.122-2.122L14.12 12l5.304-5.303a1.5 1.5 0 1 0-2.122-2.121L12 9.879 6.697 4.576a1.5 1.5 0 1 0-2.122 2.12L9.88 12l-5.304 5.304a1.5 1.5 0 1 0 2.122 2.12z';
export const BOX = 'M21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9zm-7 3h-4a1 1 0 1 0 0 2h4a1 1 0 1 0 0-2m6-10a2 2 0 0 1 2 2v3H2V5a2 2 0 0 1 2-2z';
export const LOCK = 'M6 8a6 6 0 1 1 12 0h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zm6-4a4 4 0 0 1 4 4H8a4 4 0 0 1 4-4m2 10a2 2 0 0 1-1 1.732V17a1 1 0 1 1-2 0v-1.268A2 2 0 0 1 12 12a2 2 0 0 1 2 2';
/** 불꽃 (출석한 날) */
export const FLAME = 'm11.514 2.142-1.26-.755-.24 1.449C9.632 5.124 8.069 7.25 6.345 8.744 2.97 11.67 2.231 14.85 3.276 17.475c1 2.512 3.538 4.232 6.114 4.519l.596.066c-1.474-.901-2.42-3.006-2.09-4.579.326-1.546 1.438-2.994 3.574-4.33l1.077-.672.402 1.205c.237.712.647 1.284 1.064 1.865.2.28.403.563.589.864.643 1.045.813 2.207.398 3.36-.378 1.048-1.001 1.872-1.86 2.329l.97-.108c2.418-.269 4.193-1.096 5.346-2.479C20.599 18.144 21 16.379 21 14.5c0-1.75-.719-3.554-1.567-5.055-.994-1.758-2.291-3.218-3.707-4.633-.245.49-.226.688-.73 1.475a8.146 8.146 0 0 0-3.482-4.145';
/** 불꽃 테두리 (출석 안 한 날·오늘) */
export const FLAME_LINE = 'm10.255 1.387 1.26.756a8.146 8.146 0 0 1 3.48 4.144c.222-.5.486-.985.731-1.475l.981.981C18.909 7.995 21 11.295 21 14.5c0 4.298-2.65 7.023-6.89 7.494l-1.39.154.304-1.365c.237-1.068.28-1.766.23-2.255-.06-.615-.352-1.098-.716-1.578-.348-.46-.693-.921-.969-1.43-1.135.897-1.575 1.707-1.716 2.374-.18.854.075 1.727.541 2.659l.822 1.644-1.826-.203c-2.576-.286-5.114-2.007-6.114-4.518-1.045-2.627-.306-5.806 3.07-8.732 2.24-1.941 3.426-4.458 3.909-7.357m1.332 3.3c-.762 2.14-2.225 4.09-3.932 5.569-2.911 2.523-3.172 4.844-2.52 6.48.485 1.22 1.532 2.223 2.773 2.792a4.97 4.97 0 0 1-.012-2.046c.326-1.546 1.438-2.995 3.574-4.33l1.077-.673.402 1.205c.352 1.056 1.082 1.803 1.653 2.73.628 1.02.748 2.19.62 3.358C17.842 19.117 19 17.13 19 14.5c0-2.222-1.34-4.402-2.67-6.106-.548 1.228-1.703 1.66-2.83 2.224V9c0-1.369-.557-3.038-1.913-4.312Z';
export const USERS = 'M13 13a4 4 0 0 1 4 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 2 18.5V17a4 4 0 0 1 4-4zm6 0a3 3 0 0 1 3 3v1.5a1.5 1.5 0 0 1-1.5 1.5H19v-2a4.992 4.992 0 0 0-2-4zM9.5 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9M18 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6';

// ── 홈 길드 카드 (시안 4장: 자리·크기·색이 모두 달라 자리별 값으로 둔다) ─────
export type CardSlot = {
  left: number; top: number; height: number; photoH: number; bg: string; photoBg: string; photoText: string;
  nameColor: string; subColor: string; border?: string;
};
// 2026-12-02: 색은 #000000·#B9FD50만 → 라임 카드(검정 사진 칸)와 검정 카드(라임 테두리·라임 사진 칸)를 엇갈려 둔다
const LIME_CARD = { bg: colors.accent, photoBg: '#000000', photoText: colors.accent, nameColor: '#000000', subColor: '#000000' };
const BLACK_CARD = { bg: '#000000', border: colors.accent, photoBg: colors.accent, photoText: '#000000', nameColor: colors.text, subColor: colors.textSecondary };
export const CARD_SLOTS: CardSlot[] = [
  { left: 16, top: 250, height: 238, photoH: 104, ...LIME_CARD },
  { left: 200, top: 250, height: 222, photoH: 88, ...BLACK_CARD },
  { left: 16, top: 498, height: 248, photoH: 114, ...BLACK_CARD },
  { left: 200, top: 482, height: 264, photoH: 130, ...LIME_CARD },
];

/** 시안 길드 카드 한 장. 카드 전체를 누르면 onPress. arrow면 시안 4번째 카드처럼 오른쪽 아래 검은 화살표 버튼. */
const BOOKMARK_FILL = 'M4 5a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v16.028c0 1.22-1.38 1.93-2.372 1.221L12 18.229l-5.628 4.02c-.993.71-2.372 0-2.372-1.22z'; // MingCute bookmark_fill

/** 길드 대표 사진 data URL (GET /guilds/{id}/image). 홈을 다시 열 때 또 받지 않게 기억해 둔다. 없으면 null */
const guildImageCache = new Map<string, string | null>();
function useGuildImage(guildId: string | undefined) {
  const [uri, setUri] = useState<string | null>(() => (guildId ? guildImageCache.get(guildId) ?? null : null));
  useEffect(() => {
    if (!guildId) { setUri(null); return; }
    if (guildImageCache.has(guildId)) { setUri(guildImageCache.get(guildId) ?? null); return; }
    let alive = true;
    void profileApi.guildImage(guildId).catch(() => null).then((u) => {
      guildImageCache.set(guildId, u);
      if (alive) setUri(u);
    });
    return () => { alive = false; };
  }, [guildId]);
  return uri;
}

export function GuildCard({ slot, name, sub, count, label, onPress, arrow, photo = '', bookmarked = false, guildId, memberCount, members, art }: {
  slot: CardSlot; name: string; sub: string; count?: string; label: string; onPress: () => void; arrow?: boolean; photo?: string;
  /** 저장한 길드면 사진 칸 오른쪽 위에 북마크 표시 (src/guild/bookmarks.ts) */
  bookmarked?: boolean;
  /** 길드 대표 사진을 서버에서 받아 사진 칸에 그린다 (2026-12-07) */
  guildId?: string;
  /** 길드원 수만큼(최대 3) 동그라미를 그린다. members가 있으면 실제 프로필 사진·첫 글자 */
  memberCount?: number;
  members?: { userId: string; nickname: string }[];
  /** 사진 칸에 그릴 앱 그림 (예: 보스 카드의 boss_reaper) */
  art?: Parameters<typeof Img>[0]['src'];
}) {
  const c = slot;
  const image = useGuildImage(guildId);
  const faces = members ? members.slice(0, 3) : null;
  const dots = Math.min(Math.max(memberCount ?? 0, 0), 3);
  return (
    <Tap label={label} onPress={onPress} style={{ position: 'absolute', left: c.left, top: c.top, width: 174, height: c.height, padding: 8, borderRadius: 22, backgroundColor: c.bg, borderWidth: c.border ? 1.5 : 0, borderColor: c.border }}>
      <View style={{ width: '100%', height: c.photoH, borderRadius: 16, backgroundColor: c.photoBg, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
        {/* 길드 대표 사진 (없으면 길드 이름 첫 글자) */}
        {art
          ? <Img src={art} style={{ width: c.photoH, height: c.photoH }} />
          : image
          ? <Image source={{ uri: image }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} resizeMode="cover" accessibilityIgnoresInvertColors />
          : photo
            ? <Txt w={600} size={13} color={c.photoText} style={{ opacity: 0.7 }}>{photo}</Txt>
            : <Txt face="display" size={Math.round(c.photoH * 0.42)} color={c.photoText} style={{ opacity: 0.85 }}>{name.slice(0, 1)}</Txt>}
        {bookmarked && (
          <View style={{ position: 'absolute', right: 8, top: 8, width: 28, height: 28, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={BOOKMARK_FILL} size={14} color={colors.onAccent} />
          </View>
        )}
      </View>
      <View style={{ flexGrow: 1, paddingTop: 10, paddingHorizontal: 6, paddingBottom: 4, gap: 2 }}>
        <Txt w={700} size={17} color={c.nameColor} numberOfLines={1}>{name}</Txt>
        <Txt size={13} color={c.subColor} numberOfLines={1}>{sub}</Txt>
        <View style={{ marginTop: 'auto', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          {count != null ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ flexDirection: 'row' }}>
                {faces
                  ? faces.map((m, i) => (
                    <UserAvatar key={m.userId} userId={m.userId} name={m.nickname} size={24} border={c.bg} style={{ marginLeft: i ? -8 : 0 }} />
                  ))
                  : ['#636366', '#8E8E93', '#3A3A3C'].slice(0, dots).map((bg, i) => (
                    <View key={i} style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: bg, borderWidth: 2, borderColor: c.bg, marginLeft: i ? -8 : 0 }} />
                  ))}
              </View>
              <Txt w={600} size={13} color={c.nameColor}>{count}</Txt>
            </View>
          ) : <View />}
          {arrow && (
            <View style={{ width: 40, height: 40, borderRadius: 999, backgroundColor: c.border ? colors.accent : '#000000', alignItems: 'center', justifyContent: 'center' }}>
              <Icon d={ARROW_UR} size={18} color={c.border ? '#000000' : colors.accent} />
            </View>
          )}
        </View>
      </View>
    </Tap>
  );
}

// ── 아래에서 올라오는 시트·가운데 팝업 (transparentModal 화면과 홈의 길드 가입 시트) ──
/** 시안 출석 완료 시트 모양 (surface, 위 모서리 28). */
export function Sheet({ children, label, style }: { children: ReactNode; label: string; style?: object }) {
  return (
    <PopIn kind="sheet" accessibilityViewIsModal accessibilityLabel={label} style={[abs({ left: 0, right: 0, bottom: 0, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 48, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.popup, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }), style]}>
      {children}
    </PopIn>
  );
}

/** 닫기 X (시트·팝업 오른쪽 위). */
export function CloseX({ onPress, size = 18, color = colors.textSecondary, style }: { onPress: () => void; size?: number; color?: string; style?: object }) {
  return (
    <Tap label="닫기" onPress={onPress} style={[abs({ right: 12, top: 12, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }), style]}>
      <Icon d={CLOSE} size={size} color={color} />
    </Tap>
  );
}

// ── 출석 (Attendance · AttendanceDone · AttendanceNoGuild · AttendancePopup) ─────
// 출석 기준 (2026-12-02): 앱에 들어와 출석 팝업의 '출석 체크하기'를 누른 날.
// 기록은 기기에 저장한다 (src/attendance/store.ts). TODO(API 없음): 서버 출석 API·길드원 출석 API.
const DAYS = ['월', '화', '수', '목', '금', '토', '일'];
const DAY_LABEL: Record<DayState, string> = { done: '출석', miss: '출석 안 함', today: '오늘, 아직 출석 안 함', future: '아직 오지 않은 날' };

/** 요일별 출석 줄. box = 칸 크기 (출석 현황 34, 팝업 30). states가 없으면(불러오는 중) 오늘만 점선 */
export function WeekRow({ box, states, style }: { box: number; states?: DayState[]; style?: object }) {
  const today = (new Date(Date.now() + KST_MS).getUTCDay() + 6) % 7; // 월 0 … 일 6
  const week = states ?? DAYS.map((_, i): DayState => (i === today ? 'today' : i < today ? 'miss' : 'future'));
  return (
    <View style={[{ flexDirection: 'row', justifyContent: 'space-between' }, style]}>
      {week.map((s, i) => (
        <View key={DAYS[i]} accessible accessibilityLabel={`${DAYS[i]}요일 ${DAY_LABEL[s]}`} style={{ alignItems: 'center', gap: 4 }}>
          <View
            style={[
              { width: box, height: box, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
              s === 'done' && { backgroundColor: '#000000', borderWidth: 1.5, borderColor: colors.accent },
              (s === 'miss' || s === 'future') && { backgroundColor: colors.surface2 },
              s === 'today' && { borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.textDisabled },
            ]}
          >
            {s === 'done'
              ? <Icon d={FLAME} size={20} color={colors.accent} />
              : <Icon d={FLAME_LINE} size={18} color={s === 'today' ? colors.textTertiary : colors.borderStrong} />}
          </View>
          <Txt size={13} color={colors.textTertiary}>{DAYS[i]}</Txt>
        </View>
      ))}
    </View>
  );
}

// 출석 현황 본문. 2026-12-07 이시은 요청: 참고 이미지(출석체크 3일차 화면) 배치를 최대한 똑같이, 색은 우리 검정·라임.
// 뒤로 → 'N일차 출석체크' 제목 + 진행중 배지 → 오른쪽 빛나는 동그라미(이번 달 출석) → 5일 동그라미 줄 → 목표 카드 → 목록 → 아래 큰 버튼.
// 포인트·광고·배수(X2)·카드 뒤집기는 우리 서비스·MVP에 없어 넣지 않았다. 출석 체크 자체는 앱 진입 팝업에서만 한다.
const DAY_CHIP = 60; // 5일 동그라미 크기

/** 캐릭터 얼굴만 보이게 위쪽 기준으로 잘라 그린다 (그림 비율 385×601) */
export function Face({ src, size, dim = false, zoom = 1.7 }: { src: keyof typeof IMG; size: number; dim?: boolean; zoom?: number }) {
  const w = size * zoom; // 얼굴이 동그라미를 채우도록 키워서 위쪽만 보인다
  return (
    <View style={{ width: size, height: size, borderRadius: 999, overflow: 'hidden', alignItems: 'center', opacity: dim ? 0.3 : 1 }}>
      <Img src={src} fit="stretch" style={{ width: w, height: w * 601 / 385, marginTop: -size * 0.12 }} />
    </View>
  );
}

/** 연속 출석 'N일차' 동그라미 5개에 들어갈 날. 오늘 앞뒤로 보여 준다 (연속 출석 기록만으로 계산, 지어낸 값 없음) */
export type StreakDay = { day: number; state: 'done' | 'today' | 'todayDone' | 'future' };
export function streakDays(summary: AttendanceSummary | null | undefined, count = 5): StreakDay[] {
  const attended = !!summary?.attendedToday;
  const current = summary ? (attended ? summary.streak : summary.streak + 1) : 1; // 오늘이 연속 며칠째인지
  const start = Math.max(1, current - 2);
  return Array.from({ length: count }, (_, i) => {
    const day = start + i;
    if (day < current) return { day, state: 'done' };
    if (day === current) return { day, state: attended ? 'todayDone' : 'today' };
    return { day, state: 'future' };
  });
}

/** 동그라미 하나: 완료 = 라임 테두리, 오늘(아직) = 아래쪽만 라임으로 차오름, 앞으로 = 회색 */
function StreakChip({ d, face }: { d: StreakDay; face: keyof typeof IMG }) {
  const done = d.state === 'done' || d.state === 'todayDone';
  const today = d.state === 'today' || d.state === 'todayDone';
  const label = d.state === 'done' ? '완료' : d.state === 'todayDone' ? '오늘완료' : d.state === 'today' ? '오늘' : `${d.day}일`;
  return (
    <View accessible accessibilityLabel={`${d.day}일차, ${label}`} style={{ width: DAY_CHIP + 8, alignItems: 'center', gap: 10 }}>
      <View style={{ height: 12, justifyContent: 'flex-end' }}>
        {today ? <Svg width={14} height={10} viewBox="0 0 14 10"><Path d="M0 0 H14 L7 10 Z" fill={colors.accent} /></Svg> : null}
      </View>
      <View style={[{
        width: DAY_CHIP, height: DAY_CHIP, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
        backgroundColor: done ? colors.accentSoft : colors.surface2,
        borderWidth: 3, borderColor: done || today ? colors.accent : colors.border,
      }, today && FACE_GLOW]}>
        {/* 오늘 아직이면 아래쪽 40%만 라임으로 (참고 이미지의 '오전완료' 차오른 모양) */}
        {d.state === 'today' ? <View style={abs({ left: 0, right: 0, bottom: 0, height: '40%', backgroundColor: colors.accent, opacity: 0.85 })} /> : null}
        {/* 캐릭터 얼굴 대신 불꽃 아이콘 (2026-12-07 이시은 요청) */}
        <Icon d={done ? FLAME : FLAME_LINE} size={30} color={d.state === 'today' ? '#FFFFFF' : done ? colors.accent : colors.textDisabled} />
      </View>
      <Txt w={today ? 700 : 600} size={15} color={today ? colors.accent : done ? colors.textSecondary : colors.textTertiary}>{label}</Txt>
    </View>
  );
}

/** 아이콘 동그라미 + 작은 설명 + 굵은 제목 + 오른쪽 알약 버튼 한 줄 (참고 이미지 목록) */
function ActionRow({ icon, caption, title, action }: { icon: string; caption: string; title: string; action: ReactNode }) {
  return (
    <View style={{ minHeight: 84, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
      <View style={{ width: 60, height: 60, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={icon} size={28} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt size={14} color={colors.textSecondary}>{caption}</Txt>
        <Txt w={600} size={19}>{title}</Txt>
      </View>
      {action}
    </View>
  );
}

export function AttendanceBody({ noGuild = false, guildId, summary, goal, goalAnswer, onEditGoal, avatar }: {
  noGuild?: boolean; guildId?: string | null; summary?: AttendanceSummary | null; goal?: number | null;
  /** 온보딩 질문 3 답 ('3~4회' 등). 없으면 '주간 목표 정하기' */
  goalAnswer?: string | null; onEditGoal?: () => void;
  avatar?: keyof typeof IMG;
}) {
  const rank: { to: ScreenName; params?: Params } = guildId ? { to: 'GuildDetail', params: { id: guildId } } : { to: 'GuildHome' };
  const n = (v: number | undefined) => (v == null ? '—' : String(v));
  const pct = summary ? goalPercent(summary.weekCount, goal ?? null) : null;
  const face = avatar ?? 'char_boy_chibi';
  const days = streakDays(summary);
  const current = summary ? (summary.attendedToday ? summary.streak : summary.streak + 1) : null;

  return (
    <>
      <ScrollView style={abs({ left: 0, right: 0, top: 0, bottom: 0 })} contentContainerStyle={{ paddingTop: 108, paddingBottom: TAB_SPACE + 60 + 48, paddingHorizontal: 20, gap: 28 }} showsVerticalScrollIndicator={false}>
        {/* 제목 + 진행중 배지 / 오른쪽 빛나는 동그라미 */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ flex: 1, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <Txt face="display" size={30} accessibilityRole="header">출석체크 {current ?? '—'}일차</Txt>
              {summary ? (
                <View style={{ height: 30, paddingHorizontal: 10, borderRadius: 8, backgroundColor: summary.attendedToday ? colors.accent : colors.accentSoft, justifyContent: 'center' }}>
                  <Txt w={700} size={14} color={summary.attendedToday ? colors.onAccent : colors.accent}>{summary.attendedToday ? '오늘 완료' : '진행중'}</Txt>
                </View>
              ) : null}
            </View>
            <Txt size={15} lh={1.45} color={colors.textSecondary}>{summary?.attendedToday ? '내일도 출석하고\n연속 기록을 이어가요.' : '오늘 출석하고\n연속 기록을 이어가요.'}</Txt>
          </View>
          {/* 이번 달 출석 일수 (참고 이미지 '50P' 동그라미 자리) */}
          <View accessible accessibilityLabel={`이번 달 ${n(summary?.monthCount)}일 출석`} style={{ width: 104, alignItems: 'center' }}>
            <View style={[{ width: 96, height: 96, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }, FACE_GLOW]}>
              <Txt face="display" size={30} color={colors.accent}>{n(summary?.monthCount)}일</Txt>
            </View>
            <View style={{ marginTop: -14, height: 28, paddingHorizontal: 12, borderRadius: 999, backgroundColor: colors.popup, borderWidth: 1, borderColor: colors.accent, justifyContent: 'center' }}>
              <Txt w={700} size={13} color={colors.accent}>이번 달 출석</Txt>
            </View>
          </View>
        </View>

        {/* 연속 출석 5일 동그라미 */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginHorizontal: -4 }}>
          {days.map((d) => <StreakChip key={d.day} d={d} face={face} />)}
        </View>

        {/* 주간 목표 카드 (참고 이미지 '랜덤 보너스 받기' 카드 자리, 반투명 유리 카드) */}
        <View style={{ minHeight: 112, paddingHorizontal: 20, paddingVertical: 18, borderRadius: 24, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
          <View style={{ width: 60, height: 60, alignItems: 'center', justifyContent: 'center' }}>
            <Svg width={60} height={60} viewBox="0 0 60 60" style={abs({ left: 0, top: 0 })} aria-hidden>
              <Circle cx={30} cy={30} r={GOAL_R} fill="none" stroke={colors.surface2} strokeWidth={6} />
              {pct ? <Circle cx={30} cy={30} r={GOAL_R} fill="none" stroke={colors.accent} strokeWidth={6} strokeLinecap="round"
                strokeDasharray={`${(pct / 100) * GOAL_LEN} ${GOAL_LEN}`} transform="rotate(-90 30 30)" /> : null}
            </Svg>
            <Txt w={700} size={14} color={colors.accent}>{pct == null ? '—' : `${pct}%`}</Txt>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={{ height: 24, paddingHorizontal: 8, borderRadius: 6, backgroundColor: colors.accentSoft, justifyContent: 'center' }}>
                <Txt w={700} size={12} color={colors.accent}>이번 주</Txt>
              </View>
              <Txt size={14} color={colors.textSecondary}>{n(summary?.weekCount)}일 출석</Txt>
            </View>
            <Txt w={600} size={17} numberOfLines={1}>{goalAnswer ? `주 ${goalAnswer} 운동` : '목표를 정해 보세요'}</Txt>
          </View>
          {onEditGoal && summary ? <PillButton label={goalAnswer ? '바꾸기' : '정하기'} onPress={onEditGoal} /> : null}
        </View>

        {/* 목록 */}
        <View style={{ gap: 8 }}>
          {noGuild
            ? <ActionRow icon={USERS} caption="길드에 가입하면 비교할 수 있어요" title="길드 출석 레이스" action={<PillButton label="길드 찾기" to="GuildHome" />} />
            : <ActionRow icon={USERS} caption="이번 주 길드원과 비교" title="길드 출석 레이스" action={<PillButton label="순위 보기" to={rank.to} params={rank.params} />} />}
          <ActionRow icon={FLAME} caption="지난 운동을 돌아봐요" title="운동 기록 보기" action={<PillButton label="기록 보기" to="WorkoutRecord" />} />
        </View>
      </ScrollView>

      {/* 2026-12-07 이시은 요청: 출석은 하단 바 탭이 되어 뒤로가기를 빼고, 버튼은 바 위에 고정한 채 내용만 스크롤한다 */}
      {/* 아래 큰 버튼 (참고 이미지 '방문만 해도 1P 적립' 자리). 출석 체크는 앱 진입 팝업에서만 한다 (2026-12-02) */}
      <BottomArea style={{ bottom: TAB_SPACE }}><PrimaryButton label="운동하러 가기" to="WorkoutSelectCard" /></BottomArea>
    </>
  );
}

const GOAL_R = 25;
const GOAL_LEN = 2 * Math.PI * GOAL_R;
// 웹·새 아키텍처 RN에서 그려지는 라임 빛 (회색 안드로이드 그림자 대신)
export const FACE_GLOW = { boxShadow: '0 0 24px rgba(185, 253, 80, 0.35)' } as object;

// ── 캐릭터 그림 (가입 때 고른 avatarId: src/onboarding/draft.tsx AVATARS와 같은 값) ──
const AVATAR_IMG: Record<string, keyof typeof IMG> = { AVATAR_PANTS: 'char_boy_chibi', AVATAR_SKIRT: 'char_girl_chibi' };
export const avatarImg = (avatarId: string | null | undefined): keyof typeof IMG => (avatarId && AVATAR_IMG[avatarId]) || 'char_boy_chibi';
const isSkirt = (avatarId: string | null | undefined) => avatarId === 'AVATAR_SKIRT';
/** 내 정보의 큰 캐릭터 그림 (대검을 멘 모습) */
export const heroImg = (avatarId: string | null | undefined): keyof typeof IMG => (isSkirt(avatarId) ? 'char_girl_sword' : 'char_boy_sword');
/** 리플레이 공격 장면 (발차기) */
export const attackImg = (avatarId: string | null | undefined): keyof typeof IMG => (isSkirt(avatarId) ? 'girl_kick' : 'boy_kick');

// ── KST 날짜 계산 (서버의 일일 상한·기간 조회가 KST 기준, API.md 공통 규칙. src/home/parts.tsx에서 옮김) ──
export const kstDateKey = (d: Date) => new Date(d.getTime() + KST_MS).toISOString().slice(0, 10);
/** offset 0 = 이번 주. 월요일~일요일 KST 날짜 7개 */
export function kstWeek(offset: number, now = new Date()): string[] {
  const kst = new Date(now.getTime() + KST_MS);
  const dow = (kst.getUTCDay() + 6) % 7; // 월 0 … 일 6
  const monday = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - dow + offset * 7);
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 86400000).toISOString().slice(0, 10));
}
/** '3주차' (그 주 월요일이 속한 달 기준) */
export function weekOfMonth(mondayKey: string) {
  const d = Number(mondayKey.slice(8, 10));
  return Math.floor((d - 1) / 7) + 1;
}
/** 'YYYY-MM-DD' → [년, 월, 일] */
export const ymd = (key: string) => key.split('-').map(Number) as [number, number, number];
export const kstTime = (iso: string) => {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const k = new Date(t + KST_MS);
  return `${String(k.getUTCHours()).padStart(2, '0')}:${String(k.getUTCMinutes()).padStart(2, '0')}`;
};
export const kstShort = (iso: string) => {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const k = new Date(t + KST_MS);
  return `${k.getUTCMonth() + 1}/${k.getUTCDate()} ${kstTime(iso)}`;
};

// ── 운동 기록 한 줄 (시안 WorkoutRecord '오늘' 목록 모양. 홈·운동 기록이 같이 쓴다) ──
/** 상태 글자 색 (src/game/rules.ts Tone). 위험 색은 DESIGN.md 2절 danger 제안값 */
export const TONE_COLOR = { lime: colors.accent, warn: colors.warning, danger: '#FF8080', muted: colors.textTertiary } as const;

export function RecordRow({ title, sub, chip, chipColor, label, onPress, divider }: {
  title: string; sub: string; chip: string; chipColor: string; label: string; onPress: () => void; divider?: boolean;
}) {
  return (
    <>
      {divider && <View style={{ height: 1, marginLeft: 16, backgroundColor: colors.border }} />}
      <Tap label={label} onPress={onPress} style={{ minHeight: 60, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flexGrow: 1, flexShrink: 1, gap: 2 }}>
          <Txt w={600} size={15}>{title}</Txt>
          <Txt size={13} color={colors.textTertiary}>{sub}</Txt>
        </View>
        <Txt w={600} size={13} color={chipColor}>{chip}</Txt>
        <Icon d={NEXT} size={16} color={colors.textDisabled} />
      </Tap>
    </>
  );
}
