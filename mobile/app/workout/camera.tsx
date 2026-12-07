// 카메라 운동 (시안 'LivenessCheck'·'CameraSession'·'HoldSession'·'HoldPreview'·'HoldApproved'·'Submitting',
// 상태 화면 'StateInterrupted'·'StateRetry'·'StateDuplicate'·'StateCameraDenied'). F-02·F-11 / US-01·03
// 세션 시작(API-020) → 무작위 동작 확인(021) → 관절 좌표 청크(022) → 제출(026). 일시중지·재개(023·024), 폐기(027).
//
// 판정 보류 렙 (2026-11-24 팀 결정, 길드장 확인 대신): 세션이 끝났을 때 인정되지 않은 렙이 있으면
// 그 횟수만큼 '한 번만' 다시 할 수 있다. 다시 하지 않으면 인정된 렙만 반영된다.
// 다시 하기는 제출 전에 같은 세션(ACTIVE)에서 렙·좌표를 이어 붙이므로 서버 변경이 없고, 제출은 세션당 한 번 그대로다.
// 규칙 계산은 src/workout/retry.ts (순수 함수).
//
// 카메라·자세 인식 (2026-12-07): 폰은 VisionCamera v5 + fast-tflite(MoveNet TFLite), 노트북 웹은 TensorFlow.js MoveNet
// (src/workout/WebCamera.tsx · WebCamera.web.tsx). 렙은 서버 AI 엔진과 같은 규칙(src/workout/squatCounter.ts)으로 세고,
// 시작 전 손 들기도 서버와 같은 규칙(src/workout/liveness.ts)으로 카메라가 확인한다.
// 개발용 입력 버튼과 가짜 좌표(devFrame)는 쓰지 않는다. 카메라를 못 쓰면(Expo Go·권한 거부·모델 실패) 운동을 시작하지 않고 안내한다.
// 앱이 보내는 aiConfidence는 참고값(인정 렙 비율)이다. 서버가 좌표로 렙 수·확신도를 다시 계산해 그 값을 쓴다 (submission/ai_recount.py).
// 운동 15종 (2026-12-07, 성민규 요청으로 스쿼트 1종에서 넓힘): 앱 안 판정 규칙은 스쿼트만 있다(squatCounter.ts).
// 다른 운동은 운동 중 3초마다 좌표 청크를 올리고(API-022) 서버 AI가 센 렙 수(운동 중 렙 수 API, 저장 안 함)를
// 화면·음성 카운트에 쓴다. 판정 보류 '다시 하기'는 스쿼트만 하고, 다른 운동은 끝내면 바로 제출한다.
// 제출 때는 clientRepCount 0을 보낸다 — 서버가 어차피 다시 세고, 앱 값이 서버보다 크면 거절되기 때문(SERVER_RECOUNT_MISMATCH).
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Svg, { Circle, Defs, G, Line, RadialGradient, Rect, Stop } from 'react-native-svg';
import { game } from '../../src/auth/session';
import type { Frame, PoseCapture, Rep, StartedSession, Submission, Target } from '../../src/api/game';
import { HttpError } from '../../src/api/http';
import { LIVENESS_LABELS, exerciseName, skillName, statusCopy, toChunks, uuidV4 } from '../../src/game/rules';
import { findExercise, josa, viewHint } from '../../src/workout/catalog';
import { errorMessage } from '../../src/game/useLoad';
import { ConfirmDialog, ErrorState, ICON, Icon, Loading, PrimaryButton, Screen, SecondaryButton, Tap, Txt, colors, useGo, Spinner } from '../../src/ui/kit';
import {
  BottomStack, CamChip, CloseButton, Col, DIM, DevButton, H1, RewardHero, STATE_ICON, Skeleton, StatGrid, StateLayout,
} from '../../src/workout/design';
import { workoutParams } from '../../src/workout/params';
import { appendRep, canOfferRetry, mergeRetry, retryFinished, retryTarget, tally } from '../../src/workout/retry';
import { SQUAT_REASON_TEXT, SquatCounter, rawKneeAngle, squatHint, type SquatReason } from '../../src/workout/squatCounter';
import { LivenessWatcher, livenessHint, type LivenessState } from '../../src/workout/liveness';
import { cueForMiss, cuesForCountedRep } from '../../src/workout/voice';
import { useVoiceCues } from '../../src/workout/voicePlayer';
import { WEB_CAMERA_SUPPORTED, WebCamera } from '../../src/workout/WebCamera';
import { NATIVE_POSE_MODEL_VERSION, WEB_POSE_MODEL_VERSION, type WebCameraInfo, type WebCameraStatus } from '../../src/workout/webCameraTypes';

type Phase =
  | 'starting' | 'liveness' | 'counting'
  | 'held' | 'choice' | 'retry' | 'retryResult' // 판정 보류 → 다시 하기 / 포기
  | 'submitting' | 'failed' | 'submitFailed' | 'duplicate' | 'cameraDenied';

const OTHER_ACTION: Record<string, string> = {
  RAISE_LEFT_HAND: 'RAISE_RIGHT_HAND', RAISE_RIGHT_HAND: 'RAISE_LEFT_HAND', RAISE_BOTH_HANDS: 'RAISE_LEFT_HAND',
};
const ACTIVE = ['SUBMITTED', 'PREPARED', 'PENDING_REVIEW', 'APPROVED'];
// 제출 단계 (시안 Submitting 문구). 0 = 좌표 올리는 중, 1 = 제출(상한·중복 확인), 2 = 접수됨 → 보상 계산
const SUBMIT_STEPS = ['기록 저장', '하루 상한 · 중복 확인', 'AI 판정 · 보상 계산'];
const SPINNER = [
  'M8.886.006a1 1 0 0 1 .22 1.988A8.001 8.001 0 0 0 10 17.944v2c-5.523 0-10-4.476-10-10C0 4.838 3.848.566 8.886.007Z',
  'M14.322 1.985a1 1 0 0 1 1.392-.248A9.988 9.988 0 0 1 20 9.945c0 5.523-4.477 10-10 10v-2a8 8 0 0 0 4.57-14.567 1 1 0 0 1-.248-1.393',
];
const SHIELD = 'M11.298 2.195a2 2 0 0 1 1.232-.055l.172.055 7 2.625a2 2 0 0 1 1.291 1.708l.007.165v5.363a9 9 0 0 1-4.709 7.911l-.266.139-3.354 1.677a1.5 1.5 0 0 1-1.198.062l-.144-.062-3.354-1.677a9 9 0 0 1-4.97-7.75l-.005-.3V6.693a2 2 0 0 1 1.145-1.808l.153-.065zM12 4.068 5 6.693v5.363a7 7 0 0 0 3.635 6.138l.235.123L12 19.882l3.13-1.565a7 7 0 0 0 3.865-5.997l.005-.264V6.693zm-.492 3.448a1.4 1.4 0 0 1 .846-.043l.138.043 2.8 1.05a1.4 1.4 0 0 1 .902 1.178l.006.133v2.145a4.2 4.2 0 0 1-2.131 3.655l-.19.102-1.342.67a1.2 1.2 0 0 1-.944.056l-.13-.055-1.341-.671a4.2 4.2 0 0 1-2.316-3.54l-.006-.217V9.877a1.4 1.4 0 0 1 .786-1.258l.122-.053zM12 9.468l-2.2.825v1.73a2.2 2.2 0 0 0 1.07 1.887l.146.08.984.492.984-.492a2.2 2.2 0 0 0 1.21-1.802l.006-.166v-1.729z';

