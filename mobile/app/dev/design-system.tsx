// 시안: design 2/screens/DesignSystem.html (디자인 시스템 · 전운시 디자인 시스템)
// 시안 보드는 1160×732라 가로·세로로 스크롤해서 본다.
import type { ReactNode } from 'react';
import { ScrollView, View, type ViewStyle } from 'react-native';
import { Txt, colors } from '../../src/ui/kit';

const GRAY = '#808080';

// 글자 크기 표 (시안 grid → 줄마다 가로 flex, 줄 간격 26)
function TypeTable({ left, top, cols, rows, alignLast }: {
  left: number; top: number; cols: [number, number, number]; rows: [string, string, string][]; alignLast?: 'right';
}) {
  return (
    <View style={{ position: 'absolute', left, top, gap: 26 }}>
      {rows.map(([name, px, weight]) => (
        <View key={name} style={{ flexDirection: 'row' }}>
          <Txt w={600} size={13} style={{ width: cols[0], lineHeight: 20 }}>{name}</Txt>
          <Txt size={13} color={GRAY} style={{ width: cols[1], lineHeight: 20 }}>{px}</Txt>
          <Txt size={13} color={GRAY} align={alignLast} style={{ width: cols[2], lineHeight: 20 }}>{weight}</Txt>
        </View>
      ))}
    </View>
  );
}

// 색 견본 상자 (안쪽 글자는 시안처럼 절대 위치)
function Swatch({ box, children }: { box: ViewStyle; children: ReactNode }) {
  return <View style={[{ position: 'absolute' }, box]}>{children}</View>;
}

// 가로 한 줄짜리 색 견본 (LABEL ~ SEPARATOR)
function RowSwatch({ top, height, bg, fg, name, hex, hexColor }: {
  top: number; height: number; bg: string; fg: string; name: string; hex: string; hexColor?: string;
}) {
  return (
    <View style={{
      position: 'absolute', left: 592, top, width: 377, height, backgroundColor: bg,
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 23, paddingRight: 31,
    }}>
      <Txt w={600} size={11} color={fg}>{name}</Txt>
      <Txt size={11} color={hexColor ?? fg}>{hex}</Txt>
    </View>
  );
}

function Label({ left, top, size, w = 400, color, children }: { left: number; top: number; size: number; w?: 400 | 600; color: string; children: ReactNode }) {
  return <Txt w={w} size={size} color={color} style={{ position: 'absolute', left, top }}>{children}</Txt>;
}

export default function DesignSystem() {
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.bg }} bounces={false}>
      <ScrollView horizontal bounces={false}>
        <View style={{ width: 1160, height: 732, backgroundColor: colors.bg, overflow: 'hidden' }}>
          {/* 슬로건 */}
          <Txt face="logo" size={56} lh={1.22} ls={-1.2} color="#F7F7F7" style={{ position: 'absolute', left: 95, top: 40 }}>
            운동한 만큼{'\n'}캐릭터가 싸운다
          </Txt>
          <Txt w={600} size={12} ls={0.2} color={colors.accent} style={{ position: 'absolute', left: 95, top: 287 }}>G마켓 산스 · PRETENDARD</Txt>
          <Txt size={11} lh={1.75} color={GRAY} style={{ position: 'absolute', left: 95, top: 316, width: 330 }}>
            제목·숫자·버튼은 G마켓 산스로 운동하는 에너지를 살리고, 본문은 Pretendard로 또렷하게 읽히도록 구성했습니다.
          </Txt>

          {/* 글자 크기 */}
          <TypeTable left={500} top={34} cols={[120, 60, 110]} rows={[
            ['Large Title', '34', 'Bold'], ['Title 1', '28', 'Bold'], ['Title 2', '22', 'Bold'],
            ['Title 3', '20', 'Semibold'], ['Headline', '17', 'Semibold'],
          ]} />
          <TypeTable left={830} top={126} cols={[115, 50, 80]} alignLast="right" rows={[
            ['Body', '17', 'Regular'], ['Callout', '16', 'Regular'], ['Subheadline', '15', 'Regular'],
            ['Footnote', '13', 'Regular'], ['Caption 1', '12', 'Regular'], ['Caption 2', '11', 'Regular'],
          ]} />

          {/* 주 색상 */}
          <Swatch box={{ left: 0, top: 433, width: 592, height: 223, backgroundColor: colors.accent }}>
            <Label left={21} top={24} size={13} w={600} color="#000000">PRIMARY 500</Label>
            <Label left={21} top={46} size={15} color="#000000">#B9FD50</Label>
            <Txt size={11} lh={1.75} color="#3F5A12" style={{ position: 'absolute', left: 264, top: 126, width: 300 }}>
              전운시의 컬러시스템은 어두운 방에서도 운동한 부위와 인정된 렙이 또렷하게 빛나도록, 어두운 바탕 위에 형광 그린을 강조색으로 사용하여 구축하였습니다.
            </Txt>
          </Swatch>
          <Swatch box={{ left: 0, top: 656, width: 295, height: 76, backgroundColor: colors.accentLight }}>
            <Label left={21} top={18} size={11} w={600} color="#5C7A1F">PRIMARY 300</Label>
            <Label left={21} top={36} size={11} color="#5C7A1F">#D6FF94</Label>
          </Swatch>
          <Swatch box={{ left: 295, top: 656, width: 297, height: 76, backgroundColor: colors.accentDark }}>
            <Label left={22} top={18} size={11} w={600} color="#E4F7C2">PRIMARY 700</Label>
            <Label left={22} top={36} size={11} color="#E4F7C2">#7FAF2E</Label>
          </Swatch>

          {/* 글자·회색 */}
          <RowSwatch top={433} height={74} bg="#FFFFFF" fg="#000000" name="LABEL" hex="#FFFFFF" />
          <RowSwatch top={507} height={75} bg={colors.textSecondary} fg="#000000" name="SECONDARY LABEL" hex="#98989F" />
          <RowSwatch top={582} height={74} bg={colors.textDisabled} fg="#FFFFFF" name="SYSTEM GRAY 2" hex="#636366" />
          <RowSwatch top={656} height={76} bg={colors.border} fg="#FFFFFF" name="SEPARATOR" hex="#38383A" hexColor={colors.textSecondary} />

          {/* 바탕색 */}
          <Swatch box={{ left: 969, top: 433, width: 191, height: 149, backgroundColor: '#000000' }}>
            <Label left={23} top={26} size={11} w={600} color="#F7F7F7">BACKGROUND</Label>
            <Label left={23} top={46} size={11} color="#CCCCCC">#000000</Label>
          </Swatch>
          <Swatch box={{ left: 969, top: 582, width: 191, height: 74, backgroundColor: colors.surface }}>
            <Label left={23} top={18} size={11} w={600} color="#F7F7F7">SECONDARY BG</Label>
            <Label left={23} top={38} size={11} color="#CCCCCC">#1C1C1E</Label>
          </Swatch>
          <Swatch box={{ left: 969, top: 656, width: 191, height: 76, backgroundColor: colors.surface2 }}>
            <Label left={23} top={18} size={11} w={600} color="#F7F7F7">TERTIARY BG</Label>
            <Label left={23} top={38} size={11} color="#CCCCCC">#2C2C2E</Label>
          </Swatch>
        </View>
      </ScrollView>
    </ScrollView>
  );
}
