/** Courses the app offers (client-safe). Content lives in content/<id>/. */
export const COURSES = {
  "pt-en": {
    id: "pt-en",
    lang: "en",
    name: "Inglês",
    flag: "🇬🇧",
    accents: { "en-US": "Americano", "en-GB": "Britânico" },
    /** A line with generated audio in every accent, to compare them. */
    sample: { text: "Hi! How are you?", audio: "05cc82f014f4" },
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
    sample: { text: "Hallo Ana! Wie geht's?", audio: "89ac3aca7478" },
    defaultAccent: "de-DE",
    languageTool: "de-DE",
    journalPlaceholder: "Heute bin ich früh aufgestanden und habe einen Kaffee getrunken…",
  },
  "pt-es": {
    id: "pt-es",
    lang: "es",
    name: "Espanhol",
    flag: "🇪🇸",
    accents: { "es-MX": "América Latina", "es-ES": "Espanha" },
    sample: { text: "¡Mucho gusto, Ana! ¿Cómo estás?", audio: "d83ed316fc09" },
    defaultAccent: "es-MX",
    languageTool: "es",
    journalPlaceholder: "Hoy me levanté temprano y desayuné pan con café…",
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

/** Generated audio of the course's sample line in one accent. */
export const sampleAudio = (courseId: string, accent: string) => `/audio/${courseInfo(courseId).id}/${accent}/${courseInfo(courseId).sample.audio}.mp3`;

/** Course that teaches an accent ("en-GB" → pt-en). */
export const courseOfAccent = (accent: string) => COURSE_IDS.find((c) => accent in COURSES[c].accents) ?? DEFAULT_COURSE;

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
