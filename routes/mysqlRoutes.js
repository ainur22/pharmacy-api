const express = require('express');
const router = express.Router();
const pool = require('../mysqlPool');

const {
    authenticate,
    authorize
} = require('../middleware/auth');

const {
    Medicine,
    Category,
    MedicineInfo,
    Supplier
} = require('../mysqlRelations');

// Барлық маршруттар тек админге қолжетімді
router.use(
    ['/mysql', '/sequelize'],
    authenticate,
    authorize('admin')
);

// MySQL + Express
router.get('/mysql/medicines', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT * FROM medicines'
        );

        res.json(rows);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// READ — дәрілерді шығару
router.get('/sequelize/medicines', async (req, res) => {
    try {
        const medicines = await Medicine.findAll({
            include: [Category, MedicineInfo, Supplier]
        });

        res.json(medicines);
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// Категорияларды шығару
router.get('/sequelize/categories', async (req, res) => {
    try {
        res.json(await Category.findAll());
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
});

// CREATE — дәрі қосу
router.post('/sequelize/medicines', async (req, res) => {
    try {
        const { name, price, quantity, categoryId } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            price == null ||
            quantity == null ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0 ||
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 0
        ) {
            return res.status(422).json({
                message: 'Дәрі мәліметтерін дұрыс енгізіңіз'
            });
        }

        const medicine = await Medicine.create({
            name: name.trim(),
            price: Number(price),
            quantity: Number(quantity),
            categoryId: categoryId || null
        });

        res.status(201).json({
            message: 'Дәрі сәтті қосылды',
            medicine
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// UPDATE — дәріні өзгерту
router.put('/sequelize/medicines/:id', async (req, res) => {
    try {
        const medicine = await Medicine.findByPk(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: 'Дәрі табылмады'
            });
        }

        const { name, price, quantity, categoryId } = req.body;

        if (
            typeof name !== 'string' ||
            !name.trim() ||
            price == null ||
            quantity == null ||
            !Number.isFinite(Number(price)) ||
            Number(price) < 0 ||
            !Number.isInteger(Number(quantity)) ||
            Number(quantity) < 0
        ) {
            return res.status(422).json({
                message: 'Мәліметтер дұрыс емес'
            });
        }

        await medicine.update({
            name: name.trim(),
            price: Number(price),
            quantity: Number(quantity),
            categoryId: categoryId || null
        });

        res.json({
            message: 'Дәрі өзгертілді',
            medicine
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

// DELETE — дәріні өшіру
router.delete('/sequelize/medicines/:id', async (req, res) => {
    try {
        const medicine = await Medicine.findByPk(req.params.id);

        if (!medicine) {
            return res.status(404).json({
                message: 'Дәрі табылмады'
            });
        }

        await medicine.destroy();

        res.json({
            message: 'Дәрі өшірілді'
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
});

module.exports = router;
