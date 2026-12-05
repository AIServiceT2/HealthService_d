// 생년월일 (시안 'AgeStep'). 2026-12-02부터 회원가입 다음 단계. 만 14세 미만이면 저장하지 않고 안내 화면(UnderAge)으로 보낸다.
// 휠은 위아래로 끌거나 누르고, 칸을 두 번 누르면 숫자로 직접 입력한다.
import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useDraft } from '../../src/onboarding/draft';
import { MIN_SIGNUP_AGE, ageOn, daysInMonth, kstToday, toIsoDate } from '../../src/onboarding/rules';
import { DateWheel, SignupHero, SignupTitle } from '../../src/onboarding/design';
import { BackButton, PrimaryButton, Screen, colors, useGo } from '../../src/ui/kit';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DEFAULT = { year: 2007, month: 4, day: 15 }; // 시안 예시 값

export default function Birth() {
  const go = useGo();
  const { draft, update } = useDraft();
  const thisYear = kstToday().year;
  const years = useMemo(() => Array.from({ length: 100 }, (_, i) => String(thisYear - 99 + i)), [thisYear]);
  const initial = draft.birthDate
    ? { year: +draft.birthDate.slice(0, 4), month: +draft.birthDate.slice(5, 7), day: +draft.birthDate.slice(8, 10) }
    : DEFAULT;
  const [date, setDate] = useState(initial);
  const days = useMemo(() => Array.from({ length: daysInMonth(date.year, date.month) }, (_, i) => String(i + 1)), [date.year, date.month]);

  // 월·연도가 바뀌어 그 달에 없는 날짜가 되면 마지막 날로 맞춘다
  const set = (patch: Partial<typeof date>) => setDate((prev) => {
    const next = { ...prev, ...patch };
    return { ...next, day: Math.min(next.day, daysInMonth(next.year, next.month)) };
  });

  const next = () => {
    if (ageOn(date) < MIN_SIGNUP_AGE) {
      update({ birthDate: null }); // 14세 미만은 생년월일을 남기지 않는다 (시안 '입력한 생년월일은 저장하지 않았습니다')
      go('UnderAge');
      return;
    }
    update({ birthDate: toIsoDate(date) });
    go('GenderStep');
  };

  return (
    <Screen>
      <SignupHero step={1} />
      <BackButton fallback="Login" />
      <SignupTitle title="생년월일을 입력하세요" accent="만 14세" rest="부터 가입할 수 있습니다." />

      {/* 선택 줄 배경 */}
      <View pointerEvents="none" style={{ position: 'absolute', left: 54, right: 54, top: 537, height: 40, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }} />

      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 48 }}>
        <PrimaryButton label="계속하기" onPress={next} style={{ alignSelf: 'center' }} />
      </View>

      {/* 날짜 휠 (월, 일, 연도) */}
      <DateWheel
        top={452}
        cols={[
          {
            label: '월', values: MONTHS, index: date.month - 1, onChange: (i) => set({ month: i + 1 }),
            // 직접 입력: 숫자(1~12) 또는 영문 약어(Apr)
            parse: (t) => {
              const n = Number(t);
              if (Number.isInteger(n) && n >= 1 && n <= 12) return n - 1;
              const i = MONTHS.findIndex((m) => m.toLowerCase() === t.slice(0, 3).toLowerCase());
              return i >= 0 ? i : null;
            },
          },
          { label: '일', values: days, index: date.day - 1, onChange: (i) => set({ day: i + 1 }) },
          { label: '연도', values: years, index: years.indexOf(String(date.year)), onChange: (i) => set({ year: +years[i] }) },
        ]}
      />
    </Screen>
  );
}
