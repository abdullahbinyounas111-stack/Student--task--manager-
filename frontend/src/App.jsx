import { useEffect, useState } from 'react';

async function api(path, method = 'GET', body) {
  const res = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Server error');
  return res.status === 204 ? null : res.json();
}

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('checking');

  const load = async () => setTasks(await api('/tasks'));

  useEffect(() => {
    api('/health').then((h) => setStatus(h.database)).catch(() => setStatus('disconnected'));
    load().catch((e) => setError(e.message));
  }, []);

  const run = async (action) => {
    try {
      setError('');
      await action();
      await load();
    } catch (e) {
      setError(e.message);
    }
  };

  const addTask = (event) => {
    event.preventDefault();
    if (!title.trim()) return setError('Please enter a task title');
    run(async () => {
      await api('/tasks', 'POST', { title });
      setTitle('');
    });
  };

  return (
    <main>
      <h1>Student Task Manager</h1>
      <p id="status" className={status}>Database: {status}</p>

      <form onSubmit={addTask}>
        <input
          id="task-input"
          value={title}
          maxLength={100}
          placeholder="Enter a new task"
          onChange={(e) => setTitle(e.target.value)}
        />
        <button id="add-button" type="submit">Add Task</button>
      </form>

      {error && <p id="error" role="alert">{error}</p>}

      <ul id="task-list">
        {tasks.map((task) => (
          <li key={task.id} className={task.done ? 'done' : ''}>
            <label>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => run(() => api(`/tasks/${task.id}`, 'PATCH', { done: !task.done }))}
              />
              <span>{task.title}</span>
            </label>
            <button className="delete" onClick={() => run(() => api(`/tasks/${task.id}`, 'DELETE'))}>
              Delete
            </button>
          </li>
        ))}
      </ul>
      {tasks.length === 0 && <p className="empty">No tasks yet.</p>}
    </main>
  );
}
