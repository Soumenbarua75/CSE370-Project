-- Clean up database and keep only 3 categories: Electronics, Textbooks, Clothing
USE studentmarket;

-- Clear all existing data
DELETE FROM order_items;
DELETE FROM orders;
DELETE FROM shopping_cart;
DELETE FROM items;
DELETE FROM shipping_addresses;
DELETE FROM admin_users;
DELETE FROM students;
DELETE FROM categories;

-- Reset auto-increment counters
ALTER TABLE categories AUTO_INCREMENT = 1;
ALTER TABLE students AUTO_INCREMENT = 1;
ALTER TABLE admin_users AUTO_INCREMENT = 1;
ALTER TABLE items AUTO_INCREMENT = 1;
ALTER TABLE shipping_addresses AUTO_INCREMENT = 1;
ALTER TABLE orders AUTO_INCREMENT = 1;
ALTER TABLE order_items AUTO_INCREMENT = 1;
ALTER TABLE shopping_cart AUTO_INCREMENT = 1;

-- Insert only 3 categories
INSERT INTO categories (name, description) VALUES
('Electronics', 'iPads, drawing tablets, and electronic accessories'),
('Textbooks', 'Academic books and study materials'),
('Clothing', 'Hoodies, jackets, jeans, and fashion items');

-- Insert the 3 users you specified
INSERT INTO students (student_number, email, password_hash, first_name, last_name, phone) VALUES
('STU001', 'soumen.barua@university.edu', '$2b$10$rQZ8.fGjKwJ5Fl8EqC9K.OYsM8YwJLPLTl1qJFH6K2J1FPcJX8K0G', 'Soumen', 'Barua', '555-0101'),
('STU002', 'ibrahim@university.edu', '$2b$10$rQZ8.fGjKwJ5Fl8EqC9K.OYsM8YwJLPLTl1qJFH6K2J1FPcJX8K0G', 'Ibrahim', '', '555-0102'),
('STU003', 'sahran.hussnine@university.edu', '$2b$10$rQZ8.fGjKwJ5Fl8EqC9K.OYsM8YwJLPLTl1qJFH6K2J1FPcJX8K0G', 'Sahran', 'Hussnine', '555-0103');

-- Insert admin user
INSERT INTO admin_users (username, email, password_hash, first_name, last_name, role) VALUES
('elaat', 'elaat@studentmarket.com', '$2b$10$rQZ8.fGjKwJ5Fl8EqC9K.OYsM8YwJLPLTl1qJFH6K2J1FPcJX8K0G', 'Elaat', 'Admin', 'super_admin');

-- Insert items matching your uploaded images (only relevant categories)
INSERT INTO items (seller_id, category_id, name, description, price, condition_type, quantity_available, image_url) VALUES

-- Electronics (Category 1)
(1, 1, 'iPad - Latest Generation', 'Apple iPad with high-resolution display and Apple Pencil compatibility. Perfect for note-taking and digital art.', 73180, 'Like New', 1, '/images/ipad.png'),
(2, 1, 'Drawing Tablet - Professional', 'Professional drawing tablet with pressure-sensitive stylus. Ideal for digital art and graphic design work.', 24380, 'Like New', 1, '/images/drawing_tablet.jpg'),

-- Textbooks (Category 2)
(1, 2, 'Algorithm Book - Data Structures', 'Comprehensive algorithm textbook covering data structures, sorting algorithms, and programming concepts.', 1098, 'Used', 1, '/images/Algorithm_Book.jpg'),
(2, 2, 'Network Security Protocols', 'Advanced cybersecurity textbook focusing on network protocol attacks and defense strategies.', 1159, 'Like New', 1, '/images/attacking-network-protocols_Book.jpg'),
(3, 2, 'Chemistry Fundamentals', 'Complete organic chemistry textbook with detailed explanations and practice problems for CHEM courses.', 1098, 'Used', 1, '/images/chemistry book.jpeg'),

-- Clothing (Category 3)
(1, 3, 'BRAC University Hoodie', 'Official BRAC University hoodie in navy blue. Comfortable cotton blend with university logo.', 1500, 'Like New', 1, '/images/BracU_Hoodie.jpg'),
(2, 3, 'Winter Jacket - Insulated', 'Warm winter jacket with insulation and water-resistant exterior. Perfect for cold weather.', 1098, 'Used', 1, '/images/jacket.jpg'),
(3, 3, 'Denim Jeans - Classic', 'Classic blue denim jeans with comfortable fit. Durable construction for everyday wear.', 2000, 'Used', 1, '/images/jeans.jpg');

-- Add shipping addresses
INSERT INTO shipping_addresses (student_id, address_line1, city, state_province, postal_code, country, is_default) VALUES
(1, '123 University Ave, Dorm A Room 101', 'Dhaka', 'Dhaka Division', '1205', 'Bangladesh', TRUE),
(2, '456 Campus Dr, Apartment 2B', 'Dhaka', 'Dhaka Division', '1212', 'Bangladesh', TRUE),
(3, '789 Student Blvd, Suite 5', 'Dhaka', 'Dhaka Division', '1209', 'Bangladesh', TRUE);

-- Add some cart items for testing
INSERT INTO shopping_cart (student_id, item_id, quantity) VALUES
(1, 1, 1),  -- Soumen: iPad
(1, 6, 1),  -- Soumen: BRAC Hoodie
(2, 2, 1),  -- Ibrahim: Drawing Tablet
(2, 3, 1),  -- Ibrahim: Algorithm Book
(3, 4, 1),  -- Sahran: Network Security Book
(3, 8, 1);  -- Sahran: Denim Jeans

-- Add a sample order
INSERT INTO orders (student_id, shipping_address_id, total_amount, order_status, payment_status, order_date) VALUES
(1, 1, 2598, 'Delivered', 'Paid', DATE_SUB(NOW(), INTERVAL 5 DAY));

-- Add order items
INSERT INTO order_items (order_id, item_id, quantity, unit_price) VALUES
(1, 3, 1, 1098),  -- Algorithm Book
(1, 6, 1, 1500);  -- BRAC Hoodie

-- Update order with tracking
UPDATE orders SET 
    shipped_date = DATE_SUB(NOW(), INTERVAL 4 DAY),
    delivered_date = DATE_SUB(NOW(), INTERVAL 1 DAY),
    tracking_number = 'SM001234567'
WHERE order_id = 1;

-- Display final summary
SELECT 'Database Cleaned and Reorganized' as status;
SELECT COUNT(*) as total_categories FROM categories;
SELECT COUNT(*) as total_students FROM students;
SELECT COUNT(*) as total_items FROM items;
SELECT c.name as category, COUNT(i.item_id) as item_count 
FROM categories c 
LEFT JOIN items i ON c.category_id = i.category_id 
GROUP BY c.category_id, c.name 
ORDER BY c.category_id;
