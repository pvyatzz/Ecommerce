-- ============================================================
-- Admin user setup script
-- Dev credentials: username=admin  password=admin123
-- ============================================================

-- Option A: Insert a fresh admin user (if not already exists)
INSERT INTO users (username, email, password, role)
SELECT 'admin', 'admin@shop.com',
       '$2b$10$Mk.Jp0r/ajnfBrzAALS7z.i6.BVx66lVB1wAHv5oUYioCvqCLkEcq',
       'ROLE_ADMIN'
WHERE NOT EXISTS (SELECT 1 FROM users WHERE username = 'admin');

-- Option B: Promote an existing user to admin by username
-- UPDATE users SET role = 'ROLE_ADMIN' WHERE username = 'admin';

-- Verify
SELECT id, username, email, role FROM users;
