// 프로필 사진 (가입 '프로필 설정'에서 고른 사진). 2026-12-06 이시은 요청: "프로필 설정한 걸로 넣어줘야지".
// 2026-12-07: 서버 DB에 저장한다. main에 팀원이 만든 API를 쓴다 ([추가] PUT /me/photo, GET /users/{id}/photo, 노션 명세 밖 — backend app/modules/profile).
// (처음엔 /me/profile-photo를 따로 만들었지만 서버에 배포된 것은 위 API라 그쪽으로 바꿈)
// - 서버에는 base64로 올린다. 서버에 아직 배포되지 않았거나 실패하면 이 기기에 둔 사진을 대신 보여 준다.
// - 폰: 고른 사진 파일을 앱 문서 폴더로 복사하고 경로만 기억한다 (SecureStore는 2KB 제한이라 사진을 못 담음).
// - 웹 미리보기: data URL로 localStorage에 둔다 (blob 주소는 새로고침하면 사라짐).
// 가입 전에는 계정 id가 없어 고른 사진을 잠깐 들고 있다가, 가입이 끝나면 계정 id로 저장한다.
// 지금은 본인 사진만 다룬다. 길드원에게 보일지는 팀 결정 전.
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { http } from '../auth/session';
import { HttpError } from '../api/http';
import { readLocal, writeLocal } from './store';

const key = (userId: string) => `jeonunsi.profilePhoto.${userId}`;

type Picked = { uri: string; base64?: string | null };
type ContentType = 'image/jpeg' | 'image/png';
type ServerPhoto = { contentType: ContentType; dataBase64: string; updatedAt: string };

let pending: Picked | null = null;
// 화면을 열 때마다 서버에서 큰 사진을 다시 받지 않도록 계정별로 기억한다.
// null = 서버에 사진이 없음(404). 404를 한 번 받으면 이 앱을 켜 둔 동안은 다시 묻지 않는다 (콘솔에 404가 반복되지 않게)
const cache = new Map<string, string | null>();

/** base64 첫 글자로 형식을 고른다 (JPEG는 /9j/, PNG는 iVBORw0KGgo). 그 밖이면 올리지 않는다 */
function contentTypeOf(base64: string): ContentType | null {
  if (base64.startsWith('/9j/')) return 'image/jpeg';
  if (base64.startsWith('iVBORw0KGgo')) return 'image/png';
  return null;
}

/** 가입 중 고른 사진을 기억한다 (아직 계정 id가 없음) */
export const holdProfilePhoto = (photo: Picked | null) => { pending = photo; };

/** 가입이 끝나면(또는 가입이 실패해 기존 계정으로 로그인하면) 기억한 사진을 계정 id로 저장한다.
 *  onlyIfEmpty: 로그인 때는 이미 저장된 사진을 덮지 않는다 */
export async function commitProfilePhoto(userId: string, onlyIfEmpty = false): Promise<void> {
  if (!pending) return;
  if (onlyIfEmpty && (await profilePhoto(userId))) { pending = null; return; }
  const photo = pending;
  pending = null;
  await saveProfilePhoto(userId, photo);
}

/** 사진을 서버와 이 기기에 저장한다. 서버에 올렸으면 true. 실패해도 화면을 막지 않는다 */
export async function saveProfilePhoto(userId: string, photo: Picked): Promise<boolean> {
  await saveLocal(userId, photo);
  const type = photo.base64 ? contentTypeOf(photo.base64) : null;
  if (!photo.base64 || !type) return false;
  try {
    await http.request<ServerPhoto>('/me/photo', { method: 'PUT', body: { contentType: type, dataBase64: photo.base64 } });
    cache.set(userId, `data:${type};base64,${photo.base64}`);
    return true;
  } catch {
    cache.delete(userId);
    return false;
  }
}

async function saveLocal(userId: string, photo: Picked): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      const type = (photo.base64 && contentTypeOf(photo.base64)) ?? 'image/jpeg';
      const uri = photo.base64 ? `data:${type};base64,${photo.base64}` : photo.uri;
      await writeLocal(key(userId), uri);
      return;
    }
    const dest = new File(Paths.document, `profile-${userId}.jpg`);
    if (dest.exists) dest.delete();
    new File(photo.uri).copy(dest);
    await writeLocal(key(userId), dest.uri);
  } catch {
    // 기기 저장 실패: 서버 사진이나 캐릭터 그림으로 대신 보인다
  }
}

/** 프로필 사진 주소. 서버 사진 → 이 기기에 둔 사진 → 없으면 null */
export async function profilePhoto(userId: string): Promise<string | null> {
  const known = cache.get(userId);
  if (known) return known;
  if (known === undefined) {
    try {
      const p = await http.request<ServerPhoto>(`/users/${encodeURIComponent(userId)}/photo`);
      const uri = `data:${p.contentType};base64,${p.dataBase64}`;
      cache.set(userId, uri);
      return uri;
    } catch (e) {
      // 404: 서버에 아직 사진을 올리지 않음. 네트워크 오류는 기억하지 않고 다음에 다시 묻는다
      if (e instanceof HttpError && e.status === 404) cache.set(userId, null);
    }
  }
  try { return await readLocal(key(userId)); } catch { return null; }
}
