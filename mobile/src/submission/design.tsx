// 04 결과 화면(보상 미리보기·리플레이·결과 카드·몸 지도)끼리 같이 쓰는 부품.
// src/publish/parts/f.tsx·e.tsx에서 필요한 것만 옮겨 왔고, 시안 숫자를 그대로 쓴다.
// 2026-11-24 팀 결정으로 확인 요청(사람 확인) 화면 부품(RequestScreen·ReviewerScreen·Skeleton)은 옮기지 않았다.
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { ICON, Icon, Tap, Txt, colors, radius, size } from '../ui/kit';
import type { Params } from '../ui/kit';
import type { ScreenName } from '../ui/routes';

/** 시안 프레임 div (box-sizing: border-box; padding; display:flex; flex-direction:column; gap). */
export function Col({ pt, pb = 48, px = 20, gap, children, style }: {
  pt: number; pb?: number; px?: number; gap: number; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ flex: 1, paddingTop: pt, paddingBottom: pb, paddingHorizontal: px, gap }, style]}>
      {children}
    </View>
  );
}

/**
 * 시안 h1 (GmarketSans 24, line-height normal). 시안은 글꼴 대체 목록 때문에 줄 높이가 32px(글자 위 2px)이고
 * 앱은 31px(글자 위 1px)이라 위에 1px을 더해 맞춘다.
 */
export function H1({ children }: { children: ReactNode }) {
  return <Txt face="display" size={24} accessibilityRole="header" style={{ paddingTop: 1 }}>{children}</Txt>;
}

/** margin-top: auto 로 아래에 붙는 버튼 묶음 (세로, gap 10). */
export function BottomStack({ children }: { children: ReactNode }) {
  return <View style={{ marginTop: 'auto', gap: 10, alignItems: 'center' }}>{children}</View>;
}

/** 3칸 수치 타일 (시안 grid repeat(3, 1fr), gap 10). note가 있으면 값 아래 작은 글자(예: 잠김). */
export function StatGrid({ items, pv = 14, gap = 6 }: { items: { label: string; value: string; note?: string }[]; pv?: number; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map(({ label, value, note }) => (
        <View key={label} style={{ flex: 1, paddingVertical: pv, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap }}>
          <Txt size={13} color={colors.textSecondary}>{label}</Txt>
          <Txt w={600} size={17} numberOfLines={1} adjustsFontSizeToFit>{value}</Txt>
          {note ? <Txt size={11} color={colors.warning}>{note}</Txt> : null}
        </View>
      ))}
    </View>
  );
}

/** 보상 미리보기 큰 카드 (시안 Preview). count가 없으면 그 자리에 상태 글(계산 중·보상 없음)을 보여 준다. */
export function RewardHero({ caption, skill, count, placeholder, label, target }: {
  caption: string; skill: string; count?: string; placeholder?: string; label?: string;
  /** 공략 대상 글 (예: '주간 보스 · 리퍼'). 없으면 줄을 그리지 않는다 */
  target?: string | null;
}) {
  return (
    <View accessible accessibilityLabel={label} style={{ padding: 24, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 10 }}>
      <Txt size={14} color={colors.textSecondary}>{caption}</Txt>
      <Txt w={600} size={20} color={colors.accent}>{skill}</Txt>
      {count != null
        ? <Txt face="display" size={64} lh={1} color={colors.accent}>{count}</Txt>
        : <Txt w={600} size={17} color={colors.textSecondary}>{placeholder}</Txt>}
      {/* 공략 대상 (GET /submissions/{id}/target, 2026-12-07) */}
      {!!target && <Txt size={14} color={colors.textSecondary}>공략 대상 · {target}</Txt>}
    </View>
  );
}

/** 오른쪽 위 상태 알약 (시안 '자동 승인'). solid = 라임 배경. */
export function StatusPill({ label, solid }: { label: string; solid?: boolean }) {
  return (
    <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, backgroundColor: solid ? colors.accent : colors.surface2 }}>
      <Txt w={600} size={13} color={solid ? colors.onAccent : colors.text}>{label}</Txt>
    </View>
  );
}

