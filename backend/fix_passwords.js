const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

async function fixPasswords() {
  // Create database connection
  const connection = await mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'whitecartel',
    password: 'whitecartel123',
    database: 'studentmarket'
  });

  try {
    // Generate new hash for password123
    const newHash = await bcrypt.hash('password123', 12);
    console.log('Generated new hash:', newHash);

    // Update all students
    await connection.execute(
      'UPDATE students SET password_hash = ?',
      [newHash]
    );
    console.log('Updated student passwords');

    // Update admin
    await connection.execute(
      'UPDATE admin_users SET password_hash = ?',
      [newHash]
    );
    console.log('Updated admin passwords');

    console.log('All passwords updated successfully!');
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await connection.end();
  }
}

fixPasswords();
