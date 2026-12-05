// 설정 (시안 없음, 2026-12-02 추가 요청). 디자인 시스템 토큰·상단 바 모양(뒤로가기 + 가운데 제목)에 맞춰 그린다.
// 알림 설정(기기 저장) · 내 계정 정보(API-005, 길드 이름 API-010) · 길드 탈퇴(API-014, 확인 팝업) · 로그아웃(확인 팝업) · 앱 정보
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, logout } from '../../src/auth/session';
import { HttpError } from '../../src/api/http';
import { home } from '../../src/home/api';
import { useLoad, errorMessage } from '../../src/game/useLoad';
import { goToStartAfterLogout, leaveGuild, notifyPref } from '../../src/settings/store';
import { BackButton, ConfirmDialog, ErrorState, Loading, Tap, Txt, colors, radius, useGo } from '../../src/ui/kit';

const APP_VERSION = '0.1.0'; // mobile/package.json version

export default function Settings() {
  const router = useRouter();
  const go = useGo();
  const insets = useSafeAreaInsets();
  const { data, error, loading, reload } = useLoad(async () => {
    const me = await api.me();
    const guild = me.guildId ? await home.guild(me.guildId).catch(() => null) : null;
    return { me, guild };
  }, []);

  const [notify, setNotify] = useState<boolean | null>(null);
  useEffect(() => { void notifyPref.get().then(setNotify); }, []);
  const toggleNotify = () => {
    if (notify == null) return;
    const next = !notify;
    setNotify(next);
    void notifyPref.set(next);
  };

  const [dialog, setDialog] = useState<'logout' | 'leave' | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const closeDialog = () => { if (!busy) { setDialog(null); setDialogError(null); } };

  const doLogout = async () => {
    setBusy(true);
    await logout(); // 서버 실패와 관계없이 기기의 토큰을 지운다
    setBusy(false);
    setDialog(null);
    goToStartAfterLogout(router);
  };

  const doLeave = async () => {
    if (!data?.me.guildId) return;
    setBusy(true); setDialogError(null);
    try {
      await leaveGuild(data.me.guildId);
      setDialog(null);
      reload();
    } catch (e) {
      // 길드장은 위임하기 전에는 탈퇴할 수 없는 등 서버 규칙으로 거절될 수 있다
      setDialogError(e instanceof HttpError ? e.message : errorMessage(e, '탈퇴하지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {/* 상단 바 (다른 화면과 같은 위치: 뒤로가기 left 20·top 48, 제목 가운데) */}
      <BackButton fallback="Home" />
      <Txt accessibilityRole="header" w={700} size={17} align="center" style={{ position: 'absolute', left: 80, right: 80, top: 60 }}>설정</Txt>

      {loading && !data ? <View style={{ flex: 1, marginTop: 104 }}><Loading /></View>
        : error && !data ? <View style={{ flex: 1, marginTop: 104 }}><ErrorState message={error} onRetry={reload} /></View>
        : (
          <ScrollView style={{ flex: 1, marginTop: 104 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 48, gap: 28 }}>
            <Section title="알림">
              <Row
                label="푸시 알림" hint="출석·주간 보스·길드 소식"
                right={<Toggle on={!!notify} />} onPress={toggleNotify}
                a11y={{ role: 'switch', checked: !!notify }}
              />
              {/* TODO(API 없음): 실제 푸시 발송·서버 저장 */}
              <Txt size={12} color={colors.textTertiary} style={{ paddingHorizontal: 16, paddingBottom: 14 }}>푸시 알림은 준비 중이에요. 지금은 이 기기에만 저장됩니다.</Txt>
            </Section>

            <Section title="내 계정">
              <Row label="닉네임" value={data?.me.nickname} />
              <Divider />
              <Row label="생년월일" value={(data?.me as { birthDate?: string } | undefined)?.birthDate?.replace(/-/g, '.') ?? '—'} />
              <Divider />
              <Row label="소속 길드" value={data?.guild?.name ?? '없음'} />
            </Section>

            {data?.me.guildId && (
              <Section title="길드">
                <Row label="길드 탈퇴" danger onPress={() => setDialog('leave')} />
              </Section>
            )}

            <Section title="정보">
              {/* 약관 문서가 아직 없어 누를 수 없는 '준비 중' 줄은 뺐다 (2026-12-02). 문서가 생기면 화면과 함께 다시 넣는다 */}
              <Row label="앱 버전" value={APP_VERSION} />
            </Section>

            <Tap label="로그아웃" onPress={() => setDialog('logout')} style={{ height: 52, borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' }}>
              <Txt w={600} size={15} color={colors.danger}>로그아웃</Txt>
            </Tap>
          </ScrollView>
        )}

      <ConfirmDialog
        visible={dialog === 'logout'} title="로그아웃하시겠습니까?" message="다시 들어오려면 이메일과 비밀번호로 로그인해야 합니다."
        confirmLabel="로그아웃" onConfirm={() => void doLogout()} onCancel={closeDialog} busy={busy}
      />
      <ConfirmDialog
        visible={dialog === 'leave'} title="길드를 탈퇴하시겠습니까?"
        message={`${data?.guild?.name ?? '길드'}에서 나가면 길드 보스 공략과 채팅에 참여할 수 없습니다.`}
        confirmLabel="탈퇴" onConfirm={() => void doLeave()} onCancel={closeDialog} busy={busy} error={dialogError}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Txt w={600} size={13} color={colors.textSecondary} style={{ paddingHorizontal: 4 }}>{title}</Txt>
      <View style={{ borderRadius: radius.card, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

function Row({ label, hint, value, right, onPress, danger, a11y }: {
  label: string; hint?: string; value?: string; right?: ReactNode; onPress?: () => void; danger?: boolean;
  a11y?: { role: 'switch'; checked: boolean };
}) {
  const body = (
    <View style={{ minHeight: 56, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt w={600} size={15} color={danger ? colors.danger : colors.text}>{label}</Txt>
        {hint ? <Txt size={12} color={colors.textTertiary}>{hint}</Txt> : null}
      </View>
      {value != null ? <Txt size={14} color={colors.textSecondary}>{value}</Txt> : null}
      {right}
    </View>
  );
  if (!onPress) return <View accessible accessibilityLabel={value ? `${label}, ${value}` : label}>{body}</View>;
  return (
    <Pressable
      onPress={onPress} accessibilityRole={a11y?.role ?? 'button'} accessibilityLabel={label}
      accessibilityState={a11y ? { checked: a11y.checked } : undefined}
      style={({ pressed }) => pressed && { backgroundColor: colors.surface2 }}
    >
      {body}
    </Pressable>
  );
}

function Divider() {
  return <View style={{ height: 1, marginLeft: 16, backgroundColor: colors.border }} />;
}

/** 켜기/끄기 스위치 (51×31, 켜면 라임) */
function Toggle({ on }: { on: boolean }) {
  return (
    <View style={{ width: 51, height: 31, borderRadius: 999, padding: 2, backgroundColor: on ? colors.accent : colors.surface2, alignItems: on ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: 27, height: 27, borderRadius: 999, backgroundColor: on ? colors.onAccent : colors.textSecondary }} />
    </View>
  );
}
