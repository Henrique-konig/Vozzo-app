import "server-only";
import { db } from "../db";
import { localDate } from "../domain/dates";
import { streakStatus } from "../domain/streak";
import { achievementById } from "./achievements";
import { content } from "../content";

export async function publicProfile(username: string, viewerId: string | null) {
  const user = await db.user.findUnique({
    where: { username },
    include: {
      streak: true,
      enrollments: true,
      achievements: { where: { unlockedAt: { not: null } }, orderBy: { unlockedAt: "desc" } },
      examAttempts: { where: { kind: "weekly", finishedAt: { not: null } }, orderBy: { finishedAt: "desc" }, take: 12 },
      _count: { select: { followers: true, following: true } },
    },
  });
  if (!user) return null;
  const isSelf = viewerId === user.id;
  const isFollowing = viewerId && !isSelf ? !!(await db.follow.findUnique({ where: { followerId_followingId: { followerId: viewerId, followingId: user.id } } })) : false;
  const base = { id: user.id, username: user.username, name: user.name, image: user.image, isSelf, isFollowing, isPublic: user.isPublic };
  if (!user.isPublic && !isSelf) return { ...base, hidden: true as const };

  const today = localDate(new Date(), user.timezone);
  const since = localDate(new Date(Date.now() - 120 * 86_400_000), user.timezone);
  const activity = await db.dailyActivity.findMany({ where: { userId: user.id, localDate: { gte: since } }, orderBy: { localDate: "asc" } });
  const streak = user.streak ? streakStatus(user.streak, today) : { status: "out" as const, current: 0 };
  return {
    ...base,
    hidden: false as const,
    bio: user.bio,
    createdAt: user.createdAt,
    streak: { ...streak, longest: user.streak?.longest ?? 0 },
    totalXp: user.enrollments.reduce((s, e) => s + e.totalXp, 0),
    courses: user.enrollments.map((e) => ({ courseId: e.courseId, level: e.estimatedLevel, xp: e.totalXp })),
    achievements: user.achievements.map((a) => achievementById.get(a.achievementId)).filter((a) => !!a),
    exams: user.examAttempts.map((e) => ({ week: e.isoWeek, score: e.score ?? 0, level: e.levelAfter ?? e.levelBefore, skills: e.skillScores as Record<string, number> })),
    activity: activity.map((a) => ({ date: a.localDate, xp: a.xp, freeze: a.freezeUsed })),
    followers: user._count.followers,
    following: user._count.following,
  };
}

/** Who follows `username`, or who they follow. Same privacy as the profile: private lists only for the owner. */
export async function connections(username: string, viewerId: string, list: "followers" | "following") {
  const user = await db.user.findUnique({ where: { username }, select: { id: true, name: true, username: true, isPublic: true, _count: { select: { followers: true, following: true } } } });
  if (!user) return null;
  const counts = { followers: user._count.followers, following: user._count.following };
  if (!user.isPublic && user.id !== viewerId) return { user, counts, hidden: true as const, people: [] };
  const sel = { select: { id: true, username: true, name: true, image: true, isPublic: true } };
  const rows =
    list === "followers"
      ? (await db.follow.findMany({ where: { followingId: user.id }, orderBy: { createdAt: "desc" }, take: 200, include: { follower: sel } })).map((f) => f.follower)
      : (await db.follow.findMany({ where: { followerId: user.id }, orderBy: { createdAt: "desc" }, take: 200, include: { following: sel } })).map((f) => f.following);
  return { user, counts, hidden: false as const, people: await withFollowing(rows, viewerId) };
}

export async function searchPeople(q: string, viewerId: string) {
  const term = q.trim().slice(0, 40);
  if (term.length < 2) return [];
  const users = await db.user.findMany({
    where: {
      id: { not: viewerId },
      OR: [{ username: { contains: term.toLowerCase() } }, { name: { contains: term, mode: "insensitive" } }],
    },
    select: { id: true, username: true, name: true, image: true, isPublic: true },
    take: 20,
  });
  return withFollowing(users, viewerId);
}

/** Same course first, then friends of friends. */
export async function suggestions(viewerId: string) {
  const mine = await db.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } });
  const followed = new Set(mine.map((f) => f.followingId));
  const fof = await db.follow.findMany({
    where: { followerId: { in: [...followed] }, followingId: { notIn: [...followed, viewerId] } },
    select: { following: { select: { id: true, username: true, name: true, image: true, isPublic: true } } },
    take: 20,
  });
  const recent = await db.user.findMany({
    where: { id: { notIn: [...followed, viewerId] }, isPublic: true, enrollments: { some: {} } },
    orderBy: { createdAt: "desc" },
    select: { id: true, username: true, name: true, image: true, isPublic: true },
    take: 12,
  });
  const seen = new Set<string>();
  const list = [...fof.map((f) => f.following), ...recent].filter((u) => !seen.has(u.id) && seen.add(u.id)).slice(0, 12);
  return withFollowing(list, viewerId);
}

async function withFollowing<T extends { id: string }>(users: T[], viewerId: string) {
  const f = await db.follow.findMany({ where: { followerId: viewerId, followingId: { in: users.map((u) => u.id) } }, select: { followingId: true } });
  const set = new Set(f.map((x) => x.followingId));
  return users.map((u) => ({ ...u, isFollowing: set.has(u.id) }));
}

export type FeedItem = { id: string; user: { username: string; name: string; image: string | null }; text: string; at: Date };

/** Simple friends feed built from completed lessons, exams and achievements. */
export async function friendsFeed(viewerId: string): Promise<FeedItem[]> {
  const following = (await db.follow.findMany({ where: { followerId: viewerId }, select: { followingId: true } })).map((f) => f.followingId);
  if (!following.length) return [];
  const users = { isPublic: true, id: { in: following } };
  const sel = { select: { username: true, name: true, image: true } };
  const [lessons, achievements, exams] = await Promise.all([
    db.lessonAttempt.findMany({ where: { kind: "lesson", completedAt: { not: null }, user: users }, orderBy: { completedAt: "desc" }, take: 30, include: { user: sel } }),
    db.userAchievement.findMany({ where: { unlockedAt: { not: null }, user: users }, orderBy: { unlockedAt: "desc" }, take: 20, include: { user: sel } }),
    db.examAttempt.findMany({ where: { kind: "weekly", finishedAt: { not: null }, user: users }, orderBy: { finishedAt: "desc" }, take: 10, include: { user: sel } }),
  ]);
  const items: FeedItem[] = [
    ...lessons.flatMap((l) => {
      const lesson = l.lessonId ? content.lessons[l.lessonId] : undefined;
      if (!lesson) return [];
      const unit = content.units[lesson.unitId];
      const last = unit.lessonIds.at(-1) === lesson.id;
      return [{ id: `l${l.id}`, user: l.user, text: last ? `completou a unidade ${unit.number}: ${unit.title}` : `completou "${lesson.title}"`, at: l.completedAt! }];
    }),
    ...achievements.map((a) => ({ id: `a${a.userId}${a.achievementId}`, user: a.user, text: `desbloqueou "${achievementById.get(a.achievementId)?.title ?? a.achievementId}"`, at: a.unlockedAt! })),
    ...exams.map((e) => ({ id: `e${e.id}`, user: e.user, text: `fez a prova semanal: ${Math.round((e.score ?? 0) * 100)}% (${e.levelAfter})`, at: e.finishedAt! })),
  ];
  return items.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 40);
}
