// 프로필 사진 (가입 '프로필 설정'에서 고른 사진). 2026-12-06 이시은 요청: "프로필 설정한 걸로 넣어줘야지".
// TODO(API 없음): 사진을 저장하는 서버 API·DB 칸이 없어 이 기기에만 저장한다. 다른 기기·길드원에게는 보이지 않는다.
// - 폰: 고른 사진 파일을 앱 문서 폴더로 복사하고 경로만 기억한다 (SecureStore는 2KB 제한이라 사진을 못 담음).
// - 웹 미리보기: data URL로 localStorage에 둔다 (blob 주소는 새로고침하면 사라짐).
// 가입 전에는 계정 id가 없어 고른 사진을 잠깐 들고 있다가, 가입이 끝나면 계정 id로 저장한다.
import { Platform } from 'react-native';
import { File, Paths } from 'expo-file-system';
import { readLocal, writeLocal } from './store';

const key = (userId: string) => `jeonunsi.profilePhoto.${userId}`;

type Picked = { uri: string; base64?: string | null };
let pending: Picked | null = null;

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

/** 사진을 계정 id로 저장한다. 실패해도 화면을 막지 않는다 */
export async function saveProfilePhoto(userId: string, photo: Picked): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      const uri = photo.base64 ? `data:image/jpeg;base64,${photo.base64}` : photo.uri;
      await writeLocal(key(userId), uri);
      return;
    }
    const dest = new File(Paths.document, `profile-${userId}.jpg`);
    if (dest.exists) dest.delete();
    new File(photo.uri).copy(dest);
    await writeLocal(key(userId), dest.uri);
  } catch {
    // 저장 실패: 캐릭터 그림으로 대신 보인다
  }
}

/** 저장된 프로필 사진 주소 (없으면 null) */
export async function profilePhoto(userId: string): Promise<string | null> {
  try { return await readLocal(key(userId)); } catch { return null; }
}
