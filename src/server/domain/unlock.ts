import { CEFR, type CefrLevel } from "../content/schema";

export type PathLesson = { id: string; level: CefrLevel };

/**
 * A lesson opens when the previous one is done, or when the learner's level (placement or weekly exam)
 * is above it. So an A2 learner starts at A2 right away and can still revisit any A1 lesson.
 */
export function unlockState(path: PathLesson[], done: Set<string>, level: CefrLevel) {
  const lv = CEFR.indexOf(level);
  const below = (l: PathLesson) => CEFR.indexOf(l.level) < lv;
  const unlocked = new Set<string>();
  path.forEach((l, i) => {
    const prev = path[i - 1];
    if (!prev || done.has(l.id) || done.has(prev.id) || below(l) || below(prev)) unlocked.add(l.id);
  });
  const open = (l: PathLesson) => !done.has(l.id) && unlocked.has(l.id);
  const current = path.find((l) => open(l) && !below(l)) ?? path.find(open);
  return { unlocked, current: current?.id };
}
