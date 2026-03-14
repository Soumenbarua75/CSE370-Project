const express = require('express');
const { validationResult } = require('express-validator');
const { executeQuery } = require('../config/database');
const { authenticateAdmin, requireAdminRole } = require('../middleware/auth');
const { validateAdminUser, validateItem } = require('../middleware/validation');

const router = express.Router();

// Get dashboard statistics
router.get('/dashboard', authenticateAdmin, async (req, res) => {
  try {
    // Get various statistics
    const statsQueries = [
      // Total students
      'SELECT COUNT(*) as total_students FROM students WHERE is_active = TRUE',
      // Total items
      'SELECT COUNT(*) as total_items FROM items WHERE is_available = TRUE',
      // Total orders
      'SELECT COUNT(*) as total_orders FROM orders',
      // Recent orders (last 30 days)
      'SELECT COUNT(*) as recent_orders FROM orders WHERE order_date >= DATE_SUB(NOW(), INTERVAL 30 DAY)',
      // Total revenue
      'SELECT COALESCE(SUM(total_amount), 0) as total_revenue FROM orders WHERE payment_status = "Paid"',
      // Orders by status
      'SELECT order_status, COUNT(*) as count FROM orders GROUP BY order_status',
      // Top categories
      `SELECT c.name, COUNT(i.item_id) as item_count 
       FROM categories c 
       LEFT JOIN items i ON c.category_id = i.category_id AND i.is_available = TRUE
       GROUP BY c.category_id, c.name 
       ORDER BY item_count DESC 
       LIMIT 5`
    ];

    const results = await Promise.all(
      statsQueries.map(query => executeQuery(query))
    );

    // Check if all queries succeeded
    const failed = results.find(result => !result.success);
    if (failed) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch dashboard statistics'
      });
    }

    const [
      totalStudents,
      totalItems,
      totalOrders,
      recentOrders,
      totalRevenue,
      ordersByStatus,
      topCategories
    ] = results.map(result => result.data);

    res.json({
      success: true,
      data: {
        stats: {
          totalStudents: totalStudents[0].total_students,
          totalItems: totalItems[0].total_items,
          totalOrders: totalOrders[0].total_orders,
          recentOrders: recentOrders[0].recent_orders,
          totalRevenue: parseFloat(totalRevenue[0].total_revenue)
        },
        ordersByStatus: ordersByStatus,
        topCategories: topCategories
      }
    });

  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all orders with filters
