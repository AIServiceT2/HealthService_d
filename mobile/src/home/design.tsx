// 홈 영역(app/home/) 화면이 같이 쓰는 부품. 시안 design 2/screens/Home.html · Attendance*.html에서 옮김
// (src/publish/parts/c.tsx에서 복사). 화면 로직은 각 화면 파일에 있다.
import { goalPercent, type AttendanceSummary, type DayState } from '../attendance/rules';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, View } from 'react-native';
import { UserAvatar } from '../guild/UserAvatar';
import { profileApi } from '../profile/api';
import Svg, { Circle, Path, Text as SvgText } from 'react-native-svg';
import { BackButton, Icon, IMG, Img, Tap, Txt, colors, familyOf, PopIn } from '../ui/kit';
import type { Params } from '../ui/kit';
import type { ScreenName } from '../ui/routes';

export const abs = (s: object) => ({ position: 'absolute' as const, ...s });
const KST_MS = 9 * 60 * 60 * 1000;

// ── 아이콘 (MingCute, 시안에서 복사) ───────────────────────────────────
export const MENU = 'M20 18a1 1 0 0 1 .117 1.993L20 20H4a1 1 0 0 1-.117-1.993L4 18zm0-7a1 1 0 1 1 0 2H4a1 1 0 1 1 0-2zm0-7a1 1 0 1 1 0 2H4a1 1 0 0 1 0-2z';
export const SEARCH = 'M10.5 2a8.5 8.5 0 1 0 5.262 15.176l3.652 3.652a1 1 0 0 0 1.414-1.414l-3.652-3.652A8.5 8.5 0 0 0 10.5 2M4 10.5a6.5 6.5 0 1 1 13 0 6.5 6.5 0 0 1-13 0';
export const PLUS = 'M11 20a1 1 0 1 0 2 0v-7h7a1 1 0 1 0 0-2h-7V4a1 1 0 1 0-2 0v7H4a1 1 0 1 0 0 2h7z';
export const ARROW_UR = 'M18 5a1 1 0 0 1 1 1v8a1 1 0 1 1-2 0V8.414l-9.95 9.95a1 1 0 0 1-1.414-1.414L15.586 7H10a1 1 0 1 1 0-2h8Z';
export const NEXT = 'M15.707 11.293a1 1 0 0 1 0 1.414l-5.657 5.657a1 1 0 1 1-1.414-1.414l4.95-4.95-4.95-4.95a1 1 0 0 1 1.414-1.414l5.657 5.657Z';
export const CLOSE = 'm12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414z';
export const BOX = 'M20 3a2 2 0 0 1 1.995 1.85L22 5v4h-1v10a2 2 0 0 1-1.85 1.995L19 21H5a2 2 0 0 1-1.995-1.85L3 19V9H2V5a2 2 0 0 1 1.85-1.995L4 3zm-1 6H5v10h14zm-5 4a1 1 0 1 1 0 2h-4a1 1 0 1 1 0-2zm6-8H4v2h16z';
export const LOCK = 'M12 2a6 6 0 0 1 5.996 5.775L18 8h1a2 2 0 0 1 1.995 1.85L21 10v10a2 2 0 0 1-1.85 1.995L19 22H5a2 2 0 0 1-1.995-1.85L3 20V10a2 2 0 0 1 1.85-1.995L5 8h1a6 6 0 0 1 6-6m7 8H5v10h14zm-7 2a2 2 0 0 1 1.134 3.647l-.134.085V17a1 1 0 0 1-1.993.117L11 17v-1.268A2 2 0 0 1 12 12m0-8a4 4 0 0 0-4 4h8a4 4 0 0 0-4-4';
/** 불꽃 (출석한 날) */
export const FLAME = 'm11.514 2.142-1.26-.755-.24 1.449C9.632 5.124 8.069 7.25 6.345 8.744 2.97 11.67 2.231 14.85 3.276 17.475c1 2.512 3.538 4.232 6.114 4.519l.596.066c-1.474-.901-2.42-3.006-2.09-4.579.326-1.546 1.438-2.994 3.574-4.33l1.077-.672.402 1.205c.237.712.647 1.284 1.064 1.865.2.28.403.563.589.864.643 1.045.813 2.207.398 3.36-.378 1.048-1.001 1.872-1.86 2.329l.97-.108c2.418-.269 4.193-1.096 5.346-2.479C20.599 18.144 21 16.379 21 14.5c0-1.75-.719-3.554-1.567-5.055-.994-1.758-2.291-3.218-3.707-4.633-.245.49-.226.688-.73 1.475a8.146 8.146 0 0 0-3.482-4.145';
/** 불꽃 테두리 (출석 안 한 날·오늘) */
const FLAME_LINE = 'm10.255 1.387 1.26.756a8.146 8.146 0 0 1 3.48 4.144c.222-.5.486-.985.731-1.475l.981.981C18.909 7.995 21 11.295 21 14.5c0 4.298-2.65 7.023-6.89 7.494l-1.39.154.304-1.365c.237-1.068.28-1.766.23-2.255-.06-.615-.352-1.098-.716-1.578-.348-.46-.693-.921-.969-1.43-1.135.897-1.575 1.707-1.716 2.374-.18.854.075 1.727.541 2.659l.822 1.644-1.826-.203c-2.576-.286-5.114-2.007-6.114-4.518-1.045-2.627-.306-5.806 3.07-8.732 2.24-1.941 3.426-4.458 3.909-7.357m1.332 3.3c-.762 2.14-2.225 4.09-3.932 5.569-2.911 2.523-3.172 4.844-2.52 6.48.485 1.22 1.532 2.223 2.773 2.792a4.97 4.97 0 0 1-.012-2.046c.326-1.546 1.438-2.995 3.574-4.33l1.077-.673.402 1.205c.352 1.056 1.082 1.803 1.653 2.73.628 1.02.748 2.19.62 3.358C17.842 19.117 19 17.13 19 14.5c0-2.222-1.34-4.402-2.67-6.106-.548 1.228-1.703 1.66-2.83 2.224V9c0-1.369-.557-3.038-1.913-4.312Z';
const USERS = 'M13 13a4 4 0 0 1 4 4v2a1 1 0 1 1-2 0v-2a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2a1 1 0 1 1-2 0v-2a4 4 0 0 1 4-4zm6 0a3 3 0 0 1 3 3v2a1 1 0 1 1-2 0v-2a1 1 0 0 0-1-1h-1.416a5.02 5.02 0 0 0-1.583-2zM9.5 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9M18 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6M9.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 8a1 1 0 1 0 0 2 1 1 0 0 0 0-2';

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
    <PopIn kind="sheet" accessibilityViewIsModal accessibilityLabel={label} style={[abs({ left: 0, right: 0, bottom: 0, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 48, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center' }), style]}>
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

const RING_R = 40;
const RING_LEN = 2 * Math.PI * RING_R;

/**
 * 출석 현황 화면 내용. noGuild면 레이스 대신 '가입된 길드가 없습니다' 카드.
 * guildId를 알면 '순위 보기'가 내 길드 상세로, 모르면 길드 홈으로 간다.
 * summary가 없으면(불러오는 중·실패) 숫자는 '—'.
 */
export function AttendanceBody({ noGuild = false, guildId, summary, goal, goalAnswer, onEditGoal, avatar }: {
  noGuild?: boolean; guildId?: string | null; summary?: AttendanceSummary | null; goal?: number | null;
  /** 온보딩 질문 3 답 ('3~4회' 등). 없으면 '주간 목표 정하기' */
  goalAnswer?: string | null; onEditGoal?: () => void;
  avatar?: keyof typeof IMG;
}) {
  const rank: { to: ScreenName; params?: Params } = guildId ? { to: 'GuildDetail', params: { id: guildId } } : { to: 'GuildHome' };
  const n = (v: number | undefined) => (v == null ? '—' : String(v));
  const pct = summary ? goalPercent(summary.weekCount, goal ?? null) : null;
  const filled = summary ? (summary.weekCount / 7) * RING_LEN : 0;
  return (
    <>
      <BackButton />
      <Txt w={700} size={17} align="center" accessibilityRole="header" style={abs({ left: 72, right: 72, top: 60 })}>출석 현황</Txt>

      {/* 이번 달 요약 */}
      <View style={abs({ left: 20, right: 84, top: 112, gap: 6 })}>
        <Txt size={13} color={colors.textSecondary}>
          이번 달 출석 <Txt w={700} size={13} color={colors.accent}>{n(summary?.monthCount)}일</Txt>{'  |  '}연속 <Txt w={700} size={13} color={colors.accent}>{n(summary?.streak)}일</Txt>
        </Txt>
        {/* 주간 목표: 온보딩 질문 3 답. 정하지 않았으면 여기서 정한다 (2026-12-06) */}
        {summary === undefined || summary === null ? null : goalAnswer ? (
          <Tap label={`주간 목표 주 ${goalAnswer} 운동하기, 바꾸기`} onPress={onEditGoal} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
            <Txt face="display" size={20}>주 {goalAnswer} 운동하기</Txt>
            {onEditGoal ? <Txt size={13} color={colors.textTertiary}>바꾸기</Txt> : null}
          </Tap>
        ) : (
          <Tap label="주간 목표 정하기" onPress={onEditGoal} style={{ alignSelf: 'flex-start', height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Txt w={700} size={14} color={colors.onAccent}>주간 목표 정하기</Txt>
            <Icon d={NEXT} size={16} color={colors.onAccent} />
          </Tap>
        )}
      </View>
      {/* 캐릭터 얼굴 (object-position: top → 위쪽 기준으로 잘라 보임) */}
      <View style={abs({ right: 20, top: 106, width: 48, height: 48, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surface2 })}>
        <Img src={avatar ?? 'char_boy_chibi'} fit="stretch" style={{ width: 48, height: 48 * 601 / 385 }} />
      </View>

      {/* 이번 주 출석 카드 */}
      <View style={abs({ left: 20, right: 20, top: 172, padding: 18, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 16 })}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18 }}>
          <Svg width={100} height={100} viewBox="0 0 100 100" accessibilityLabel={`이번 주 7일 중 ${n(summary?.weekCount)}일 출석`}>
            <Circle cx={50} cy={50} r={RING_R} fill="none" stroke={colors.surface2} strokeWidth={14} />
            {filled > 0 && (
              <Circle
                cx={50} cy={50} r={RING_R} fill="none" stroke={colors.accent} strokeWidth={14} strokeLinecap="round"
                strokeDasharray={`${filled} ${RING_LEN}`} transform="rotate(-90 50 50)"
              />
            )}
          </Svg>
          <View style={{ gap: 2 }}>
            <Txt w={600} size={13} color={colors.textTertiary}>이번 주 출석</Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
              <Txt w={700} size={34} ls={-0.5} color={colors.accent}>{n(summary?.weekCount)}</Txt>
              <Txt w={600} size={17} color={colors.textTertiary}>/7일</Txt>
            </View>
            {/* 주간 목표가 없으면 '—%' 대신 안내 문구, 불러오는 중이면 그렇게 쓴다 (2026-12-07) */}
            <Txt size={13} color={colors.textTertiary}>{!summary ? '불러오는 중' : pct == null ? '목표를 정하면 달성률이 보여요' : `목표 달성률 ${pct}%`}</Txt>
          </View>
        </View>
        <WeekRow box={34} states={summary?.week} />
      </View>

      {/* 구분선: 회색 띠 대신 검정 바탕 위 얇은 선 (바탕은 완전 검정) */}
      <View style={abs({ left: 20, right: 20, top: 391, height: 1, backgroundColor: colors.surface2 })} />

      {noGuild ? (
        <>
          <View style={abs({ left: 20, right: 20, top: 414, gap: 4 })}>
            <Txt w={700} size={17}>길드 출석 레이스</Txt>
            <Txt size={13} color={colors.textSecondary}>이번 주 길드원과 출석을 비교합니다</Txt>
          </View>
          {/* 길드 없음 안내 */}
          <View style={abs({ left: 20, right: 20, top: 476, paddingTop: 28, paddingHorizontal: 20, paddingBottom: 24, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 8 })}>
            <View style={{ width: 56, height: 56, borderRadius: 999, backgroundColor: colors.surface2, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
              <Icon d={USERS} size={28} color={colors.textSecondary} />
            </View>
            <Txt w={700} size={16} align="center">가입된 길드가 없습니다</Txt>
            <Txt size={13} lh={1.5} color={colors.textSecondary} align="center">길드에 가입하면 길드원과 함께{'\n'}이번 주 출석을 비교할 수 있습니다.</Txt>
            <Tap to="Home" replace style={{ marginTop: 12, height: 44, paddingHorizontal: 20, borderRadius: 999, backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.borderStrong, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Txt w={700} size={14}>나에게 맞는 길드 찾으러 가기</Txt>
              <Icon d={NEXT} size={16} color={colors.text} />
            </Tap>
          </View>
        </>
      ) : (
        <>
          <View style={abs({ left: 20, right: 20, top: 414, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' })}>
            <View style={{ gap: 4 }}>
              <Txt w={700} size={17}>길드 출석 레이스</Txt>
              <Txt size={13} color={colors.textSecondary}>이번 주 길드원과 출석을 비교합니다</Txt>
            </View>
            <Tap to={rank.to} params={rank.params} style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}><Txt size={13} color={colors.textSecondary}>순위 보기</Txt><Icon d={NEXT} size={14} color={colors.textSecondary} /></Tap>
          </View>
          <RaceTrack weekCount={summary?.weekCount ?? 0} />
        </>
      )}

      {/* 2026-12-02 이시은: 출석은 앱에 들어올 때 뜨는 팝업에서만 한다 → 이 화면 아래 '오늘 출석하기' 버튼은 없앴다 (기록 확인 전용) */}
    </>
  );
}

const TRACK = 'M330 170 H90 A70 70 0 0 1 90 30 H300';
// 트랙에서 '나'가 가는 길: 출발선 앞(225,170) → 왼쪽 → 반원 → 위쪽 GOAL(300,30). 이번 주 출석 일수 / 7 만큼 간다.
const LEG1 = 225 - 90; // 아래 직선
const LEG2 = Math.PI * 70; // 왼쪽 반원
const LEG3 = 300 - 90; // 위 직선
function trackPoint(f: number): [number, number] {
  let d = Math.max(0, Math.min(1, f)) * (LEG1 + LEG2 + LEG3);
  if (d <= LEG1) return [225 - d, 170];
  d -= LEG1;
  if (d <= LEG2) { const a = Math.PI / 2 + d / 70; return [90 + 70 * Math.cos(a), 100 + 70 * Math.sin(a)]; }
  return [90 + (d - LEG2), 30];
}
// TODO(API 없음): 길드원 출석 기록 API가 없어 다른 길드원 말은 그리지 않고 '나'만 둔다.

/** 길드 출석 레이스 트랙 (시안 svg 350×200, left 20 top 474) */
function RaceTrack({ weekCount }: { weekCount: number }) {
  const [x, y] = trackPoint(weekCount / 7);
  const left = 20 + x - 19;
  const top = 474 + y - 19;
  return (
    <>
      <Svg width={350} height={200} viewBox="0 0 350 200" accessibilityLabel={`길드 출석 레이스. 나는 이번 주 ${weekCount}일 출석`} style={abs({ left: 20, top: 474 })}>
        <Path d={TRACK} fill="none" stroke={colors.surface2} strokeWidth={46} />
        <Path d={TRACK} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={40} />
        <Path d={TRACK} fill="none" stroke={colors.track} strokeWidth={36} />
        <Path d={TRACK} fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="8 8" />
        <Path d="M312 30 L312 0" stroke="#FFFFFF" strokeWidth={2.5} />
        <Path d="M312 0 L332 7 L312 14 Z" fill="#FFFFFF" />
        <SvgText x={250} y={35} fontSize={13} fill="#FFFFFF" fontFamily={familyOf('body', 700)}>GOAL</SvgText>
        <SvgText x={272} y={175} fontSize={13} fill="#FFFFFF" fontFamily={familyOf('body', 700)}>START</SvgText>
      </Svg>
      {/* 트랙 안쪽 안내 (길드원 출석은 아직 볼 수 없음) */}
      <View style={abs({ left: 90, right: 70, top: 548, alignItems: 'center' })}>
        <Txt size={13} lh={1.5} color={colors.textSecondary} align="center">길드원 출석은{'\n'}아직 볼 수 없어요</Txt>
      </View>
      {/* '나' — 이번 주 출석만큼 앞으로 */}
      <View style={abs({ left, top, width: 38, height: 38, borderRadius: 999, backgroundColor: colors.accent, borderWidth: 2.5, borderColor: '#000000' })} />
      <View style={abs({ left: left + 1, top: top - 22, height: 22, paddingHorizontal: 8, borderRadius: 6, backgroundColor: '#FFFFFF' })}>
        <Txt w={700} size={13} color="#000000" style={{ lineHeight: 22 }}>나</Txt>
      </View>
    </>
  );
}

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
