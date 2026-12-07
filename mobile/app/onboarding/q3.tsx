// 온보딩 질문 3 (시안 'OnboardQ3'). 하나만 고른다.
// TODO: 답을 받는 API 없음 — 서버로 보내지 않는다. 고른 답은 기기에 저장해 출석 현황의 주간 목표로 쓴다 (2026-12-02). 처음에는 아무것도 고르지 않은 상태 (2026-12-02).
import { attendanceStore } from '../../src/attendance/store';
import { OnboardFrame, useChoices } from '../../src/onboarding/design';

const OPTIONS = [
  { title: '1~2회', desc: '가볍게 시작하고 싶습니다' },
  { title: '3~4회', desc: '꾸준히 습관을 만들고 싶습니다' },
  { title: '5회 이상', desc: '매일 가까이 하고 싶습니다' },
  { title: '아직 정하지 않았습니다', desc: '해 보면서 정하겠습니다' },
];

export default function OnboardQ3() {
  const { selected, toggle } = useChoices([], false);
  return (
    <OnboardFrame
      step={3} backTo="OnboardQ2"
      title={'일주일에 몇 번\n운동하고 싶으십니까?'}
      desc="목표에 맞춰 길드와 주간 보스를 추천해 드립니다."
      next="CharacterCreate"
      nextLabel="완료"
      onNext={() => { if (selected[0]) void attendanceStore.setGoalAnswer(selected[0]); }}
      options={OPTIONS}
      selected={selected}
      onToggle={toggle}
    />
  );
}
