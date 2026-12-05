require('dotenv').config();
require('dns').setServers(['8.8.8.8', '1.1.1.1']);

const mongoose = require('mongoose');

async function migrate() {
    const local = mongoose.createConnection(
        'mongodb://127.0.0.1:27017/pharmacyDB'
    );

    const atlas = mongoose.createConnection(
        process.env.MONGODB_URI
    );

    try {
        await Promise.all([local.asPromise(), atlas.asPromise()]);

        const collections = await local.db.listCollections().toArray();

        for (const collection of collections) {
            if (collection.type !== 'collection') continue;

            const name = collection.name;
            const docs = await local.db.collection(name).find().toArray();

            for (const doc of docs) {
                await atlas.db.collection(name).replaceOne(
                    { _id: doc._id },
                    doc,
                    { upsert: true }
                );
            }

            console.log(name + ': ' + docs.length + ' copied');
        }

        console.log('MIGRATION SUCCESS');
    } finally {
        await Promise.all([local.close(), atlas.close()]);
    }
}

migrate().catch(e => {
    console.error(e.message);
    process.exitCode = 1;
});
