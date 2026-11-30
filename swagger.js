const swaggerUi = require('swagger-ui-express');

const doc = {
    openapi: '3.0.3',

    info: {
        title: 'PharmaCare REST API',
        version: '1.0.0',
        description: 'Дәріхананы басқару веб-қызметі. MongoDB, MySQL, JWT және сыртқы API интеграциясы.'
    },

    servers: [
        { url: '/' }
    ],

    tags: [
        { name: 'Authentication' },
        { name: 'Medicines' },
        { name: 'Sales' },
        { name: 'Categories' },
        { name: 'Suppliers' },
        { name: 'MySQL' },
        { name: 'Integration' },
        { name: 'Statistics' }, { name: 'Orders' }, { name: 'Validation' }
    ],

    components: {
        securitySchemes: {
            bearerAuth: {
                type: 'http',
                scheme: 'bearer',
                bearerFormat: 'JWT'
            }
        }
    },

    paths: {}
};

function add(path, method, tag, summary, options = {}) {

    const {
        auth = false,
        body,
        id = false,
        status = 200,
        xml = false
    } = options;

    const operation = {
        tags: [tag],
        summary,
        responses: {
            [status]: {
                description: 'Сәтті орындалды',
                content: {
                    [xml ? 'application/xml' : 'application/json']: {
                        example: xml
                            ? '<medicines></medicines>'
                            : { success: true }
                    }
                }
            },
            400: { description: 'Қате сұраныс' },
            401: { description: 'JWT токені қажет' },
            403: { description: 'Рұқсат жоқ' },
            404: { description: 'Ресурс табылмады' },
            409: { description: 'Деректер қайшылығы' },
            422: { description: 'Валидация қатесі' },
            429: { description: 'Сұраныс лимиті' },
            500: { description: 'Сервер қатесі' },
            503: { description: 'Сервис қолжетімсіз' }
        }
    };

    if (auth) {
        operation.security = [{ bearerAuth: [] }];
    }

    if (id) {
        operation.parameters = [{
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string' },
            description: 'Ресурс идентификаторы'
        }];
    }

    if (body) {
        operation.requestBody = {
            required: true,
            content: {
                'application/json': {
                    schema: { type: 'object' },
                    example: body
                }
            }
        };
    }

    doc.paths[path] = doc.paths[path] || {};
    doc.paths[path][method] = operation;
}

const medicine = {
    name: 'Парацетамол',
    price: 500,
    quantity: 100,
    category: 'Анальгетиктер',
    manufacturer: 'Pharma'
};

// Authentication

add('/api/register', 'post', 'Authentication', 'Тіркелу', {
    status: 201,
    body: {
        name: 'Test User',
        email: 'test@example.com',
        password: 'Test12345'
    }
});

add('/api/login', 'post', 'Authentication', 'Жүйеге кіру', {
    body: {
        email: 'test@example.com',
        password: 'Test12345'
    }
});

add('/api/profile', 'get', 'Authentication', 'Профиль', {
    auth: true
});

// MongoDB Medicines

add('/api/medicines', 'get', 'Medicines', 'Дәрілер тізімі');

add('/api/medicines/xml', 'get', 'Medicines', 'XML форматындағы дәрілер', {
    xml: true
});

add('/api/medicines/{id}', 'get', 'Medicines', 'Бір дәріні алу', {
    id: true
});

add('/api/medicines', 'post', 'Medicines', 'Дәрі қосу', {
    auth: true,
    status: 201,
    body: medicine
});

add('/api/medicines/{id}', 'put', 'Medicines', 'Дәріні өзгерту', {
    auth: true,
    id: true,
    body: medicine
});

add('/api/medicines/{id}', 'delete', 'Medicines', 'Дәріні өшіру', {
    auth: true,
    id: true
});

// Sales

add('/api/sales', 'get', 'Sales', 'Сатылымдар тізімі');

add('/api/sales', 'post', 'Sales', 'Сатылым қосу', {
    auth: true,
    status: 201,
    body: {
        medicineId: 'MONGODB_ID',
        quantity: 2
    }
});

// Categories

add('/api/categories', 'get', 'Categories', 'Категориялар');

add('/api/categories', 'post', 'Categories', 'Категория қосу', { auth: true,
    status: 201,
    body: { name: 'Витаминдер' }
});

// Suppliers

add('/api/suppliers', 'get', 'Suppliers', 'Жеткізушілер');

add('/api/suppliers', 'post', 'Suppliers', 'Жеткізуші қосу', { auth: true,
    status: 201,
    body: {
        name: 'Pharma Group',
        phone: '+77001234567'
    }
});

// MySQL

add('/api/mysql/medicines', 'get', 'MySQL', 'MySQL дәрілер тізімі', {
    auth: true
});

add('/api/sequelize/medicines', 'get', 'MySQL', 'Sequelize байланыстары', {
    auth: true
});

add('/api/sequelize/categories', 'get', 'MySQL', 'MySQL категориялары', {
    auth: true
});

add('/api/sequelize/medicines', 'post', 'MySQL', 'MySQL дәрі қосу', {
    auth: true,
    status: 201,
    body: {
        name: 'Нурофен',
        price: 1500,
        quantity: 30,
        categoryId: 1
    }
});

add('/api/sequelize/medicines/{id}', 'put', 'MySQL', 'MySQL дәріні өзгерту', {
    auth: true,
    id: true,
    body: {
        name: 'Нурофен',
        price: 1700,
        quantity: 50,
        categoryId: 1
    }
});

add('/api/sequelize/medicines/{id}', 'delete', 'MySQL', 'MySQL дәріні өшіру', {
    auth: true,
    id: true
});

// External API

add('/api/exchange-rates', 'get', 'Integration', 'Сыртқы API валюта бағамдары', {
    auth: true
});

// Statistics

add('/api/stats', 'get', 'Statistics', 'Дәріхана статистикасы');


add('/api/orders', 'post', 'Orders', 'Customer: тапсырыс беру', {
    auth: true,
    status: 201,
    body: {
        items: [
            {
                medicineId: 'MONGODB_ID',
                quantity: 2
            }
        ]
    }
});

add('/api/orders/my', 'get', 'Orders', 'Customer: өз тапсырыстарын көру', {
    auth: true
});

add('/api/admin/orders', 'get', 'Orders', 'Admin: барлық тапсырыстар', {
    auth: true
});

add('/api/admin/orders/{id}/confirm', 'put', 'Orders', 'Admin: тапсырысты растау', {
    auth: true,
    id: true
});

add('/api/admin/orders/{id}/cancel', 'put', 'Orders', 'Admin: тапсырыстан бас тарту', {
    auth: true,
    id: true
});

add('/api/validate-medicine', 'post', 'Validation', 'Дәріні валидациялау', {
    body: medicine
});

module.exports = function(app) {
    app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(doc));
};



