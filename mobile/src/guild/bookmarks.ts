// 저장한 길드 (북마크). 2026-12-06 이시은 요청: "저장한 길드에 북마크 표시해줘".
// TODO(API 없음): 길드 저장 API·DB 칸이 없어 이 기기에만 저장한다 (다른 기기에서는 보이지 않음).
import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { readLocal, writeLocal } from '../settings/store';

const KEY = 'jeonunsi.guildBookmarks';

export async function bookmarkedGuilds(): Promise<string[]> {
  try {
    const raw = await readLocal(KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** 저장 상태를 바꾸고 바뀐 뒤 상태(true = 저장됨)를 돌려준다 */
export async function toggleGuildBookmark(guildId: string): Promise<boolean> {
  const list = await bookmarkedGuilds();
  const on = !list.includes(guildId);
  await writeLocal(KEY, JSON.stringify(on ? [...list, guildId] : list.filter((x) => x !== guildId)));
  return on;
}

/** 화면이 보일 때마다 저장한 길드 목록을 다시 읽는다 */
export function useGuildBookmarks() {
  const [ids, setIds] = useState<string[]>([]);
  useFocusEffect(useCallback(() => {
    let alive = true;
    void bookmarkedGuilds().then((l) => { if (alive) setIds(l); });
    return () => { alive = false; };
  }, []));
  const toggle = async (guildId: string) => {
    const on = await toggleGuildBookmark(guildId);
    setIds((prev) => (on ? [...prev.filter((x) => x !== guildId), guildId] : prev.filter((x) => x !== guildId)));
    return on;
  };
  return { ids, has: (id: string | null | undefined) => !!id && ids.includes(id), toggle };
}
