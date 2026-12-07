// 전운시 디자인 토큰 — 캔버스 시안(2026-11-23) 기준
// 화면 코드에는 숫자·색을 직접 쓰지 말고 이 파일 값만 쓴다.

export const colors = {
  bg: '#000000',            // 화면 배경
  // 2026-12-07 이시은 요청: 카드는 애플처럼 반투명 유리 느낌 (흰색 6% + 밝은 테두리). 흐림(blur)은 패키지가 없어 쓰지 않는다.
  surface: 'rgba(255, 255, 255, 0.06)', // 카드·입력칸 (옛: 검정 + 테두리)
  popup: '#1C1C1E',         // 팝업·바텀시트·메뉴처럼 뒤가 비치면 안 되는 판 (불투명)
  surface2: '#2C2C2E',      // 보조 버튼·칩·안쪽 상자
  border: 'rgba(255, 255, 255, 0.12)', // 테두리·구분선 (유리 카드 테두리, 2026-12-07. 옛 #38383A)
  borderStrong: '#48484A',
  text: '#FFFFFF',
  textSecondary: '#98989F', // 설명 글
  textTertiary: '#8E8E93',  // 캡션·축 라벨
  textDisabled: '#636366',
  // 2026-12-02 결정(이시은): 프라이머리는 완전 검정 #000000 + 형광 라임 #B9FD50 두 가지만 쓴다.
  // 옅은·짙은 라임과 라임 틴트 배경은 없앴다 → 두 단계 구분은 '라임 채움' vs '검정 바탕 + 라임 테두리'로 한다.
  accent: '#B9FD50',        // 주요 버튼·강조 (형광 라임)
  accentLight: '#B9FD50',   // (옛 #D6FF94) → 라임과 같게
  accentDark: '#B9FD50',    // (옛 #7FAF2E) → 라임과 같게
  accentTint: '#000000',    // (옛 #26301A) → 검정. 강조 카드는 검정 바탕 + 라임 테두리
  onAccent: '#000000',      // 라임 위 글자
  accentSoft: 'rgba(185, 253, 80, 0.14)', // 연한 라임 바탕 (팝업 '닫기' 버튼·배지, 2026-12-07)
  track: '#B5523B',         // 출석 레이스 트랙
  warning: '#FF9F43',       // 임시값 (확정 전)
  danger: '#FF8080',        // 오류·미인정 (DESIGN.md 2절, 시안 theme.ts에 없어 추가)
  scrim: 'rgba(0, 0, 0, 0.7)', // 팝업 뒤 어둡게
} as const;

// 2026-12-06 이시은 요청: 글꼴을 모두 IBM Plex Sans KR(OFL)로 바꿈. 제목·숫자·로고도 같은 글꼴의 Bold를 쓴다.
export const fonts = {
  display: 'IBMPlexSansKR-Bold',  // 화면 제목·큰 숫자
  regular: 'IBMPlexSansKR-Regular',
  medium: 'IBMPlexSansKR-Medium',
  semibold: 'IBMPlexSansKR-SemiBold',
  bold: 'IBMPlexSansKR-Bold',
  logo: 'IBMPlexSansKR-Bold', // "전운시" 로고·슬로건
} as const;

export const fontSize = {
  caption: 13,   // 최소 글자 크기
  body: 14,
  button: 15,
  bodyLarge: 16,
  section: 17,   // 섹션 제목·상단 바 제목
  dialogTitle: 20,
  title: 24,     // 화면 제목
  stat: 34,      // 요약 숫자 (애플 건강 스타일)
  hero: 56,      // 제출 중 인정 횟수
  repCount: 112, // 카메라 운동 렙 카운트
} as const;

export const space = {
  screenX: 20,      // 화면 좌우 여백
  xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 24,
  bottomButton: 64, // 주요 버튼은 화면 아래에서 64 (2026-12-07 이시은 요청: 아래와 너무 붙어 있어 띄움. 전에는 48)
  titleToDesc: 8,   // 제목과 설명 사이
} as const;

export const radius = {
  pill: 999,
  card: 16,
  cardLarge: 22,
  sheet: 28,        // 바텀시트 위쪽 모서리
  dialog: 28,
  input: 12,
  backButton: 14,
  chip: 999,
  button: 14,       // 큰 버튼: 둥근 네모 (2026-12-07 이시은 요청, 참고 이미지 'Pause · Skip'. 전에는 알약 999 → 18 → 14)
} as const;

export const size = {
  // 2026-12-07 이시은 요청(참고: 출석체크 앱): 아래 큰 버튼은 화면 폭을 꽉 채우는 높은 알약, 작은 버튼은 pill 40
  button: { width: '100%', height: 60 },  // 모든 주요·보조 버튼. 2026-12-07 참고 이미지('Pause · Skip')처럼 60 높이 둥근 네모
  pillButton: { height: 40 },             // 카드 안 작은 버튼 ('지금 받기' 자리)
  backButton: 44,                       // 44px 둥근 네모 + 1.5px 테두리
  touchMin: 44,
  input: 46,
  icon: { s: 18, m: 22, l: 28 },
  screen: { width: 390, height: 844 },  // 시안 기준 화면
} as const;
