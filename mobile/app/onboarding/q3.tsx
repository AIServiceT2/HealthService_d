// 온보딩 질문 3 (시안 'OnboardQ3'). 하나만 고른다.
// TODO: 답을 받는 API 없음 — 고른 값은 화면 안에서만 쓰고 서버로 보내지 않는다. 처음 선택은 시안 그대로.
import { OnboardFrame, useChoices } from '../../src/onboarding/design';

const OPTIONS = [
  { title: '1~2회', desc: '가볍게 시작하고 싶습니다' },
  { title: '3~4회', desc: '꾸준히 습관을 만들고 싶습니다' },
  { title: '5회 이상', desc: '매일 가까이 하고 싶습니다' },
  { title: '아직 정하지 않았습니다', desc: '해 보면서 정하겠습니다' },
];

export default function OnboardQ3() {
  const { selected, toggle } = useChoices(['3~4회'], false);
  return (
    <OnboardFrame
      progress="100%"
      back
      title={'일주일에 몇 번\n운동하고 싶으십니까?'}
      desc="목표에 맞춰 길드와 주간 보스를 추천해 드립니다."
      next="CharacterCreate"
      nextLabel="완료"
      options={OPTIONS}
      selected={selected}
      onToggle={toggle}
    />
  );
}
