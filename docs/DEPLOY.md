# Публикация для проверки жюри

Нужны две вещи: публичный BFF и запущенный Expo-туннель.

## 1. BFF на Render (рекомендуется)

1. Зарегистрироваться на [render.com](https://render.com) через GitHub.
2. Открыть https://render.com/deploy?repo=https://github.com/slepday/medtech-hackaton
   (или New → Blueprint → выбрать репозиторий).
3. Render прочитает `render.yaml` и создаст сервис `mydoc-bff` из `server/Dockerfile`.
4. В переменных окружения указать:
   - `MYDOC_TOKEN` — токен подписчика MyDoc (значение из `server/.env`);
   - остальное уже задано в `render.yaml`.
5. Дождаться деплоя и открыть:
   ```
   https://<имя-сервиса>.onrender.com/health
   ```
   Должно вернуться `{"ok":true,"demoMode":false}`.

Бесплатный тариф Render засыпает после простоя. Перед модерацией откройте `/health`,
чтобы сервис проснулся, и держите вкладку с периодическим обновлением.

## 2. Приложение на телефонах

1. В `mobile/.env`:
   ```
   EXPO_PUBLIC_API_URL=https://<имя-сервиса>.onrender.com
   ```
2. Запустить туннель Expo:
   ```powershell
   npm run mobile:tunnel
   ```
3. Появится ссылка `exp://…` и QR:
   - iPhone: камера → открыть в Expo Go;
   - Android: Expo Go → Scan QR.

Ссылка `exp://…` действует, пока запущен Metro и туннель. Её нужно указать в итоговой
форме и не закрывать терминал до конца модерации.

## 3. Веб-версия (тот же интерфейс в браузере)

Собирается из того же кода и раздаётся самим BFF:

```powershell
cd mobile
npx expo export --platform web
cd ..
node scripts/patch-web.cjs          # ширина телефона в браузере
Remove-Item server/web -Recurse -Force -ErrorAction SilentlyContinue
Copy-Item mobile/dist server/web -Recurse
```

BFF раздаёт `server/web` на `/` (маршрут `/*` в `server/src/index.mjs`), Dockerfile
копирует папку в образ. После деплоя приложение доступно по адресу сервиса:
`https://mydoc-bff.onrender.com/`.

## 4. APK для Android

```powershell
cd mobile
npx eas-cli login
npx eas-cli build -p android --profile preview
```

Сборка появится на https://expo.dev/accounts/pawsss/projects/mydoc/builds.
После установки APK приложение берёт адрес BFF из `EXPO_PUBLIC_API_URL`, зашитого
на момент сборки. Если адрес изменился — пересоберите.

## 5. Временный адрес без Render (Serveo)

Если Render пока недоступен, можно поднять временный HTTPS-адрес через SSH:

```powershell
ssh -o StrictHostKeyChecking=no -R 80:127.0.0.1:8787 serveo.net
```

В выводе появится `https://….serveousercontent.com` — это публичный адрес BFF.
Пропишите его в `mobile/.env` и в `eas.json` (`EXPO_PUBLIC_API_URL`), затем пересоберите APK.

Если адрес поменялся уже после сборки, его можно указать в приложении на экране входа
(«Сервер: … · изменить») — APK продолжит работать без пересборки.

Ограничение: адрес живёт, пока запущен SSH-процесс и компьютер включён. Для модерации
надёжнее Render.

### cloudflared (если DNS резолвится)

```powershell
powershell -ExecutionPolicy Bypass -File scripts/tunnel.ps1
```

Скрипт поднимает `cloudflared` и прописывает адрес в `mobile/.env`. В некоторых сетях
DNS для `*.trycloudflare.com` не резолвится — тогда используйте Render.

## 6. Чек-лист перед формой

- [ ] `/health` публичного BFF отвечает `ok`
- [ ] веб-версия на `/` открывается и логинит
- [ ] вход пациента работает с телефона по мобильной сети (не Wi-Fi)
- [ ] вход врача работает
- [ ] запись создаётся и видна в «Мои записи»
- [ ] протокол открывается и сохраняется
- [ ] ссылка `exp://…` открывается на чужом iPhone
- [ ] APK устанавливается на Android
- [ ] в репозитории нет `.env` и токена
