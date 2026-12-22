const { MongoClient, ObjectId } = require('mongodb');

const toTask = (doc) => ({ id: doc._id.toString(), title: doc.title, done: doc.done });

async function createMongoStore(url) {
  const client = new MongoClient(url, { serverSelectionTimeoutMS: 3000 });
  await client.connect();
  const db = client.db();
  const tasks = db.collection('tasks');

  return {
    ping: () => db.command({ ping: 1 }),
    list: async () => (await tasks.find().sort({ _id: -1 }).toArray()).map(toTask),
    add: async (title) => {
      const doc = { title, done: false };
      const { insertedId } = await tasks.insertOne(doc);
      return toTask({ ...doc, _id: insertedId });
    },
    setDone: async (id, done) => {
      if (!ObjectId.isValid(id)) return null;
      const doc = await tasks.findOneAndUpdate(
        { _id: new ObjectId(id) },
        { $set: { done } },
        { returnDocument: 'after' }
      );
      return doc ? toTask(doc) : null;
    },
    remove: async (id) => {
      if (!ObjectId.isValid(id)) return false;
      const result = await tasks.deleteOne({ _id: new ObjectId(id) });
      return result.deletedCount === 1;
    },
  };
}

module.exports = createMongoStore;
