// 동그란 프로필 사진. 서버에 올린 사진이 있으면 그 사진, 없으면 단색 원 (2026-12-06, 단색은 2026-12-07 이시은 요청).
// editable이면 오른쪽 아래 연필 버튼으로 앨범에서 사진을 바꾼다 (서버에 저장, src/settings/profilePhoto.ts. 2026-12-07).
// 사진은 photoCache로 한 번만 받는다 (화면을 열 때마다 다시 묻지 않아 '사진 없음' 404가 반복되지 않음).
import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { saveProfilePhoto } from '../settings/profilePhoto';
import { Icon, Tap, colors } from '../ui/kit';
import { snack } from '../ui/snack';
import { photoCache } from '../guild/UserAvatar';

const PENCIL = 'M16.035 3.015a3 3 0 0 1 4.099-.135l.144.135.707.707a3 3 0 0 1 .135 4.098l-.135.144L9.773 19.177a1.5 1.5 0 0 1-.562.354l-.162.047-4.454 1.028a1.001 1.001 0 0 1-1.22-1.088l.02-.113 1.027-4.455a1.5 1.5 0 0 1 .29-.598l.111-.125zm-.707 3.535-8.99 8.99-.636 2.758 2.758-.637 8.99-8.99-2.122-2.12Zm3.536-2.121a1 1 0 0 0-1.32-.083l-.094.083-.708.707 2.122 2.121.707-.707a1 1 0 0 0 .083-1.32l-.083-.094z'; // MingCute pencil_line

export function ProfileAvatar({ userId, avatarId, size, editable = false }: {
  userId: string; avatarId: string | null | undefined; size: number; editable?: boolean;
}) {
  const [uri, setUri] = useState<string | null>(() => photoCache.peek(userId) ?? null);
  useFocusEffect(useCallback(() => {
    let alive = true;
    void photoCache.get(userId).then((u) => { if (alive) setUri(u); });
    return () => { alive = false; };
  }, [userId]));

  const pick = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
      const a = res.canceled ? null : res.assets[0];
      if (!a) return;
      const saved = await saveProfilePhoto(userId, { uri: a.uri, base64: a.base64 });
      if (saved) { setUri(saved); photoCache.set(userId, saved); snack('프로필 사진을 바꿨어요', 'success'); }
      else snack('사진을 올리지 못했어요. 2MB 이하 사진으로 다시 시도해 주세요.', 'error');
    } catch {
      // 고르지 못하면 그대로 둔다
    }
  };

  return (
    <View style={{ width: size, height: size }}>
      <View accessible accessibilityLabel="프로필 사진" style={{ width: size, height: size, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        {uri
          ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
          // 사진이 없으면 단색으로 채운다 (2026-12-07 이시은 요청: 기본 프로필은 단색)
          : null}
      </View>
      {editable && (
        <Tap label="프로필 사진 바꾸기" onPress={() => void pick()}
          style={{ position: 'absolute', right: -6, bottom: -6, width: 30, height: 30, borderRadius: 999, backgroundColor: colors.accent, borderWidth: 2, borderColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon d={PENCIL} size={14} color={colors.onAccent} />
        </Tap>
      )}
    </View>
  );
}
