const express = require('express');
const router = express.Router();

const { authenticate, authorize } = require('../middleware/auth');

router.get('/exchange-rates', authenticate, authorize('admin'), async (req, res) => {

    const urls = [
        'https://open.er-api.com/v6/latest/USD',
        'https://api.exchangerate-api.com/v4/latest/USD'
    ];

    for (const url of urls) {

        try {

            const response = await fetch(url, {
                signal: AbortSignal.timeout(15000)
            });

            if (!response.ok) {
                throw new Error('HTTP ' + response.status);
            }

            const data = await response.json();
            const rates = data.rates;

            if (!rates || !rates.KZT || !rates.EUR || !rates.RUB) {
                throw new Error('Invalid currency data');
            }

            return res.status(200).json({
                success: true,
                USD: rates.KZT,
                EUR: rates.KZT / rates.EUR,
                RUB: rates.KZT / rates.RUB,
                currency: 'KZT',
                updated: data.time_last_update_utc || data.date
            });

        } catch (error) {

            console.error('External API error:', error.message, error.cause);

        }
    }

    return res.status(503).json({
        success: false,
        message: 'Сыртқы валюта сервисі қолжетімсіз'
    });

});

module.exports = router;
