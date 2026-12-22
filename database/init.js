db = db.getSiblingDB('taskdb');
db.tasks.insertOne({ title: 'Welcome! This task was added by the database image', done: false });
