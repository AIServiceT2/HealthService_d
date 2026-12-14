// 화면 이름(디자인 인수 자료 design 2/screens/<Name>.html) → 앱 경로.
// 화면끼리 이동할 때 경로 문자열을 직접 쓰지 말고 이 표의 이름을 쓴다 (Tap to="Home").
// [id]가 있는 경로는 Tap의 params로 id를 넘긴다 (Tap to="ResultCard" params={{ id }}).
//
// 2026-11-24 팀 결정(이시은 전달): 판정 보류 렙은 길드장 확인 대신 '다시 하기(1번) / 포기(인정된 것만 반영)'.
// 그래서 확인 요청 화면(ReviewRequest·ReviewerView·RejectReason·HoldRequest·HoldReviewer·GuildReviewInbox)은 없다.
export const ROUTES = {
  // 01 시작 (app/(auth)/ — 경로에 (auth)는 붙지 않는다)
  Start: '/',
  Intro1: '/intro-1',
  Intro2: '/intro-2',
  Intro3: '/intro-3',
  SignIn: '/sign-in',
  ForgotPassword: '/forgot-password',
  VerifyCode: '/verify-code',
  ResetPassword: '/reset-password',
  PasswordDone: '/password-done',
  // 01 시작 · 가입 단계 (app/onboarding/)
  AgeStep: '/onboarding/birth',
  UnderAge: '/onboarding/under-age',
  GenderStep: '/onboarding/gender',
  Login: '/onboarding/signup', // 시안 'Login'은 회원가입 화면
  OnboardQ1: '/onboarding/q1',
  OnboardQ2: '/onboarding/q2',
  OnboardQ3: '/onboarding/q3',
  CharacterCreate: '/onboarding/avatar', // CharacterCreate2는 같은 화면에서 두 번째 캐릭터를 고른 상태
  NameStep: '/onboarding/name',
  VoiceStep: '/onboarding/voice',
  GuildJoin: '/onboarding/guild',
  Welcome: '/onboarding/welcome', // 길드 가입 직후 환영 화면 (2026-12-07)
  // 02 홈 (app/home/)
  Home: '/home',
  HomeMenu: '/home/menu',
  WorkoutProgress: '/home/progress',
  WorkoutRecord: '/home/records',
  Attendance: '/home/attendance',
  AttendanceDone: '/home/attendance-done',
  AttendanceNoGuild: '/home/attendance-no-guild',
  AttendancePopup: '/home/attendance-popup',
  CharacterStats: '/home/character',
  MyPage: '/home/mypage', // 시안 없음 (2026-12-07 추가 요청): 왼쪽 메뉴 '마이페이지'·하단 바 '내 정보'. 설정은 여기 톱니바퀴로
  NotifyRequest: '/home/notify',
  ExerciseSearch: '/home/search', // 시안 없음 (2026-12-02 추가 요청): 카테고리별 운동 검색
  AccountDelete: '/home/account-delete', // 회원탈퇴 (시안 없음, 2026-12-05 추가 요청)
  Settings: '/home/settings', // 시안 없음 (2026-12-02 추가 요청): 알림·계정·길드 탈퇴·로그아웃
  // 02 홈 · 길드 (app/guild/)
  GuildDetail: '/guild/[id]',
  GuildJoinConfirm: '/guild/[id]/join-confirm',
  GuildJoinDone: '/guild/[id]/join-done',
  GuildHome: '/guild/home',
  GuildChat: '/guild/chat', // 시안 없음 (2026-11-24 추가 요청)
  GuildRaid: '/guild/raid',
  GuildRaidSuccess: '/guild/raid-success',
  GuildRaidFail: '/guild/raid-fail',
  GuildInvite: '/guild/invite',
  GuildCreate: '/guild/create', // 1/3·2/3·3/3은 한 화면 안의 단계
  FriendAdd: '/guild/friend-add',
  // 03 운동 (app/workout/)
  WorkoutSelectCard: '/workout/setup',
  Tutorial: '/workout/tutorial',
  GoalSetupCard: '/workout/goal',
  CameraConsent: '/workout/consent',
  CameraGuide: '/workout/guide',
  // 무작위 동작 확인·카메라 운동·판정 보류·다시 하기·제출 중·상태 화면은 카메라 화면의 단계
  CameraSession: '/workout/camera',
  // 04 결과 (app/submission/[id]/)
  Preview: '/submission/[id]',
  Replay: '/submission/[id]/replay',
  ResultCard: '/submission/[id]/result',
  BodyMap: '/submission/[id]/body', // BodyDetail은 같은 화면의 부위 상세 단계
  // 개발용 (app/dev/) — 개발 빌드에서만 들어갈 수 있다
  DevIndex: '/dev',
  DesignSystem: '/dev/design-system',
} as const;

export type ScreenName = keyof typeof ROUTES;
