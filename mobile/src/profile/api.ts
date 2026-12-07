// 길드 프로필(분야 여러 개·소개·공개 설정·대표 사진)과 프로필 사진 API.
// [추가] 노션 명세에 없음 — 제안·팀 확인 필요 (backend app/modules/profile/router.py, 2026-12-07).
// 사진은 JSON { contentType, dataBase64 }로 주고받고, 화면에는 data URL로 그린다.
import { HttpError } from '../api/http';
import { http } from '../auth/session';

export type GuildFieldCode = 'LOWER' | 'UPPER' | 'CORE' | 'CARDIO';
/** 시안 '길드 만들기 2/3'의 분야 이름 순서 그대로 */
export const GUILD_FIELDS: { code: GuildFieldCode; label: string }[] = [
  { code: 'LOWER', label: '하체' }, { code: 'UPPER', label: '상체' }, { code: 'CORE', label: '코어' }, { code: 'CARDIO', label: '유산소' },
];
export const fieldLabel = (code: string) => GUILD_FIELDS.find((f) => f.code === code)?.label ?? code;
/** ['LOWER', 'CORE'] → '하체 · 코어' (없으면 null) */
export const fieldsText = (codes: readonly string[] | null | undefined) => (codes && codes.length > 0 ? codes.map(fieldLabel).join(' · ') : null);

export type GuildProfile = { fields: GuildFieldCode[]; intro: string | null; isPublic: boolean; hasImage: boolean; imageUpdatedAt: string | null };
type ImageBody = { contentType: 'image/jpeg' | 'image/png'; dataBase64: string };
type ImageRead = ImageBody & { updatedAt: string };

const id = (value: string) => encodeURIComponent(value);
const dataUrl = (img: ImageRead) => `data:${img.contentType};base64,${img.dataBase64}`;

/** base64 첫 글자로 실제 형식을 고른다 (서버도 파일 첫 바이트로 확인함). png가 아니면 jpeg로 보낸다 */
export function imageBody(base64: string): ImageBody {
  const data = base64.replace(/^data:[^,]*,/, '');
  return { contentType: data.startsWith('iVBORw0KGgo') ? 'image/png' : 'image/jpeg', dataBase64: data };
}

/** 없으면(404) null, 그 밖의 실패는 던진다 */
async function orNull<T>(p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof HttpError && e.status === 404) return null;
    throw e;
  }
}

export const profileApi = {
  guildProfile: (guildId: string) => http.request<GuildProfile>(`/guilds/${id(guildId)}/profile`),
  saveGuildProfile: (guildId: string, body: { fields: GuildFieldCode[]; intro?: string | null; isPublic: boolean }) =>
    http.request<GuildProfile>(`/guilds/${id(guildId)}/profile`, { method: 'PUT', body }),
  /** 길드 대표 사진 data URL (없으면 null) */
  guildImage: async (guildId: string) => {
    const img = await orNull(http.request<ImageRead>(`/guilds/${id(guildId)}/image`));
    return img ? dataUrl(img) : null;
  },
  setGuildImage: (guildId: string, base64: string) =>
    http.request<GuildProfile>(`/guilds/${id(guildId)}/image`, { method: 'PUT', body: imageBody(base64) }),
  /** 프로필 사진 data URL (없으면 null) */
  userPhoto: async (userId: string) => {
    const img = await orNull(http.request<ImageRead>(`/users/${id(userId)}/photo`));
    return img ? dataUrl(img) : null;
  },
  setMyPhoto: async (base64: string) => dataUrl(await http.request<ImageRead>('/me/photo', { method: 'PUT', body: imageBody(base64) })),
};
