# PharmaCare REST API

## Жоба туралы

PharmaCare — дәріхананы басқаруға арналған қауіпсіз және интеграцияланған REST API веб-қызметі.

## Онлайн сілтемелер

- Сайт: https://pharmacy-api-production-131daf73.up.railway.app
- Swagger: https://pharmacy-api-production-131daf73.up.railway.app/api-docs
- GitHub: https://github.com/ainur22/pharmacy-api

## Технологиялар

- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- MySQL
- Sequelize ORM
- JWT
- bcryptjs
- Axios
- Swagger / OpenAPI 3.0
- HTML, CSS, JavaScript
- Docker
- Railway
- Git және GitHub

## Жүйенің мүмкіндіктері

- Пайдаланушыларды тіркеу және жүйеге кіру
- Admin және Customer рөлдері
- JWT арқылы аутентификация
- Рөлдер бойынша авторизация
- Дәрілерді қосу, оқу, өзгерту және жою
- Қойманы басқару
- Сатылымдарды тіркеу
- Тапсырыстарды қабылдау және растау
- Деректерді валидациялау
- HTTP қателерін өңдеу
- JSON және XML форматтары
- MySQL және Sequelize ORM
- Сыртқы валюта API интеграциясы
- Swagger интерактивті құжаттамасы

## Деректер қоры

MongoDB Atlas — негізгі дәріхана деректері, пайдаланушылар,
дәрілер, сатылымдар және тапсырыстар.

Railway MySQL — реляциялық деректер қоры.

Sequelize байланыстары:

- One-to-One
- One-to-Many
- Many-to-Many

## Қауіпсіздік

- JWT токендері
- bcryptjs арқылы парольдерді хештеу
- Admin және Customer рөлдері
- Қорғалған API маршруттары
- Деректерді валидациялау
- Құпия айнымалыларды Environment Variables арқылы сақтау

## Сыртқы API

Exchange Rate API арқылы USD, EUR және RUB валюталарының
теңгеге шаққандағы бағамдары алынады.

GET /api/exchange-rates

## HTTP статус кодтары

- 200 — Сәтті орындалды
- 201 — Ресурс құрылды
- 400 — Қате сұраныс
- 401 — Аутентификация қажет
- 403 — Рұқсат жоқ
- 404 — Ресурс табылмады
- 409 — Деректер қайшылығы
- 422 — Деректерді өңдеу мүмкін емес
- 429 — Сұраныстар тым көп
- 500 — Сервер қатесі
- 503 — Қызмет уақытша қолжетімсіз

## Орнату

git clone https://github.com/ainur22/pharmacy-api.git

cd pharmacy-api

npm install

## Environment Variables

.env файлында келесі айнымалылар бапталады:

PORT=3000
MONGODB_URI=<mongodb_connection_string>
JWT_SECRET=<secret_key>
MYSQL_HOST=<mysql_host>
MYSQL_PORT=3306
MYSQL_USER=<mysql_user>
MYSQL_PASSWORD=<mysql_password>
MYSQL_DATABASE=<mysql_database>

Құпия мәндер GitHub репозиторийіне жүктелмейді.

## MySQL кестелерін құру

node -e "const {sequelize}=require('./mysqlRelations'); sequelize.sync().finally(()=>sequelize.close())"

## Іске қосу

npm start

## Жергілікті сайт

http://localhost:3000

## Жергілікті Swagger

http://localhost:3000/api-docs

## Deployment

Жоба GitHub репозиторийі арқылы Railway платформасына
Dockerfile көмегімен орналастырылды.

MongoDB Atlas және Railway MySQL бұлттық деректер
қорлары қолданылады.

## Пән

Веб-сервистерді әзірлеу

- Зертханалық жұмыс №7 — Деректер қорымен байланыстыру
- Зертханалық жұмыс №8 — Валидация және қателерді өңдеу
- Зертханалық жұмыс №9 — Аутентификация
- Зертханалық жұмыс №10 — Авторизация
- СӨЖ №1 — Веб-қызметті жобалау және REST API әзірлеу
- СӨЖ №2 — Қауіпсіз және интеграцияланған REST API әзірлеу
