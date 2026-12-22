const createApp = require('./app');
const createMongoStore = require('./db');

const PORT = process.env.PORT || 5000;
const MONGO_URL = process.env.MONGO_URL || 'mongodb://localhost:27017/taskdb';

// Retry, because the database may start more slowly than the backend.
async function start(attempt = 1) {
  try {
    const store = await createMongoStore(MONGO_URL);
    createApp(store).listen(PORT, () => console.log(`Backend on port ${PORT}, database connected`));
  } catch (err) {
    console.error(`Database not ready (attempt ${attempt}): ${err.message}`);
    if (attempt >= 10) process.exit(1);
    setTimeout(() => start(attempt + 1), 3000);
  }
}

start();
