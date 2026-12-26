# Сборка APK (Android)

Приложение — статический сайт (Vite + React), упаковывается в APK через Capacitor.
Всё, что нужно для офлайна, уже внутри: шрифты, картинки, музыка, видео.

## Что уже подготовлено

- `capacitor.config.json` — название «Письмо Деду Морозу», идентификатор `ru.pismodedumorozu.app`, `webDir: "dist"`.
- `index.html` — иконка (`/icon.png`), manifest, `viewport-fit=cover`, `user-scalable=no`.
- `public/icon.png` и `assets/icon-only.png` — картинка-ярлык (конверт с Дедом Морозом).
- `@capacitor/core`, `@capacitor/android`, `@capacitor/local-notifications`, `@capacitor/assets` уже в зависимостях.
- Уведомление за 2 минуты до Нового года — `src/lib/notify-new-year.ts` («До Нового Года осталось 2 минуты!»), в Android-сборке срабатывает даже при закрытом приложении.

## Шаги в Dyad

1. Нажми **Sync & Open Android** — Dyad соберёт сайт, синхронизирует Capacitor и откроет Android Studio.
2. При первом запуске проекта в Android Studio (если значки ещё стандартные) в терминале проекта выполни:
   ```bash
   npx capacitor-assets generate --android
   ```
3. В Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**.
   Готовый файл: `android/app/build/outputs/apk/debug/` (или `release/`, если собираешь подписанный).

## Важно перед сборкой

- Тестовый режим выключен: семь тапов по году «2027» → «Выключить тестовый режим».
- Портретная ориентация: в `android/app/src/main/AndroidManifest.xml` у `MainActivity` должно быть `android:screenOrientation="portrait"` (если Sync не проставил — добавить).
- После каждой правки сайта: снова Sync (или `npm run build && npx cap sync android`) и пересборка APK.
