require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const Order = require('./models/Order');
const {
    authenticate,
    authorize
} = require('./middleware/auth');
const express = require('express');
const mongoose = require('mongoose');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// =====================================
// 1. MIDDLEWARE
// =====================================

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
// №9 — Аутентификация
require('./swagger')(app);
app.use('/api', authRoutes);
app.use('/api', require('./routes/externalRoutes'));
app.use('/api', require('./routes/mysqlRoutes'));
// =====================================
// 2. БИЗНЕС-ҚАТЕ КЛАСЫ
// =====================================

class BusinessError extends Error {
    constructor(status, code, message, details = {}) {
        super(message);

        this.name = 'BusinessError';
        this.status = status;
        this.code = code;
        this.details = details;
    }
}

// Бірыңғай қате форматы
function sendError(res, status, code, message, details = {}) {
    return res.status(status).json({
        success: false,
        error: {
            code,
            message,
            details
        }
    });
}

// Қателерді өңдеу
function handleError(error, res) {
    console.error('Қате:', error.message);

    if (error instanceof BusinessError) {
        return sendError(
            res,
            error.status,
            error.code,
            error.message,
            error.details
        );
    }

    // Mongoose валидация қатесі
    if (error.name === 'ValidationError') {
        const details = {};

        for (const [field, err] of Object.entries(error.errors)) {
            details[field] = err.message;
        }

        return sendError(
            res,
            422,
            'VALIDATION_ERROR',
            'Деректер валидациядан өтпеді',
            details
        );
    }

    // MongoDB қайталану қатесі
    if (error.code === 11000) {
        return sendError(
            res,
            409,
            'DUPLICATE_ERROR',
            'Мұндай дерек бұрыннан бар'
        );
    }

    // ID немесе тип қатесі
    if (error.name === 'CastError') {
        return sendError(
            res,
            400,
            'INVALID_DATA',
            'Дерек форматы дұрыс емес'
        );
    }

    // MongoDB байланысы жоқ
    if (mongoose.connection.readyState !== 1) {
        return sendError(
            res,
            503,
            'SERVICE_UNAVAILABLE',
            'MongoDB уақытша қолжетімсіз'
        );
    }

    return sendError(
        res,
        500,
        'INTERNAL_SERVER_ERROR',
        'Серверде күтпеген қате орын алды'
    );
}

// Асинхронды маршруттарға арналған көмекші
const asyncHandler = fn => (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
};

// =====================================
// 3. MEDICINE МОДЕЛІ
// =====================================

const medicineSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Дәрі атауы міндетті'],
        trim: true,
        minlength: [3, 'Атауы кемінде 3 таңба болуы керек'],
        maxlength: [100, 'Атауы 100 таңбадан аспауы керек']
    },

    price: {
        type: Number,
        required: [true, 'Баға міндетті'],
        min: [0, 'Баға теріс болмауы керек']
    },

    category: {
        type: String,
        required: [true, 'Санат міндетті'],
        trim: true
    },

    quantity: {
        type: Number,
        default: 0,
        min: [0, 'Дәрі саны теріс болмауы керек'],
        validate: {
            validator: Number.isInteger,
            message: 'Дәрі саны бүтін сан болуы керек'
        }
    },

    manufacturer: {
        type: String,
        default: '',
        trim: true
    }
});

const Medicine = mongoose.model('Medicine', medicineSchema);

// =====================================
// 4. SALE МОДЕЛІ
// =====================================

const saleSchema = new mongoose.Schema({
        orderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    },
    medicine: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Medicine',
        required: [true, 'Дәрі ID міндетті']
    },

    medicineName: {
        type: String,
        required: true,
        trim: true
    },

    quantity: {
        type: Number,
        required: true,
        min: [1, 'Кемінде 1 дәрі сатылуы керек'],
        validate: {
            validator: Number.isInteger,
            message: 'Сатылым саны бүтін сан болуы керек'
        }
    },

    price: {
        type: Number,
        required: true,
        min: [0, 'Баға теріс болмауы керек']
    },

    total: {
        type: Number,
        required: true,
        min: [0, 'Жалпы сома теріс болмауы керек']
    },

    createdAt: {
        type: Date,
        default: Date.now
    }
});
saleSchema.index(
    { orderId: 1, medicine: 1 },
    {
        unique: true,
        partialFilterExpression: {
            orderId: { $type: 'objectId' }
        }
    }
);

