const sequelize = require('./mysql');
const MysqlMedicine = require('./mysqlMedicine');

async function testMySQL() {
    try {
        await sequelize.authenticate();
        console.log('✅ MySQL қосылды');

        await MysqlMedicine.sync();
        console.log('✅ medicines кестесі дайын');

        // CREATE — дәрі қосу
        const medicine = await MysqlMedicine.create({
            name: 'Парацетамол',
            price: 500,
            quantity: 20
        });

        console.log('✅ CREATE:', medicine.toJSON());

        // READ — дәрілерді оқу
        const medicines = await MysqlMedicine.findAll();

        console.log(
            '✅ READ:',
            medicines.map(m => m.toJSON())
        );

        // UPDATE — бағасын өзгерту
        await medicine.update({
            price: 600
        });

        console.log('✅ UPDATE:', medicine.toJSON());

        // DELETE — тест дәрісін өшіру
        await medicine.destroy();

        console.log('✅ DELETE: Тест дәрісі өшірілді');

        console.log('🎉 MySQL CRUD толық жұмыс істейді!');
    } catch (error) {
        console.error('❌ Қате:', error.message);
    } finally {
        await sequelize.close();
    }
}

testMySQL();