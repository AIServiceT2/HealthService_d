// 올리기 전에 사진을 줄인다 (2026-12-07 이시은 요청: 프로필 등록이 안 됨).
// 웹 미리보기의 사진 고르기는 quality·자르기를 적용하지 않고 원본을 그대로 줘서, 폰 사진(보통 3~5MB)이
// 서버 한도(2MB, jpeg·png만)를 넘어 거절됐다. 웹에서는 캔버스로 긴 변 1024px JPEG로 다시 그린다.
// 폰(네이티브)은 사진 고르기가 이미 quality 0.6으로 줄여 주므로 그대로 둔다.
import { Platform } from 'react-native';

const MAX_SIDE = 1024;
const QUALITY = 0.82;

/** base64(또는 data URL)를 받아 줄인 JPEG base64를 돌려준다. 줄이지 못하면 받은 그대로 */
export async function shrinkImage(base64: string): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return base64;
  const src = base64.startsWith('data:') ? base64 : `data:image/jpeg;base64,${base64}`;
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new (globalThis as unknown as { Image: { new (): HTMLImageElement } }).Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = src;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return base64;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', QUALITY);
  } catch {
    return base64;
  }
}
