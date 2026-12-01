// Сайт целиком статичный: страницы собираются в HTML при сборке, JS приложения в браузер не грузится.
// Если странице понадобится интерактив, включайте `csr` у неё, а не здесь
export const prerender = true;
export const csr = false;
// Страницы лежат в папках: у версии в адресе есть точки, и Pages не угадал бы `.html`
export const trailingSlash = 'always';