const Sale = mongoose.model('Sale', saleSchema);

// =====================================
// 5. CATEGORY МОДЕЛІ
// =====================================

const categorySchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Санат атауы міндетті'],
        unique: true,
        trim: true,
        minlength: [3, 'Атауы кемінде 3 таңба болуы керек']
    },

    description: {
        type: String,
        default: '',
        maxlength: [500, 'Сипаттама тым ұзын']
    }
});

const Category = mongoose.model('Category', categorySchema);

// =====================================
// 6. SUPPLIER МОДЕЛІ
// =====================================

const supplierSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Жеткізуші атауы міндетті'],
        trim: true,
        minlength: [3, 'Атауы кемінде 3 таңба болуы керек']
    },

    phone: {
        type: String,
        required: [true, 'Телефон міндетті'],
        match: [
            /^\+?[0-9]{10,15}$/,
            'Телефон форматы дұрыс емес'
        ]
    },

    address: {
        type: String,
        required: [true, 'Мекенжай міндетті'],
        trim: true
    }
});

const Supplier = mongoose.model('Supplier', supplierSchema);

// =====================================
// 7. ҚОСЫМША ВАЛИДАЦИЯ
// =====================================

function validateMedicine(data) {

    if (!data || typeof data !== 'object' || Array.isArray(data)) {
        throw new BusinessError(
            400,
            'BAD_REQUEST',
            'JSON объектісі қажет'
        );
    }

    // Синтаксистік валидация
    if (
        typeof data.name !== 'string' ||
        data.name.trim().length < 3
    ) {
        throw new BusinessError(
            422,
            'INVALID_NAME',
            'Дәрі атауы кемінде 3 таңба болуы керек'
        );
    }

    // Типтік валидация
    if (
        typeof data.price !== 'number' ||
        !Number.isFinite(data.price)
    ) {
        throw new BusinessError(
            422,
            'INVALID_PRICE_TYPE',
            'Баға сан болуы керек'
        );
    }

    // Шектеу валидациясы
    if (data.price < 0) {
        throw new BusinessError(
            422,
            'NEGATIVE_PRICE',
            'Дәрінің бағасы теріс болмауы керек'
        );
    }

    if (
        !Number.isInteger(data.quantity) ||
        data.quantity < 0
    ) {
        throw new BusinessError(
            422,
            'INVALID_QUANTITY',
            'Дәрі саны 0 немесе оң бүтін сан болуы керек'
        );
    }

    if (
        typeof data.category !== 'string' ||
        !data.category.trim()
    ) {
        throw new BusinessError(
            422,
            'INVALID_CATEGORY',
            'Дәрі санаты міндетті'
        );
    }

    return true;
}

// =====================================
// 8. MONGODB ҚОСЫЛУ
// =====================================

mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/pharmacyDB', {
    serverSelectionTimeoutMS: 3000
})
.then(async () => {
    console.log('✅ MongoDB қосылды');
    await seedMedicines();
})
.catch(error => {
    console.log('MongoDB қатесі:', error.message);
});

// =====================================
// 9. ДАЙЫН 15 ДӘРІ
// =====================================

