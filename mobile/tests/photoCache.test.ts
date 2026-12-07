// 길드 화면 프로필 아바타: 서버 사진 캐시와 사진이 없을 때의 첫 글자 (src/guild/photoCache.ts, 2026-12-07)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPhotoCache, initialOf } from '../src/guild/photoCache';

test('닉네임 첫 글자: 한글·영문(대문자)·공백·빈 값', () => {
  assert.equal(initialOf('흐름'), '흐');
  assert.equal(initialOf(' minsu'), 'M');
  assert.equal(initialOf(''), '?');
  assert.equal(initialOf(null), '?');
  assert.equal(initialOf('😀하하'), '😀');
});

test('같은 사람 사진은 동시에 여러 번 불러도 서버에 한 번만 요청한다', async () => {
  let calls = 0;
  const cache = createPhotoCache(async (id) => { calls += 1; return id === 'u1' ? 'data:image/png;base64,AAA' : null; });
  const [a, b] = await Promise.all([cache.get('u1'), cache.get('u1')]);
  assert.equal(a, 'data:image/png;base64,AAA');
  assert.equal(b, a);
  assert.equal(await cache.get('u1'), a);
  assert.equal(calls, 1);
  assert.equal(await cache.get('u2'), null); // 사진 없음 → null (첫 글자로 그림)
  assert.equal(cache.peek('u2'), null);
  assert.equal(calls, 2);
});

test('조회가 실패하면 null을 주고, 다음에 다시 요청한다', async () => {
  let calls = 0;
  const cache = createPhotoCache(async () => { calls += 1; if (calls === 1) throw new Error('network'); return 'x'; });
  assert.equal(await cache.get('u1'), null);
  assert.equal(cache.peek('u1'), undefined);
  assert.equal(await cache.get('u1'), 'x');
  assert.equal(calls, 2);
});

test('내 사진을 바꾸면 캐시에 바로 반영된다', async () => {
  const cache = createPhotoCache(async () => 'old');
  assert.equal(await cache.get('me'), 'old');
  cache.set('me', 'new');
  assert.equal(await cache.get('me'), 'new');
});
