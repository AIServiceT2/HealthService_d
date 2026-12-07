// 성별 (시안 'GenderStep', 가입 2단계). 셋 중 하나를 꼭 골라야 넘어간다 (2026-12-05). '밝히지 않음'은 서버에 null로 보낸다.
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import type { Gender } from '../../src/api/account';
import { useDraft } from '../../src/onboarding/draft';
import { SignupTitle, SignupTopBar } from '../../src/onboarding/design';
import { PrimaryButton, Screen, Txt, colors, useGo, space } from '../../src/ui/kit';

type Choice = Gender | 'NONE';
const OPTIONS: { value: Choice; label: string }[] = [
  { value: 'MALE', label: '남성' }, { value: 'FEMALE', label: '여성' }, { value: 'NONE', label: '밝히지 않음' },
];

export default function GenderStep() {
  const go = useGo();
  const { draft, update } = useDraft();
  const [choice, setChoice] = useState<Choice | null>(draft.gender);

  const next = () => {
    if (!choice) return;
    update({ gender: choice === 'MALE' || choice === 'FEMALE' ? choice : null });
    go('OnboardQ1'); // 2026-12-02 순서: 회원가입 → 생년월일 → 성별 → 온보딩 질문
  };

  return (
    <Screen>
      <SignupTopBar step={2} fallback="AgeStep" />
      <SignupTitle title="성별을 선택해 주십시오" accent="밝히지 않음" rest="을 골라도 가입할 수 있습니다." />

      {/* 성별 라디오 (다시 누르면 선택 취소) */}
      <View accessibilityRole="radiogroup" accessibilityLabel="성별" style={{ position: 'absolute', left: 20, right: 20, top: 467, gap: 14 }}>
        {OPTIONS.map((o) => {
          const on = choice === o.value;
          const c = on ? colors.accent : colors.textDisabled;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.label}
              onPress={() => setChoice(on ? null : o.value)}
              style={({ pressed }) => ({
                alignSelf: 'flex-start', height: 48, paddingLeft: 14, paddingRight: 20, borderRadius: 999, borderWidth: 1.5, borderColor: c,
                flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? 0.7 : 1,
              })}
            >
              <View style={{ width: 18, height: 18, borderRadius: 999, borderWidth: 1.5, borderColor: c, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ width: 8, height: 8, borderRadius: 999, backgroundColor: c }} />
              </View>
              <Txt w={600} size={16}>{o.label}</Txt>
            </Pressable>
          );
        })}
      </View>

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: space.bottomButton }}>
        <PrimaryButton label="계속하기" onPress={next} disabled={!choice} style={{ alignSelf: 'center' }} />
      </View>
    </Screen>
  );
}
