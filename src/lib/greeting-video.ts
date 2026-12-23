/** Видео поздравления: любой файл, положенный в src/assets/video. */
const VIDEO_MODULES = import.meta.glob<string>("../assets/video/*.{mp4,webm,mov,m4v}", {
  eager: true,
  query: "?url",
  import: "default",
});

export const GREETING_VIDEO =
  Object.entries(VIDEO_MODULES).sort(([a], [b]) => a.localeCompare(b))[0]?.[1] ?? null;
