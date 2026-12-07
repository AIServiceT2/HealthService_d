// 운동 검색용 목록: AI 렙 판정 엔진이 판정할 수 있는 15종 (ai/rep_engine/exercises.py, ai/README.md).
// 실제로 운동을 시작할 수 있는지는 서버 운동 목록(API-018)에 있는지로 정한다. 2026-12-07부터 15종 모두 열려 있다 (성민규 요청으로 범위 넓힘).
// view·how·pose: 촬영 방향·인정 기준·시작 자세 안내. ai/config/catalog/cat_2026-12-07b.yaml 각 종목 주석(판정 각도·측면/정면 촬영)을
// 쉬운 말로 옮긴 것이다. 기준값은 모두 실측 근거 없는 [가정]이라 숫자는 스쿼트(앱 판정기)만 쓴다.
// 카테고리·단련 부위는 근거 문서가 없어 단련 부위 기준으로 나눈 [제안·팀 확인 필요] 값이다.

export type ExerciseCategory = 'LOWER' | 'UPPER' | 'CORE' | 'CARDIO';

export const CATEGORY_LABEL: Record<ExerciseCategory, string> = { LOWER: '하체', UPPER: '상체', CORE: '코어', CARDIO: '유산소' };
export const CATEGORY_ORDER: ExerciseCategory[] = ['LOWER', 'UPPER', 'CORE', 'CARDIO'];

export type CameraView = 'SIDE' | 'FRONT';
export type CatalogExercise = {
  code: string; name: string; category: ExerciseCategory; part: string;
  /** 카메라에 몸의 어느 쪽을 보여 줄지. SIDE = 옆모습, FRONT = 정면 (사이드 레그 리프트는 누운 몸의 배 쪽) */
  view: CameraView;
  /** 시작 자세 (서서 / 엎드려 / 누워 / 네발) */
  pose: string;
  /** 1회로 세는 기준 (한두 문장) */
  how: string;
};

