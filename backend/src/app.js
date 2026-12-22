const express = require('express');

// The store is passed in, so tests can use a fake one instead of MongoDB.
function createApp(store) {
  const app = express();
  app.use(express.json());

  // Wraps async routes so errors reach the error handler.
  const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);

  app.get('/api/live', (req, res) => res.json({ status: 'alive' }));

  app.get('/api/health', async (req, res) => {
    try {
      await store.ping();
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'error', database: 'disconnected' });
    }
  });

  app.get('/api/tasks', wrap(async (req, res) => {
    res.json(await store.list());
  }));

  app.post('/api/tasks', wrap(async (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    if (!title || title.length > 100) {
      return res.status(400).json({ error: 'Title must be 1 to 100 characters' });
    }
    res.status(201).json(await store.add(title));
  }));

  app.patch('/api/tasks/:id', wrap(async (req, res) => {
    if (typeof req.body?.done !== 'boolean') {
      return res.status(400).json({ error: 'done must be true or false' });
    }
    const task = await store.setDone(req.params.id, req.body.done);
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  }));

  app.delete('/api/tasks/:id', wrap(async (req, res) => {
    const removed = await store.remove(req.params.id);
    if (!removed) return res.status(404).json({ error: 'Task not found' });
    res.status(204).end();
  }));

  app.use((err, req, res, next) => {
    console.error(err.message);
    res.status(err.status || 500).json({ error: 'Request failed' });
  });

  return app;
}

module.exports = createApp;
