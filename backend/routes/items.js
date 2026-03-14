const express = require('express');
const { validationResult } = require('express-validator');
const { executeQuery } = require('../config/database');
const { authenticateToken, authenticateAdmin, optionalAuth } = require('../middleware/auth');
const { validateItem, validateSearch } = require('../middleware/validation');

const router = express.Router();

// Get all items with optional filtering and searching
router.get('/', optionalAuth, async (req, res) => {
  try {
    const {
      query = '',
      categoryId,
      conditionType,
      minPrice,
      maxPrice,
      sortBy = 'date_desc',
      limit = 20,
      offset = 0,
      sellerId
    } = req.query;

    let whereConditions = ['i.is_available = TRUE'];
    let queryParams = [];

    // Search query
    if (query.trim()) {
      whereConditions.push('(i.name LIKE ? OR i.description LIKE ?)');
      const searchPattern = `%${query.trim()}%`;
      queryParams.push(searchPattern, searchPattern);
    }

    // Category filter
    if (categoryId) {
      whereConditions.push('i.category_id = ?');
      queryParams.push(parseInt(categoryId));
    }

    // Condition filter
    if (conditionType && ['New', 'Used', 'Like New'].includes(conditionType)) {
      whereConditions.push('i.condition_type = ?');
      queryParams.push(conditionType);
    }

    // Price range filter
    if (minPrice !== undefined && !isNaN(minPrice)) {
      whereConditions.push('i.price >= ?');
      queryParams.push(parseFloat(minPrice));
    }

    if (maxPrice !== undefined && !isNaN(maxPrice)) {
      whereConditions.push('i.price <= ?');
      queryParams.push(parseFloat(maxPrice));
    }

    // Seller filter (exclude current user's items if authenticated)
    if (req.user && !sellerId) {
      whereConditions.push('i.seller_id != ?');
      queryParams.push(req.user.studentId);
    } else if (sellerId) {
      whereConditions.push('i.seller_id = ?');
      queryParams.push(parseInt(sellerId));
    }

    // Build ORDER BY clause
    let orderBy = 'i.created_at DESC';
    switch (sortBy) {
      case 'price_asc':
        orderBy = 'i.price ASC';
        break;
      case 'price_desc':
        orderBy = 'i.price DESC';
        break;
      case 'date_asc':
        orderBy = 'i.created_at ASC';
        break;
      case 'date_desc':
        orderBy = 'i.created_at DESC';
        break;
      case 'name_asc':
        orderBy = 'i.name ASC';
        break;
      case 'name_desc':
        orderBy = 'i.name DESC';
        break;
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count for pagination
    const countQuery = `
      SELECT COUNT(*) as total
      FROM items i
      ${whereClause}
    `;

    const countResult = await executeQuery(countQuery, queryParams);
    if (!countResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to get items count'
      });
    }

    const totalItems = countResult.data[0].total;

    // Get items with pagination
    const itemsQuery = `
      SELECT 
        i.item_id,
        i.name,
        i.description,
        i.price,
        i.condition_type,
        i.quantity_available,
        i.image_url,
        i.seller_id,
        i.created_at,
        i.updated_at,
        c.name as category_name,
        CONCAT(s.first_name, ' ', s.last_name) as seller_name,
        s.student_number as seller_student_number
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      JOIN students s ON i.seller_id = s.student_id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    queryParams.push(parseInt(limit), parseInt(offset));

    const result = await executeQuery(itemsQuery, queryParams);
    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch items'
      });
    }

    res.json({
      success: true,
      data: {
        items: result.data,
        pagination: {
          total: totalItems,
          limit: parseInt(limit),
          offset: parseInt(offset),
          pages: Math.ceil(totalItems / parseInt(limit))
        }
      }
    });

  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get item by ID
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    const result = await executeQuery(
      `SELECT 
        i.item_id,
        i.seller_id,
        i.name,
        i.description,
        i.price,
        i.condition_type,
        i.quantity_available,
        i.image_url,
        i.is_available,
        i.created_at,
        i.updated_at,
        c.category_id,
        c.name as category_name,
        CONCAT(s.first_name, ' ', s.last_name) as seller_name,
        s.student_number as seller_student_number,
        s.email as seller_email
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      JOIN students s ON i.seller_id = s.student_id
      WHERE i.item_id = ? AND i.is_available = TRUE`,
      [itemId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Database error'
      });
    }

    if (result.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    const item = result.data[0];

    // Don't show seller email to non-authenticated users or non-owners
    if (!req.user || req.user.studentId !== item.seller_id) {
      delete item.seller_email;
    }

    res.json({
      success: true,
      data: { item }
    });

  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Create new item (authenticated users only)
router.post('/', authenticateToken, validateItem, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const { name, description, price, categoryId, conditionType, quantityAvailable, imageUrl } = req.body;

    // Verify category exists
    const categoryResult = await executeQuery(
      'SELECT category_id FROM categories WHERE category_id = ?',
      [categoryId]
    );

    if (!categoryResult.success || categoryResult.data.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }

    const result = await executeQuery(
      `INSERT INTO items (seller_id, category_id, name, description, price, condition_type, quantity_available, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [req.user.studentId, categoryId, name, description || null, price, conditionType, quantityAvailable, imageUrl || null]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create item'
      });
    }

    const itemId = result.data.insertId;

    // Get the created item with full details
    const itemResult = await executeQuery(
      `SELECT 
        i.item_id,
        i.name,
        i.description,
        i.price,
        i.condition_type,
        i.quantity_available,
        i.image_url,
        i.created_at,
        c.name as category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      WHERE i.item_id = ?`,
      [itemId]
    );

    res.status(201).json({
      success: true,
      message: 'Item created successfully',
      data: { item: itemResult.data[0] }
    });

  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Update item (owner only)
