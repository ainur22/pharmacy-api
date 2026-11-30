const { DataTypes } = require('sequelize');
const sequelize = require('./mysql');

const MysqlMedicine = sequelize.define('MysqlMedicine', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    price: {
        type: DataTypes.FLOAT,
        allowNull: false,
        validate: {
            min: 0
        }
    },
    quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
            min: 0
        }
    }
}, {
    tableName: 'medicines',
    timestamps: false
});

module.exports = MysqlMedicine;