async function seedMedicines() {
    try {
        const medicines = [
            {
                name: 'Парацетамол',
                price: 350,
                category: 'Ауырсынуды басатын',
                quantity: 200,
                manufacturer: 'SANTO'
            },
            {
                name: 'Ибупрофен',
                price: 650,
                category: 'Қабынуға қарсы',
                quantity: 150,
                manufacturer: 'Borisov'
            },
            {
                name: 'Цитрамон',
                price: 280,
                category: 'Ауырсынуды басатын',
                quantity: 180,
                manufacturer: 'Фармстандарт'
            },
            {
                name: 'Но-шпа',
                price: 1200,
                category: 'Спазмолитик',
                quantity: 90,
                manufacturer: 'Chinoin'
            },
            {
                name: 'Амоксициллин',
                price: 1800,
                category: 'Антибиотик',
                quantity: 75,
                manufacturer: 'SANDOZ'
            },
            {
                name: 'Лоратадин',
                price: 500,
                category: 'Аллергияға қарсы',
                quantity: 120,
                manufacturer: 'SANTO'
            },
            {
                name: 'Активтелген көмір',
                price: 200,
                category: 'Сорбент',
                quantity: 250,
                manufacturer: 'Фармстандарт'
            },
            {
                name: 'Аскорбин қышқылы',
                price: 300,
                category: 'Витамин',
                quantity: 300,
                manufacturer: 'Эвалар'
            },
            {
                name: 'Омепразол',
                price: 750,
                category: 'Асқазанға арналған',
                quantity: 110,
                manufacturer: 'SANDOZ'
            },
            {
                name: 'Мезим',
                price: 1600,
                category: 'Ас қорытуға арналған',
                quantity: 80,
                manufacturer: 'Berlin-Chemie'
            },
            {
                name: 'Пантенол',
                price: 2200,
                category: 'Теріге арналған',
                quantity: 65,
                manufacturer: 'Bausch Health'
            },
            {
                name: 'Називин',
                price: 1400,
                category: 'Мұрынға арналған',
                quantity: 95,
                manufacturer: 'Merck'
            },
            {
                name: 'Супрастин',
                price: 950,
                category: 'Аллергияға қарсы',
                quantity: 100,
                manufacturer: 'EGIS'
            },
            {
                name: 'Фурацилин',
                price: 450,
                category: 'Антисептик',
                quantity: 140,
                manufacturer: 'Татхимфарм'
            },
            {
                name: 'Дротаверин',
                price: 550,
                category: 'Спазмолитик',
                quantity: 130,
                manufacturer: 'SANTO'
            }
        ];

        let added = 0;

        for (const medicine of medicines) {
            const exists = await Medicine.findOne({
                name: medicine.name
            });

            if (!exists) {
                await Medicine.create(medicine);
                added++;
            }
        }

        console.log(`💊 ${added} жаңа дәрі қосылды`);

    } catch (error) {
        console.log('Дәрілерді қосу қатесі:', error.message);
    }
}

// =====================================
// 10. САЙТ БЕТТЕРІ
// =====================================

const page = filename =>
    path.join(__dirname, 'public', filename);

app.get('/', (req, res) => {
    res.sendFile(page('index.html'));
});

app.get('/medicines', (req, res) => {
    res.sendFile(page('medicines.html'));
});

app.get('/warehouse', (req, res) => {
    res.sendFile(page('warehouse.html'));
});

app.get('/sales', (req, res) => {
    res.sendFile(page('sales.html'));
});

// =====================================
// 11. GET — БАРЛЫҚ ДӘРІЛЕР
// =====================================

app.get('/api/medicines', asyncHandler(async (req, res) => {
    const medicines = await Medicine.find().sort({ name: 1 });

    res.status(200).json(medicines);
}));

// =====================================
// 12. XML ENDPOINT
// =====================================

app.get('/api/medicines/xml', asyncHandler(async (req, res) => {
    const medicines = await Medicine.find();

    const escapeXML = value => String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');

    let xml = '<?xml version="1.0" encoding="UTF-8"?>';
    xml += '<medicines>';

    medicines.forEach(m => {
        xml += '<medicine>';
        xml += `<name>${escapeXML(m.name)}</name>`;
        xml += `<price>${escapeXML(m.price)}</price>`;
        xml += `<category>${escapeXML(m.category)}</category>`;
        xml += `<quantity>${escapeXML(m.quantity)}</quantity>`;
        xml += '</medicine>';
    });

    xml += '</medicines>';

    res.type('application/xml').send(xml);
}));

