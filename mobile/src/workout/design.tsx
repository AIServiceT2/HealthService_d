// 운동 화면(03 운동 · 06 상태 화면 · 판정 보류)이 같이 쓰는 시안 부품.
// src/publish/parts/e.tsx(상태 화면 틀)·f.tsx(세로 배치 틀·관절선·보상 카드)에서 옮기고, 버튼에 실제 동작(onPress·loading)을 붙였다.
import type { ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, G, Line } from 'react-native-svg';
import { Icon, Screen, Spinner, Tap, Txt, colors } from '../ui/kit';

/** 카메라 위 반투명 칩·버튼 배경 (시안 rgba(0,0,0,0.65)) */
export const DIM = 'rgba(0,0,0,0.65)';

export const CLOSE = 'm12 13.414 5.657 5.657a1 1 0 0 0 1.414-1.414L13.414 12l5.657-5.657a1 1 0 0 0-1.414-1.414L12 10.586 6.343 4.929A1 1 0 0 0 4.93 6.343L10.586 12l-5.657 5.657a1 1 0 1 0 1.414 1.414z';

// ── 상태 화면 아이콘 (시안 State*.html, MingCute) ───────────────────────
export const STATE_ICON = {
  cameraDenied: 'M2.515 2.515a1 1 0 0 1 1.32-.084l.094.084L6.415 5h.17L8 3.586a2 2 0 0 1 1.238-.578L9.414 3h5.172a2 2 0 0 1 1.284.467l.13.119L17.414 5H20a2 2 0 0 1 1.995 1.85L22 7v12c0 .383-.108.74-.294 1.045l-.1.147.381.38a1 1 0 0 1-1.32 1.498l-.094-.083L2.515 3.93a1 1 0 0 1 0-1.414m-.408 3.838L4 8.247V19h10.754l2 2H4a2 2 0 0 1-2-2V7c0-.226.038-.444.107-.647M14.586 5H9.414L8 6.414a2.003 2.003 0 0 1-.088.083L9.553 8.14a5 5 0 0 1 6.808 6.808L20 18.586V7h-2.586A2 2 0 0 1 16 6.414zm-7.459 6.374 2.003 2.003a3.007 3.007 0 0 0 1.993 1.993l2.003 2.003a5 5 0 0 1-5.999-5.999M12 9.5c-.327 0-.642.052-.936.15l3.787 3.787A3 3 0 0 0 12 9.5',
  duplicate: 'M9 2a2 2 0 0 0-2 2v2h2V4h11v11h-2v2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM4 7a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2zm0 2h11v11H4z',
  interrupted: 'M12 2c5.523 0 10 4.477 10 10s-4.477 10-10 10S2 17.523 2 12 6.477 2 12 2m0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16m-2 4a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1m4 0a1 1 0 0 1 1 1v6a1 1 0 1 1-2 0V9a1 1 0 0 1 1-1',
  retry: 'M4.222 3.222a1 1 0 0 1 1.32-.083l.094.083 2.395 2.395A12.99 12.99 0 0 1 12 5c3.59 0 6.84 1.456 9.192 3.808a1 1 0 0 1-1.414 1.414A10.962 10.962 0 0 0 12 7c-.642 0-1.27.055-1.882.16l-.455.089 1.769 1.769a8.975 8.975 0 0 1 6.932 2.618 1 1 0 0 1-1.414 1.414 6.991 6.991 0 0 0-3.057-1.791l-.296-.076 6.181 6.181a1 1 0 0 1-1.32 1.497l-.094-.083L4.222 4.636a1 1 0 0 1 0-1.414M12 17l.117.007a1 1 0 1 1-.234 0zm-1.247-3.843 1.918 1.918a2.987 2.987 0 0 0-2.792.803 1 1 0 0 1-1.415-1.414 5.002 5.002 0 0 1 2.028-1.232l.26-.075Zm-3.06-3.06 1.492 1.492A7.01 7.01 0 0 0 7.05 13.05a1 1 0 0 1-1.414-1.414 9.028 9.028 0 0 1 2.056-1.54Zm-2.91-2.91 1.446 1.446a11.06 11.06 0 0 0-2.007 1.589 1 1 0 0 1-1.414-1.414 13.059 13.059 0 0 1 1.974-1.622Z',
} as const;

