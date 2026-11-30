const jwt = require('jsonwebtoken');
const User = require('../models/User');

// 1. Аутентификация — пайдаланушыны тексеру
async function authenticate(req, res, next) {
    try {
        const authorization = req.headers.authorization;

        if (!authorization || !authorization.startsWith('Bearer ')) {
            return res.status(401).json({
                message: 'Жүйеге кіру қажет. JWT токені жоқ.'
            });
        }

        const token = authorization.slice(7);

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            { algorithms: ['HS256'] }
        );

        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({
                message: 'Пайдаланушы табылмады'
            });
        }

        // Пайдаланушының рөлін MongoDB-ден аламыз
        req.user = {
            id: user._id.toString(),
            name: user.name,
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {
        return res.status(401).json({
            message: 'JWT токені жарамсыз немесе мерзімі аяқталған'
        });
    }
}

// 2. Авторизация — рөлді тексеру
function authorize(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                message: 'Алдымен жүйеге кіріңіз'
            });
        }

        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'Бұл әрекетті орындауға рұқсатыңыз жоқ'
            });
        }

        next();
    };
}

module.exports = {
    authenticate,
    authorize
};