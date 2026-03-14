const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const { executeQuery } = require('../config/database');
const { validateStudentRegistration, validateLogin } = require('../middleware/validation');

const router = express.Router();

// Register new student
router.post('/register', validateStudentRegistration, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { studentNumber, email, password, firstName, lastName, phone, address } = req.body;

    // Check if student number or email already exists
    const existingStudent = await executeQuery(
      'SELECT student_id FROM students WHERE student_number = ? OR email = ?',
      [studentNumber, email]
    );

    if (!existingStudent.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (existingStudent.data.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Student number or email already exists'
      });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create student account
    const result = await executeQuery(
      `INSERT INTO students (student_number, email, password_hash, first_name, last_name, phone) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [studentNumber, email, passwordHash, firstName, lastName, phone || null]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create account'
      });
    }

    const studentId = result.data.insertId;

    // Create shipping address if provided
    if (address && address.addressLine1 && address.city && address.stateProvince && address.postalCode) {
      await executeQuery(
        `INSERT INTO shipping_addresses 
         (student_id, address_line1, address_line2, city, state_province, postal_code, country, is_default)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          studentId, 
          address.addressLine1, 
          address.addressLine2 || null, 
          address.city, 
          address.stateProvince, 
          address.postalCode, 
          address.country || 'Bangladesh', 
          true
        ]
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { studentId, email, type: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      data: {
        token,
        user: {
          studentId,
          studentNumber,
          email,
          firstName,
          lastName,
          phone
        }
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Student login
router.post('/login', validateLogin, async (req, res) => {
  try {
    // Check for validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find student by email
    const result = await executeQuery(
      'SELECT student_id, student_number, email, password_hash, first_name, last_name, phone, is_active FROM students WHERE email = ?',
      [email]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (result.data.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const student = result.data[0];

    // Check if account is active
    if (!student.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, student.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { studentId: student.student_id, email: student.email, type: 'student' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          studentId: student.student_id,
          studentNumber: student.student_number,
          email: student.email,
          firstName: student.first_name,
          lastName: student.last_name,
          phone: student.phone
        }
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Admin login
router.post('/admin/login', validateLogin, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Find admin by email
    const result = await executeQuery(
      'SELECT admin_id, username, email, password_hash, first_name, last_name, role, is_active FROM admin_users WHERE email = ?',
      [email]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (result.data.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    const admin = result.data[0];

    if (!admin.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Admin account is deactivated'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, admin.password_hash);
    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }

    // Update last login
    await executeQuery(
      'UPDATE admin_users SET last_login = NOW() WHERE admin_id = ?',
      [admin.admin_id]
    );

    // Generate JWT token
    const token = jwt.sign(
      { adminId: admin.admin_id, email: admin.email, role: admin.role, type: 'admin' },
      process.env.JWT_SECRET,
      { expiresIn: '8h' }
    );

    res.json({
      success: true,
      message: 'Admin login successful',
      data: {
        token,
        admin: {
          adminId: admin.admin_id,
          username: admin.username,
          email: admin.email,
          firstName: admin.first_name,
          lastName: admin.last_name,
          role: admin.role
        }
      }
    });

  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Verify token endpoint
router.get('/verify', async (req, res) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'No token provided'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    if (decoded.type === 'student') {
      const result = await executeQuery(
        'SELECT student_id, student_number, email, first_name, last_name, phone, is_active FROM students WHERE student_id = ?',
        [decoded.studentId]
      );

      if (!result.success || result.data.length === 0 || !result.data[0].is_active) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }

      const student = result.data[0];
      return res.json({
        success: true,
        data: {
          user: {
            studentId: student.student_id,
            studentNumber: student.student_number,
            email: student.email,
            firstName: student.first_name,
            lastName: student.last_name,
            phone: student.phone
          },
          type: 'student'
        }
      });
    } else if (decoded.type === 'admin') {
      const result = await executeQuery(
        'SELECT admin_id, username, email, first_name, last_name, role, is_active FROM admin_users WHERE admin_id = ?',
        [decoded.adminId]
      );

      if (!result.success || result.data.length === 0 || !result.data[0].is_active) {
        return res.status(401).json({
          success: false,
          message: 'Invalid token'
        });
      }

      const admin = result.data[0];
      return res.json({
        success: true,
        data: {
          admin: {
            adminId: admin.admin_id,
            username: admin.username,
            email: admin.email,
            firstName: admin.first_name,
            lastName: admin.last_name,
            role: admin.role
          },
          type: 'admin'
        }
      });
    }

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: 'Invalid token'
    });
  }
});

module.exports = router;
