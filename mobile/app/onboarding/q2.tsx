// 온보딩 질문 2 (시안 'OnboardQ2'). 여러 개 고를 수 있다.
// TODO: 답을 받는 API 없음 — 고른 값은 화면 안에서만 쓰고 서버로 보내지 않는다. 처음에는 아무것도 고르지 않은 상태 (2026-12-02).
import { OnboardFrame, useChoices } from '../../src/onboarding/design';

const OPTIONS = [
  { title: '상체', desc: '가슴·어깨·팔 근력' },
  { title: '하체', desc: '허벅지·엉덩이·종아리 근력' },
  { title: '코어', desc: '복근·허리 안정감' },
  { title: '잘 모르겠습니다', desc: '추천을 받고 싶다면 이것을 골라 주십시오' },
];

export default function OnboardQ2() {
  const { selected, toggle } = useChoices([], true);
  return (
    <OnboardFrame
      step={2} backTo="OnboardQ1"
      title={'어떤 부위를\n키우고 싶으십니까?'}
      desc="여러 개 고를 수 있습니다. 나중에 바꿀 수 있습니다."
      next="OnboardQ3"
      nextLabel="다음"
      options={OPTIONS}
      selected={selected}
      onToggle={toggle}
      multi
    />
  );
}
