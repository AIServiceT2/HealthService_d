// 레이드 결과 성공 (시안 'GuildRaidSuccess'). 지난 주 레이드 결과 API가 없어 모양은 시안 그대로, 값은 빈 상태로 둔다.
// TODO(API 없음): 지난 주 레이드 결과(기간·참여 인원·길드 총 피해·길드원별 기여·길드 보상) API
import { View } from 'react-native';
import { BackButton, BottomArea, Icon, Img, PrimaryButton, Screen, Txt, colors } from '../../src/ui/kit';
import { DICON, Glow, MvpCard, ResultRankCard } from '../../src/guild/design';

export default function GuildRaidSuccess() {
  return (
    <Screen>
      <BackButton fallback="GuildHome" />
      <Txt w={700} size={17} align="center" style={{ position: 'absolute', left: 72, right: 72, top: 60 }}>레이드 결과</Txt>

      {/* 쓰러진 보스 + 도장 */}
      <Glow id="raidSuccessGlow" size={180} alpha={0.22} style={{ left: 105, top: 92 }} />
      {/* 시안 filter: grayscale(1) */}
      <View style={{ position: 'absolute', left: 130, top: 100, width: 130, height: 130, opacity: 0.35, filter: 'grayscale(1)' }}>
        <Img src="boss_reaper" style={{ width: 130, height: 130 }} />
      </View>
      {/* 시안: height 38 + 테두리 3px(content-box) = 44 */}
      <View style={{ position: 'absolute', left: 132, top: 148, height: 44, paddingHorizontal: 14, borderRadius: 10, borderWidth: 3, borderColor: colors.accent, transform: [{ rotate: '-12deg' }] }}>
        <Txt face="display" size={20} color={colors.accent} style={{ lineHeight: 32 }}>처치 성공</Txt>
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 238, alignItems: 'center', gap: 6 }}>
        <Txt face="display" size={24} align="center">주간 보스를 쓰러뜨렸습니다!</Txt>
        <Txt size={13} color={colors.textSecondary} align="center">지난 레이드 기록이 아직 없어요</Txt>
      </View>

      <MvpCard style={{ top: 318 }} />
      <ResultRankCard style={{ top: 408 }} />

      {/* 길드 보상 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 672, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Icon d={DICON.gift} size={18} color={colors.accent} />
        <Txt size={13} color={colors.textSecondary}>
          길드 보상: <Txt w={600} size={13} color="#FFFFFF">—</Txt>
        </Txt>
      </View>

      <BottomArea>
        <PrimaryButton label="길드 홈으로" to="GuildHome" />
      </BottomArea>
    </Screen>
  );
}