router.put('/:id', authenticateToken, validateItem, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const itemId = parseInt(req.params.id);
    const { name, description, price, categoryId, conditionType, quantityAvailable, imageUrl } = req.body;

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    // Check if item exists and user is the owner
    const itemResult = await executeQuery(
      'SELECT seller_id FROM items WHERE item_id = ? AND is_available = TRUE',
      [itemId]
    );

    if (!itemResult.success || itemResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (itemResult.data[0].seller_id !== req.user.studentId) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own items'
      });
    }

    // Verify category exists
    const categoryResult = await executeQuery(
      'SELECT category_id FROM categories WHERE category_id = ?',
      [categoryId]
    );

    if (!categoryResult.success || categoryResult.data.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid category'
      });
    }

    const result = await executeQuery(
      `UPDATE items 
       SET name = ?, description = ?, price = ?, category_id = ?, condition_type = ?, 
           quantity_available = ?, image_url = ?, updated_at = NOW()
       WHERE item_id = ?`,
      [name, description || null, price, categoryId, conditionType, quantityAvailable, imageUrl || null, itemId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to update item'
      });
    }

    res.json({
      success: true,
      message: 'Item updated successfully'
    });

  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Delete item (owner only)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);

    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }

    // Check if item exists and user is the owner
    const itemResult = await executeQuery(
      'SELECT seller_id FROM items WHERE item_id = ? AND is_available = TRUE',
      [itemId]
    );

    if (!itemResult.success || itemResult.data.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    if (itemResult.data[0].seller_id !== req.user.studentId) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own items'
      });
    }

    // Soft delete by setting is_available to false
    const result = await executeQuery(
      'UPDATE items SET is_available = FALSE, updated_at = NOW() WHERE item_id = ?',
      [itemId]
    );

    if (!result.success) {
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

// Get categories
router.get('/categories/list', async (req, res) => {
  try {
    const result = await executeQuery(
      'SELECT category_id, name, description FROM categories ORDER BY name'
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch categories'
      });
    }

    res.json({
      success: true,
      data: { categories: result.data }
    });

  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// Get user's items
router.get('/my-items/list', authenticateToken, async (req, res) => {
  try {
    const { includeUnavailable = false } = req.query;
    
    let whereClause = 'WHERE i.seller_id = ?';
    if (!includeUnavailable) {
      whereClause += ' AND i.is_available = TRUE';
    }

    const result = await executeQuery(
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
        c.name as category_name
      FROM items i
      JOIN categories c ON i.category_id = c.category_id
      ${whereClause}
      ORDER BY i.created_at DESC`,
      [req.user.studentId]
    );

    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to fetch your items'
      });
    }

    res.json({
      success: true,
      data: { items: result.data }
    });

  } catch (error) {
    console.error('Get user items error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

module.exports = router;
