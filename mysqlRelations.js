const { DataTypes } = require('sequelize');
const sequelize = require('./mysql');
const Medicine = require('./mysqlMedicine');

const Category = sequelize.define('Category', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    }
});

const MedicineInfo = sequelize.define('MedicineInfo', {
    description: DataTypes.TEXT,
    manufacturer: DataTypes.STRING
});

const Supplier = sequelize.define('Supplier', {
    name: {
        type: DataTypes.STRING,
        allowNull: false
    },
    phone: DataTypes.STRING
});

// One-to-One
Medicine.hasOne(MedicineInfo, {
    foreignKey: { name: 'medicineId', unique: true }
});
MedicineInfo.belongsTo(Medicine, {
    foreignKey: 'medicineId'
});

// One-to-Many
Category.hasMany(Medicine, {
    foreignKey: 'categoryId'
});
Medicine.belongsTo(Category, {
    foreignKey: 'categoryId'
});

// Many-to-Many
Medicine.belongsToMany(Supplier, {
    through: 'medicine_suppliers'
});
Supplier.belongsToMany(Medicine, {
    through: 'medicine_suppliers'
});

module.exports = {
    sequelize,
    Medicine,
    Category,
    MedicineInfo,
    Supplier
};