router.get('/orders', authenticateAdmin, async (req, res) => {
  try {
    const {
      status,
      paymentStatus,
      startDate,
      endDate,
      limit = 20,
      offset = 0,
      sortBy = 'order_date',
      sortOrder = 'DESC'
    } = req.query;

    let whereConditions = [];
    let queryParams = [];

    if (status && ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      whereConditions.push('o.order_status = ?');
      queryParams.push(status);
    }

    if (paymentStatus && ['Pending', 'Paid', 'Failed', 'Refunded'].includes(paymentStatus)) {
      whereConditions.push('o.payment_status = ?');
      queryParams.push(paymentStatus);
    }

    if (startDate) {
      whereConditions.push('DATE(o.order_date) >= ?');
      queryParams.push(startDate);
    }

    if (endDate) {
      whereConditions.push('DATE(o.order_date) <= ?');
      queryParams.push(endDate);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Validate sort parameters
    const validSortColumns = ['order_date', 'total_amount', 'order_status', 'payment_status'];
    const validSortOrders = ['ASC', 'DESC'];
    
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'order_date';
    const sortDirection = validSortOrders.includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';

    const ordersResult = await executeQuery(
      `SELECT 
        o.order_id,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.order_date,
        o.shipped_date,
        o.delivered_date,
        o.tracking_number,
        s.first_name as student_first_name,
        s.last_name as student_last_name,
        s.email as student_email,
        s.student_number,
        sa.address_line1,
        sa.address_line2,
        sa.city,
        sa.state_province,
        sa.postal_code,
        sa.country,
        COUNT(oi.order_item_id) as item_count
      FROM orders o
      JOIN students s ON o.student_id = s.student_id
      JOIN shipping_addresses sa ON o.shipping_address_id = sa.address_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      ${whereClause}
      GROUP BY o.order_id
      ORDER BY o.${sortColumn} ${sortDirection}
      LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    if (!ordersResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch orders'
      });
    }

    // Get total count for pagination
    const countResult = await executeQuery(
      `SELECT COUNT(DISTINCT o.order_id) as total
       FROM orders o
       JOIN students s ON o.student_id = s.student_id
       ${whereClause}`,
      queryParams
    );

    const totalOrders = countResult.success ? countResult.data[0].total : 0;

    res.json({
      success: true,
      data: {
        orders: ordersResult.data,
        pagination: {
          total: totalOrders,
          limit: parseInt(limit),
          offset: parseInt(offset),
          pages: Math.ceil(totalOrders / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Admin get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update order status
router.put('/orders/:id/status', authenticateAdmin, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);
    const { orderStatus, paymentStatus, trackingNumber, notes } = req.body;

    if (isNaN(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    // Validate status values
    const validOrderStatuses = ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
    const validPaymentStatuses = ['Pending', 'Paid', 'Failed', 'Refunded'];

    if (orderStatus && !validOrderStatuses.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status'
      });
    }

    if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment status'
      });
    }

    // Check if order exists
    const orderResult = await executeQuery(
      'SELECT order_id, order_status FROM orders WHERE order_id = ?',
      [orderId]
    );

    if (!orderResult.success || orderResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Build update query dynamically
    let updateFields = [];
    let updateParams = [];

    if (orderStatus) {
      updateFields.push('order_status = ?');
      updateParams.push(orderStatus);

      // Set shipped_date when status changes to Shipped
      if (orderStatus === 'Shipped') {
        updateFields.push('shipped_date = NOW()');
      }

      // Set delivered_date when status changes to Delivered
      if (orderStatus === 'Delivered') {
        updateFields.push('delivered_date = NOW()');
        if (!orderResult.data[0].shipped_date) {
          updateFields.push('shipped_date = NOW()');
        }
      }
    }

    if (paymentStatus) {
      updateFields.push('payment_status = ?');
      updateParams.push(paymentStatus);
    }

    if (trackingNumber !== undefined) {
      updateFields.push('tracking_number = ?');
      updateParams.push(trackingNumber || null);
    }

    if (notes !== undefined) {
      updateFields.push('notes = ?');
      updateParams.push(notes || null);
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No fields to update'
      });
    }

    updateParams.push(orderId);

    const result = await executeQuery(
      `UPDATE orders SET ${updateFields.join(', ')} WHERE order_id = ?`,
      updateParams
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update order'
      });
    }

    res.json({
      success: true,
      message: 'Order updated successfully'
    });

  } catch (error) {
    console.error('Update order status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all students
router.get('/students', authenticateAdmin, async (req, res) => {
  try {
    const { search, isActive, limit = 20, offset = 0 } = req.query;

    let whereConditions = [];
    let queryParams = [];

    if (search) {
      whereConditions.push('(first_name LIKE ? OR last_name LIKE ? OR email LIKE ? OR student_number LIKE ?)');
      const searchPattern = `%${search}%`;
      queryParams.push(searchPattern, searchPattern, searchPattern, searchPattern);
    }

    if (isActive !== undefined) {
      whereConditions.push('is_active = ?');
      queryParams.push(isActive === 'true');
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const studentsResult = await executeQuery(
      `SELECT 
        student_id,
        student_number,
        email,
        first_name,
        last_name,
        phone,
        is_active,
        is_admin,
        created_at,
        last_login,
        (SELECT COUNT(*) FROM items WHERE seller_id = students.student_id AND is_available = TRUE) as items_sold,
        (SELECT COUNT(*) FROM orders WHERE student_id = students.student_id) as total_orders
      FROM students
      ${whereClause}
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    if (!studentsResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch students'
      });
    }

    res.json({
      success: true,
      data: { students: studentsResult.data }
    });

  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Toggle student active status
router.put('/students/:id/toggle-status', authenticateAdmin, requireAdminRole(['super_admin', 'admin']), async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);

    if (isNaN(studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID'
      });
    }

    const result = await executeQuery(
      'UPDATE students SET is_active = NOT is_active WHERE student_id = ?',
      [studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update student status'
      });
    }

    if (result.data.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      message: 'Student status updated successfully'
    });

  } catch (error) {
    console.error('Toggle student status error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update student details
router.put('/students/:id', authenticateAdmin, requireAdminRole(['super_admin', 'admin']), async (req, res) => {
  try {
    const studentId = parseInt(req.params.id);
    const { isActive, isAdmin } = req.body;

    if (isNaN(studentId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid student ID'
      });
    }

    const updates = [];
    const params = [];

    if (typeof isActive === 'boolean') {
      updates.push('is_active = ?');
      params.push(isActive);
    }

    if (typeof isAdmin === 'boolean') {
      updates.push('is_admin = ?');
      params.push(isAdmin);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid fields to update'
      });
    }

    params.push(studentId);

    const result = await executeQuery(
      `UPDATE students SET ${updates.join(', ')} WHERE student_id = ?`,
      params
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update student'
      });
    }

    if (result.data.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      message: 'Student updated successfully'
    });

  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get all items for admin management
