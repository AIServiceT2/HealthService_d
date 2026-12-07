// 온보딩 질문 2 (시안 'OnboardQ2'). 여러 개 고를 수 있다.
// TODO: 답을 받는 API 없음 — 고른 값은 화면 안에서만 쓰고 서버로 보내지 않는다. 처음에는 아무것도 고르지 않은 상태 (2026-12-02).
// 2026-12-07 이시은 요청(참고 이미지 'Target Muscle'): 상체·하체·코어 카드 → 앞·뒤 몸 그림에서 부위를 고르는 화면 (src/onboarding/design.tsx BodyPartQuestion).
import { BodyPartQuestion, useChoices } from '../../src/onboarding/design';

export default function OnboardQ2() {
  const { selected, toggle } = useChoices([], true);
  return <BodyPartQuestion step={4} backTo="OnboardQ1" next="OnboardQ3" selected={selected} onToggle={toggle} />;
}
