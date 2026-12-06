// 길드 한 줄 소개 (길드 만들기 2/3에서 입력). 2026-12-06 이시은 요청: 태그가 아니라 소개 문장으로 보이게.
// TODO(API 없음): 길드 소개를 저장하는 서버 API·DB 칸이 없어 만든 사람의 이 기기에만 저장한다. 다른 길드원에게는 보이지 않는다.
import { readLocal, writeLocal } from '../settings/store';

const key = (guildId: string) => `jeonunsi.guildIntro.${guildId}`;

export const saveGuildIntro = (guildId: string, intro: string) => writeLocal(key(guildId), intro.trim());
export async function guildIntro(guildId: string): Promise<string | null> {
  try { return (await readLocal(key(guildId)))?.trim() || null; } catch { return null; }
}
