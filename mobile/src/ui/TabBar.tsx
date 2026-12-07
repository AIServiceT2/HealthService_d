// 아래 내비게이션 바 (2026-12-06 이시은 요청, 참고 이미지 DO: 화면 아래 끝까지 붙은 반투명 바 · 뒤 내용이 비쳐 보임 ·
// 모든 탭에 아이콘 + 이름, 고른 탭만 라임색). 웹은 backdrop-filter로 흐리게, 앱은 흐림 라이브러리가 없어 반투명 색만 쓴다.
// 탭: 홈 · 운동 · 길드 · 내 정보. '운동'은 운동 고르기 흐름(뒤로가기로 돌아옴)을 연다.
// '길드'는 길드가 있으면 내 길드 상세, 없으면 길드 홈(만들기 안내)으로 간다 (메뉴의 '내 길드'와 같은 규칙).
// 바가 있는 화면은 아래 고정 버튼을 TAB_SPACE만큼 올린다.
import { useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../auth/session';
import { Icon, Tap, Txt, colors, useGo } from './kit';
import type { ScreenName } from './routes';

// MingCute (line = 안 고름, fill = 고름)
const TAB_ICON = {
  home: ['M10.8 2.65a2 2 0 0 1 2.4 0l7 5.25a2 2 0 0 1 .8 1.6V19a2 2 0 0 1-2 2h-4.9a1.1 1.1 0 0 1-1.1-1.1V14a1 1 0 1 0-2 0v5.9A1.1 1.1 0 0 1 9.9 21H5a2 2 0 0 1-2-2V9.5a2 2 0 0 1 .8-1.6zm1.2 1.6L5 9.5V19h4v-5a3 3 0 1 1 6 0v5h4V9.5z', 'M13.2 2.65a2 2 0 0 0-2.4 0l-7 5.25A2 2 0 0 0 3 9.5V19a2 2 0 0 0 2 2h3.9a1.1 1.1 0 0 0 1.1-1.1V15a2 2 0 1 1 4 0v4.9a1.1 1.1 0 0 0 1.1 1.1H19a2 2 0 0 0 2-2V9.5a2 2 0 0 0-.8-1.6z'], // home_4
  workout: ['M16 5c1.34 0 2.476.88 2.86 2.093a4.002 4.002 0 0 1 3.135 3.703L22 11v2a4.001 4.001 0 0 1-3.14 3.907A3.001 3.001 0 0 1 16 19a2 2 0 0 1-1.995-1.85L14 17v-4h-4v4a2 2 0 0 1-2 2c-1.34 0-2.476-.88-2.86-2.093a4.002 4.002 0 0 1-3.135-3.703L2 13v-2a4.001 4.001 0 0 1 3.14-3.907A3.001 3.001 0 0 1 8 5a2 2 0 0 1 1.995 1.85L10 7v4h4V7a2 2 0 0 1 2-2m0 2v10a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1M8 7a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1zM5 9.268a2 2 0 0 0-.993 1.563L4 11v2c0 .683.343 1.287.866 1.647l.134.085zm14 0v5.464a2 2 0 0 0 .993-1.563L20 13v-2c0-.683-.343-1.287-.866-1.647z', 'M2 13a4.001 4.001 0 0 0 3.14 3.907A3.001 3.001 0 0 0 8 19a2 2 0 0 0 2-2v-3h4v3a2 2 0 0 0 2 2c1.34 0 2.476-.88 2.86-2.093A4.001 4.001 0 0 0 22 13v-2a4.001 4.001 0 0 0-3.14-3.907A3.001 3.001 0 0 0 16 5a2 2 0 0 0-2 2v3h-4V7a2 2 0 0 0-2-2c-1.34 0-2.476.88-2.86 2.093A4.001 4.001 0 0 0 2 11z'], // barbell
  guild: ['M13 13a4 4 0 0 1 4 4v2a1 1 0 1 1-2 0v-2a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v2a1 1 0 1 1-2 0v-2a4 4 0 0 1 4-4zm6 0a3 3 0 0 1 3 3v2a1 1 0 1 1-2 0v-2a1 1 0 0 0-1-1h-1.416a5.02 5.02 0 0 0-1.583-2zM9.5 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9M18 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6M9.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M18 8a1 1 0 1 0 0 2 1 1 0 0 0 0-2', 'M13 13a4 4 0 0 1 4 4v1.5a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 2 18.5V17a4 4 0 0 1 4-4zm6 0a3 3 0 0 1 3 3v1.5a1.5 1.5 0 0 1-1.5 1.5H19v-2a4.992 4.992 0 0 0-2-4zM9.5 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9M18 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6'], // group
  me: ['M12 13c2.396 0 4.575.694 6.178 1.672.8.488 1.484 1.064 1.978 1.69.486.615.844 1.351.844 2.138 0 .845-.411 1.511-1.003 1.986-.56.45-1.299.748-2.084.956-1.578.417-3.684.558-5.913.558s-4.335-.14-5.913-.558c-.785-.208-1.524-.506-2.084-.956C3.41 20.01 3 19.345 3 18.5c0-.787.358-1.523.844-2.139.494-.625 1.177-1.2 1.978-1.69C7.425 13.695 9.605 13 12 13m0 2c-2.023 0-3.843.59-5.136 1.379-.647.394-1.135.822-1.45 1.222-.324.41-.414.72-.414.899 0 .122.037.251.255.426.249.2.682.407 1.344.582C7.917 19.858 9.811 20 12 20c2.19 0 4.083-.143 5.4-.492.663-.175 1.096-.382 1.345-.582.218-.175.255-.304.255-.426 0-.18-.09-.489-.413-.899-.316-.4-.804-.828-1.451-1.222C15.843 15.589 14.023 15 12 15m0-13a5 5 0 1 1 0 10 5 5 0 0 1 0-10m0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6', 'M12 13c2.396 0 4.575.694 6.178 1.672.8.488 1.484 1.064 1.978 1.69.486.615.844 1.351.844 2.138 0 .845-.411 1.511-1.003 1.986-.56.45-1.299.748-2.084.956-1.578.417-3.684.558-5.913.558s-4.335-.14-5.913-.558c-.785-.208-1.524-.506-2.084-.956C3.41 20.01 3 19.345 3 18.5c0-.787.358-1.523.844-2.139.494-.625 1.177-1.2 1.978-1.69C7.425 13.695 9.605 13 12 13m0-11a5 5 0 1 1 0 10 5 5 0 0 1 0-10'], // user_3
} as const;

export type TabId = keyof typeof TAB_ICON;
const TABS: { id: TabId; label: string }[] = [
  { id: 'home', label: '홈' }, { id: 'workout', label: '운동' }, { id: 'guild', label: '길드' }, { id: 'me', label: '내 정보' },
];

const BAR_H = 60;
const BAR_PAD = 8; // 홈 표시줄이 없는 기기의 바닥 여백
/** 바 높이 + 바닥 여백 + 버튼과의 간격. 바가 있는 화면의 아래 고정 버튼은 이만큼 올린다 */
export const TAB_SPACE = BAR_H + BAR_PAD + 16;

export function TabBar({ active, guildId }: { active: TabId; guildId?: string | null }) {
  const go = useGo();
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState(false);

  const open = async (id: TabId) => {
    if (id === active || busy) return;
    const simple: Partial<Record<TabId, ScreenName>> = { home: 'Home', workout: 'WorkoutSelectCard', me: 'MyPage' } // 2026-12-07: '내 정보' 탭 → 마이페이지;
    const to = simple[id];
    // 탭은 쌓지 않고 바꾼다 (replace). 전에는 누를 때마다 화면이 위에 쌓여(홈↔내 정보 6번 → 화면 7개)
    // 안 보이는 화면들이 계속 살아 있어 점점 느려졌다 (2026-12-07 확인)
    if (to) { go(to, undefined, { replace: true }); return; }
    // 길드: 소속 길드를 모르면 내 계정을 물어본다
    setBusy(true);
    try {
      const gid = guildId !== undefined ? guildId : (await api.me()).guildId;
      if (gid) go('GuildDetail', { id: gid, tab: '1' }, { replace: true }); else go('GuildHome', undefined, { replace: true });
    } catch {
      go('GuildHome', undefined, { replace: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <View
      accessibilityRole="tablist"
      style={{
        position: 'absolute', left: 0, right: 0, bottom: 0, height: BAR_H + Math.max(insets.bottom, BAR_PAD), paddingBottom: Math.max(insets.bottom, BAR_PAD),
        backgroundColor: Platform.OS === 'web' ? 'rgba(28, 28, 30, 0.72)' : 'rgba(28, 28, 30, 0.94)',
        borderTopWidth: 0.5, borderTopColor: 'rgba(255, 255, 255, 0.12)',
        flexDirection: 'row', alignItems: 'stretch',
        ...(Platform.OS === 'web' ? { backdropFilter: 'blur(20px) saturate(160%)', WebkitBackdropFilter: 'blur(20px) saturate(160%)' } as object : null),
      }}
    >
      {TABS.map((t) => {
        const on = t.id === active;
        const color = on ? colors.accent : '#8E8E93';
        return (
          <Tap key={t.id} label={t.label} onPress={() => void open(t.id)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <View accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ alignItems: 'center', gap: 4 }}>
              <Icon d={TAB_ICON[t.id][on ? 1 : 0]} size={24} color={color} />
              <Txt w={on ? 700 : 500} size={11} color={color}>{t.label}</Txt>
            </View>
          </Tap>
        );
      })}
    </View>
  );
}
