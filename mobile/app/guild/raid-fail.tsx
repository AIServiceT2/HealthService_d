// 레이드 결과 실패 (시안 'GuildRaidFail'). 지난 주 레이드 결과 API가 없어 시안 그대로 (값은 TODO: 값 미정)
import { View } from 'react-native';
import { BackButton, BottomArea, Img, PrimaryButton, Screen, Txt, colors } from '../../src/ui/kit';
import { Bar, MvpCard, ResultRankCard } from '../../src/guild/design';

export default function GuildRaidFail() {
  return (
    <Screen>
      <BackButton fallback="GuildHome" />
      <Txt w={700} size={17} align="center" style={{ position: 'absolute', left: 0, right: 0, top: 60 }}>레이드 결과</Txt>

      {/* 살아남은 보스 + 도장 */}
      <Img src="boss_attack" style={{ position: 'absolute', left: 125, top: 96, width: 140, height: 140 }} />
      {/* 시안: height 34 + 테두리 2px(content-box) = 38 */}
      <View style={{ position: 'absolute', left: 150, top: 196, height: 38, paddingHorizontal: 12, borderRadius: 10, backgroundColor: colors.surface2, borderWidth: 2, borderColor: colors.textDisabled, transform: [{ rotate: '-8deg' }] }}>
        <Txt face="display" size={17} color="#D1D1D6" style={{ lineHeight: 30 }}>미션 실패</Txt>
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, top: 244, alignItems: 'center', gap: 6 }}>
        <Txt face="display" size={24} align="center">아쉽게 놓쳤습니다</Txt>
        <Txt size={13} color={colors.textSecondary} align="center">[기간] · 길드원 [N]명 참여 · 길드 총 피해 [N]</Txt>{/* TODO: 값 미정 */}
      </View>

      {/* 남은 체력 */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 314, gap: 6 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt size={13} color={colors.textSecondary}>보스에게 남은 체력</Txt>
          <Txt w={700} size={13}>[N]%</Txt>{/* TODO: 값 미정 */}
        </View>
        <Bar pct={22} height={10} fill="#8E8E93" />
      </View>

      <MvpCard style={{ top: 368 }} />
      <ResultRankCard style={{ top: 458 }} />

      <Txt size={13} color={colors.textSecondary} align="center" style={{ position: 'absolute', left: 20, right: 20, top: 704 }}>
        다음 주 보스는 [N]일 뒤에 나타납니다{/* TODO: 값 미정 */}
      </Txt>

      <BottomArea>
        <PrimaryButton label="다음 레이드 준비하기" to="GuildHome" />
      </BottomArea>
    </Screen>
  );
}
