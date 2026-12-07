// 사람 한 명의 동그란 아바타 (길드 상세·채팅·길드 활동·친구 추가). 2026-12-07.
// 서버에 올린 프로필 사진이 있으면 그 사진, 없으면 닉네임 첫 글자. 전에는 사진 API가 없어 회색 동그라미를 칠했다.
import { useEffect, useState } from 'react';
import { Image, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { profilePhoto } from '../settings/profilePhoto';
import { Txt, colors } from '../ui/kit';
import { createPhotoCache, initialOf } from './photoCache';

export const photoCache = createPhotoCache(profilePhoto);

export function UserAvatar({ userId, name, size, border, highlight = false, style }: {
  userId: string; name: string | null | undefined; size: number;
  /** 겹쳐 놓을 때 테두리 색 (2px) */
  border?: string;
  /** 첫 글자 동그라미를 라임으로 (예: 나) */
  highlight?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [uri, setUri] = useState<string | null | undefined>(() => photoCache.peek(userId));
  useEffect(() => {
    let alive = true;
    setUri(photoCache.peek(userId));
    void photoCache.get(userId).then((u) => { if (alive) setUri(u); });
    return () => { alive = false; };
  }, [userId]);
  const outer = size + (border ? 4 : 0);
  return (
    <View
      accessible accessibilityLabel={`${name ?? '길드원'} 프로필`}
      style={[{
        width: outer, height: outer, borderRadius: 999, overflow: 'hidden', alignItems: 'center', justifyContent: 'center',
        backgroundColor: highlight ? colors.accent : colors.surface2,
        ...(border ? { borderWidth: 2, borderColor: border } : null),
      }, style]}
    >
      {uri
        ? <Image source={{ uri }} style={{ width: size, height: size, borderRadius: 999 }} />
        : <Txt w={700} size={Math.max(11, Math.round(size * 0.42))} color={highlight ? colors.onAccent : colors.text} align="center">{initialOf(name)}</Txt>}
    </View>
  );
}