export const EXERCISE_CATALOG: CatalogExercise[] = [
  { code: 'SQUAT', name: '스쿼트', category: 'LOWER', part: '허벅지 앞·엉덩이' , view: 'SIDE', pose: '서서', how: '충분히 앉았다가 끝까지 일어나야 1회로 셉니다.' },
  { code: 'LUNGE', name: '런지', category: 'LOWER', part: '허벅지·엉덩이' , view: 'SIDE', pose: '서서', how: '한 발을 앞으로 내딛고 무릎이 충분히 굽을 때까지 내려갔다가 일어나야 1회로 셉니다.' },
  { code: 'SIDE_LUNGE', name: '사이드 런지', category: 'LOWER', part: '허벅지 안쪽' , view: 'FRONT', pose: '서서', how: '카메라를 정면으로 보고, 왼쪽으로 1번 + 오른쪽으로 1번 앉았다 일어나면 1회로 셉니다.' },
  { code: 'GLUTE_BRIDGE', name: '글루트 브릿지', category: 'LOWER', part: '엉덩이' , view: 'SIDE', pose: '누워서 무릎을 세우고', how: '엉덩이를 들어 어깨·엉덩이·무릎이 일직선에 가까워졌다가 내려와야 1회로 셉니다.' },
  { code: 'SIDE_LEG_LIFT', name: '사이드 레그 리프트', category: 'LOWER', part: '엉덩이 옆' , view: 'FRONT', pose: '옆으로 누워서', how: '배 쪽이 카메라를 향하게 눕고, 위쪽 다리를 충분히 들었다가 내려야 1회로 셉니다.' },
  { code: 'DONKEY_KICK', name: '돈키 킥', category: 'LOWER', part: '엉덩이' , view: 'SIDE', pose: '네발 자세로', how: '한쪽 허벅지가 몸통과 일직선에 가깝게 뒤로 차올렸다가 돌아와야 1회로 셉니다.' },
  { code: 'CALF_RAISE', name: '카프 레이즈', category: 'LOWER', part: '종아리' , view: 'SIDE', pose: '서서', how: '발뒤꿈치를 충분히 들어 올렸다가 내려야 1회로 셉니다. 발목 높이로 재서 다른 운동보다 덜 정확할 수 있어요.' },
  { code: 'PUSHUP', name: '푸시업', category: 'UPPER', part: '가슴·팔' , view: 'SIDE', pose: '엎드려서', how: '팔꿈치가 충분히 굽을 때까지 내려갔다가 팔을 펴야 1회로 셉니다.' },
  { code: 'INVERTED_SHOULDER_PRESS', name: '인버티드 숄더 프레스', category: 'UPPER', part: '어깨' , view: 'SIDE', pose: '엉덩이를 높이 든 자세(파이크)로', how: '엉덩이를 든 채 팔꿈치를 굽혀 머리를 내렸다가 팔을 펴야 1회로 셉니다.' },
  { code: 'SITUP', name: '윗몸 일으키기', category: 'CORE', part: '복부' , view: 'SIDE', pose: '누워서 무릎을 세우고', how: '상체를 충분히 일으켰다가 누워야 1회로 셉니다. 다리를 들어 배에 붙이면 세지 않아요.' },
  { code: 'REVERSE_CRUNCH', name: '리버스 크런치', category: 'CORE', part: '아랫배' , view: 'SIDE', pose: '누워서', how: '무릎을 가슴 쪽으로 충분히 말아 올렸다가 돌아와야 1회로 셉니다.' },
  { code: 'BIRD_DOG', name: '버드독', category: 'CORE', part: '허리·코어' , view: 'SIDE', pose: '네발 자세로', how: '왼팔+오른다리 1번, 오른팔+왼다리 1번을 쭉 뻗었다 돌아오면 1회로 셉니다.' },
  { code: 'SUPERMAN', name: '슈퍼맨', category: 'CORE', part: '등·허리' , view: 'SIDE', pose: '엎드려서', how: '팔·가슴과 다리를 함께 들었다가 내려야 1회로 셉니다.' },
  { code: 'HIGH_KNEE', name: '하이 니', category: 'CARDIO', part: '전신·심폐' , view: 'SIDE', pose: '서서', how: '왼쪽·오른쪽 무릎을 차례로 엉덩이 높이 가까이 올리면 1회로 셉니다.' },
  { code: 'MOUNTAIN_CLIMBER', name: '마운틴 클라이머', category: 'CARDIO', part: '전신·코어' , view: 'SIDE', pose: '팔을 짚고 엎드린 자세로', how: '손으로 바닥을 짚은 채 왼쪽·오른쪽 무릎을 차례로 가슴 쪽으로 당기면 1회로 셉니다.' },
];

/** 이름·단련 부위·분야(하체 등)에 검색어가 들어 있는지 (공백 무시). 분야는 2026-12-06 추천 검색어 태그용으로 추가 */
export function matchesQuery(e: CatalogExercise, query: string): boolean {
  const q = query.replace(/\s/g, '').toLowerCase();
  if (!q) return true;
  return [e.name, e.part, e.code, CATEGORY_LABEL[e.category]].some((v) => v.replace(/\s/g, '').toLowerCase().includes(q));
}

/** 코드로 찾기. 목록에 없으면 null */
export const findExercise = (code: string): CatalogExercise | null => EXERCISE_CATALOG.find((e) => e.code === code) ?? null;

/** 카메라 앞에 서는 법 한 줄 (튜토리얼·운동 화면 안내) */
export function viewHint(e: CatalogExercise | null): string {
  if (!e) return '몸 전체가 화면에 보이게 해 주세요';
  return e.view === 'FRONT'
    ? `${e.pose} ${e.code === 'SIDE_LEG_LIFT' ? '배 쪽이' : '몸 정면이'} 카메라를 향하게 하고, 몸 전체가 보이게 해 주세요`
    : `${e.pose} 몸 옆모습이 카메라를 향하게 하고, 몸 전체가 보이게 해 주세요`;
}

/** 한글 받침에 맞는 조사 (은/는, 이/가 등). 예: josa('푸시업', '은', '는') → '푸시업은' */
export function josa(word: string, withBatchim: string, without: string): string {
  const last = word.charCodeAt(word.length - 1);
  const has = last >= 0xac00 && last <= 0xd7a3 && (last - 0xac00) % 28 !== 0;
  return word + (has ? withBatchim : without);
}