router.get('/items', authenticateAdmin, async (req, res) => {
  try {
    const { 
      search, 
      categoryId, 
      isAvailable, 
      sellerId, 
      limit = 20, 
      offset = 0 
    } = req.query;

    let whereConditions = [];
    let queryParams = [];

    if (search) {
      whereConditions.push('(i.name LIKE ? OR i.description LIKE ?)');
      const searchPattern = `%${search}%`;
      queryParams.push(searchPattern, searchPattern);
    }

    if (categoryId) {
      whereConditions.push('i.category_id = ?');
      queryParams.push(parseInt(categoryId));
    }

    if (isAvailable !== undefined) {
      whereConditions.push('i.is_available = ?');
      queryParams.push(isAvailable === 'true');
    }

    if (sellerId) {
      whereConditions.push('i.seller_id = ?');
      queryParams.push(parseInt(sellerId));
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const itemsResult = await executeQuery(
      `SELECT 
        i.item_id,
        i.name,
        i.description,
        i.price,
        i.condition_type,
        i.quantity_available,
        i.image_url,
        i.is_available,
        i.created_at,
        i.updated_at,
        c.name as category_name,
        CONCAT(s.first_name, ' ', s.last_name) as seller_name,
        s.student_number as seller_student_number
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      JOIN students s ON i.seller_id = s.student_id
      ${whereClause}
      ORDER BY i.created_at DESC
      LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    if (!itemsResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch items'
      });
    }

    res.json({
      success: true,
      data: { items: itemsResult.data }
    });

  } catch (error) {
    console.error('Admin get items error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Toggle item availability
router.put('/items/:id/toggle-availability', authenticateAdmin, async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    const result = await executeQuery(
      'UPDATE items SET is_available = NOT is_available, updated_at = NOW() WHERE item_id = ?',
      [itemId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update item availability'
      });
    }

    if (result.data.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    res.json({
      success: true,
      message: 'Item availability updated successfully'
    });

  } catch (error) {
    console.error('Toggle item availability error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create admin user (super admin only)
router.post('/users', authenticateAdmin, requireAdminRole(['super_admin']), validateAdminUser, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { username, email, password, firstName, lastName, role = 'admin' } = req.body;

    // Check if username or email already exists
    const existingUser = await executeQuery(
      'SELECT admin_id FROM admin_users WHERE username = ? OR email = ?',
      [username, email]
    );

    if (!existingUser.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (existingUser.data.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Username or email already exists'
      });
    }

    // Hash password
    const bcrypt = require('bcryptjs');
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    const result = await executeQuery(
      `INSERT INTO admin_users (username, email, password_hash, first_name, last_name, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [username, email, passwordHash, firstName, lastName, role]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create admin user'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Admin user created successfully',
      data: { adminId: result.data.insertId }
    });

  } catch (error) {
    console.error('Create admin user error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete item
router.delete('/items/:id', authenticateAdmin, async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    // First check if item exists
    const itemResult = await executeQuery(
      'SELECT item_id, name FROM items WHERE item_id = ?',
      [itemId]
    );

    if (!itemResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (itemResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Check if item has any orders (prevent deletion if it has orders)
    const orderCheck = await executeQuery(
      'SELECT COUNT(*) as order_count FROM order_items WHERE item_id = ?',
      [itemId]
    );

    if (!orderCheck.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (orderCheck.data[0].order_count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete item that has been ordered. You can mark it as unavailable instead.'
      });
    }

    // Delete cart items first (foreign key constraint)
    await executeQuery(
      'DELETE FROM cart_items WHERE item_id = ?',
      [itemId]
    );

    // Delete the item
    const deleteResult = await executeQuery(
      'DELETE FROM items WHERE item_id = ?',
      [itemId]
    );

    if (!deleteResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to delete item'
      });
    }

    res.json({
      success: true,
      message: 'Item deleted successfully'
    });

  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