// =====================================
// 13. GET — БІР ДӘРІ
// =====================================

app.get('/api/medicines/:id', asyncHandler(async (req, res) => {

    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new BusinessError(
            400,
            'INVALID_ID',
            'Дәрі ID дұрыс емес'
        );
    }

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
        throw new BusinessError(
            404,
            'MEDICINE_NOT_FOUND',
            'Дәрі табылмады'
        );
    }

    res.json(medicine);
}));

// =====================================
// 14. POST — ДӘРІ ҚОСУ
// =====================================

app.post('/api/medicines', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
    const data = {
        ...req.body,
        quantity: req.body.quantity ?? 0
    };

    validateMedicine(data);

    // Бизнес-валидация: қайталанатын дәрі
    const exists = await Medicine.findOne({
        name: data.name.trim()
    });

    if (exists) {
        throw new BusinessError(
            409,
            'MEDICINE_EXISTS',
            'Мұндай дәрі бұрыннан бар'
        );
    }

    const medicine = await Medicine.create(data);

    res.status(201).json({
        message: 'Дәрі сәтті қосылды!',
        medicine
    });
}));

// =====================================
// 15. PUT — ДӘРІНІ ӨЗГЕРТУ
// =====================================

app.put('/api/medicines/:id', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new BusinessError(
            400,
            'INVALID_ID',
            'Дәрі ID дұрыс емес'
        );
    }

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
        throw new BusinessError(
            404,
            'MEDICINE_NOT_FOUND',
            'Дәрі табылмады'
        );
    }

    const allowed = [
        'name',
        'price',
        'category',
        'quantity',
        'manufacturer'
    ];

    for (const field of allowed) {
        if (Object.prototype.hasOwnProperty.call(req.body, field)) {
            medicine[field] = req.body[field];
        }
    }

    // Барлық өзгертілген деректерді тексеру
    validateMedicine({
        name: medicine.name,
        price: medicine.price,
        category: medicine.category,
        quantity: medicine.quantity
    });

    if (medicine.isModified('name')) {
        const duplicate = await Medicine.findOne({
            name: medicine.name,
            _id: { $ne: medicine._id }
        });

        if (duplicate) {
            throw new BusinessError(
                409,
                'MEDICINE_EXISTS',
                'Мұндай дәрі бұрыннан бар'
            );
        }
    }

    await medicine.save();

    res.json({
        message: 'Дәрі жаңартылды!',
        medicine
    });
}));

// =====================================
// 16. DELETE — ДӘРІНІ ӨШІРУ
// =====================================

app.delete('/api/medicines/:id', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new BusinessError(
            400,
            'INVALID_ID',
            'Дәрі ID дұрыс емес'
        );
    }

    const medicine = await Medicine.findByIdAndDelete(
        req.params.id
    );

    if (!medicine) {
        throw new BusinessError(
            404,
            'MEDICINE_NOT_FOUND',
            'Дәрі табылмады'
        );
    }

    res.json({
        message: 'Дәрі сәтті өшірілді!'
    });
}));

// =====================================
// 17. GET — САТЫЛЫМДАР ТІЗІМІ
// =====================================

app.get('/api/sales', asyncHandler(async (req, res) => {
    const sales = await Sale.find()
        .sort({ createdAt: -1 });

    res.json(sales);
}));

// =====================================
// 18. POST — ДӘРІ САТУ
// =====================================

