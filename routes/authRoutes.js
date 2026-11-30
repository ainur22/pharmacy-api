const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// JWT токенін жасау
function createToken(user) {
    return jwt.sign(
        { id: user._id.toString(), role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '1d' }
    );
}

// 1. Тіркелу
router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== 'string' || !name.trim() ||
            typeof email !== 'string' || !email.trim() ||
            typeof password !== 'string' || password.length < 6
        ) {
            return res.status(422).json({
                message: 'Аты, email және кемінде 6 таңбалы пароль қажет'
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        // Email форматын тексеру
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(normalizedEmail)) {
    return res.status(400).json({
        message: 'Email форматы дұрыс емес. Мысалы: user@gmail.com'
    });
}

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: 'Бұл email бұрын тіркелген'
            });
        }

        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role: 'customer'
        });

        res.status(201).json({
            message: 'Тіркелу сәтті аяқталды',
            token: createToken(user),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'Бұл email бұрын тіркелген'
            });
        }

        if (error.name === 'ValidationError') {
            return res.status(422).json({
                message: error.message
            });
        }

        console.error(error);
        res.status(500).json({
            message: 'Сервер қатесі'
        });
    }
});

// 2. Жүйеге кіру
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' ||
            typeof password !== 'string') {
            return res.status(400).json({
                message: 'Email және пароль енгізіңіз'
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select('+password');

        if (!user || !(await user.comparePassword(password))) {
            return res.status(401).json({
                message: 'Email немесе пароль қате'
            });
        }

        res.json({
            message: 'Жүйеге сәтті кірдіңіз',
            token: createToken(user),
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Сервер қатесі'
        });
    }
});

// 3. Профильді көру
router.get('/profile', async (req, res) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization?.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'JWT токені қажет'
            });
        }

        const token = authorization.slice(7);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: 'Пайдаланушы табылмады'
            });
        }

        res.json({
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role
        });

    } catch (error) {
        res.status(401).json({
            message: 'Токен жарамсыз немесе мерзімі аяқталған'
        });
    }
});

module.exports = router;