const { body } = require('express-validator');

// Student registration validation
const validateStudentRegistration = [
  body('studentNumber')
    .isLength({ min: 3, max: 20 })
    .withMessage('Student number must be between 3 and 20 characters')
    .matches(/^[A-Za-z0-9]+$/)
    .withMessage('Student number can only contain letters and numbers'),
  
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 3 })
    .withMessage('Password must be at least 3 characters long'),
  
  body('firstName')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),
  
  body('lastName')
    .optional()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),
  
  body('phone')
    .optional()
    .matches(/^[\+]?[1-9][\d]{0,15}$/)
    .withMessage('Please provide a valid phone number')
];

// Login validation
const validateLogin = [
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// Item creation validation
const validateItem = [
  body('name')
    .isLength({ min: 3, max: 100 })
    .withMessage('Item name must be between 3 and 100 characters')
    .trim(),
  
  body('description')
    .optional()
    .isLength({ max: 1000 })
    .withMessage('Description must be less than 1000 characters')
    .trim(),
  
  body('price')
    .isFloat({ min: 0.01, max: 99999.99 })
    .withMessage('Price must be between $0.01 and $99,999.99'),
  
  body('categoryId')
    .isInt({ min: 1 })
    .withMessage('Valid category is required'),
  
  body('conditionType')
    .isIn(['New', 'Used', 'Like New'])
    .withMessage('Condition must be New, Used, or Like New'),
  
  body('quantityAvailable')
    .isInt({ min: 1, max: 999 })
    .withMessage('Quantity must be between 1 and 999'),
  
  body('imageUrl')
    .optional()
    .isURL()
    .withMessage('Image URL must be a valid URL')
];

// Cart item validation
const validateCartItem = [
  body('itemId')
    .isInt({ min: 1 })
    .withMessage('Valid item ID is required'),
  
  body('quantity')
    .isInt({ min: 1, max: 99 })
    .withMessage('Quantity must be between 1 and 99')
];

// Shipping address validation
const validateShippingAddress = [
  body('addressLine1')
    .isLength({ min: 5, max: 255 })
    .withMessage('Address line 1 must be between 5 and 255 characters')
    .trim(),
  
  body('addressLine2')
    .optional()
    .isLength({ max: 255 })
    .withMessage('Address line 2 must be less than 255 characters')
    .trim(),
  
  body('city')
    .isLength({ min: 2, max: 100 })
    .withMessage('City must be between 2 and 100 characters')
    .trim(),
  
  body('stateProvince')
    .isLength({ min: 2, max: 100 })
    .withMessage('State/Province must be between 2 and 100 characters')
    .trim(),
  
  body('postalCode')
    .isLength({ min: 3, max: 20 })
    .withMessage('Postal code must be between 3 and 20 characters')
    .trim(),
  
  body('country')
    .isLength({ min: 2, max: 100 })
    .withMessage('Country must be between 2 and 100 characters')
    .trim()
];

// Order validation
const validateOrder = [
  body('shippingAddressId')
    .isInt({ min: 1 })
    .withMessage('Valid shipping address is required'),
  
  body('notes')
    .optional()
    .isLength({ max: 500 })
    .withMessage('Notes must be less than 500 characters')
    .trim()
];

// Search validation
const validateSearch = [
  body('query')
    .optional()
    .isLength({ min: 1, max: 100 })
    .withMessage('Search query must be between 1 and 100 characters')
    .trim(),
  
  body('categoryId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Category ID must be a positive integer'),
  
  body('conditionType')
    .optional()
    .isIn(['New', 'Used', 'Like New'])
    .withMessage('Condition must be New, Used, or Like New'),
  
  body('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum price must be 0 or greater'),
  
  body('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum price must be 0 or greater'),
  
  body('sortBy')
    .optional()
    .isIn(['price_asc', 'price_desc', 'date_asc', 'date_desc', 'name_asc', 'name_desc'])
    .withMessage('Invalid sort option'),
  
  body('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  
  body('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Offset must be 0 or greater')
];

// Admin user validation
const validateAdminUser = [
  body('username')
    .isLength({ min: 3, max: 50 })
    .withMessage('Username must be between 3 and 50 characters')
    .matches(/^[A-Za-z0-9_]+$/)
    .withMessage('Username can only contain letters, numbers, and underscores'),
  
  body('email')
    .isEmail()
    .withMessage('Please provide a valid email address')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage('Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'),
  
  body('firstName')
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('First name can only contain letters and spaces'),
  
  body('lastName')
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[A-Za-z\s]+$/)
    .withMessage('Last name can only contain letters and spaces'),
  
  body('role')
    .optional()
    .isIn(['super_admin', 'admin', 'moderator'])
    .withMessage('Role must be super_admin, admin, or moderator')
];

module.exports = {
  validateStudentRegistration,
  validateLogin,
  validateItem,
  validateCartItem,
  validateShippingAddress,
  validateOrder,
  validateSearch,
  validateAdminUser
};
