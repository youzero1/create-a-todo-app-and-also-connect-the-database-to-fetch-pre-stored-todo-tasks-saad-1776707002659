-- Create todos table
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
