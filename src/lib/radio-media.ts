/**
 * Медиатека «радио»: всё, что лежит в `src/assets/radio`
 * (aac, mp3, ogg/oga, opus, flac, wav, m4a), автоматически попадает в этот список.
 * Файлы подключаются как есть (`?url`) — Vite их не перекодирует и не переименовывает.
 *
 * При переключении станции сначала играет шум настройки
 * (`src/assets/radio-switch.aac`), а затем — случайный файл из медиатеки
 * со случайного места. Если папка пуста, список пустой — это нормально.
 */
const audioFiles = import.meta.glob(
  "/src/assets/radio/*.{aac,mp3,ogg,oga,opus,flac,wav,m4a}",
  {
    eager: true,
    query: "?url",
    import: "default",
  },
) as Record<string, string>;

export const RADIO_MEDIA: string[] = Object.keys(audioFiles)
  .sort()
  .map((path) => audioFiles[path]);

/**
 * Сказка: единственная запись, которая играет «с продолжением» — всегда с начала,
 * а при следующем включении продолжается с места, где остановилась.
 * Узнаём её по имени файла (пробелы, дефисы и подчёркивания не важны).
 */
const STORY_NAME = "frozenheart";

export const isStory = (url: string) => {
  const name = decodeURIComponent(url.split("/").pop() ?? "")
    .replace(/[-_.\s]+/g, "")
    .toLowerCase();

  return name.includes(STORY_NAME);
};