app.post('/api/sales', authenticate, authorize('admin'), asyncHandler(async (req, res) => {
    const { medicineId, quantity } = req.body;

    if (!mongoose.isValidObjectId(medicineId)) {
        throw new BusinessError(
            400,
            'INVALID_MEDICINE_ID',
            'Дәрі ID дұрыс емес'
        );
    }

    const qty = Number(quantity);

    if (
        quantity === '' ||
        quantity === null ||
        quantity === undefined ||
        !Number.isInteger(qty) ||
        qty <= 0
    ) {
        throw new BusinessError(
            422,
            'INVALID_QUANTITY',
            'Сатылатын дәрі саны оң бүтін сан болуы керек'
        );
    }

    const existing = await Medicine.findById(medicineId);

    if (!existing) {
        throw new BusinessError(
            404,
            'MEDICINE_NOT_FOUND',
            'Дәрі табылмады'
        );
    }

    // Қоймадағы дәріні атомарлық азайту
    const medicine = await Medicine.findOneAndUpdate(
        {
            _id: medicineId,
            quantity: { $gte: qty }
        },
        {
            $inc: { quantity: -qty }
        },
        {
            new: true
        }
    );

    if (!medicine) {
        throw new BusinessError(
            422,
            'INSUFFICIENT_STOCK',
            'Қоймада дәрі жеткіліксіз'
        );
    }

    try {
        const sale = await Sale.create({
            medicine: medicine._id,
            medicineName: medicine.name,
            quantity: qty,
            price: medicine.price,
            total: medicine.price * qty
        });

        return res.status(201).json({
            message: 'Сатылым сәтті тіркелді!',
            sale
        });

    } catch (error) {
        // Сатылым жазылмаса, қойма санын қалпына келтіру
        await Medicine.findByIdAndUpdate(
            medicine._id,
            { $inc: { quantity: qty } }
        );

        throw error;
    }
}));
// =====================================
// CUSTOMER — ТАПСЫРЫСТАР API
// =====================================

// 1. Тапсырыс беру
app.post(
    '/api/orders',
    authenticate,
    authorize('customer'),
    asyncHandler(async (req, res) => {

        const items = req.body?.items;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(422).json({
                message: 'Себет бос'
            });
        }

        if (items.length > 50) {
            return res.status(422).json({
                message: 'Бір тапсырыста 50 түрлі дәріден артық болмауы керек'
            });
        }

        const validatedItems = [];
        const usedIds = new Set();

        // Барлық дәріні алдын ала тексереміз
        for (const item of items) {
            const medicineId = item?.medicineId;
            const quantity = item?.quantity;

            if (
                !mongoose.isValidObjectId(medicineId) ||
                !Number.isSafeInteger(quantity) ||
                quantity < 1 ||
                quantity > 100
            ) {
                return res.status(422).json({
                    message: 'Дәрі ID немесе саны дұрыс емес'
                });
            }

            const id = medicineId.toString();

            if (usedIds.has(id)) {
                return res.status(422).json({
                    message: 'Бір дәрі тапсырыста қайталанбауы керек'
                });
            }

            usedIds.add(id);

            const medicine = await Medicine.findById(id);

            if (!medicine) {
                return res.status(404).json({
                    message: 'Дәрі табылмады'
                });
            }

            if (medicine.quantity < quantity) {
                return res.status(422).json({
                    message: `${medicine.name}: қоймада жеткілікті дәрі жоқ`
                });
            }

            validatedItems.push({
                medicine,
                quantity
            });
        }

        // Қоймадағы дәрілер санын азайтамыз
        const reserved = [];

        try {
            for (const item of validatedItems) {
                const updated = await Medicine.findOneAndUpdate(
                    {
                        _id: item.medicine._id,
                        quantity: { $gte: item.quantity }
                    },
                    {
                        $inc: { quantity: -item.quantity }
                    },
                    { new: true }
                );

                if (!updated) {
                    const error = new Error(
                        `${item.medicine.name}: қоймадағы саны жеткіліксіз`
                    );
                    error.status = 422;
                    throw error;
                }

                reserved.push({
                    id: item.medicine._id,
                    quantity: item.quantity
                });
            }

            const orderItems = validatedItems.map(item => ({
                medicine: item.medicine._id,
                name: item.medicine.name,
                price: item.medicine.price,
                quantity: item.quantity
            }));

            const total = orderItems.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
            );

            const order = await Order.create({
                customer: req.user.id,
                items: orderItems,
                total,
                status: 'pending'
            });

            return res.status(201).json({
                message: 'Тапсырыс сәтті қабылданды!',
                order
            });

        } catch (error) {
            // Қате болса, азайтылған дәрілер санын қайтарамыз
            for (const item of reserved.reverse()) {
                await Medicine.findByIdAndUpdate(
                    item.id,
                    { $inc: { quantity: item.quantity } }
                );
            }

            if (error.status === 422) {
                return res.status(422).json({
                    message: error.message
                });
            }

            throw error;
        }
    })
);

