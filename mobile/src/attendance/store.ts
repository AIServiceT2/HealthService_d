// 출석 기록 저장 (기기 안, 계정별). 2026-12-02 결정: 서버 출석 API가 없어 기기에 저장한다.
// TODO(API 없음): 서버에 출석하기·내 출석 기록·길드원 출석 API가 생기면 이 파일의 저장 부분만 서버 호출로 바꾼다.
// 기기를 바꾸거나 앱을 지우면 기록이 사라지고, 길드원끼리 출석을 비교할 수 없다.
import { readLocal, writeLocal } from '../settings/store';
import { kstKey } from './rules';

const datesKey = (userId: string) => `jeonunsi.attendance.${userId}`;
const popupKey = (userId: string) => `jeonunsi.attendancePopup.${userId}`;
const GOAL_KEY = 'jeonunsi.weeklyGoal'; // 온보딩 질문 3 답 (가입 전이라 계정이 아니라 기기 기준)

async function readList(key: string): Promise<string[]> {
  try {
    const raw = await readLocal(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((d): d is string => typeof d === 'string') : [];
  } catch {
    return [];
  }
}

export const attendanceStore = {
  /** 출석한 날짜 목록 (KST 'YYYY-MM-DD', 오름차순) */
  dates: (userId: string) => readList(datesKey(userId)),

  /** 오늘 출석 체크. 이미 했으면 그대로. 바뀐 목록을 돌려준다 */
  async checkIn(userId: string, now = Date.now()): Promise<string[]> {
    const today = kstKey(now);
    const list = await readList(datesKey(userId));
    if (list.includes(today)) return list;
    const next = [...list, today].sort();
    await writeLocal(datesKey(userId), JSON.stringify(next));
    return next;
  },

  /** 출석 팝업을 오늘 이미 띄웠는지 (하루 한 번만 자동으로 띄운다) */
  popupShownToday: async (userId: string, now = Date.now()) => (await readLocal(popupKey(userId))) === kstKey(now),
  markPopupShown: (userId: string, now = Date.now()) => writeLocal(popupKey(userId), kstKey(now)),

  /** 주간 목표로 쓸 온보딩 질문 3 답 */
  goalAnswer: () => readLocal(GOAL_KEY),
  setGoalAnswer: (answer: string) => writeLocal(GOAL_KEY, answer),
};