const isDuplicate = (e: unknown) => e instanceof HttpError && e.code === 'DUPLICATE_SUBMISSION';
// 서버가 요청 내용을 거절한 경우(400·422 등). 연결 문제와 달리 같은 내용으로 다시 보내도 결과가 같다
const isRejected = (e: unknown) => e instanceof HttpError && e.status != null && e.status >= 400 && e.status < 500;

/** 카메라로 모은 프레임의 영상 정보. 서버는 platform으로 IOS·ANDROID만 받아서(backend PoseCaptureIn)
 *  웹은 ANDROID로 보내고, 어디서 뽑은 좌표인지는 modelVersion으로 구분한다 */
function cameraPoseCapture(frames: Frame[], info: WebCameraInfo): PoseCapture {
  const span = frames.length > 1 ? frames[frames.length - 1].t - frames[0].t : 0;
  const fps = span > 0 ? Math.max(1, Math.round(((frames.length - 1) * 1000) / span)) : 30;
  const web = Platform.OS === 'web';
  return {
    fps, imageWidth: info.width, imageHeight: info.height, mirrored: false,
    platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID', modelVersion: web ? WEB_POSE_MODEL_VERSION : NATIVE_POSE_MODEL_VERSION,
  };
}

// 서버 AI 카운트 주기 (스쿼트 외 운동). 짧을수록 빨리 보이지만 요청·AI 계산이 늘어난다 [제안]
const LIVE_COUNT_MS = 3000;

/** 미인정 사유 안내. 스쿼트는 앱 판정기 문구, 다른 운동은 같은 사유 코드(ai RepReason)를 일반 문구로 */
function missText(exerciseCode: string, reason: SquatReason): string {
  if (exerciseCode === 'SQUAT') return SQUAT_REASON_TEXT[reason];
  return reason === 'OUT_OF_FRAME' ? '몸 전체가 화면에 보이게' : reason === 'TOO_FAST' ? '조금 더 천천히' : '동작을 더 크게';
}

/** 앱이 보내는 확신도 참고값 = 인정 렙 비율. 서버는 이 값을 쓰지 않고 좌표로 다시 계산한다 (submission/ai_recount.py) */
function clientConfidence(reps: Rep[]): number {
  if (reps.length === 0) return 0;
  return Math.round((reps.filter((r) => r.counted).length / reps.length) * 100) / 100;
}

