// In-memory replacement for MongoDB, used only by tests.
module.exports = function createMemoryStore() {
  let tasks = [];
  let nextId = 1;
  return {
    ping: async () => true,
    list: async () => [...tasks].reverse(),
    add: async (title) => {
      const task = { id: String(nextId++), title, done: false };
      tasks.push(task);
      return task;
    },
    setDone: async (id, done) => {
      const task = tasks.find((t) => t.id === id);
      if (task) task.done = done;
      return task || null;
    },
    remove: async (id) => {
      const before = tasks.length;
      tasks = tasks.filter((t) => t.id !== id);
      return tasks.length < before;
    },
  };
};
