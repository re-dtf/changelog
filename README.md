# Что нового в re:DTF

Исходники сайта [changelog.redtf.org](https://changelog.redtf.org): история версий [re:DTF](https://github.com/re-dtf/client), неофициального клиента DTF.

Сайт статичный: страницы собираются из Markdown в HTML при сборке и выкладываются на GitHub Pages. Внешних запросов нет. Маленький скрипт без фреймворка только запускает ролики и двигает слайдер «было и стало»; без него всё работает.

## Как добавить релиз

Каждая версия — один файл `content/releases/<версия>.md`:

```md
---
date: 2026-11-23
title: Необязательный заголовок
summary: Одна-две фразы о главном в релизе.
---

Необязательное вступление.

## Новое

- Заметки о пользователях {redtf, android}
  Необязательное описание с отступом: на сайте оно раскрывается по клику.

## Улучшено

## Исправлено
```

Разделы называются как угодно, у «Новое», «Улучшено», «Исправлено» и «Под капотом» есть свои значки. Метки в фигурных скобках: `redtf`, `dtf2022`, `dtf2025`, `android`, `web`, `experimental`.

Черновик по коммитам клиента:

```sh
npm run draft -- 1.0.0-beta.6            # клиент лежит в ../reDTF
npm run draft -- 1.0.0-beta.6 --repo ../client --from v1.0.0-beta.4
```

Черновик помечен `draft: true` и виден только в `npm run dev`.

## Как добавить функцию в витрину

1. `content/features/<slug>/index.md`: название, строка, версия и список медиа (пример — `content/features/remarks`, поля — в `src/lib/feature.ts`).
2. Рендеры снимает `npm run capture -- --feature <slug>`: каждому снимку из `media` нужна сцена с тем же именем в клиенте (`src/showcase/scenes.ts`). Пока сцены нет — `npm run placeholders -- <slug>`: заглушки с правильными именами (нужны ImageMagick и ffmpeg).
3. Чтобы функция попала в «Главное в версии», добавьте её в `highlights: [<slug>]` у релиза.

## Разработка

```sh
npm install
npm run dev
npm test
npm run build
```

Как устроен сайт, планы по этапам и принятые решения — в [docs/](docs/README.md).

## Деплой

Пуш в `main` собирает сайт и выкладывает его на Pages (`.github/workflows/pages.yml`). Домен — `static/CNAME`; в DNS нужна запись `CNAME changelog → re-dtf.github.io`.