export default function CameraSession() {
  const router = useRouter();
  const go = useGo();
  const raw = useLocalSearchParams<{ camera?: string }>();
  const params = workoutParams(raw);
  const exerciseCode = params.exerciseCode;
  const goalReps = Math.max(1, Number(params.reps) || 30);
  const goalSets = Math.max(1, Number(params.sets) || 1);
  const totalGoal = goalReps * goalSets;
  const cameraDenied = raw.camera === 'denied';
  // 카메라로 셀 수 있는지: 카메라 모듈이 있고(개발 빌드·웹) AI가 판정할 수 있는 운동 (2026-12-07: 15종)
  const info = findExercise(exerciseCode);
  const useWebCamera = WEB_CAMERA_SUPPORTED && info != null;
  // 스쿼트만 앱 안에서 센다. 다른 운동은 운동 중 서버 AI 카운트
  const localCount = exerciseCode === 'SQUAT';
  const cameraBlocked = !cameraDenied && !useWebCamera;

  const [phase, setPhase] = useState<Phase>(cameraDenied ? 'cameraDenied' : 'starting');
  const [session, setSession] = useState<StartedSession | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submitRejected, setSubmitRejected] = useState(false); // 서버가 내용을 거절(4xx)했는지, 연결 문제인지
  const [livenessPassed, setLivenessPassed] = useState<boolean | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [reps, setReps] = useState<Rep[]>([]);
  // 첫 세션이 끝났을 때의 렙 개수. null이면 아직 첫 세션 중 (이후 렙은 다시 하기 렙)
  const [firstRoundLength, setFirstRoundLength] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [submitStep, setSubmitStep] = useState(0);
  const [active, setActive] = useState<Submission | null>(null);
  const [checking, setChecking] = useState(false);

  const frames = useRef<Frame[]>([]);
  const [camStatus, setCamStatus] = useState<WebCameraStatus | null>(null);
  const [lastMiss, setLastMiss] = useState<SquatReason | null>(null);
  // 실시간 안내 (다리가 보이는지·무릎 각도). 매 프레임 그리지 않고 0.2초마다 바꾼다
  const [hint, setHint] = useState<{ text: string; ok: boolean } | null>(null);
  const hintAt = useRef(0);
  const counter = useRef<SquatCounter | null>(null);
  const camInfo = useRef<WebCameraInfo | null>(null);
  // 웹: 시작 전 동작 확인(손 들기)도 카메라로 한다. 서버 AI가 이 시간대 좌표로 다시 확인하므로 좌표도 같이 보낸다 (2026-12-07)
  const watcher = useRef<LivenessWatcher | null>(null);
  const [livenessState, setLivenessState] = useState<LivenessState | null>(null);
  const [livenessSeen, setLivenessSeen] = useState(false);
  const [camOk, setCamOk] = useState(false); // 웹 카메라가 한 번이라도 준비됐고 그 뒤 실패하지 않음
  const idempotencyKey = useRef(uuidV4()); // 제출을 다시 보낼 때도 같은 키 (API-026)
  // 음성 안내 (API-071): 인정 렙마다 카운트, 세트·운동 완료, 미인정이면 자세 교정 멘트. 설정에서 끄거나 목소리를 고른다
  const say = useVoiceCues(exerciseCode);
  const voiceCount = useRef(0); // 이번 단계(첫 세션 / 다시 하기)에서 인정된 렙 수
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  // 서버 AI 카운트 (스쿼트 외): 다 찬 청크는 한 번만 올리고, 마지막 청크는 매번 덮어쓴다 (같은 seq는 서버가 덮어씀)
  const sentFull = useRef(0);
  const liveBusy = useRef(false);
  const [liveError, setLiveError] = useState(false);

  const start = useCallback(async () => {
    setStartError(null);
    setPhase('starting');
    try {
      const target: Target | undefined = (params.targetType === 'DUNGEON' || params.targetType === 'BOSS') && params.targetId
        ? { type: params.targetType, id: params.targetId } : undefined;
      const started = await game.startSession({ exerciseCode, goal: { reps: goalReps, sets: goalSets }, target });
      setSession(started);
      watcher.current = new LivenessWatcher(started.liveness.action);
      setLivenessState(null); setLivenessSeen(false);
      setSecondsLeft(started.liveness.timeoutSec);
      setPhase('liveness');
    } catch (e) {
      setStartError(errorMessage(e, '운동 세션을 시작하지 못했어요.'));
      setPhase(isDuplicate(e) ? 'duplicate' : 'failed');
    }
  }, [exerciseCode, params.targetId, params.targetType, goalReps, goalSets]);

  // 카메라·자세 모델이 준비된 뒤에 세션을 시작한다. 동작 확인 제한 시간(10초)이 세션 시작부터 흐르기 때문.
  // 카메라나 모델을 못 쓰면 세션을 시작하지 않는다 (개발용 입력·가짜 좌표 없음)
  const camBroken = camStatus === 'modelFailed' || camStatus === 'unavailable';
  const startedOnce = useRef(false);
  useEffect(() => {
    if (cameraDenied || cameraBlocked || startedOnce.current || camStatus !== 'ready') return;
    startedOnce.current = true;
    void start();
  }, [start, cameraDenied, cameraBlocked, camStatus]);

  // 무작위 동작 제한 시간 표시 (판정은 서버 시각 기준, API-021)
  useEffect(() => {
    if (phase !== 'liveness' || paused) return;
    const timer = setInterval(() => setSecondsLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(timer);
  }, [phase, paused]);

  // 앱이 백그라운드로 가면 촬영·추론을 멈추고 세션을 일시중지한다 (DESIGN.md 5절, API-023). 다시 하기 중에도 같다
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' || !session) return;
      if (phaseRef.current !== 'liveness' && phaseRef.current !== 'counting' && phaseRef.current !== 'retry') return;
      setPaused((already) => {
        if (!already) game.pauseSession(session.sessionId, 'APP_BACKGROUND').catch(() => undefined);
        return true;
      });
    });
    return () => sub.remove();
  }, [session]);

  // 중복 제출 거부: 처리 중인 내 기록을 찾아 바로 열 수 있게 한다 (API-029)
  useEffect(() => {
    if (phase !== 'duplicate') return;
    let alive = true;
    game.mySubmissions(20)
      .then((page) => { if (alive) setActive(page.items.find((s) => s.exerciseCode === exerciseCode && ACTIVE.includes(s.status)) ?? null); })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [phase, exerciseCode]);

  const resume = async () => {
    if (!session) return;
    setBusy(true); setActionError(null);
    try { await game.resumeSession(session.sessionId); setPaused(false); }
    catch (e) { setActionError(errorMessage(e, '세션을 재개하지 못했어요.')); }
    finally { setBusy(false); }
  };

  // 처음부터 다시: 지금 세션을 폐기하고 새 세션을 시작한다 (불완전 기록은 제출하지 않음, DESIGN.md 5절)
  const restart = async () => {
    setBusy(true); setActionError(null);
    if (session) await game.discardSession(session.sessionId).catch(() => undefined);
    frames.current = [];
    counter.current = null; camInfo.current = null; setLastMiss(null);
    sentFull.current = 0; setLiveError(false);
    idempotencyKey.current = uuidV4();
    setReps([]); setFirstRoundLength(null); setLivenessPassed(null); setPaused(false); setSession(null);
    voiceCount.current = 0;
    setBusy(false);
    void start();
  };

  const sendLiveness = async (match: boolean) => {
    if (!session) return;
    const { challengeId, action } = session.liveness;
    setBusy(true); setActionError(null);
    try {
      const res = await game.sendLiveness(session.sessionId, {
        challengeId, detectedAction: match ? action : OTHER_ACTION[action] ?? 'NONE', score: match ? 0.95 : 0.4, detectedAt: new Date().toISOString(),
      });
      setLivenessPassed(res.passed);
      setPhase('counting');
    } catch (e) {
      // 확인 실패(422 LIVENESS_FAILED)는 서버가 결과(통과 못 함)를 저장한 것이라 오류가 아니다.
      // 다시 보낼 수 없으니(retryAllowed false) 운동은 그대로 하고 자동 승인만 안 된다 (US-03).
      // 전에는 오류로 보고 이 화면에 멈췄다 (2026-12-07)
      if (e instanceof HttpError && e.code === 'LIVENESS_FAILED') {
        setLivenessPassed(false);
        setPhase('counting');
        return;
      }
      setActionError(errorMessage(e, '동작 확인 결과를 보내지 못했어요.'));
    } finally { setBusy(false); }
  };

  // 웹 카메라가 지시한 손을 1초 유지한 것을 보면 동작 확인 결과를 바로 보낸다 (한 번만)
  useEffect(() => {
    if (livenessSeen && phase === 'liveness' && !busy) void sendLiveness(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [livenessSeen]);

  // 첫 세션 / 다시 하기 구분
  const firstRound = firstRoundLength == null ? reps : reps.slice(0, firstRoundLength);
  const retryReps = firstRoundLength == null ? [] : reps.slice(firstRoundLength);
  const first = tally(firstRound);
  const target = retryTarget(firstRound);
  const again = tally(retryReps);
  const merged = firstRoundLength == null ? null : mergeRetry(reps, firstRoundLength);
  const countedCount = tally(reps).counted; // 제출할 인정량 (다시 하기 렙은 목표 횟수까지만 시도하므로 합계가 곧 인정량)
  // 목표(횟수 × 세트)를 채우면 카메라를 멈추고 잠깐 뒤 자동으로 제출한다 (2026-12-07: 목표를 넘겨도 계속 셌음).
  // 근거: US-01 '세션을 끝내면 자동 제출', mvp-scope '목표 개수·세트를 먼저 정하고 AI가 자동으로 세서 운동 중 조작이 필요 없음'
  const goalReached = phase === 'counting' && countedCount >= totalGoal;

  // 웹 카메라 프레임: 좌표를 모으고, 서버와 같은 규칙으로 렙을 센다
  const onCamFrame = useCallback((frame: Frame, info: WebCameraInfo) => {
    const last = frames.current.length > 0 ? frames.current[frames.current.length - 1].t : -Infinity;
    const f = frame.t > last ? frame : { ...frame, t: last + 1 }; // 시각은 엄격히 늘어나야 한다 (validate_time_order)
    camInfo.current = info;
    frames.current.push(f);
    // 스쿼트만 앱 안에서 센다. 서버는 모든 프레임으로 다시 세므로 판정기에도 모든 프레임을 넣고, 렙은 운동 중에만 기록한다
    let events: ReturnType<SquatCounter['update']> = [];
    if (localCount) {
      if (!counter.current) counter.current = new SquatCounter(info.width, info.height);
      else counter.current.setSize(info.width, info.height);
      events = counter.current.update(f);
    }
    if (phaseRef.current === 'liveness') {
      const st = watcher.current?.update(f, info.width, info.height) ?? null;
      if (st === 'passed') setLivenessSeen(true);
      if (f.t - hintAt.current >= 200 || st === 'passed') { hintAt.current = f.t; setLivenessState(st); }
      return;
    }
    if (localCount && counter.current && f.t - hintAt.current >= 200) {
      hintAt.current = f.t;
      setHint(squatHint(rawKneeAngle(f, info.width, info.height) != null, counter.current.angle));
    }
    for (const ev of events) {
      setLastMiss(ev.accepted ? null : ev.reason);
      setReps((prev) => appendRep(prev, ev.accepted, new Date(ev.endT)));
      if (ev.accepted) {
        voiceCount.current += 1;
        // 다시 하기는 보류 횟수만큼만 하므로 카운트만 읽는다
        say(phaseRef.current === 'retry' ? [`COUNT_${voiceCount.current}`] : cuesForCountedRep(voiceCount.current, goalReps, goalSets));
      } else if (ev.reason) {
        say([cueForMiss(exerciseCode, ev.reason)]);
      }
    }
  }, [say, goalReps, goalSets, exerciseCode, localCount]);

  // 스쿼트 외 운동: 운동 중 서버 AI 카운트. 좌표를 올리고 센 결과로 렙 목록·음성 카운트를 바꾼다
  const liveTick = useCallback(async () => {
    const info = camInfo.current;
    if (!session || !info || liveBusy.current || frames.current.length === 0) return;
    liveBusy.current = true;
    try {
      const size = session.chunkSpec.maxFrames;
      const chunks = toChunks(frames.current, size);
      for (let i = sentFull.current; i < chunks.length; i += 1) await game.uploadChunk(session.sessionId, i + 1, chunks[i]);
      sentFull.current = Math.floor(frames.current.length / size);
      const res = await game.liveCount(session.sessionId, cameraPoseCapture(frames.current, info));
      if (phaseRef.current !== 'counting') return; // 그사이 끝내기를 눌렀으면 반영하지 않는다
      setLiveError(false);
      setReps((prev) => res.reps.map((r) => ({ repNo: r.repNo, counted: r.counted, ts: prev.find((p) => p.repNo === r.repNo)?.ts ?? new Date().toISOString() })));
      const before = voiceCount.current;
      if (res.countedReps > before) {
        voiceCount.current = res.countedReps;
        say(cuesForCountedRep(res.countedReps, goalReps, goalSets)); // 여러 개가 한꺼번에 늘면 마지막 횟수만 읽는다
      }
      const lastRep = res.reps[res.reps.length - 1];
      setLastMiss(lastRep && !lastRep.counted && lastRep.reason ? (lastRep.reason as SquatReason) : null);
    } catch {
      setLiveError(true); // 운동은 계속한다. 최종 횟수는 제출 때 서버가 다시 센다
    } finally {
      liveBusy.current = false;
    }
  }, [session, say, goalReps, goalSets]);
  useEffect(() => {
    if (localCount || phase !== 'counting' || paused || !session || goalReached) return;
    const timer = setInterval(() => { void liveTick(); }, LIVE_COUNT_MS);
    return () => clearInterval(timer);
  }, [localCount, phase, paused, session, liveTick, goalReached]);

  const onCamStatus = useCallback((status: WebCameraStatus) => {
    setCamStatus(status);
    // 화면이 바뀌어 카메라가 다시 켜질 때 잠깐 'loading'이 와도 카메라 화면을 유지한다
    if (status === 'ready') setCamOk(true);
    else if (status !== 'loading') setCamOk(false);
    if (status === 'denied') setPhase('cameraDenied');
  }, []);

  // 다시 하기는 보류 횟수만큼만 시도한다. 다 하면 결과로 넘어간다
  useEffect(() => {
    if (phase === 'retry' && firstRoundLength != null && retryFinished(reps.slice(firstRoundLength), target)) setPhase('retryResult');
  }, [phase, reps, firstRoundLength, target]);

  const submit = async () => {
    if (!session) return;
    // 카메라 좌표가 없으면 보내지 않는다 (가짜 좌표를 채워 보내지 않음)
    const info = camInfo.current;
    if (frames.current.length === 0 || !info) {
      setActionError('카메라로 받은 자세 기록이 없어요. 몸 전체가 화면에 보이게 서서 다시 해 주세요.');
      return;
    }
    setPhase('submitting'); setSubmitStep(0); setActionError(null);
    try {
      // 같은 seq는 서버가 덮어쓰므로 다시 보내도 안전하다 (DATA-MODEL pose_chunk)
      const chunks = toChunks(frames.current, session.chunkSpec.maxFrames);
      for (let i = 0; i < chunks.length; i += 1) await game.uploadChunk(session.sessionId, i + 1, chunks[i]);
      setSubmitStep(1);
      const res = await game.submitSession(session.sessionId, idempotencyKey.current, {
        // 스쿼트 외: 렙은 서버만 센다 → 앱 값 0 (위 머리말)
        totalChunks: chunks.length, endedAt: new Date().toISOString(),
        clientRepCount: localCount ? countedCount : 0, reps: localCount ? reps : [],
        aiConfidence: localCount ? clientConfidence(reps) : 0, poseCapture: cameraPoseCapture(frames.current, info),
      });
      setSubmitStep(2);
      go('Preview', { id: res.submissionId }, { replace: true });
    } catch (e) {
      // 결과가 불명확할 수 있으니 같은 키로 다시 보내게 한다 (DESIGN.md 5절: 이미 완료된 처리를 새로 만들지 않음)
      setActionError(errorMessage(e, '제출하지 못했어요. 같은 기록으로 다시 보내 주세요.'));
      setSubmitRejected(isRejected(e) && !isDuplicate(e));
      setPhase(isDuplicate(e) ? 'duplicate' : 'submitFailed');
    }
  };

  // 목표를 채우면 1.5초 뒤(운동 완료 음성이 나올 시간) 제출한다. 목표를 채웠으므로 다시 하기는 묻지 않는다.
  // 그사이 다른 단계로 갔으면(끝내기·그만두기) 아무것도 하지 않는다
  const submitRef = useRef(submit);
  submitRef.current = submit;
  useEffect(() => {
    if (!goalReached) return;
    const timer = setTimeout(() => { if (phaseRef.current === 'counting') void submitRef.current(); }, 1500);
    return () => clearTimeout(timer);
  }, [goalReached]);

  // 운동 끝내기: 보류 렙이 있으면 (한 번만) 다시 하기를 묻고, 없으면 바로 제출한다
  const endSession = () => {
    if (localCount && canOfferRetry(reps, firstRoundLength != null)) {
      setFirstRoundLength(reps.length);
      setPhase('held');
      return;
    }
    void submit();
  };
  const startRetry = () => { setActionError(null); voiceCount.current = 0; setPhase('retry'); };

  // 응답을 잃었을 수 있으니 이 세션으로 접수된 기록이 있는지 먼저 확인한다 (DESIGN.md 5절)
  const checkSubmitted = async () => {
    if (!session) return;
    setChecking(true); setActionError(null);
    try {
      const page = await game.mySubmissions(20);
      const found = page.items.find((s) => s.sessionId === session.sessionId);
      if (found) { go('Preview', { id: found.id }, { replace: true }); return; }
      setActionError('아직 접수된 기록이 없어요. 다시 보내 주세요.');
    } catch (e) {
      setActionError(errorMessage(e, '제출 상태를 확인하지 못했어요.'));
    } finally { setChecking(false); }
  };

  const leave = async () => {
    if (session) await game.discardSession(session.sessionId).catch(() => undefined);
    if (router.canGoBack()) router.back(); else go('Home', undefined, { replace: true });
  };
  // 그만두기·제출 취소: 세션을 폐기한다 (API-027). 센 기록이 있으면 먼저 묻는다
  const quit = () => {
    if (!session || reps.length === 0) { void leave(); return; }
    setConfirmQuit(true); // 웹(react-native-web)에서는 버튼 달린 Alert.alert가 뜨지 않아 ConfirmDialog를 쓴다 (2026-12-07)
  };
  const quitDialog = (
    <ConfirmDialog
      visible={confirmQuit} title="운동을 그만둘까요?" message="지금까지 센 기록은 저장되지 않고 사라져요."
      cancelLabel="계속하기" confirmLabel="그만두기"
      onCancel={() => setConfirmQuit(false)}
      onConfirm={() => { setConfirmQuit(false); void leave(); }}
    />
  );
  const leaveNow = async () => {
    if (session) await game.discardSession(session.sessionId).catch(() => undefined);
    go('Home', undefined, { replace: true });
  };

  const exercise = exerciseName(exerciseCode);
  const skill = skillName(exerciseCode);

  // ── 카메라를 쓸 수 없음 ────────────────────────────────────────────
  // Expo Go(카메라 네이티브 모듈 없음)·판정할 수 없는 운동·카메라 없음·자세 모델 실패. 운동은 카메라로만 센다
  if (cameraBlocked || (phase === 'starting' && camBroken)) return (
    <StateLayout
      icon={STATE_ICON.cameraDenied} title="카메라로 셀 수 없습니다"
      desc={!info ? `${josa(exerciseName(exerciseCode), '은', '는')} 카메라 판정 기준이 없습니다.`
        : !WEB_CAMERA_SUPPORTED ? '이 앱에는 카메라 기능이 들어 있지 않습니다.\n개발 빌드(또는 시연용 APK)로 열어 주세요.'
          : camStatus === 'modelFailed' ? '자세 모델을 불러오지 못했습니다.\n인터넷 연결을 확인하고 다시 열어 주세요.'
            : '이 기기에서 카메라를 찾지 못했습니다.'}
      secondary={{ label: '나중에', onPress: () => go('WorkoutSelectCard', undefined, { replace: true }) }}
    />
  );

  // ── 준비 · 시작 실패 ───────────────────────────────────────────────
  if (phase === 'starting') return (
    <Screen>
      <Loading label="카메라와 세션을 준비하는 중" />
      {/* 세션을 시작하기 전에 카메라·자세 모델을 미리 준비한다 (화면에는 보이지 않음) */}
      <View style={{ position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' }}>
        <WebCamera running={false} width={1} height={1} onFrame={onCamFrame} onStatus={onCamStatus} />
      </View>
    </Screen>
  );
  if (phase === 'failed') return (
    <Screen>
      <View style={{ position: 'absolute', left: 20, top: 52 }}><CloseButton label="닫기" onPress={quit} /></View>
      <ErrorState message={startError ?? '운동 세션을 시작하지 못했어요.'} onRetry={start} />
      {quitDialog}
    </Screen>
  );

  // ── 상태 화면 ─────────────────────────────────────────────────────
  if (phase === 'cameraDenied') return (
    <StateLayout
      icon={STATE_ICON.cameraDenied} title="카메라를 쓸 수 없습니다"
      desc={'렙을 세려면 카메라 권한이 필요합니다.\n영상은 저장하거나 보내지 않습니다.'}
      primary={{ label: '설정에서 권한 켜기', onPress: () => void Linking.openSettings().catch(() => undefined) }}
      secondary={{ label: '나중에', onPress: () => go('WorkoutSelectCard', undefined, { replace: true }) }}
    />
  );

  if (phase === 'duplicate') return (
    <StateLayout
      icon={STATE_ICON.duplicate} title="이미 처리 중인 기록이 있습니다"
      desc={'같은 시간대에 제출한 기록이 아직 처리 중이라\n새 기록을 받지 않았습니다.'}
      chip={active ? `처리 중인 기록 · ${statusCopy(active.status).chip}` : null}
      primary={active ? { label: '처리 중인 기록 보기', onPress: () => go('Preview', { id: active.id }, { replace: true }) } : undefined}
      secondary={{ label: '홈으로', onPress: () => go('Home', undefined, { replace: true }) }}
    />
  );

  if (phase === 'submitFailed') return (
    <StateLayout
      icon={STATE_ICON.retry}
      // 연결 문제면 다시 보내기를, 서버가 내용을 거절했으면(다시 보내도 같음) 원인 안내와 홈 이동을 먼저 둔다
      title={submitRejected ? '기록을 보낼 수 없었습니다' : '연결이 끊겨 보내지 못했습니다'}
      desc={submitRejected
        ? '서버가 이 기록을 받지 않았습니다.\n아래 이유를 확인해 주세요.'
        : '기록은 폰에 안전하게 남아 있습니다.\n다시 보내도 두 번 들어가지 않습니다.'}
      primary={{ label: '다시 보내기', onPress: () => void submit(), disabled: checking }}
      secondary={submitRejected
        ? { label: '홈으로', onPress: () => go('Home', undefined, { replace: true }) }
        : { label: '제출 상태 확인', onPress: () => void checkSubmitted(), loading: checking }}
      extra={actionError ? <Txt size={13} color={colors.warning} align="center" accessibilityLiveRegion="polite">{actionError}</Txt> : null}
    />
  );

  if (paused) return (
    <StateLayout
      icon={STATE_ICON.interrupted} title="운동이 잠시 멈췄습니다"
      desc={'앱이 화면 밖으로 나가서 세기를 멈췄습니다.\n멈추기 전까지 센 횟수는 아직 제출되지 않았습니다.'}
      chip={phase === 'counting' ? `${countedCount} / ${totalGoal}회에서 멈춤` : phase === 'retry' ? `다시 하기 ${retryReps.length} / ${target}회에서 멈춤` : null}
      primary={{ label: '처음부터 다시 하기', onPress: () => void restart(), loading: busy }}
      extra={(
        <View style={{ alignItems: 'center', gap: 8 }}>
          <SecondaryButton label="이어서 하기" onPress={() => void resume()} disabled={busy} style={{ width: 'auto', paddingHorizontal: 24 }} />
          {actionError ? <Txt size={13} color={colors.warning} align="center">{actionError}</Txt> : null}
        </View>
      )}
      secondary={{ label: '그만하기', onPress: () => void leaveNow(), disabled: busy }}
    />
  );

  // ── 제출 중 (시안 Submitting) ─────────────────────────────────────
  if (phase === 'submitting') {
    const ring = 439.8 * (submitStep / SUBMIT_STEPS.length); // 끝난 단계 비율 (시안: 3단계 중 2단계 끝 = 290.3)
    return (
      <Screen>
        <Svg width={280} height={280} style={{ position: 'absolute', left: 55, top: 96 }}>
          <Defs>
            <RadialGradient id="subGlow" cx={140} cy={140} r={197.99} gradientUnits="userSpaceOnUse">
              <Stop offset={0} stopColor="#B9FD50" stopOpacity={0.16} />
              <Stop offset={0.7} stopColor="#B9FD50" stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={280} height={280} rx={140} fill="url(#subGlow)" />
        </Svg>
        <Svg width={180} height={180} viewBox="0 0 180 180" style={{ position: 'absolute', left: 105, top: 146 }} accessibilityLabel={`기록 처리 중, ${SUBMIT_STEPS.length}단계 중 ${submitStep + 1}단계`}>
          <Circle cx={90} cy={90} r={70} fill="none" stroke={colors.surface2} strokeWidth={12} />
          {ring > 0 && <Circle cx={90} cy={90} r={70} fill="none" stroke={colors.accent} strokeWidth={12} strokeLinecap="round" strokeDasharray={`${ring} 439.8`} transform="rotate(-90 90 90)" />}
        </Svg>
        <View style={{ position: 'absolute', left: 105, top: 146, width: 180, height: 180, alignItems: 'center', justifyContent: 'center', gap: 2 }}>
          <Txt face="display" size={56} lh={1} color={colors.accent}>{countedCount}</Txt>
          <Txt size={14} color={colors.textSecondary}>회 인정</Txt>
        </View>

        <View style={{ position: 'absolute', left: 20, right: 20, top: 352, alignItems: 'center', gap: 6 }}>
          <Txt w={700} size={20} align="center" accessibilityRole="header">기록을 보내는 중입니다</Txt>
          <Txt size={13} color={colors.textSecondary} align="center">{exercise} · {skill} 준비 중</Txt>
        </View>

        <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 20, right: 20, top: 442, paddingVertical: 6, paddingHorizontal: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }}>
          {SUBMIT_STEPS.map((label, i) => {
            const done = i < submitStep; const now = i === submitStep;
            return (
              <Fragment key={label}>
                {i > 0 && <View style={{ height: 1, backgroundColor: colors.surface2, marginLeft: 40 }} />}
                <View accessible accessibilityLabel={`${label}, ${done ? '완료' : now ? '진행 중' : '대기'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, height: 48 }}>
                  {done ? (
                    <View style={{ width: 28, height: 28, borderRadius: 999, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon d={ICON.check} size={16} color="#000000" />
                    </View>
                  ) : (
                    <View style={{ width: 28, height: 28, borderRadius: 999, borderWidth: 2, borderColor: now ? colors.accent : colors.surface2, alignItems: 'center', justifyContent: 'center' }}>
                      {now && <Icon d={SPINNER} size={14} color={colors.accent} />}
                    </View>
                  )}
                  <Txt w={600} size={14} color={done || now ? colors.text : colors.textTertiary} style={{ flexGrow: 1 }}>{label}</Txt>
                  <Txt size={13} color={colors.textTertiary}>{done ? '완료' : now ? '진행 중' : '대기'}</Txt>
                </View>
              </Fragment>
            );
          })}
        </View>

        <View style={{ position: 'absolute', left: 20, right: 20, top: 618, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
          <Icon d={SHIELD} size={16} color={colors.textTertiary} />
          <Txt size={13} color={colors.textTertiary} style={{ lineHeight: 19.5 }}>앱을 닫아도 기록은 안전하게 처리됩니다</Txt>
        </View>
      </Screen>
    );
  }

  // ── 무작위 동작 확인 (시안 LivenessCheck) ───────────────────────────
  if (phase === 'liveness') {
    const action = session?.liveness.action ?? '';
    const known = LIVENESS_LABELS[action];
    const ratio = session ? secondsLeft / session.liveness.timeoutSec : 0;
    return (
      <Screen>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
          {/* 카메라 자리 (카메라 연결 전 정적 그림) */}
          <View style={{ height: 560, backgroundColor: colors.surface2, justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20, paddingBottom: 20 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <CloseButton onPress={quit} />
              <CamChip label="영상 저장 안 함" muted small />
            </View>
            {camOk ? (
              // 실제 카메라로 손 들기를 확인한다 (정면). 좌표도 서버로 보낸다 (서버 AI가 다시 확인)
              <View style={{ alignSelf: 'center', alignItems: 'center', gap: 8 }}>
                <WebCamera running={!paused} width={300} height={300} onFrame={onCamFrame} onStatus={onCamStatus} />
                <Txt size={13} color={livenessHint(livenessState).ok ? colors.textSecondary : colors.warning} align="center">
                  {!localCount && livenessState === 'passed' ? `확인됐어요! ${viewHint(info)}` : livenessHint(livenessState).text}
                </Txt>
              </View>
            ) : (
              <View style={{ alignSelf: 'center', alignItems: 'center', gap: 10 }}>
                <LivenessFigure action={action} />
                <Txt size={13} color={colors.textSecondary}>얼굴은 인식하지 않습니다</Txt>
              </View>
            )}
            <View />
          </View>

          {/* 아래 안내 */}
          <View style={{ flexGrow: 1, paddingTop: 24, paddingHorizontal: 20, paddingBottom: 32, gap: 14 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Txt w={600} size={13} color={colors.accent}>시작 전 확인</Txt>
              <Txt size={13} color={secondsLeft > 0 ? colors.textSecondary : colors.warning}>{secondsLeft > 0 ? `${secondsLeft}초 남음` : '시간이 지났어요'}</Txt>
            </View>
            <Txt face="display" size={24} lh={1.3} accessibilityRole="header">
              {known ? `${known.lead} ${known.accent}\n들어 주십시오` : '화면의 동작을\n따라 해 주십시오'}
            </Txt>
            {actionError
              ? <Txt size={14} color={colors.warning} lh={1.5} style={{ marginTop: -6 }} accessibilityLiveRegion="polite">{actionError}</Txt>
              : <Txt size={14} color={colors.textSecondary} lh={1.5} style={{ marginTop: -6 }}>실제 사람인지 확인하는 동작입니다. 매번 다른 동작이 나옵니다.</Txt>}
            <View
              accessible accessibilityLabel={secondsLeft > 0 ? `${secondsLeft}초 남음` : '시간이 지났어요. 지금 보내면 확인에 실패해요'}
              style={{ marginTop: 'auto', height: 6, borderRadius: 999, backgroundColor: colors.surface2, overflow: 'hidden' }}
            >
              <View style={{ width: `${Math.round(Math.max(0, Math.min(1, ratio)) * 100)}%`, height: '100%', backgroundColor: colors.accent }} />
            </View>
            {/* 손 들기는 카메라가 확인해 자동으로 보낸다. 하지 않고 넘어가면 운동은 하되 자동 승인은 안 된다 (US-03) */}
            <View style={{ flexDirection: 'row', gap: 8, height: 44, alignItems: 'center' }}>
              {busy ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Spinner /></View>
                : livenessSeen
                  ? <DevButton label="다시 보내기" onPress={() => void sendLiveness(true)} />
                  : <DevButton label="건너뛰기 (자동 승인 안 됨)" on={false} onPress={() => void sendLiveness(false)} />}
            </View>
          </View>
        </View>
        {quitDialog}
      </Screen>
    );
  }

  // ── 판정 보류 안내 (시안 HoldSession) ───────────────────────────────
  if (phase === 'held') return (
    <Screen bg={colors.surface2}>
      <Col pt={52} gap={0} style={{ justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <CamChip label={`${exercise} · ${goalSets}세트`} />
          <CamChip label="영상 저장 안 함" muted />
        </View>
        <View style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLabel={`운동 끝. ${first.total}회 중 ${first.counted}회 인정, ${first.held}회 판정 보류`}>
          <Txt face="display" size={112} lh={1} color={colors.accent}>{first.total}</Txt>
          <Txt w={600} size={18} color={colors.textSecondary}>/ {totalGoal}회</Txt>
        </View>
        <View style={{ alignSelf: 'center', height: 224 }}>
          <Skeleton width={170} height={220} stroke={4} />
        </View>
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }} accessibilityLiveRegion="polite">
            <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accent }}>
              <Txt w={600} size={14} color={colors.onAccent}>{first.counted}회 인정</Txt>
            </View>
            <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.warning, backgroundColor: DIM }}>
              <Txt w={600} size={14} color={colors.warning}>{first.held}회 판정 보류 · 자세가 흔들림</Txt>
            </View>
          </View>
          <SecondaryButton label="다음" onPress={() => setPhase('choice')} style={{ alignSelf: 'center' }} />
        </View>
      </Col>
    </Screen>
  );

  // ── 다시 하기 / 포기 선택 (시안 HoldPreview, 문구는 팀 결정으로 바꿈) ───────
  if (phase === 'choice') return (
    <Screen>
      <Col pt={56} gap={18}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <H1>판정 보류 {target}회</H1>
          <View style={{ paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: colors.warning }}>
            <Txt w={600} size={13} color={colors.warning}>다시 하기 1번</Txt>
          </View>
        </View>
        <RewardHero caption={`${exercise} ${first.counted}회가 인정됐습니다`} skill={skill} count={`×${first.counted}`} target={params.targetName || null} />
        <StatGrid items={[['인정', `${first.counted}회`], ['판정 보류', `${first.held}회`]]} />
        <Txt size={13} color={colors.textSecondary} style={{ lineHeight: 20.8 }}>
          자세가 흔들려 {target}회를 인정하지 못했습니다. {target}회를 한 번 더 하면 채울 수 있습니다. 다시 하지 않으면 인정된 {first.counted}회만 반영됩니다.
        </Txt>
        <BottomStack>
          <PrimaryButton label={`${target}회 다시 하기`} onPress={startRetry} />
          <SecondaryButton label={`포기하고 ${first.counted}회만 반영`} onPress={() => void submit()} style={{ width: 'auto', minWidth: 220, paddingHorizontal: 24 }} />
          {/* 제출 취소 = 세션 폐기 (API-027). 기록은 남지 않는다 */}
          <Tap label="제출 취소" onPress={quit} style={{ height: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
            <Txt w={600} size={14} color={colors.textSecondary}>제출 취소</Txt>
          </Tap>
        </BottomStack>
      </Col>
      {quitDialog}
    </Screen>
  );

  // ── 다시 하기 결과 (시안 HoldApproved, 문구는 팀 결정으로 바꿈) ─────────
  if (phase === 'retryResult' && merged) {
    const full = merged.short === 0;
    return (
      <Screen>
        <Col pt={64} pb={0} gap={20}>
          <View style={{ width: 72, height: 72, borderRadius: 999, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
            <Icon d={full ? ICON.check : STATE_ICON.interrupted} size={34} color={full ? colors.accent : colors.warning} />
          </View>
          <View style={{ gap: 8 }}>
            <Txt w={600} size={14} color={colors.accent}>다시 하기 결과</Txt>
            <Txt face="display" size={24} accessibilityRole="header" style={{ lineHeight: 31.2 }}>
              {full ? `보류된 ${merged.target}회가\n모두 인정되었습니다`
                : merged.recovered > 0 ? `보류된 ${merged.target}회 중\n${merged.recovered}회가 인정되었습니다`
                  : `다시 한 ${merged.target}회가\n인정되지 않았습니다`}
            </Txt>
          </View>
          <View style={{ padding: 20, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 16 }}>
            <View
              accessible accessibilityLabel={`인정 횟수 ${merged.before}회에서 ${merged.after}회`}
              style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}
            >
              <Txt size={14} color={colors.textSecondary}>인정 횟수</Txt>
              <Txt size={14} color={colors.textSecondary}>
                {merged.before}회 → <Txt face="display" size={20} color={colors.accent}>{merged.after}회</Txt>
              </Txt>
            </View>
            <View style={{ height: 1, backgroundColor: colors.border }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Txt size={14} color={colors.textSecondary}>다시 하기</Txt>
              <Txt face="display" size={20}>{merged.recovered} / {merged.target}회</Txt>
            </View>
          </View>
          <Txt size={14} lh={1.5} color={colors.textSecondary}>
            {full ? '다시 하기는 한 번만 할 수 있습니다.' : `${merged.short}회는 반영되지 않습니다. 다시 하기는 한 번만 할 수 있습니다.`}
          </Txt>
        </Col>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 48, gap: 10, alignItems: 'center' }}>
          <PrimaryButton label="결과 제출하기" onPress={() => void submit()} />
        </View>
      </Screen>
    );
  }

  // ── 카메라 운동 (시안 CameraSession) · 다시 하기도 같은 화면 ──────────────
  const retrying = phase === 'retry';
  const shownCount = retrying ? again.counted : countedCount;
  const shownGoal = retrying ? target : totalGoal;
  const shownMiss = retrying ? again.held : first.held;
  return (
    <Screen bg={colors.surface2}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, justifyContent: 'space-between', paddingTop: 52, paddingHorizontal: 20, paddingBottom: 48 }}>
        {/* 상단 칩 */}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <CloseButton onPress={quit} />
            <CamChip label={retrying ? `다시 하기 · ${target}회` : `${exercise} · ${goalSets}세트`} />
          </View>
          <CamChip label="영상 저장 안 함" muted />
        </View>

        {/* 렙 카운트 */}
        <View style={{ alignItems: 'center', gap: 4 }} accessible accessibilityLiveRegion="polite"
          accessibilityLabel={retrying ? `다시 하기 ${retryReps.length} / ${target}회, 인정 ${again.counted}회` : `인정 ${countedCount}회, 목표 ${totalGoal}회`}>
          <Txt face="display" size={112} lh={1} color={colors.accent}>{shownCount}</Txt>
          <Txt w={600} size={18} color={colors.textSecondary}>/ {shownGoal}회</Txt>
        </View>

        {/* 실제 카메라 + 관절선. 영상은 저장·전송하지 않는다 */}
        <View style={{ alignSelf: 'center', alignItems: 'center', gap: 6 }}>
          <WebCamera running={!paused && ((phase === 'counting' && !goalReached) || retrying)} width={300} height={300} onFrame={onCamFrame} onStatus={onCamStatus} />
          <Txt size={13} color={camStatus === 'ready' && (localCount ? (hint?.ok ?? true) : !liveError) ? colors.textSecondary : colors.warning} align="center">
            {camStatus === 'ready' ? (!localCount
              ? (liveError ? '횟수를 받아오지 못했어요. 운동은 계속하세요 (끝나면 다시 셉니다)' : `${viewHint(info)} · 횟수는 몇 초마다 바뀌어요`)
              : (hint?.text ?? '몸 전체가 보이게 옆으로 서 주세요'))
              : camStatus === 'modelFailed' ? '자세 모델을 받지 못했어요. 인터넷 연결을 확인하고 다시 열어 주세요'
                : camStatus === 'unavailable' ? '이 기기에서 카메라를 찾지 못했어요'
                  : '카메라와 자세 모델을 준비하는 중'}
          </Txt>
        </View>

        {/* 인정·미인정 + 끝내기 */}
        <View style={{ gap: 12 }}>
          {livenessPassed === false && !retrying && (
            <Txt size={13} color={colors.warning} align="center">시작 전 동작 확인에 실패했어요. 이 기록은 자동 승인되지 않아요.</Txt>
          )}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
            <View style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.accent }}>
              <Txt w={600} size={14} color={colors.onAccent}>{shownCount}회 인정</Txt>
            </View>
            {shownMiss > 0 && (
              <View accessibilityLiveRegion="polite" style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.warning, backgroundColor: DIM }}>
                <Txt w={600} size={14} color={colors.warning}>{shownMiss}회 미인정 · {missText(exerciseCode, lastMiss ?? 'SHALLOW_DEPTH')}</Txt>
              </View>
            )}
          </View>
          {actionError ? <Txt size={13} color={colors.warning} align="center">{actionError}</Txt> : null}



          {goalReached && <Txt w={700} size={15} color={colors.accent} align="center" accessibilityLiveRegion="polite">목표 달성! 기록을 보내는 중이에요</Txt>}
          <SecondaryButton
            label="운동 끝내기" style={{ alignSelf: 'center' }} disabled={goalReached}
            onPress={retrying ? () => setPhase('retryResult') : endSession}
          />
        </View>
      </View>
      {quitDialog}
    </Screen>
  );
}

/** 무작위 동작 안내 관절선. 시안은 오른손 자세이고, 왼손·양손은 같은 선을 좌우로 바꿔 그린다 */
function LivenessFigure({ action }: { action: string }) {
  const right = action === 'RAISE_RIGHT_HAND' || action === 'RAISE_BOTH_HANDS';
  const left = action === 'RAISE_LEFT_HAND' || action === 'RAISE_BOTH_HANDS';
  const lHand: [number, number] = left ? [38, 22] : [40, 110];
  const rHand: [number, number] = right ? [112, 22] : [110, 110];
  const label = LIVENESS_LABELS[action] ? `관절선: ${LIVENESS_LABELS[action].lead} ${LIVENESS_LABELS[action].accent} 든 자세` : '관절선: 선 자세';
  return (
    <Svg width={150} height={260} viewBox="0 0 150 260" accessibilityLabel={label}>
      <G stroke={colors.accent} strokeWidth={4} strokeLinecap="round" fill="none">
        <Line x1={75} y1={60} x2={75} y2={140} />
        <Line x1={75} y1={70} x2={lHand[0]} y2={lHand[1]} />
        <Line x1={75} y1={70} x2={rHand[0]} y2={rHand[1]} />
        <Line x1={75} y1={140} x2={55} y2={240} /><Line x1={75} y1={140} x2={95} y2={240} />
      </G>
      <G fill="#FFFFFF">
        {[[75, 70], lHand, rHand, [75, 140], [55, 240], [95, 240]].map(([x, y]) => <Circle key={`${x}-${y}`} cx={x} cy={y} r={5} />)}
      </G>
    </Svg>
  );
}
