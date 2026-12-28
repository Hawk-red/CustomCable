# CustomCable

Сайт-магазин на одной странице. GitHub Pages отдаёт `index.html` и `assets/` как есть.

- Цены, цвета, длина: `src/catalog.js`
- Цена зависит от длины: `PRICE` в `src/catalog.js` (400 ₴ за 10 см, 800 ₴ за 3 м), курс для «≈ $» — `USD` там же
- Разъёмы: `src/plugs.js`, DJ-пульт и клавиатура: `src/gear.js`
- Тексты: украинский в `index.html`, русский в `src/i18n.js`
- Сцены (камера, фон, цвета, форма кабеля): список `FRAMES` в `src/stage.js`
- Сборка после правок в `src/`: `npm install && npm run build`

## Приём заказов

`worker/` — бесплатный обработчик для Cloudflare Workers. Он сам пересчитывает цену и шлёт заказ в Telegram.

1. `cd worker && npx wrangler deploy`
2. `npx wrangler secret put TG_TOKEN` (токен бота от @BotFather), так же `TG_CHAT` (ваш chat id)
3. По желанию `NP_KEY` (ключ API Новой почты) включает подсказки городов и отделений
4. Когда подключите ФОП к plata by mono: `MONO_TOKEN`, и на сайте появится «Карткою зараз»
5. Адрес обработчика впишите в `index.html`: `<meta name="order-api" content="https://…workers.dev">`

Если поменяли цены, обработчик нужно задеплоить заново.

- `assets/models.js` — стиснуті 3D-моделі: авто «Car Concept» © Darmstadt Graphics Group, CC BY 4.0 (спрощено, без логотипів; посилання «Ліцензії» в підвалі веде на credits.html, прибирати не можна), навушники — sudeepsingh, CC0. Готує `tools/bake.mjs`
