const express = require('express');
const { validationResult } = require('express-validator');
const { executeQuery, executeTransaction } = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const { validateCartItem } = require('../middleware/validation');

const router = express.Router();

// Get user's cart
router.get('/', authenticateToken, async (req, res) => {
  try {
    const result = await executeQuery(
      `SELECT 
        sc.cart_id,
        sc.item_id,
        sc.quantity,
        sc.added_at,
        i.name as item_name,
        i.description,
        i.price,
        i.condition_type,
        i.quantity_available,
        i.image_url,
        i.is_available,
        c.name as category_name,
        CONCAT(s.first_name, ' ', s.last_name) as seller_name,
        (sc.quantity * i.price) as subtotal
      FROM shopping_cart sc
      JOIN items i ON sc.item_id = i.item_id
      JOIN categories c ON i.category_id = c.category_id
      JOIN students s ON i.seller_id = s.student_id
      WHERE sc.student_id = ?
      ORDER BY sc.added_at DESC`,
      [req.user.studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch cart'
      });
    }

    // Calculate total
    const cartItems = result.data;
    const total = cartItems
      .filter(item => item.is_available)
      .reduce((sum, item) => sum + parseFloat(item.subtotal), 0);

    res.json({
      success: true,
      data: {
        items: cartItems,
        summary: {
          itemCount: cartItems.length,
          availableItemCount: cartItems.filter(item => item.is_available).length,
          total: parseFloat(total.toFixed(2))
        }
      }
    });

  } catch (error) {
    console.error('Get cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Add item to cart
router.post('/add', authenticateToken, validateCartItem, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { itemId, quantity } = req.body;

    // Check if item exists and is available
    const itemResult = await executeQuery(
      'SELECT seller_id, quantity_available, is_available, name FROM items WHERE item_id = ?',
      [itemId]
    );

    if (!itemResult.success || itemResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const item = itemResult.data[0];

    if (!item.is_available) {
      return res.status(400).json({
        success: false,
        message: 'Item is no longer available'
      });
    }

    // Check if user is trying to add their own item
    if (item.seller_id === req.user.studentId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot add your own items to cart'
      });
    }

    // Check if enough quantity is available
    if (quantity > item.quantity_available) {
      return res.status(400).json({
        success: false,
        message: `Only ${item.quantity_available} items available`
      });
    }

    // Check if item is already in cart
    const existingCartItem = await executeQuery(
      'SELECT cart_id, quantity FROM shopping_cart WHERE student_id = ? AND item_id = ?',
      [req.user.studentId, itemId]
    );

    if (!existingCartItem.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (existingCartItem.data.length > 0) {
      // Update existing cart item
      const currentQuantity = existingCartItem.data[0].quantity;
      const newQuantity = currentQuantity + quantity;

      if (newQuantity > item.quantity_available) {
        return res.status(400).json({
          success: false,
          message: `Cannot add ${quantity} more. Only ${item.quantity_available - currentQuantity} items can be added.`
        });
      }

      const updateResult = await executeQuery(
        'UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?',
        [newQuantity, existingCartItem.data[0].cart_id]
      );

      if (!updateResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to update cart'
        });
      }

      return res.json({
        success: true,
        message: `Updated ${item.name} quantity in cart`
      });
    } else {
      // Add new item to cart
      const insertResult = await executeQuery(
        'INSERT INTO shopping_cart (student_id, item_id, quantity) VALUES (?, ?, ?)',
        [req.user.studentId, itemId, quantity]
      );

      if (!insertResult.success) {
        return res.status(500).json({
          success: false,
          message: 'Failed to add item to cart'
        });
      }

      return res.status(201).json({
        success: true,
        message: `Added ${item.name} to cart`
      });
    }

  } catch (error) {
    console.error('Add to cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update cart item quantity
router.put('/update', authenticateToken, validateCartItem, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { itemId, quantity } = req.body;

    // Check if cart item exists
    const cartResult = await executeQuery(
      `SELECT sc.cart_id, i.quantity_available, i.is_available, i.name
       FROM shopping_cart sc
       JOIN items i ON sc.item_id = i.item_id
       WHERE sc.student_id = ? AND sc.item_id = ?`,
      [req.user.studentId, itemId]
    );

    if (!cartResult.success || cartResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    const cartItem = cartResult.data[0];

    if (!cartItem.is_available) {
      return res.status(400).json({
        success: false,
        message: 'Item is no longer available'
      });
    }

    if (quantity > cartItem.quantity_available) {
      return res.status(400).json({
        success: false,
        message: `Only ${cartItem.quantity_available} items available`
      });
    }

    const result = await executeQuery(
      'UPDATE shopping_cart SET quantity = ? WHERE cart_id = ?',
      [quantity, cartItem.cart_id]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update cart item'
      });
    }

    res.json({
      success: true,
      message: `Updated ${cartItem.name} quantity`
    });

  } catch (error) {
    console.error('Update cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Remove item from cart
router.delete('/remove/:itemId', authenticateToken, async (req, res) => {
  try {
    const itemId = parseInt(req.params.itemId);

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    // Check if cart item exists
    const cartResult = await executeQuery(
      `SELECT sc.cart_id, i.name
       FROM shopping_cart sc
       JOIN items i ON sc.item_id = i.item_id
       WHERE sc.student_id = ? AND sc.item_id = ?`,
      [req.user.studentId, itemId]
    );

    if (!cartResult.success || cartResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found in cart'
      });
    }

    const cartItem = cartResult.data[0];

    const result = await executeQuery(
      'DELETE FROM shopping_cart WHERE cart_id = ?',
      [cartItem.cart_id]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to remove item from cart'
      });
    }

    res.json({
      success: true,
      message: `Removed ${cartItem.name} from cart`
    });

  } catch (error) {
    console.error('Remove from cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Clear entire cart
router.delete('/clear', authenticateToken, async (req, res) => {
  try {
    const result = await executeQuery(
      'DELETE FROM shopping_cart WHERE student_id = ?',
      [req.user.studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to clear cart'
      });
    }

    res.json({
      success: true,
      message: 'Cart cleared successfully'
    });

  } catch (error) {
    console.error('Clear cart error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get cart count (for header badge)
router.get('/count', authenticateToken, async (req, res) => {
  try {
    const result = await executeQuery(
      `SELECT COUNT(*) as count, COALESCE(SUM(sc.quantity), 0) as totalItems
       FROM shopping_cart sc
       JOIN items i ON sc.item_id = i.item_id
       WHERE sc.student_id = ? AND i.is_available = TRUE`,
      [req.user.studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to get cart count'
      });
    }

    const { count, totalItems } = result.data[0];

    res.json({
      success: true,
      data: {
        uniqueItems: parseInt(count),
        totalItems: parseInt(totalItems)
      }
    });

  } catch (error) {
    console.error('Get cart count error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
