/** Courses the app offers (client-safe). Content lives in content/<id>/. */
export const COURSES = {
  "pt-en": {
    id: "pt-en",
    lang: "en",
    name: "Inglês",
    flag: "🇬🇧",
    accents: { "en-US": "Americano", "en-GB": "Britânico", "en-AU": "Australiano" },
    defaultAccent: "en-US",
    languageTool: "en-US",
    journalPlaceholder: "Today I woke up early and drank a coffee…",
  },
  "pt-de": {
    id: "pt-de",
    lang: "de",
    name: "Alemão",
    flag: "🇩🇪",
    accents: { "de-DE": "Alemanha" },
    defaultAccent: "de-DE",
    languageTool: "de-DE",
    journalPlaceholder: "Heute bin ich früh aufgestanden und habe einen Kaffee getrunken…",
  },
} as const;

export type CourseId = keyof typeof COURSES;
export const COURSE_IDS = Object.keys(COURSES) as CourseId[];
export const DEFAULT_COURSE: CourseId = "pt-en";
export const ALL_ACCENTS = COURSE_IDS.flatMap((c) => Object.keys(COURSES[c].accents));

export const isCourseId = (id: string): id is CourseId => id in COURSES;
export const courseInfo = (id: string) => COURSES[isCourseId(id) ? id : DEFAULT_COURSE];
/** Target language code ("en", "de") of a course. */
export const courseLang = (id: string) => courseInfo(id).lang;

/** The user's accent if the course has it, else the course default. */
export function accentFor(courseId: string, accent: string): string {
  const c = courseInfo(courseId);
  return accent in c.accents ? accent : c.defaultAccent;
}

/** "inglês" / "alemão" from an accent or language code ("de-DE", "de"). */
export function langName(langOrAccent: string): string {
  const c = COURSE_IDS.map((id) => COURSES[id]).find((x) => x.lang === langOrAccent.slice(0, 2));
  return (c ?? COURSES[DEFAULT_COURSE]).name.toLowerCase();
}
