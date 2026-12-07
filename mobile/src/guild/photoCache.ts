// 다른 사람 프로필 사진 캐시 (길드 화면·채팅에서 같은 사람 사진을 여러 번 받지 않게). 2026-12-07.
// 사진은 서버 GET /users/{id}/photo (src/profile/api.ts). 화면 없이 테스트할 수 있게 가져오는 함수를 밖에서 받는다.

/** 아바타 자리에 넣을 닉네임 첫 글자 (공백 제외, 영문은 대문자). 없으면 '?' */
export function initialOf(name: string | null | undefined): string {
  const first = Array.from((name ?? '').trim())[0];
  return first ? first.toUpperCase() : '?';
}

export type PhotoCache = {
  /** 사진 주소(없으면 null). 같은 사람은 한 번만 요청하고, 실패하면 다음에 다시 요청한다 */
  get: (userId: string) => Promise<string | null>;
  /** 이미 아는 값 (없으면 undefined = 아직 모름) */
  peek: (userId: string) => string | null | undefined;
  /** 내 사진을 바꿨을 때 바로 반영 */
  set: (userId: string, uri: string | null) => void;
};

export function createPhotoCache(fetchPhoto: (userId: string) => Promise<string | null>): PhotoCache {
  const known = new Map<string, string | null>();
  const pending = new Map<string, Promise<string | null>>();
  return {
    get(userId) {
      if (known.has(userId)) return Promise.resolve(known.get(userId) ?? null);
      const inFlight = pending.get(userId);
      if (inFlight) return inFlight;
      const p = fetchPhoto(userId)
        .then((uri) => { known.set(userId, uri); return uri; })
        .catch(() => null)
        .finally(() => { pending.delete(userId); });
      pending.set(userId, p);
      return p;
    },
    peek: (userId) => known.get(userId),
    set: (userId, uri) => { known.set(userId, uri); },
  };
}
