const {
    sequelize,
    Medicine,
    Category,
    MedicineInfo,
    Supplier
} = require('./mysqlRelations');

async function test() {
    try {
        await sequelize.authenticate();

        const category = await Category.create({
            name: 'Ауырсынуды басатын дәрілер'
        });

        const medicine = await Medicine.create({
            name: 'Ибупрофен',
            price: 1200,
            quantity: 50,
            categoryId: category.id
        });

        // One-to-One
        await MedicineInfo.create({
            description: 'Ауырсынуды басатын дәрі',
            manufacturer: 'Pharma',
            medicineId: medicine.id
        });

        console.log('One-to-One OK');

        // One-to-Many
        await Medicine.create({
            name: 'Парацетамол',
            price: 500,
            quantity: 100,
            categoryId: category.id
        });

        const medicines = await category.getMysqlMedicines();
        console.log('One-to-Many:', medicines.map(m => m.name));

        // Many-to-Many
        const supplier1 = await Supplier.create({
            name: 'Pharma Group'
        });

        const supplier2 = await Supplier.create({
            name: 'MedService'
        });

        await medicine.addSuppliers([supplier1, supplier2]);

        const suppliers = await medicine.getSuppliers();

        console.log('Many-to-Many:', suppliers.map(s => s.name));

        console.log('ALL RELATIONS SUCCESS');

    } catch (error) {
        console.error(error.message);
    } finally {
        await sequelize.close();
    }
}

test();
