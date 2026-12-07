// 보상 미리보기 (시안 'Preview', 상한 초과는 'StateDailyCap'). F-02·F-03·F-04·F-05 / US-02·03·04·06
// 제출 상태(API-028), 보상 미리보기(API-032), 취소(API-030), 일일 상한(API-019). 상태의 기준은 서버 응답이다 (DESIGN.md 4절).
// 2026-11-24 팀 결정: 사람 확인(확인 요청 보내기 → 길드장·지인 승인·반려) 흐름은 없앴다. 보류 렙은 카메라 화면에서 제출 전에 처리한다.
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { game } from '../../../src/auth/session';
import type { DailyCap, RewardPreview, Submission } from '../../../src/api/game';
import { ConfirmDialog, ErrorState, Loading, PrimaryButton, Screen, SecondaryButton, Txt, colors, useGo } from '../../../src/ui/kit';
import { BottomStack, DailyCapBody, H1, RewardHero, StatGrid, StatusPill } from '../../../src/submission/design';
import {
  AUTO_APPROVAL_THRESHOLD, canCancel, capExceeded, exerciseName, isWaiting, needsReview, pct, skillName, statusCopy,
} from '../../../src/game/rules';
import { errorMessage, isStatus, useLoad } from '../../../src/game/useLoad';

const POLL_MS = 3000;
const HAS_PREVIEW = ['PREPARED', 'PENDING_REVIEW', 'APPROVED', 'REWARDED'];

// 시안 Preview 틀: padding 56 20 48, gap 18
const BODY = { flexGrow: 1, paddingTop: 56, paddingBottom: 48, paddingHorizontal: 20, gap: 18 } as const;

function Title({ right, title = '보상 미리보기' }: { right?: ReactNode; title?: string }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <H1>{title}</H1>
      {right}
    </View>
  );
}

