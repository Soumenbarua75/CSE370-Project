const express = require('express');
const { validationResult } = require('express-validator');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateOrder, validateShippingAddress } = require('../middleware/validation');

const router = express.Router();

// Get user's orders
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    let whereClause = 'WHERE o.student_id = ?';
    const queryParams = [req.user.studentId];

    if (status && ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
      whereClause += ' AND o.order_status = ?';
      queryParams.push(status);
    }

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
        o.notes,
        sa.address_line1,
        sa.address_line2,
        sa.city,
        sa.state_province,
        sa.postal_code,
        sa.country,
        COUNT(oi.order_item_id) as item_count
      FROM orders o
      JOIN shipping_addresses sa ON o.shipping_address_id = sa.address_id
      LEFT JOIN order_items oi ON o.order_id = oi.order_id
      ${whereClause}
      GROUP BY o.order_id
      ORDER BY o.order_date DESC
      LIMIT ? OFFSET ?`,
      [...queryParams, parseInt(limit), parseInt(offset)]
    );

    if (!ordersResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch orders'
      });
    }

    res.json({
      success: true,
      data: { orders: ordersResult.data }
    });

  } catch (error) {
    console.error('Get orders error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get order details by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const orderId = parseInt(req.params.id);

    if (isNaN(orderId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    // Get order details
    const orderResult = await executeQuery(
      `SELECT 
        o.order_id,
        o.total_amount,
        o.order_status,
        o.payment_status,
        o.order_date,
        o.shipped_date,
        o.delivered_date,
        o.tracking_number,
        o.notes,
        sa.address_line1,
        sa.address_line2,
        sa.city,
        sa.state_province,
        sa.postal_code,
        sa.country
      FROM orders o
      JOIN shipping_addresses sa ON o.shipping_address_id = sa.address_id
      WHERE o.order_id = ? AND o.student_id = ?`,
      [orderId, req.user.studentId]
    );

    if (!orderResult.success || orderResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    // Get order items
    const itemsResult = await executeQuery(
      `SELECT 
        oi.order_item_id,
        oi.quantity,
        oi.unit_price,
        oi.total_price,
        i.item_id,
        i.name as item_name,
        i.description,
        i.image_url,
        c.name as category_name,
        CONCAT(s.first_name, ' ', s.last_name) as seller_name
      FROM order_items oi
      JOIN items i ON oi.item_id = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      JOIN students s ON i.seller_id = s.student_id
      WHERE oi.order_id = ?`,
      [orderId]
    );

    if (!itemsResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch order items'
      });
    }

    const order = orderResult.data[0];
    order.items = itemsResult.data;

    res.json({
      success: true,
      data: { order }
    });

  } catch (error) {
    console.error('Get order details error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new order from cart
router.post('/', authenticateToken, validateOrder, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { shippingAddressId, notes } = req.body;

    // Verify shipping address belongs to user
    const addressResult = await executeQuery(
      'SELECT address_id FROM shipping_addresses WHERE address_id = ? AND student_id = ?',
      [shippingAddressId, req.user.studentId]
    );

    if (!addressResult.success || addressResult.data.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid shipping address'
      });
    }

    // Get cart items with availability check
    const cartResult = await executeQuery(
      `SELECT 
        sc.item_id,
        sc.quantity,
        i.price,
        i.quantity_available,
        i.is_available,
        i.name,
        (sc.quantity * i.price) as subtotal
      FROM shopping_cart sc
      JOIN items i ON sc.item_id = i.item_id
      WHERE sc.student_id = ? AND i.is_available = TRUE`,
      [req.user.studentId]
    );

    if (!cartResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch cart items'
      });
    }

    if (cartResult.data.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty or no items are available'
      });
    }

    const cartItems = cartResult.data;

    // Check if all items have sufficient quantity
    const unavailableItems = cartItems.filter(item => item.quantity > item.quantity_available);
    if (unavailableItems.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Some items have insufficient quantity',
        unavailableItems: unavailableItems.map(item => ({
          name: item.name,
          requested: item.quantity,
          available: item.quantity_available
        }))
      });
    }

    // Calculate total
    const totalAmount = cartItems.reduce((sum, item) => sum + parseFloat(item.subtotal), 0);

    // Create order and order items in a transaction
    const transactionQueries = [
      // Create order
      {
        query: `INSERT INTO orders (student_id, shipping_address_id, total_amount, notes) 
                VALUES (?, ?, ?, ?)`,
        params: [req.user.studentId, shippingAddressId, totalAmount, notes || null]
      }
    ];

    // We'll need to get the order ID first, then create order items
    const orderResult = await executeQuery(
      `INSERT INTO orders (student_id, shipping_address_id, total_amount, notes) 
       VALUES (?, ?, ?, ?)`,
      [req.user.studentId, shippingAddressId, totalAmount, notes || null]
    );

    if (!orderResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create order'
      });
    }

    const orderId = orderResult.data.insertId;

    // Create order items queries
    const orderItemQueries = cartItems.map(item => ({
      query: `INSERT INTO order_items (order_id, item_id, quantity, unit_price) 
              VALUES (?, ?, ?, ?)`,
      params: [orderId, item.item_id, item.quantity, item.price]
    }));

    // Update item quantities
    const updateQuantityQueries = cartItems.map(item => ({
      query: `UPDATE items SET quantity_available = quantity_available - ? 
              WHERE item_id = ?`,
      params: [item.quantity, item.item_id]
    }));

    // Clear cart
    const clearCartQuery = {
      query: 'DELETE FROM shopping_cart WHERE student_id = ?',
      params: [req.user.studentId]
    };

    // Execute all queries in transaction
    const allQueries = [...orderItemQueries, ...updateQuantityQueries, clearCartQuery];
    const transactionResult = await executeTransaction(allQueries);

    if (!transactionResult.success) {
      console.error('Transaction failed:', transactionResult.error);
      console.error('Cart items:', cartItems);
      console.error('Order ID:', orderId);
      console.error('All queries:', allQueries);
      
      // Try to rollback order creation if transaction failed
      await executeQuery('DELETE FROM orders WHERE order_id = ?', [orderId]);
      return res.status(500).json({
        success: false,
        message: 'Failed to complete order',
        error: transactionResult.error
      });
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: {
        orderId,
        totalAmount: parseFloat(totalAmount.toFixed(2))
      }
    });

  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user's shipping addresses
router.get('/addresses/list', authenticateToken, async (req, res) => {
  try {
    const result = await executeQuery(
      `SELECT 
        address_id,
        address_line1,
        address_line2,
        city,
        state_province,
        postal_code,
        country,
        is_default,
        created_at
      FROM shipping_addresses
      WHERE student_id = ?
      ORDER BY is_default DESC, created_at DESC`,
      [req.user.studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch shipping addresses'
      });
    }

    res.json({
      success: true,
      data: { addresses: result.data }
    });

  } catch (error) {
    console.error('Get shipping addresses error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add shipping address
router.post('/addresses', authenticateToken, validateShippingAddress, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { addressLine1, addressLine2, city, stateProvince, postalCode, country, isDefault } = req.body;

    // If this is set as default, remove default from other addresses
    if (isDefault) {
      await executeQuery(
        'UPDATE shipping_addresses SET is_default = FALSE WHERE student_id = ?',
        [req.user.studentId]
      );
    }

    const result = await executeQuery(
      `INSERT INTO shipping_addresses 
       (student_id, address_line1, address_line2, city, state_province, postal_code, country, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.studentId, addressLine1, addressLine2 || null, city, stateProvince, postalCode, country, isDefault || false]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to add shipping address'
      });
    }

    res.status(201).json({
      success: true,
      message: 'Shipping address added successfully',
      data: { addressId: result.data.insertId }
    });

  } catch (error) {
    console.error('Add shipping address error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update shipping address
router.put('/addresses/:id', authenticateToken, validateShippingAddress, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const addressId = parseInt(req.params.id);
    const { addressLine1, addressLine2, city, stateProvince, postalCode, country, isDefault } = req.body;

    if (isNaN(addressId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid address ID'
      });
    }

    // Check if address belongs to user
    const addressResult = await executeQuery(
      'SELECT address_id FROM shipping_addresses WHERE address_id = ? AND student_id = ?',
      [addressId, req.user.studentId]
    );

    if (!addressResult.success || addressResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    // If this is set as default, remove default from other addresses
    if (isDefault) {
      await executeQuery(
        'UPDATE shipping_addresses SET is_default = FALSE WHERE student_id = ? AND address_id != ?',
        [req.user.studentId, addressId]
      );
    }

    const result = await executeQuery(
      `UPDATE shipping_addresses 
       SET address_line1 = ?, address_line2 = ?, city = ?, state_province = ?, 
           postal_code = ?, country = ?, is_default = ?
       WHERE address_id = ?`,
      [addressLine1, addressLine2 || null, city, stateProvince, postalCode, country, isDefault || false, addressId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update shipping address'
      });
    }

    res.json({
      success: true,
      message: 'Shipping address updated successfully'
    });

  } catch (error) {
    console.error('Update shipping address error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete shipping address
router.delete('/addresses/:id', authenticateToken, async (req, res) => {
  try {
    const addressId = parseInt(req.params.id);

    if (isNaN(addressId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid address ID'
      });
    }

    // Check if address belongs to user and is not used in any orders
    const addressResult = await executeQuery(
      `SELECT sa.address_id, COUNT(o.order_id) as order_count
       FROM shipping_addresses sa
       LEFT JOIN orders o ON sa.address_id = o.shipping_address_id
       WHERE sa.address_id = ? AND sa.student_id = ?
       GROUP BY sa.address_id`,
      [addressId, req.user.studentId]
    );

    if (!addressResult.success || addressResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Address not found'
      });
    }

    if (addressResult.data[0].order_count > 0) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete address that has been used in orders'
      });
    }

    const result = await executeQuery(
      'DELETE FROM shipping_addresses WHERE address_id = ?',
      [addressId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to delete shipping address'
      });
    }

    res.json({
      success: true,
      message: 'Shipping address deleted successfully'
    });

  } catch (error) {
    console.error('Delete shipping address error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
