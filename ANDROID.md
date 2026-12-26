# Сборка APK (Android)

Приложение — обычный статический сайт (Vite + React), поэтому упаковывается в APK через
[Capacitor](https://capacitorjs.com/) без изменений в коде. Всё, что нужно для офлайна, уже внутри:
шрифты (Brusher и Oswald) и все иллюстрации лежат в проекте, внешних запросов нет.

## Что уже подготовлено

- `capacitor.config.json` — `appId`, имя приложения, `webDir: "dist"`.
- `index.html` — `viewport-fit=cover`, `user-scalable=no`, `mobile-web-app-capable`.
- `globals.css` — отключены подсветка тапа, выделение текста долгим нажатием, пинч-зум и
  отскок-обновление (`overscroll-behavior: none`).
- `Index.tsx` — отступы сверху/снизу учитывают `env(safe-area-inset-*)`, поэтому заголовок и
  счётчик не залезают под статус-бар и жест-навигацию.

## Шаги

1. Установить зависимости и собрать сайт:

   ```bash
   npm install
   npm run build
   ```

2. Добавить Capacitor и Android-платформу:

   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   ```

3. Зафиксировать портретную ориентацию: в `android/app/src/main/AndroidManifest.xml`
   у `<activity ... MainActivity>` добавить

   ```xml
   android:screenOrientation="portrait"
   ```

4. Синхронизировать сборку и открыть Android Studio (или собрать из консоли):

   ```bash
   npx cap sync android
   npx cap open android        # запуск из Android Studio
   cd android && ./gradlew assembleDebug   # APK: android/app/build/outputs/apk/debug/
   ```

5. После каждой пересборки сайта повторять `npm run build && npx cap sync android`.

## Заметки

- Ориентация в браузере дополнительно «запирается» CSS-поворотом на 90°, но в APK достаточно
  `android:screenOrientation="portrait"` — CSS-правило тогда просто не срабатывает.
- Фон окна в Capacitor и экрана запуска — `#352118` (тот же тёмный, что у приложения),
  чтобы при старте не мелькало белым; в сборке это дополнительно прописывается в теме окна.
- Если позже появятся звуки, класть их в `src/assets` (локальные файлы) и запускать по тапу —
  это пользовательский жест, поэтому автоплей-политика WebView не помешает.