export default function SubmissionDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const go = useGo();
  const [actionError, setActionError] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [waitedMs, setWaitedMs] = useState(0);

  const { data, error, errorKind, loading, reload } = useLoad(async () => {
    const [submission, target] = await Promise.all([game.submission(id), game.submissionTarget(id).catch(() => null)]);
    let preview: RewardPreview | null = null;
    if (HAS_PREVIEW.includes(submission.status)) preview = await game.rewardPreview(id).catch(() => null);
    let cap: DailyCap | null = null;
    if (capExceeded(submission)) {
      const caps = await game.dailyCaps().catch(() => null);
      cap = caps?.items.find((c) => c.exerciseCode === submission.exerciseCode) ?? null;
    }
    return { submission, preview, cap, target };
  }, [id], { cache: false }); // 상태가 계속 바뀌어서 예전 상태를 먼저 그리지 않는다

  useFocusEffect(useCallback(() => { void reload(); }, [reload]));

  // AI 판정 대기: 확신도 기준 미만 PREPARED, 또는 예전에 보낸 PENDING_REVIEW 건.
  // TODO: 서버가 아직 PENDING_REVIEW 흐름을 가짐 — 팀 결정에 맞춰 서버 변경 필요
  const aiPending = data ? needsReview(data.submission) || data.submission.status === 'PENDING_REVIEW' : false;
  // 서버가 다음 단계로 넘길 때까지 다시 조회 (계산·자동 승인·지급은 서버가 한다).
  // 자동 승인 대상이 아닌 건(aiPending)은 서버가 더 진행하지 않으므로 다시 조회하지 않는다.
  // 전에는 이 건도 3초마다 조회하며 '확인 중'을 계속 띄웠다 (2026-12-07). 이 건을 어떻게 처리할지는 미정 (DATA-MODEL '무작위 동작 확인 실패 시 처리')
  const waiting = data ? isWaiting(data.submission) : false;
  useEffect(() => {
    if (!waiting) { setWaitedMs(0); return; }
    const timer = setInterval(() => { setWaitedMs((v) => v + POLL_MS); void reload(); }, POLL_MS);
    return () => clearInterval(timer);
  }, [waiting, reload]);

  if (!data && loading) return <Screen><View style={BODY}><Title /><Loading /></View></Screen>;
  if (!data) {
    const notFound = error?.includes('찾을 수 없') ?? false;
    return <Screen><View style={BODY}>
      <Title />
      <ErrorState message={notFound ? '기록을 찾을 수 없어요' : error ?? '기록을 불러오지 못했어요'} kind={errorKind} onRetry={reload} />
      {notFound && <BottomStack><SecondaryButton label="홈으로" to="Home" replace /></BottomStack>}
    </View></Screen>;
  }

  const { submission: sub, preview, cap } = data;
  const copy = statusCopy(sub.status);
  const snap = preview?.snapshot;
  const narrative = preview && 'narrative' in preview ? preview.narrative : null;
  const overCap = capExceeded(sub);
  const ended = sub.status === 'CANCELED' || sub.status === 'CLOSED' || sub.status === 'REJECTED';
  const approved = sub.status === 'APPROVED' || sub.status === 'REWARDED';
  const autoApproved = approved && sub.approvalPath === 'AI_AUTO';
  const calculating = sub.status === 'SUBMITTED';

  // 웹(react-native-web)에서는 버튼 달린 Alert.alert가 뜨지 않아 ConfirmDialog를 쓴다 (2026-12-07)
  const cancel = () => setConfirmCancel(true);
  const cancelDialog = (
    <ConfirmDialog
      visible={confirmCancel} title="제출을 취소할까요?" message="취소하면 이 기록은 보상을 받지 않고, 오늘 상한에서도 빠져요."
      cancelLabel="돌아가기" confirmLabel="제출 취소"
      onCancel={() => setConfirmCancel(false)}
      onConfirm={() => { setConfirmCancel(false); void doCancel(sub); }}
    />
  );
  const doCancel = async (current: Submission) => {
    setCanceling(true); setActionError(null);
    try {
      await game.cancel(current.id, current.version); // If-Match: version (API-030)
    } catch (e) {
      // 승인과 동시에 오면 먼저 처리된 쪽만 반영된다. 최신 상태를 다시 읽고 이유를 알려 준다 (DESIGN.md 4절)
      setActionError(isStatus(e, 412) || isStatus(e, 409)
        ? '다른 처리가 먼저 끝나서 취소하지 못했어요. 최신 상태를 확인해 주세요.'
        : errorMessage(e, '취소하지 못했어요.'));
    } finally {
      setCanceling(false);
      void reload();
    }
  };

  // 상한 초과면 리플레이 없이 결과 카드(상한 초과 카드)로 (backlog US-05)
  const openResult = () => go(overCap ? 'ResultCard' : 'Replay', { id: sub.id });

  const errorLine = actionError
    ? <Txt size={13} color={colors.warning} accessibilityLiveRegion="polite" style={{ lineHeight: 20.8 }}>{actionError}</Txt>
    : null;
  const slowCard = waiting && waitedMs >= 15000 ? (
    <View style={{ gap: 6, padding: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.warning }}>
      <Txt w={600} size={15} color={colors.warning}>처리가 평소보다 오래 걸리고 있어요</Txt>
      <Txt size={13} color={colors.textSecondary}>기록은 안전하게 접수됐어요. 홈으로 갔다가 나중에 다시 확인해도 돼요.</Txt>
    </View>
  ) : null;

  // 일일 상한 초과 (시안 'StateDailyCap'): 리플레이 대신 전용 안내 (DESIGN.md 4절)
  if (overCap) return <Screen>
    <DailyCapBody
      reps={sub.countedReps}
      chip={cap ? `오늘 보상 ${cap.reserved} / ${cap.cap}회` : null}
      extra={<View style={{ gap: 8, alignItems: 'center' }}>
        <Txt size={13} color={colors.textSecondary}>{copy.message}</Txt>
        {errorLine}
      </View>}
      primary={{ label: '홈으로', to: 'Home', replace: true }}
      secondary={canCancel(sub.status) ? { label: canceling ? '취소하는 중…' : '제출 취소', onPress: cancel, disabled: canceling } : undefined}
    />
    {cancelDialog}
  </Screen>;

  // 오른쪽 위 상태 알약
  const pill = autoApproved ? <StatusPill label="자동 승인" solid />
    : aiPending ? <StatusPill label="자동 승인 안 됨" />
      : calculating ? <StatusPill label="계산 중" />
        : <StatusPill label={copy.chip} solid={approved} />;

  // 시안의 설명 문단 자리에 지금 상태를 쓴다
  const note = autoApproved ? 'AI가 바로 승인했습니다. 얻은 아이템은 24시간 동안 잠겨 있다가 사용할 수 있습니다.'
    : aiPending ? (sub.livenessPassed !== true
      ? '시작 전 동작 확인(손 들기)을 통과하지 못해 이 기록은 자동 승인되지 않아요. 승인 전이라 제출을 취소할 수 있어요.'
      : `AI 판정 확신도가 자동 승인 기준(${pct(AUTO_APPROVAL_THRESHOLD)})보다 낮아 이 기록은 자동 승인되지 않아요. 승인 전이라 제출을 취소할 수 있어요.`)
      : calculating ? '보상을 계산하고 있습니다. 승인 전에는 취소할 수 있습니다.'
        : ended ? '이 기록에는 보상과 리플레이가 없어요. 다시 운동하려면 새로 시작해 주세요.'
          : copy.message;

  const reps = `${exerciseName(sub.exerciseCode)} ${sub.countedReps}회`;

  return <Screen>
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={BODY}
      refreshControl={<RefreshControl refreshing={loading && !waiting} onRefresh={reload} tintColor={colors.accent} />}
    >
      <Title right={pill} title={sub.status === 'REWARDED' ? '전투 보상' : undefined} />
      <RewardHero
        caption={`${reps}가 이렇게 바뀝니다`}
        skill={skillName(sub.exerciseCode)}
        count={snap ? `×${snap.hitCount}` : undefined}
        target={data.target ? `${data.target.name} · ${data.target.enemyName}` : null}
        placeholder={ended ? '보상 없음' : '계산 중'}
        label={snap ? `${reps}, ${skillName(sub.exerciseCode)} ${snap.hitCount}타` : undefined}
      />
      {snap && <StatGrid items={[
        { label: '경험치', value: `+${snap.exp}` },
        { label: '총 피해', value: String(snap.totalDamage) },
        { label: '보상 상자', value: `${snap.dropCount}개` },
      ]} />}
      <Txt size={13} color={colors.textSecondary} style={{ lineHeight: 20.8 }}>{note}</Txt>
      {slowCard}

      {narrative && <View style={{ padding: 16, borderRadius: 16, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, gap: 8 }}>
        <Txt w={600} size={13} color={colors.accent}>AI 전투 서사</Txt>
        <Txt size={14} style={{ lineHeight: 21.7 }}>{narrative.text}</Txt>
      </View>}
      {snap && <Txt size={13} color={colors.textTertiary} style={{ lineHeight: 19.5 }}>
        경험치·피해는 이 기록이 계산될 때 고정돼요. 나중에 보상 기준이 바뀌어도 그대로예요.{'\n'}
        AI 판정 확신도 {pct(sub.confidence)}{aiPending ? ` (자동 승인 기준 ${pct(AUTO_APPROVAL_THRESHOLD)})` : ''}
      </Txt>}
      {errorLine}

      <BottomStack>
        {sub.status === 'REWARDED' && <PrimaryButton label="전투 결과 보기" onPress={openResult} />}
        {waiting && <SecondaryButton label="승인 확인 중…" disabled />}
        {ended && <PrimaryButton label="새 운동 시작" to="WorkoutSelectCard" replace />}
        {canCancel(sub.status) && <SecondaryButton label="제출 취소" loading={canceling} onPress={cancel} />}
        {/* 어느 상태에서든 홈으로 갈 수 있게 한다 (2026-12-07: 처리 대기·지급 완료 화면에 홈으로 가는 길이 없었음) */}
        <SecondaryButton label="홈으로" to="Home" replace />
      </BottomStack>
    </ScrollView>
    {cancelDialog}
  </Screen>;
}
