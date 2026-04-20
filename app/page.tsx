'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

type Todo = {
  id: number;
  title: string;
  completed: boolean;
  created_at: string;
};

function getSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export default function Home() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [newTodo, setNewTodo] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  const supabase = getSupabaseClient();

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      setError('Supabase environment variables are not configured. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    fetchTodos();
  }, []);

  async function fetchTodos() {
    if (!supabase) return;
    setLoading(true);
    setError(null);
    const { data, error: fetchError } = await supabase
      .from('todos')
      .select('*')
      .order('created_at', { ascending: false });

    if (fetchError) {
      setError('Failed to fetch todos: ' + fetchError.message);
      setLoading(false);
      return;
    }
    setTodos(data || []);
    setDbConnected(true);
    setLoading(false);
  }

  async function addTodo() {
    if (!newTodo.trim()) return;
    if (!supabase) return;

    const { data, error: insertError } = await supabase
      .from('todos')
      .insert([{ title: newTodo.trim(), completed: false }])
      .select()
      .single();

    if (insertError) {
      setError('Failed to add todo: ' + insertError.message);
      return;
    }
    if (data) {
      setTodos((prev) => [data, ...prev]);
    }
    setNewTodo('');
  }

  async function toggleTodo(id: number, completed: boolean) {
    if (!supabase) return;
    const { error: updateError } = await supabase
      .from('todos')
      .update({ completed: !completed })
      .eq('id', id);

    if (updateError) {
      setError('Failed to update todo: ' + updateError.message);
      return;
    }
    setTodos((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !completed } : t))
    );
  }

  async function deleteTodo(id: number) {
    if (!supabase) return;
    const { error: deleteError } = await supabase
      .from('todos')
      .delete()
      .eq('id', id);

    if (deleteError) {
      setError('Failed to delete todo: ' + deleteError.message);
      return;
    }
    setTodos((prev) => prev.filter((t) => t.id !== id));
  }

  async function clearCompleted() {
    if (!supabase) return;
    const completedIds = todos.filter((t) => t.completed).map((t) => t.id);
    if (completedIds.length === 0) return;

    const { error: deleteError } = await supabase
      .from('todos')
      .delete()
      .in('id', completedIds);

    if (deleteError) {
      setError('Failed to clear completed: ' + deleteError.message);
      return;
    }
    setTodos((prev) => prev.filter((t) => !t.completed));
  }

  const filteredTodos = todos.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });

  const activeCount = todos.filter((t) => !t.completed).length;
  const completedCount = todos.filter((t) => t.completed).length;

  return (
    <main className="min-h-screen flex flex-col items-center justify-start py-16 px-4">
      {/* Header */}
      <div className="mb-10 text-center">
        <h1 className="text-5xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent mb-2">
          My Todos
        </h1>
        <p className="text-gray-500 text-sm">
          {dbConnected ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 inline-block"></span>
              Connected to Supabase
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-gray-300 inline-block"></span>
              Not connected
            </span>
          )}
        </p>
      </div>

      <div className="w-full max-w-lg">
        {/* Error Banner */}
        {error && (
          <div className="mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* DB Setup Notice */}
        {!supabase && (
          <div className="mb-6 p-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm leading-relaxed">
            <p className="font-semibold mb-2">🗄️ Database Setup Required</p>
            <p className="mb-3">To connect to Supabase, please:</p>
            <ol className="list-decimal list-inside space-y-1">
              <li>Set <code className="bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code></li>
              <li>Set <code className="bg-amber-100 px-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
              <li>Run the SQL migration below in your Supabase project</li>
            </ol>
          </div>
        )}

        {/* Input */}
        <div className="flex gap-2 mb-6">
          <input
            type="text"
            value={newTodo}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNewTodo(e.target.value)}
            onKeyDown={(e: React.KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter') addTodo();
            }}
            placeholder="What needs to be done?"
            className="flex-1 px-4 py-3 rounded-xl border border-gray-200 bg-white shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent text-gray-700 placeholder-gray-400 transition"
            disabled={!supabase}
          />
          <button
            onClick={addTodo}
            disabled={!supabase || !newTodo.trim()}
            className="px-5 py-3 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold shadow-sm hover:from-indigo-600 hover:to-purple-600 disabled:opacity-40 disabled:cursor-not-allowed transition"
          >
            Add
          </button>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
          {/* Filter Tabs */}
          <div className="flex border-b border-gray-100">
            {(['all', 'active', 'completed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex-1 py-3 text-sm font-medium capitalize transition ${
                  filter === f
                    ? 'text-indigo-600 border-b-2 border-indigo-500 bg-indigo-50'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {/* Todo List */}
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <svg className="animate-spin h-8 w-8 mb-3 text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
              </svg>
              <p className="text-sm">Loading todos...</p>
            </div>
          ) : filteredTodos.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-300">
              <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="text-sm">
                {filter === 'all' ? 'No todos yet. Add one above!' : `No ${filter} todos.`}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-50">
              {filteredTodos.map((todo) => (
                <li
                  key={todo.id}
                  className="flex items-center gap-3 px-5 py-4 group hover:bg-gray-50 transition"
                >
                  {/* Checkbox */}
                  <button
                    onClick={() => toggleTodo(todo.id, todo.completed)}
                    className={`flex-shrink-0 w-6 h-6 rounded-full border-2 flex items-center justify-center transition ${
                      todo.completed
                        ? 'bg-gradient-to-r from-indigo-500 to-purple-500 border-transparent'
                        : 'border-gray-300 hover:border-indigo-400'
                    }`}
                  >
                    {todo.completed && (
                      <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    )}
                  </button>

                  {/* Title */}
                  <span
                    className={`flex-1 text-sm transition ${
                      todo.completed ? 'line-through text-gray-300' : 'text-gray-700'
                    }`}
                  >
                    {todo.title}
                  </span>

                  {/* Delete */}
                  <button
                    onClick={() => deleteTodo(todo.id)}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-gray-300 hover:text-red-400 hover:bg-red-50 transition"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {/* Footer */}
          {todos.length > 0 && (
            <div className="flex items-center justify-between px-5 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400">
              <span>{activeCount} item{activeCount !== 1 ? 's' : ''} left</span>
              {completedCount > 0 && (
                <button
                  onClick={clearCompleted}
                  className="hover:text-red-400 transition"
                >
                  Clear completed ({completedCount})
                </button>
              )}
            </div>
          )}
        </div>

        {/* Stats */}
        {todos.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-indigo-600">{todos.length}</p>
              <p className="text-xs text-gray-400 mt-1">Total</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-amber-500">{activeCount}</p>
              <p className="text-xs text-gray-400 mt-1">Active</p>
            </div>
            <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 text-center">
              <p className="text-2xl font-bold text-green-500">{completedCount}</p>
              <p className="text-xs text-gray-400 mt-1">Done</p>
            </div>
          </div>
        )}

        {/* SQL Setup Block */}
        <div className="mt-8 p-5 rounded-xl bg-gray-900 text-gray-300 text-xs font-mono">
          <p className="text-gray-500 mb-3 font-sans text-sm font-medium">📋 Run this SQL in your Supabase SQL Editor:</p>
          <pre className="whitespace-pre-wrap leading-relaxed">{`-- Create todos table
CREATE TABLE IF NOT EXISTS todos (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE todos ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read access
CREATE POLICY "anon_select_todos"
  ON todos FOR SELECT TO anon USING (true);

-- Allow anonymous insert
CREATE POLICY "anon_insert_todos"
  ON todos FOR INSERT TO anon WITH CHECK (true);

-- Allow anonymous update
CREATE POLICY "anon_update_todos"
  ON todos FOR UPDATE TO anon USING (true);

-- Allow anonymous delete
CREATE POLICY "anon_delete_todos"
  ON todos FOR DELETE TO anon USING (true);

-- Seed some pre-stored tasks
INSERT INTO todos (title, completed) VALUES
  ('Buy groceries', false),
  ('Read a book', false),
  ('Go for a walk', true),
  ('Write some code', false),
  ('Call a friend', true);`}</pre>
        </div>
      </div>
    </main>
  );
}
