// 음성 안내 재생 (expo-audio). 운동 시작 전에 멘트 파일을 모두 미리 불러 두고, 운동 중에는 서버를 부르지 않는다 (API-071 설명).
// 멘트가 이어지면(카운트 → 세트 완료) 앞 멘트가 끝난 뒤 다음 멘트를 튼다. 새 카운트가 오면 밀린 멘트는 버린다
// (운동 속도를 못 따라가 늦게 읽는 것보다 지금 횟수를 읽는 게 낫다).
import { useEffect, useRef } from 'react';
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { fetchVoiceCues, voicePref, type VoiceCue } from './voice';

export class VoicePlayer {
  private players = new Map<string, AudioPlayer>();
  private queue: string[] = [];
  private current: AudioPlayer | null = null;
  private subs: { remove: () => void }[] = [];

  constructor(cues: VoiceCue[]) {
    for (const c of cues) {
      if (!c.audioUrl) continue; // 녹음 전
      const p = createAudioPlayer({ uri: c.audioUrl });
      this.subs.push(p.addListener('playbackStatusUpdate', (s) => { if (s.didJustFinish && p === this.current) this.next(); }));
      this.players.set(c.code, p);
    }
  }

  /** 멘트 코드들을 순서대로 튼다. 지금 나오는 멘트는 끊고 새로 시작한다 */
  say(codes: string[]) {
    const playable = codes.filter((c) => this.players.has(c));
    if (playable.length === 0) return;
    this.current?.pause();
    this.current = null;
    this.queue = playable;
    this.next();
  }

  private next() {
    const code = this.queue.shift();
    const p = code ? this.players.get(code) : undefined;
    this.current = p ?? null;
    if (!p) return;
    void p.seekTo(0).then(() => p.play()).catch(() => undefined);
  }

  dispose() {
    this.subs.forEach((s) => s.remove());
    this.players.forEach((p) => p.remove());
    this.players.clear(); this.queue = []; this.current = null;
  }
}

/** 운동 화면용: 고른 목소리의 멘트를 미리 불러 두고 say()를 준다. 꺼져 있거나 불러오지 못하면 조용히 아무 소리도 내지 않는다 */
export function useVoiceCues(exerciseCode: string) {
  const player = useRef<VoicePlayer | null>(null);
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (!(await voicePref.getOn())) return;
        const voiceId = await voicePref.getVoice();
        const res = await fetchVoiceCues(voiceId, exerciseCode);
        await setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
        if (!alive) return;
        player.current = new VoicePlayer(res.cues);
      } catch {
        // 음성 안내는 없어도 운동은 된다
      }
    })();
    return () => { alive = false; player.current?.dispose(); player.current = null; };
  }, [exerciseCode]);
  return useRef((codes: string[]) => player.current?.say(codes)).current;
}
