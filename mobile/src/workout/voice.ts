// 음성 안내 (API-071, 노션 JN-039, 2026-12-07): 멘트 목록·목소리 선택 저장·어떤 멘트를 틀지 정하는 규칙.
// 재생은 src/workout/voicePlayer.ts (expo-audio). 이 파일은 재생 모듈 없이도 불러올 수 있게 나눴다.
// - 목소리는 서버의 voice1~voice5. 고른 목소리는 이 기기에만 저장한다 (2026-11-24 팀 결정, backend voice_cues.py).
// - 카운트 녹음은 30까지만 있다(서버 가안 COUNT_MAX). 31회부터는 소리를 내지 않는다.
// - 녹음 전(audioUrl null)인 멘트도 소리를 내지 않는다 (기기 TTS로 읽을지는 노션 JN-039 미정).
import { http } from '../auth/session';
import { readLocal, writeLocal } from '../settings/store';

export type VoiceCueType = 'COUNT' | 'SET_DONE' | 'WORKOUT_DONE' | 'FORM';
export type VoiceCue = {
  code: string; type: VoiceCueType; exerciseCode: string | null; number: number | null;
  reasonCode: string | null; text: string; audioUrl: string | null;
};
export type VoiceOption = { id: string; name: string };
export type VoiceCues = { version: string; voiceId: string; voices: VoiceOption[]; cues: VoiceCue[] };

/** API-071 음성 안내 멘트 목록 */
export function fetchVoiceCues(voiceId: string, exerciseCode?: string): Promise<VoiceCues> {
  const q = new URLSearchParams({ voiceId });
  if (exerciseCode) q.set('exerciseCode', exerciseCode);
  // 경로는 /voice-cues (노션 API-071, backend router). 전에는 /workout-sessions/voice-cues라 세션 조회(/{id})로 잡혀 400이 났다 (2026-12-07)
  return http.request<VoiceCues>(`/voice-cues?${q.toString()}`);
}

export const DEFAULT_VOICE_ID = 'voice1';
const VOICE_KEY = 'jeonunsi.voiceId';
const VOICE_ON_KEY = 'jeonunsi.voiceOn';

/** 고른 목소리와 음성 안내 켜기·끄기. 저장된 적 없으면 voice1, 켜짐 */
export const voicePref = {
  getVoice: async () => (await readLocal(VOICE_KEY)) ?? DEFAULT_VOICE_ID,
  setVoice: (id: string) => writeLocal(VOICE_KEY, id),
  getOn: async () => (await readLocal(VOICE_ON_KEY)) !== 'off',
  setOn: (on: boolean) => writeLocal(VOICE_ON_KEY, on ? 'on' : 'off'),
};

/** 인정 렙 → 틀 멘트들 (순서대로). 세트 안 횟수를 세고, 세트를 다 채우면 세트 완료, 마지막 세트면 운동 완료.
 *  countedTotal: 이번 렙까지 인정된 렙 수(1부터), goalReps: 세트당 목표, goalSets: 세트 수 */
export function cuesForCountedRep(countedTotal: number, goalReps: number, goalSets: number): string[] {
  if (countedTotal < 1 || goalReps < 1) return [];
  const inSet = ((countedTotal - 1) % goalReps) + 1;
  const codes = [`COUNT_${inSet}`];
  if (inSet === goalReps) codes.push(countedTotal >= goalReps * goalSets ? 'WORKOUT_DONE' : 'SET_DONE');
  return codes;
}

/** 미인정 렙의 사유 → 자세 교정 멘트 (예: FORM_SQUAT_SHALLOW_DEPTH) */
export function cueForMiss(exerciseCode: string, reason: string): string {
  return `FORM_${exerciseCode}_${reason}`;
}
