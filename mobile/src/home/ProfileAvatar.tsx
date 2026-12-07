// 동그란 프로필 사진. 저장된 사진(서버 → 이 기기 순)이 있으면 그 사진, 없으면 고른 캐릭터를 보여 준다 (2026-12-06).
// editable이면 오른쪽 아래 연필 버튼으로 앨범에서 사진을 바꾼다 (서버 DB에 저장, src/settings/profilePhoto.ts, 2026-12-07).
import { useCallback, useState } from 'react';
import { Image, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from 'expo-router';
import { profilePhoto, saveProfilePhoto } from '../settings/profilePhoto';
import { Icon, Img, Tap, colors } from '../ui/kit';
import { snack } from '../ui/snack';
import { avatarImg } from './design';

const PENCIL = 'M16.035 3.015a3 3 0 0 1 4.099-.135l.144.135.707.707a3 3 0 0 1 .135 4.098l-.135.144L9.773 19.177a1.5 1.5 0 0 1-.562.354l-.162.047-4.454 1.028a1.001 1.001 0 0 1-1.22-1.088l.02-.113 1.027-4.455a1.5 1.5 0 0 1 .29-.598l.111-.125zm-.707 3.535-8.99 8.99-.636 2.758 2.758-.637 8.99-8.99-2.122-2.12Zm3.536-2.121a1 1 0 0 0-1.32-.083l-.094.083-.708.707 2.122 2.121.707-.707a1 1 0 0 0 .083-1.32l-.083-.094z'; // MingCute pencil_line

export function ProfileAvatar({ userId, avatarId, size, editable = false }: {
  userId: string; avatarId: string | null | undefined; size: number; editable?: boolean;
}) {
  const [uri, setUri] = useState<string | null>(null);
  useFocusEffect(useCallback(() => {
    let alive = true;
    void profilePhoto(userId).then((u) => { if (alive) setUri(u); });
    return () => { alive = false; };
  }, [userId]));

  const pick = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6, base64: true });
      const a = res.canceled ? null : res.assets[0];
      if (!a) return;
      const uploaded = await saveProfilePhoto(userId, { uri: a.uri, base64: a.base64 });
      setUri(await profilePhoto(userId));
      snack(uploaded ? '프로필 사진을 바꿨어요' : '서버에 올리지 못해 이 기기에만 저장했어요', uploaded ? 'success' : 'info');
    } catch {
      // 고르지 못하면 그대로 둔다
    }
  };

  return (
    <View style={{ width: size, height: size }}>
      <View accessible accessibilityLabel="프로필 사진" style={{ width: size, height: size, borderRadius: 999, overflow: 'hidden', backgroundColor: colors.surface2, borderWidth: 1.5, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
        {uri
          ? <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
          // 캐릭터 그림은 원 가운데에 전신이 오게 둔다 (2026-12-06 이시은 요청)
          : <Img src={avatarImg(avatarId)} fit="contain" style={{ width: size * 0.82, height: size * 0.82 }} />}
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
