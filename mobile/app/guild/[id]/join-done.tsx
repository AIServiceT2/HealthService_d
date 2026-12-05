// 길드 가입 완료 (시안 'GuildJoinDone'). 가입 뒤라 API-010·046으로 이름·인원·보스를 읽는다 (실패해도 화면은 그린다).
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { game } from '../../../src/auth/session';
import { useLoad } from '../../../src/game/useLoad';
import { home } from '../../../src/home/api';
import { ICON, Icon, PrimaryButton, Screen, Tap, Txt, colors } from '../../../src/ui/kit';
import { DICON } from '../../../src/guild/design';

// 시안: 96px 원에 radial-gradient(circle) 70%까지 퍼짐 + scale(1.6) → 153.6px 원, 그라데이션 반지름 = 48√2 × 1.6
const GLOW = 153.6;
const GLOW_R = 48 * Math.SQRT2 * 1.6;

export default function GuildJoinDone() {
  const { id, name: nameParam } = useLocalSearchParams<{ id: string; name?: string }>();
  const { data } = useLoad(async () => {
    const [guild, boss] = await Promise.all([home.guild(id).catch(() => null), game.guildBoss(id).catch(() => null)]);
    return { guild, boss };
  }, [id]);
  const name = data?.guild?.name ?? nameParam ?? '길드';
  const count = data?.guild?.memberCount;
  const boss = data?.boss;
  const bossText = boss ? (boss.status === 'DEFEATED' ? '처치 완료' : `HP ${boss.hp.toLocaleString()}`) : '—';

  return (
    <Screen>
      <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 20, right: 20, top: 190, alignItems: 'center', gap: 8 }}>
        <View style={{ width: 96, height: 96, marginBottom: 16 }}>
          <Svg width={GLOW} height={GLOW} style={{ position: 'absolute', left: (96 - GLOW) / 2, top: (96 - GLOW) / 2 }}>
            <Defs>
              <RadialGradient id="joinGlow" cx={GLOW / 2} cy={GLOW / 2} r={GLOW_R} gradientUnits="userSpaceOnUse">
                <Stop offset={0} stopColor={colors.accent} stopOpacity={0.25} />
                <Stop offset={0.7} stopColor={colors.accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Circle cx={GLOW / 2} cy={GLOW / 2} r={GLOW / 2} fill="url(#joinGlow)" />
          </Svg>
          <View style={{ position: 'absolute', left: 12, top: 12, right: 12, bottom: 12, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={ICON.check} size={36} color="#000000" />
          </View>
        </View>
        <Txt face="display" size={24} align="center" accessibilityRole="header">
          <Txt face="display" size={24} color={colors.accent}>{name}</Txt>에{'\n'}가입했습니다
        </Txt>
        <Txt size={14} color={colors.textSecondary} align="center" style={{ lineHeight: 22.4 }}>
          이제 길드원과 함께 주간 보스를 공략하고{'\n'}출석 레이스에 참여할 수 있습니다.
        </Txt>
      </View>

      {/* 가입한 길드 카드 (TODO(API 없음): 길드 분야·보스 이름 → 분야는 빼고 보스는 체력으로) */}
      <View style={{ position: 'absolute', left: 20, right: 20, top: 470, padding: 18, borderRadius: 18, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 14, backgroundColor: '#3A3A3C' }} />
        <View style={{ flex: 1, gap: 3 }}>
          <Txt w={700} size={15} numberOfLines={1}>{name}</Txt>
          <Txt size={13} color={colors.textSecondary}>길드원 {count ?? '—'}명 · 이번 주 보스 {bossText}</Txt>
        </View>
      </View>

      {/* 아래 버튼 */}
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 4, alignItems: 'center' }}>
        <PrimaryButton label="길드 보러 가기" to="GuildHome" replace />
        {/* 초대 코드는 길드장만 만들 수 있다 (API-012). 길드원이면 초대 팝업이 그 안내를 보여 준다 */}
        <Tap to="GuildInvite" params={{ id, name }} label="친구도 초대하기" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon d={DICON.userAdd} size={18} color="#FFFFFF" />
          <Txt w={600} size={14}>친구도 초대하기</Txt>
        </Tap>
      </View>
    </Screen>
  );
}