// 2. Customer тек өзінің тапсырыстарын көреді
app.get(
    '/api/orders/my',
    authenticate,
    authorize('customer'),
    asyncHandler(async (req, res) => {

        const orders = await Order.find({
            customer: req.user.id
        }).sort({ createdAt: -1 });

        res.json(orders);
    })
);

// =====================================
// ADMIN — ТАПСЫРЫСТАРДЫ БАСҚАРУ
// =====================================

// 1. Админ барлық тапсырыстарды көреді
app.get(
    '/api/admin/orders',
    authenticate,
    authorize('admin'),
    asyncHandler(async (req, res) => {

        const orders = await Order.find()
            .populate('customer', 'name email')
            .sort({ createdAt: -1 });

        res.status(200).json(orders);
    })
);


/// =====================================
// ADMIN — ТАПСЫРЫСТЫ ҚАБЫЛДАУ
// =====================================

app.put(
    '/api/admin/orders/:id/confirm',
    authenticate,
    authorize('admin'),
    asyncHandler(async (req, res) => {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Тапсырыс ID дұрыс емес'
            });
        }

        const order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({
                message: 'Тапсырыс табылмады'
            });
        }

        if (order.status !== 'pending') {
            return res.status(409).json({
                message: 'Бұл тапсырыс бұрын өңделген'
            });
        }

        // Әр дәріні сатылымға тіркеу
        for (const item of order.items) {

            await Sale.updateOne(
                {
                    orderId: order._id,
                    medicine: item.medicine
                },
                {
                    $setOnInsert: {
                        orderId: order._id,
                        medicine: item.medicine,
                        medicineName: item.name,
                        quantity: item.quantity,
                        price: item.price,
                        total: item.price * item.quantity
                    }
                },
                { upsert: true, runValidators: true }
            );
        }

        // Тапсырыс мәртебесін өзгерту
        order.status = 'confirmed';
        await order.save();

        res.status(200).json({
            message: 'Тапсырыс қабылданды және сатылымға тіркелді!',
            order
        });
    })
);
// 3. Админ тапсырыстан бас тартады
app.put(
    '/api/admin/orders/:id/cancel',
    authenticate,
    authorize('admin'),
    asyncHandler(async (req, res) => {

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: 'Тапсырыс ID дұрыс емес'
            });
        }

        // Бір тапсырысты екі рет болдырмауға жол бермейміз
        const order = await Order.findOneAndUpdate(
            {
                _id: req.params.id,
                status: 'pending'
            },
            {
                $set: { status: 'cancelled' }
            },
            { new: true, runValidators: true }
        );

        if (!order) {
            return res.status(409).json({
                message: 'Тапсырыс табылмады немесе бұрын өңделген'
            });
        }

        // Тапсырысқа резервтелген дәрілерді қоймаға қайтарамыз
        for (const item of order.items) {
            await Medicine.findByIdAndUpdate(
                item.medicine,
                {
                    $inc: { quantity: item.quantity }
                }
            );
        }

        res.json({
            message: 'Тапсырыс тоқтатылды. Дәрілер қоймаға қайтарылды!',
            order
        });
    })
);
// =====================================
// 19. СТАТИСТИКА
// =====================================

