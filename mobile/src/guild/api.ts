// 길드 영역 전용 API (src/api에 클라이언트가 없는 것). 필드 이름은 서버 openapi.json 그대로 (camelCase).
// API-072 채팅 목록 · API-073 보내기 · API-074 숨기기 (backend guild_chat/router.py)
import { http } from '../auth/session';

/** TEXT = 길드원이 쓴 글, 나머지는 서버가 만드는 알림 (guild_chat/models.py MessageType) */
export type ChatMessageType = 'TEXT' | 'WORKOUT_DONE' | 'BOSS_DEFEATED' | 'BOSS_WEEK_STARTED' | string;
export type ChatMessage = {
  messageId: string;
  type: ChatMessageType;
  /** TEXT는 보낸 사람, WORKOUT_DONE은 운동한 길드원, 보스 알림은 null */
  sender: { userId: string; nickname: string } | null;
  /** 숨긴 메시지는 null */
  body: string | null;
  /** WORKOUT_DONE: { exerciseCode, hitCount, targetType } · BOSS_*: { weekStart, hpMax } */
  payload: Record<string, unknown> | null;
  createdAt: string;
  deleted: boolean;
};
/** items는 오래된 것 → 최근 순. nextCursor는 더 이전 메시지, hasMoreAfter는 after 조회에서 뒤가 더 있는지 */
export type ChatPage = { items: ChatMessage[]; nextCursor: string | null; hasMoreAfter: boolean };

const enc = (value: string) => encodeURIComponent(value);

export const guildChat = {
  /** API-072. 아무 값도 없으면 최근 limit개, cursor는 더 이전, after(messageId)는 그 뒤. cursor와 after는 함께 못 씀 */
  list: (guildId: string, opts: { cursor?: string; after?: string; limit?: number } = {}) => {
    const q = [`limit=${opts.limit ?? 30}`];
    if (opts.cursor) q.push(`cursor=${enc(opts.cursor)}`);
    if (opts.after) q.push(`after=${enc(opts.after)}`);
    return http.request<ChatPage>(`/guilds/${enc(guildId)}/chat/messages?${q.join('&')}`);
  },
  /** API-073. 같은 clientMessageId로 다시 보내면 처음 메시지를 돌려준다 (본문 1~300자) */
  send: (guildId: string, clientMessageId: string, body: string) =>
    http.request<ChatMessage>(`/guilds/${enc(guildId)}/chat/messages`, { method: 'POST', body: { clientMessageId, body } }),
  /** API-074. 지우지 않고 숨긴다 (본인은 자기 TEXT만) */
  remove: (guildId: string, messageId: string) =>
    http.request<unknown>(`/guilds/${enc(guildId)}/chat/messages/${enc(messageId)}`, { method: 'DELETE' }),
};
