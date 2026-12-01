# Этап 0. Запуск

Цель: сайт открывается на `https://changelog.redtf.org`, пуш в `main` его обновляет.

## Что делает владелец

Агент этого сделать не может (нет прав и нет `gh` на машине):

1. Создать публичный репозиторий **`re-dtf/changelog`**, пустой, без README. Ссылка «Код этого сайта» в подвале уже ведёт туда.
2. **DNS:** запись `CNAME changelog → re-dtf.github.io`.
3. **Settings → Pages:**
   - Source: «GitHub Actions»;
   - Custom domain: `changelog.redtf.org`;
   - после выпуска сертификата — «Enforce HTTPS».
4. Желательно: **Organization settings → Verified domains** — подтвердить `redtf.org`. Тогда чужой репозиторий не сможет занять поддомен.

## Что делает агент

После того как владелец сказал, что репозиторий готов:

1. `git remote add origin https://github.com/re-dtf/changelog.git`.
2. Проверить: `npm test`, `npm run check`, `npm run build`.
3. Пушить **только по явной просьбе владельца**: `git push -u origin main`.
4. Проверить, что workflow `Deploy to GitHub Pages` прошёл. Сайт должен открываться и по адресу Pages, и по домену. Файл `CNAME` попадает в сборку из `static/CNAME`.
5. Проверить на живом сайте:
   - `/404.html` отдаётся на несуществующий адрес;
   - `/v/1.0.0-beta.5/` открывается без редиректа;
   - шрифт грузится (в CSS путь `/fonts/...` от корня — это верно только для собственного домена).

## Готово, когда

- `https://changelog.redtf.org` открывается по HTTPS;
- пуш в `main` за пару минут обновляет сайт;
- `README.md` и [HANDOVER.md](../HANDOVER.md) обновлены: этап 0 — готов.