app.get('/api/stats', asyncHandler(async (req, res) => {

    const medicines = await Medicine.find();
    const sales = await Sale.find();

    const totalStock = medicines.reduce(
        (sum, medicine) => sum + medicine.quantity,
        0
    );

    const totalRevenue = sales.reduce(
        (sum, sale) => sum + (sale.total || 0),
        0
    );

    res.json({
        medicines: medicines.length,
        stock: totalStock,
        sales: sales.length,
        revenue: totalRevenue
    });
}));

// =====================================
// 20. CATEGORY API
// =====================================

app.post('/api/categories', authenticate, authorize('admin'), asyncHandler(async (req, res) => {

    const category = await Category.create(req.body);

    res.status(201).json(category);
}));

app.get('/api/categories', asyncHandler(async (req, res) => {

    const categories = await Category.find();

    res.json(categories);
}));

// =====================================
// 21. SUPPLIER API
// =====================================

app.post('/api/suppliers', authenticate, authorize('admin'), asyncHandler(async (req, res) => {

    const supplier = await Supplier.create(req.body);

    res.status(201).json(supplier);
}));

app.get('/api/suppliers', asyncHandler(async (req, res) => {

    const suppliers = await Supplier.find();

    res.json(suppliers);
}));

// =====================================
// 22. ВАЛИДАЦИЯНЫ ТЕКСЕРУ
// =====================================

app.post('/api/validate-medicine', asyncHandler(async (req, res) => {

    validateMedicine(req.body);

    const exists = await Medicine.findOne({
        name: req.body.name.trim()
    });

    if (exists) {
        throw new BusinessError(
            409,
            'MEDICINE_EXISTS',
            'Мұндай дәрі бұрыннан бар'
        );
    }

    res.status(200).json({
        message: 'Валидация сәтті өтті'
    });
}));

// =====================================
// 23. VIEW ENGINE — EJS
// =====================================

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.get('/dashboard', asyncHandler(async (req, res) => {

    const medicines = await Medicine.find();

    res.render('dashboard', {
        title: 'PharmaCare Dashboard',
        medicines
    });
}));

app.get('/report', asyncHandler(async (req, res) => {

    const medicines = await Medicine.find();

    res.render('report', {
        title: 'Қойма есебі',
        medicines
    });
}));

// =====================================
// 24. №8 ЗЕРТХАНАЛЫҚ ЖҰМЫС
// HTTP ҚАТЕЛЕРІ
// =====================================

// 400 — BAD REQUEST
app.post('/api/lab8/check-request', (req, res) => {

    if (
        !req.body ||
        typeof req.body.name !== 'string'
    ) {
        return sendError(
            res,
            400,
            'BAD_REQUEST',
            'Сұраныста name өрісі болуы керек'
        );
    }

    res.json({
        success: true,
        message: 'Сұраныс дұрыс'
    });
});

// =====================================
// 401 — UNAUTHORIZED
// =====================================

// Зертханалық демонстрациялық авторизация
app.get('/api/lab8/profile', (req, res) => {

    const token = req.headers.authorization;

    if (token !== 'Bearer demo-token') {
        return sendError(
            res,
            401,
            'UNAUTHORIZED',
            'Авторизация қажет'
        );
    }

    res.json({
        success: true,
        message: 'Авторизация сәтті өтті'
    });
});

// =====================================
// 403 — FORBIDDEN
// =====================================

// Зертханалық демонстрациялық рөл
app.get('/api/lab8/admin', (req, res) => {

    const role = req.headers['x-role'];

    if (role !== 'admin') {
        return sendError(
            res,
            403,
            'FORBIDDEN',
            'Бұл әрекетке рұқсат жоқ'
        );
    }

    res.json({
        success: true,
        message: 'Администраторға рұқсат берілді'
    });
});

// =====================================
// 404 — NOT FOUND
// =====================================

