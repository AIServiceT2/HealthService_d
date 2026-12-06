// 운동 검색용 목록: AI 렙 판정 엔진이 판정할 수 있는 15종 (ai/rep_engine/exercises.py, ai/README.md).
// 실제로 운동을 시작할 수 있는지는 서버 운동 목록(API-018)에 있는지로 정한다. 지금(MVP)은 스쿼트만 열려 있다.
// 카테고리·단련 부위는 근거 문서가 없어 단련 부위 기준으로 나눈 [제안·팀 확인 필요] 값이다.

export type ExerciseCategory = 'LOWER' | 'UPPER' | 'CORE' | 'CARDIO';

export const CATEGORY_LABEL: Record<ExerciseCategory, string> = { LOWER: '하체', UPPER: '상체', CORE: '코어', CARDIO: '유산소' };
export const CATEGORY_ORDER: ExerciseCategory[] = ['LOWER', 'UPPER', 'CORE', 'CARDIO'];

export type CatalogExercise = { code: string; name: string; category: ExerciseCategory; part: string };

export const EXERCISE_CATALOG: CatalogExercise[] = [
  { code: 'SQUAT', name: '스쿼트', category: 'LOWER', part: '허벅지 앞·엉덩이' },
  { code: 'LUNGE', name: '런지', category: 'LOWER', part: '허벅지·엉덩이' },
  { code: 'SIDE_LUNGE', name: '사이드 런지', category: 'LOWER', part: '허벅지 안쪽' },
  { code: 'GLUTE_BRIDGE', name: '글루트 브릿지', category: 'LOWER', part: '엉덩이' },
  { code: 'SIDE_LEG_LIFT', name: '사이드 레그 리프트', category: 'LOWER', part: '엉덩이 옆' },
  { code: 'DONKEY_KICK', name: '돈키 킥', category: 'LOWER', part: '엉덩이' },
  { code: 'CALF_RAISE', name: '카프 레이즈', category: 'LOWER', part: '종아리' },
  { code: 'PUSHUP', name: '푸시업', category: 'UPPER', part: '가슴·팔' },
  { code: 'INVERTED_SHOULDER_PRESS', name: '인버티드 숄더 프레스', category: 'UPPER', part: '어깨' },
  { code: 'SITUP', name: '윗몸 일으키기', category: 'CORE', part: '복부' },
  { code: 'REVERSE_CRUNCH', name: '리버스 크런치', category: 'CORE', part: '아랫배' },
  { code: 'BIRD_DOG', name: '버드독', category: 'CORE', part: '허리·코어' },
  { code: 'SUPERMAN', name: '슈퍼맨', category: 'CORE', part: '등·허리' },
  { code: 'HIGH_KNEE', name: '하이 니', category: 'CARDIO', part: '전신·심폐' },
  { code: 'MOUNTAIN_CLIMBER', name: '마운틴 클라이머', category: 'CARDIO', part: '전신·코어' },
];

/** 이름·단련 부위·분야(하체 등)에 검색어가 들어 있는지 (공백 무시). 분야는 2026-12-06 추천 검색어 태그용으로 추가 */
export function matchesQuery(e: CatalogExercise, query: string): boolean {
  const q = query.replace(/\s/g, '').toLowerCase();
  if (!q) return true;
  return [e.name, e.part, e.code, CATEGORY_LABEL[e.category]].some((v) => v.replace(/\s/g, '').toLowerCase().includes(q));
}
