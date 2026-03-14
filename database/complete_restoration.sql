-- Add shipping addresses and complete item restoration
USE studentmarket;

-- Add shipping addresses for new users
INSERT INTO shipping_addresses (student_id, address_line1, city, state_province, postal_code, country, is_default) VALUES
(1, 'Dhanmondi 15, Dhaka', 'Dhaka', 'Dhaka', '1209', 'Bangladesh', TRUE),
(2, 'Gulshan 2, Dhaka', 'Dhaka', 'Dhaka', '1212', 'Bangladesh', TRUE),
(3, 'Banani, Dhaka', 'Dhaka', 'Dhaka', '1213', 'Bangladesh', TRUE);

-- Now add the order
INSERT INTO orders (student_id, shipping_address_id, total_amount, order_status, payment_status, order_date) VALUES
(1, 1, 2699.00, 'Delivered', 'Paid', DATE_SUB(NOW(), INTERVAL 5 DAY));

-- Add order items
INSERT INTO order_items (order_id, item_id, quantity, unit_price) VALUES
(1, 1, 1, 1199.00),    -- Algorithm Book
(1, 6, 1, 1500.00);    -- BRAC Hoodie

-- Update order with tracking
UPDATE orders SET 
    shipped_date = DATE_SUB(NOW(), INTERVAL 4 DAY),
    delivered_date = DATE_SUB(NOW(), INTERVAL 1 DAY),
    tracking_number = 'SM001234567'
WHERE order_id = 1;

-- Final summary
SELECT 'Complete Restoration Successful' as status;
SELECT COUNT(*) as total_items FROM items;
SELECT COUNT(*) as total_users FROM students;
SELECT COUNT(*) as total_addresses FROM shipping_addresses;
