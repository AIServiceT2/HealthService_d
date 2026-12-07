// 온보딩 질문 1 (시안 'OnboardQ1'). 여러 개 고를 수 있다.
// TODO: 답을 받는 API 없음 — 고른 값은 화면 안에서만 쓰고 서버로 보내지 않는다. 처음에는 아무것도 고르지 않은 상태 (2026-12-02).
import { OnboardFrame, useChoices } from '../../src/onboarding/design';

const OPTIONS = [
  { title: '꾸준한 운동 습관', desc: '매일 조금씩 운동을 이어 가고 싶습니다' },
  { title: '하체·체형 관리', desc: '허벅지·엉덩이 근력을 키우고 싶습니다' },
  { title: '친구와 함께하는 재미', desc: '길드원과 함께 보스를 공략하고 싶습니다' },
];

export default function OnboardQ1() {
  const { selected, toggle } = useChoices([], true);
  return (
    <OnboardFrame
      step={3} backTo="GenderStep"
      title={'전운시에서 무엇을\n얻고 싶으십니까?'}
      desc="해당하는 것을 모두 골라 주십시오."
      next="OnboardQ2"
      nextLabel="다음"
      options={OPTIONS}
      selected={selected}
      onToggle={toggle}
      multi
    />
  );
}
