// 프로필 사진 (가입 '프로필 설정'에서 고르거나, 내 정보에서 연필 버튼으로 바꾼 사진).
// 2026-12-07: 서버에 저장한다 (PUT /me/photo, GET /users/{id}/photo — src/profile/api.ts). 다른 기기·길드원에게도 보인다.
// 전에는 이 기기에만 저장했다. 서버에 사진이 없을 때만 예전에 이 기기에 저장한 사진을 보여 준다(옮기기 전 사진).
// 가입 전에는 계정 id가 없어 고른 사진을 잠깐 들고 있다가, 가입이 끝나면 올린다.
import { shrinkImage } from '../media/shrinkImage';
import { profileApi } from '../profile/api';
import { snack } from '../ui/snack';
import { readLocal } from './store';

const legacyKey = (userId: string) => `jeonunsi.profilePhoto.${userId}`;

/** 사진 고르기 결과. base64가 있어야 올릴 수 있다 (ImagePicker의 base64: true) */
type Picked = { uri: string; base64?: string | null };
let pending: Picked | null = null;

/** 가입 중 고른 사진을 기억한다 (아직 계정 id가 없음) */
export const holdProfilePhoto = (photo: Picked | null) => { pending = photo; };

/** 가입이 끝나면(또는 가입이 실패해 기존 계정으로 로그인하면) 기억한 사진을 올린다.
 *  onlyIfEmpty: 로그인 때는 이미 올린 사진을 덮지 않는다 */
export async function commitProfilePhoto(userId: string, onlyIfEmpty = false): Promise<void> {
  if (!pending) return;
  const photo = pending;
  pending = null;
  if (onlyIfEmpty && (await profileApi.userPhoto(userId).catch(() => null))) return;
  // 가입 중 고른 사진이 안 올라가면 알린다 (전에는 조용히 넘어가서 '등록이 안 된다'고 보였음, 2026-12-07)
  if (!(await saveProfilePhoto(userId, photo))) snack('프로필 사진을 올리지 못했어요. 내 정보에서 다시 올려 주세요.', 'error');
}

/** 사진을 올린다. 올린 사진의 주소(data URL)를 돌려주고, 실패하면 null (화면은 캐릭터 그림으로 대신) */
export async function saveProfilePhoto(_userId: string, photo: Picked): Promise<string | null> {
  if (!photo.base64) return null;
  try {
    return await profileApi.setMyPhoto(await shrinkImage(photo.base64));
  } catch {
    return null;
  }
}

/** 프로필 사진 주소. 서버 사진 → 없으면 예전에 이 기기에 저장한 사진 → 없으면 null */
export async function profilePhoto(userId: string): Promise<string | null> {
  try {
    const remote = await profileApi.userPhoto(userId);
    if (remote) return remote;
  } catch {
    // 서버 조회 실패: 이 기기 사진으로 대신한다
  }
  try { return await readLocal(legacyKey(userId)); } catch { return null; }
}
