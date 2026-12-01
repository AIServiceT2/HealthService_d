// 목표 설정 → 카메라 동의 팝업 → 촬영 안내 팝업 → 카메라로 그대로 넘기는 값.
// 경로 매개변수는 문자열만 된다. 공략 대상이 없으면 targetType·targetId는 빈 문자열.
export type WorkoutParams = {
  exerciseCode: string;
  reps: string;
  sets: string;
  targetType: string;
  targetId: string;
  /** 공략 대상 이름 (보류 화면 표시용). 없으면 빈 문자열 */
  targetName: string;
};

type Raw = Record<string, string | string[] | undefined>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? '';

/** useLocalSearchParams 값에서 운동 매개변수만 골라 문자열로 맞춘다 */
export function workoutParams(raw: Raw): WorkoutParams {
  return {
    exerciseCode: one(raw.exerciseCode) || 'SQUAT',
    reps: one(raw.reps),
    sets: one(raw.sets),
    targetType: one(raw.targetType),
    targetId: one(raw.targetId),
    targetName: one(raw.targetName),
  };
}
