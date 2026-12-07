// 길드 한 줄 소개 (길드 만들기 2/3에서 입력). 2026-12-06 이시은 요청: 태그가 아니라 소개 문장으로 보이게.
// 2026-12-07부터 소개는 서버(길드 프로필 API)에 저장한다. 여기는 그 전에 이 기기에만 저장한 소개를 읽는 데만 쓴다 (서버 소개가 없을 때).
import { readLocal, writeLocal } from '../settings/store';

const key = (guildId: string) => `jeonunsi.guildIntro.${guildId}`;

export const saveGuildIntro = (guildId: string, intro: string) => writeLocal(key(guildId), intro.trim());
export async function guildIntro(guildId: string): Promise<string | null> {
  try { return (await readLocal(key(guildId)))?.trim() || null; } catch { return null; }
}