app.get('/api/lab8/medicine/:id', asyncHandler(async (req, res) => {

    if (!mongoose.isValidObjectId(req.params.id)) {
        throw new BusinessError(
            400,
            'INVALID_ID',
            'Дәрі ID форматы дұрыс емес'
        );
    }

    const medicine = await Medicine.findById(req.params.id);

    if (!medicine) {
        throw new BusinessError(
            404,
            'MEDICINE_NOT_FOUND',
            'Дәрі табылмады'
        );
    }

    res.json({
        success: true,
        medicine
    });
}));

// =====================================
// 409 — CONFLICT
// =====================================

app.post('/api/lab8/check-duplicate', asyncHandler(async (req, res) => {

    const { name } = req.body;

    if (typeof name !== 'string' || !name.trim()) {
        throw new BusinessError(
            400,
            'INVALID_NAME',
            'Дәрі атауын енгізіңіз'
        );
    }

    const medicine = await Medicine.findOne({
        name: name.trim()
    });

    if (medicine) {
        throw new BusinessError(
            409,
            'MEDICINE_EXISTS',
            'Мұндай дәрі бұрыннан бар'
        );
    }

    res.json({
        success: true,
        message: 'Бұл дәріні қосуға болады'
    });
}));

// =====================================
// 422 — UNPROCESSABLE CONTENT
// =====================================

app.post('/api/lab8/validate', asyncHandler(async (req, res) => {

    validateMedicine(req.body);

    res.json({
        success: true,
        message: 'Валидация сәтті өтті'
    });
}));

// =====================================
// 429 — TOO MANY REQUESTS
// =====================================

const requestCounts = new Map();

app.get('/api/lab8/limited', (req, res) => {

    const ip = req.ip;
    const now = Date.now();

    let record = requestCounts.get(ip);

    if (!record || now - record.start > 60000) {
        record = {
            count: 0,
            start: now
        };
    }

    record.count++;

    requestCounts.set(ip, record);

    if (record.count > 5) {
        const remaining = Math.max(
            1,
            Math.ceil((60000 - (now - record.start)) / 1000)
        );

        res.set('Retry-After', String(remaining));

        return sendError(
            res,
            429,
            'TOO_MANY_REQUESTS',
            'Сұраныстар саны шектен асты'
        );
    }

    res.json({
        success: true,
        message: 'Сұраныс қабылданды',
        count: record.count
    });
});

// =====================================
// 500 — INTERNAL SERVER ERROR
// =====================================

// Тек зертханалық демонстрация үшін
app.get('/api/lab8/server-error', (req, res, next) => {

    next(new Error('Зертханалық тест қатесі'));
});

// =====================================
// 503 — SERVICE UNAVAILABLE
// =====================================

app.get('/api/lab8/database', (req, res) => {

    if (mongoose.connection.readyState !== 1) {
        return sendError(
            res,
            503,
            'SERVICE_UNAVAILABLE',
            'MongoDB уақытша қолжетімсіз'
        );
    }

    res.json({
        success: true,
        message: 'MongoDB жұмыс істеп тұр'
    });
});

// =====================================
// 25. БЕЛГІСІЗ API МАРШРУТЫ
// =====================================

app.use('/api', (req, res) => {
    return sendError(
        res,
        404,
        'ROUTE_NOT_FOUND',
        'API маршруты табылмады'
    );
});

// =====================================
// 26. ЖАЛПЫ ҚАТЕЛЕРДІ ӨҢДЕУ
// =====================================

app.use((error, req, res, next) => {

    if (error instanceof SyntaxError && error.status === 400) {
        return sendError(
            res,
            400,
            'INVALID_JSON',
            'JSON құрылымы дұрыс емес'
        );
    }

    return handleError(error, res);
});

// =====================================
// 27. СЕРВЕРДІ ІСКЕ ҚОСУ
// =====================================

app.listen(PORT, () => {
    console.log(`🚀 PharmaCare: http://localhost:${PORT}`);
    console.log('✅ Зертханалық жұмыс №8 дайын');
});




