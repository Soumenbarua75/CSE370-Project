const jwt = require('jsonwebtoken');
const { executeQuery } = require('../config/database');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if user still exists and is active
    const result = await executeQuery(
      'SELECT student_id, email, first_name, last_name, is_active FROM students WHERE student_id = ?',
      [decoded.studentId]
    );

    if (!result.success || result.data.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token - user not found'
      });
    }

    const user = result.data[0];
    if (!user.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Account is deactivated'
      });
    }

    req.user = {
      studentId: user.student_id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name
    };
    
    next();
  } catch (error) {
    console.error('Token verification error:', error);
    return res.status(403).json({
      success: false,
      message: 'Invalid token'
    });
  }
};

// Middleware to verify admin token
const authenticateAdmin = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access token required'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check if admin user exists and is active
    const result = await executeQuery(
      'SELECT admin_id, username, email, first_name, last_name, role, is_active FROM admin_users WHERE admin_id = ?',
      [decoded.adminId]
    );

    if (!result.success || result.data.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token - admin not found'
      });
    }

    const admin = result.data[0];
    if (!admin.is_active) {
      return res.status(401).json({
        success: false,
        message: 'Admin account is deactivated'
      });
    }

    req.admin = {
      adminId: admin.admin_id,
      username: admin.username,
      email: admin.email,
      firstName: admin.first_name,
      lastName: admin.last_name,
      role: admin.role
    };
    
    next();
  } catch (error) {
    console.error('Admin token verification error:', error);
    return res.status(403).json({
      success: false,
      message: 'Invalid admin token'
    });
  }
};

// Middleware to check admin role permissions
const requireAdminRole = (requiredRoles = []) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({
        success: false,
        message: 'Admin authentication required'
      });
    }

    if (requiredRoles.length > 0 && !requiredRoles.includes(req.admin.role)) {
      return res.status(403).json({
        success: false,
        message: 'Insufficient permissions'
      });
    }

    next();
  };
};

// Optional authentication (doesn't fail if no token)
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return next();
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const result = await executeQuery(
      'SELECT student_id, email, first_name, last_name, is_active FROM students WHERE student_id = ?',
      [decoded.studentId]
    );

    if (result.success && result.data.length > 0 && result.data[0].is_active) {
      const user = result.data[0];
      req.user = {
        studentId: user.student_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name
      };
    }
  } catch (error) {
    // Ignore token errors for optional auth
    console.log('Optional auth - invalid token ignored');
  }

  next();
};

module.exports = {
  authenticateToken,
  authenticateAdmin,
  requireAdminRole,
  optionalAuth
};
