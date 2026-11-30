const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
    'pharmacy_mysql',
    'root',
    process.env.MYSQL_PASSWORD,
    {
        host: '127.0.0.1',
        dialect: 'mysql',
        logging: false
    }
);

module.exports = sequelize;