/**
 * 뒤로가기 버튼 (kit BackButton과 같은 모양: 44×44, radius 14, 1.5px 테두리, left 20 · top 48).
 * kit BackButton은 onPress를 받지 않고 fallback에 [id]를 넘기지 못해서, 화면 안 단계 이동·[id] 경로 복귀용으로 둔다.
 */
export function BackTap({ onPress, label = '뒤로', style }: { onPress: () => void; label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <Tap
      onPress={onPress}
      label={label}
      style={[{
        position: 'absolute', left: 20, top: 48, width: size.backButton, height: size.backButton,
        borderRadius: radius.backButton, borderWidth: 1.5, borderColor: colors.surface2, alignItems: 'center', justifyContent: 'center',
      }, style]}
    >
      <Icon d={ICON.back} size={18} color={colors.text} />
    </Tap>
  );
}

// ── 일일 상한 초과 (시안 StateDailyCap, parts/e StateLayout을 동작 버튼용으로 옮김) ──
const CAP_ICON = 'M18 6a2 2 0 0 1 1.995 1.85L20 8v1a2 2 0 0 1 1.995 1.85L22 11v2a2 2 0 0 1-1.85 1.995L20 15v1a2 2 0 0 1-1.85 1.995L18 18H4a2 2 0 0 1-1.995-1.85L2 16V8a2 2 0 0 1 1.85-1.995L4 6zm0 2H4v8h14zM6 9a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m3 0a1 1 0 0 1 .993.883L10 10v4a1 1 0 0 1-1.993.117L8 14v-4a1 1 0 0 1 1-1m3 0a1 1 0 0 1 1 1v4a1 1 0 1 1-2 0v-4a1 1 0 0 1 1-1m3 0a1 1 0 0 1 .993.883L16 10v4a1 1 0 0 1-1.993.117L14 14v-4a1 1 0 0 1 1-1';

type Action = { label: string; to?: ScreenName; params?: Params; replace?: boolean; onPress?: () => void; disabled?: boolean };

/** 상한 초과 안내. 화면 틀(Screen)은 부르는 쪽이 둔다. extra = 상태 문구·오류 줄. */
export function DailyCapBody({ reps, chip, primary, secondary, extra }: {
  reps: number; chip?: string | null; primary: Action; secondary?: Action; extra?: ReactNode;
}) {
  return (
    <View style={{ position: 'absolute', left: 20, right: 20, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 40 }}>
      <View style={{ marginBottom: 20, width: 104, height: 104, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
        <Icon d={CAP_ICON} size={52} color="#AEAEB2" />
      </View>
      <Txt w={700} size={20} align="center" accessibilityRole="header">오늘 보상을 다 받았습니다</Txt>
      <Txt size={14} color={colors.textTertiary} align="center" style={{ lineHeight: 22.4 }}>
        {`방금 한 ${reps}회는 기록으로 남지만 보상과 공격은 없습니다.\n내일(KST 0시)부터 다시 받을 수 있습니다.`}
      </Txt>
      {chip != null && (
        <View style={{ marginTop: 4, height: 30, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
          <Txt w={600} size={13} style={{ lineHeight: 30 }}>{chip}</Txt>
        </View>
      )}
      {extra}
      <Tap to={primary.to} params={primary.params} replace={primary.replace} onPress={primary.onPress} label={primary.label} disabled={primary.disabled}
        style={{ marginTop: 16, height: 48, paddingHorizontal: 24, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Txt w={700} size={15} color={colors.onAccent}>{primary.label}</Txt>
      </Tap>
      {secondary && (
        <Tap to={secondary.to} params={secondary.params} replace={secondary.replace} onPress={secondary.onPress} label={secondary.label} disabled={secondary.disabled}
          style={[{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }, secondary.disabled && { opacity: 0.5 }]}>
          <Txt w={600} size={14} color={colors.textSecondary}>{secondary.label}</Txt>
        </Tap>
      )}
    </View>
  );
}