export type StateAction = { label: string; onPress: () => void; loading?: boolean; disabled?: boolean };

/**
 * 상태 화면 틀 (시안 State*.html): 가운데 104px 원 아이콘 + 제목 20 Bold + 설명 14(#8E8E93, 행간 1.6)
 * + (선택) 회색 알약 칩 + 라임 버튼 + (선택) 보조 줄(extra) + (선택) 회색 글자 링크. flex column, gap 8, padding-bottom 40.
 */
export function StateLayout({ icon, title, desc, chip, primary, secondary, extra }: {
  icon: string; title: string; desc: string; chip?: string | null;
  primary?: StateAction; secondary?: StateAction; extra?: ReactNode;
}) {
  return (
    <Screen>
      <View style={{ position: 'absolute', left: 20, right: 20, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', gap: 8, paddingBottom: 40 }}>
        <View style={{ marginBottom: 20, width: 104, height: 104, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={icon} size={52} color="#AEAEB2" />
        </View>
        <Txt w={700} size={20} align="center" accessibilityRole="header">{title}</Txt>
        <Txt size={14} color={colors.textTertiary} align="center" style={{ lineHeight: 22.4 }}>{desc}</Txt>
        {chip ? (
          <View style={{ marginTop: 4, height: 30, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' }}>
            <Txt w={600} size={13} style={{ lineHeight: 30 }}>{chip}</Txt>
          </View>
        ) : null}
        {primary && (
          <Tap
            label={primary.label} onPress={primary.onPress} disabled={primary.disabled || primary.loading}
            style={{ marginTop: 16, height: 48, minWidth: 120, paddingHorizontal: 24, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', opacity: primary.disabled || primary.loading ? 0.5 : 1 }}
          >
            {primary.loading ? <Spinner size={18} color={colors.onAccent} track="rgba(0, 0, 0, 0.18)" /> : <Txt w={700} size={15} color={colors.onAccent}>{primary.label}</Txt>}
          </Tap>
        )}
        {extra}
        {secondary && (
          <Tap
            label={secondary.label} onPress={secondary.onPress} disabled={secondary.disabled || secondary.loading}
            style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center', opacity: secondary.disabled ? 0.5 : 1 }}
          >
            {secondary.loading ? <Spinner size={18} color={colors.textSecondary} /> : <Txt w={600} size={14} color={colors.textSecondary}>{secondary.label}</Txt>}
          </Tap>
        )}
      </View>
    </Screen>
  );
}

// ── 세로 배치 틀 (시안 flex column + padding + gap) ─────────────────────
export function Col({ pt, pb = 48, px = 20, gap, children, style }: {
  pt: number; pb?: number; px?: number; gap: number; children: ReactNode; style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ flex: 1, paddingTop: pt, paddingBottom: pb, paddingHorizontal: px, gap }, style]}>{children}</View>;
}

/** 시안 h1 (GmarketSans 24). 시안과 줄 높이를 맞추려고 위에 1px */
export function H1({ children }: { children: ReactNode }) {
  return <Txt face="display" size={24} accessibilityRole="header" style={{ paddingTop: 1 }}>{children}</Txt>;
}

/** margin-top: auto 로 아래에 붙는 버튼 묶음 (세로, gap 10) */
export function BottomStack({ children }: { children: ReactNode }) {
  return <View style={{ marginTop: 'auto', gap: 10, alignItems: 'center' }}>{children}</View>;
}

/** 수치 타일 (시안 grid, gap 10) */
export function StatGrid({ items }: { items: [string, string][] }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {items.map(([k, v]) => (
        <View key={k} accessible accessibilityLabel={`${k} ${v}`} style={{ flex: 1, paddingVertical: 14, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 6 }}>
          <Txt size={13} color={colors.textSecondary}>{k}</Txt>
          <Txt w={600} size={17}>{v}</Txt>
        </View>
      ))}
    </View>
  );
}

/** 보상 미리보기 큰 카드 (시안 HoldPreview). 서버 계산 전이라 스킬 이름과 인정 횟수만 쓴다 */
export function RewardHero({ caption, skill, count, target }: { caption: string; skill: string; count: string; target?: string | null }) {
  return (
    <View style={{ padding: 24, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', gap: 10 }}>
      <Txt size={14} color={colors.textSecondary}>{caption}</Txt>
      <Txt w={600} size={20} color={colors.accent}>{skill}</Txt>
      <Txt face="display" size={64} lh={1} color={colors.accent}>{count}</Txt>
      {target ? <Txt size={14} color={colors.textSecondary}>공략 대상 · {target}</Txt> : null}
    </View>
  );
}

// ── 관절선 (시안 svg viewBox 0 0 170 220) ─────────────────────────────
const BONES: [number, number, number, number][] = [[70, 40, 80, 110], [72, 55, 120, 75], [80, 110, 130, 120], [130, 120, 125, 200]];
const JOINTS: [number, number][] = [[72, 55], [120, 75], [80, 110], [130, 120], [125, 200]];

/** 스쿼트 앉은 자세 관절선. 카메라 연결 전 자리 표시 */
export function Skeleton({ width, height, stroke, joints = true, label = '관절선: 스쿼트 앉은 자세 (얼굴 없음)' }: {
  width: number; height: number; stroke: number; joints?: boolean; label?: string;
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 170 220" accessibilityLabel={label}>
      <G stroke={colors.accent} strokeWidth={stroke} strokeLinecap="round" fill="none">
        {BONES.map(([x1, y1, x2, y2], i) => <Line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />)}
      </G>
      {joints && <G fill="#FFFFFF">{JOINTS.map(([cx, cy], i) => <Circle key={i} cx={cx} cy={cy} r={5} />)}</G>}
    </Svg>
  );
}

/** 카메라 위 둥근 칩 (시안 padding 8×14, radius 999, rgba(0,0,0,0.65)) */
export function CamChip({ label, muted, small }: { label: string; muted?: boolean; small?: boolean }) {
  return (
    <View style={{ paddingVertical: small ? 6 : 8, paddingHorizontal: small ? 12 : 14, borderRadius: 999, backgroundColor: small ? 'rgba(0,0,0,0.6)' : DIM }}>
      <Txt w={muted ? 400 : 600} size={13} color={muted ? colors.textSecondary : colors.text}>{label}</Txt>
    </View>
  );
}

/** 카메라 화면 닫기 (시안 LivenessCheck 44px 원) */
export function CloseButton({ onPress, label = '운동 그만두기' }: { onPress: () => void; label?: string }) {
  return (
    <Tap label={label} onPress={onPress} style={{ width: 44, height: 44, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' }}>
      <Icon d={CLOSE} size={22} />
    </Tap>
  );
}

/** 개발용 입력 묶음 (카메라·자세 모델이 붙으면 지운다). 시안에 없는 블록이라 점선 테두리로 구분 */
export function DevPanel({ children }: { children: ReactNode }) {
  return (
    <View style={{ gap: 8, padding: 10, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.textDisabled, backgroundColor: DIM }}>
      <Txt size={12} color={colors.warning}>개발용 입력 (카메라 연결 전)</Txt>
      {children}
    </View>
  );
}

/** 개발용 작은 버튼 */
export function DevButton({ label, onPress, on = true, disabled }: { label: string; onPress: () => void; on?: boolean; disabled?: boolean }) {
  return (
    <Tap
      label={label} onPress={onPress} disabled={disabled}
      style={{ flex: 1, height: 40, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface2, opacity: disabled ? 0.5 : 1 }}
    >
      <Txt w={700} size={13} color={on ? colors.onAccent : colors.text}>{label}</Txt>
    </Tap>
  );
}
