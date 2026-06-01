-- PostgreSQL Seed Data for Inventory & Order Management System

-- Seed Products
INSERT INTO products (name, sku, price, stock_quantity) VALUES
('Quantum Laptop Pro', 'SKU-LAP-001', 1299.99, 15),
('AeroSound Wireless Headphones', 'SKU-HD-002', 199.99, 50),
('OptiMax 27-inch 4K Monitor', 'SKU-MON-003', 349.50, 8),
('Apex Mechanical Keyboard', 'SKU-KB-004', 129.00, 25),
('ErgoFlow Wireless Mouse', 'SKU-MS-005', 79.99, 40),
('Nova Charge 100W USB-C Charger', 'SKU-CH-006', 49.99, 100),
('Velox Portable SSD 1TB', 'SKU-SSD-007', 119.99, 30),
('Low Stock Smartphone Case', 'SKU-CASE-008', 19.99, 2); -- intentionally low stock

-- Seed Customers
INSERT INTO customers (name, email) VALUES
('Jane Doe', 'jane.doe@example.com'),
('John Smith', 'john.smith@example.com'),
('Alice Johnson', 'alice.johnson@example.com'),
('Bob Miller', 'bob.miller@example.com'),
('Charlie Brown', 'charlie.brown@example.com');

-- Seed Orders
INSERT INTO orders (customer_id, total_amount, created_at) VALUES
(1, 1499.98, NOW() - INTERVAL '2 days'),
(2, 208.99, NOW() - INTERVAL '1 days'),
(3, 119.99, NOW());

-- Seed Order Items
-- Order 1: Laptop (1) + Wireless Headphones (1) -> 1299.99 + 199.99 = 1499.98
INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
(1, 1, 1, 1299.99),
(1, 2, 1, 199.99);

-- Order 2: Mouse (1) + Charger (1) + SSD (1) -> 79.99 + 49.99 + 119.99 = 249.97 (Total adjusted to 208.99 as example discount or specific price)
-- Let's match the order totals exactly for mathematical consistency
-- Order 2 items: 1 Keyboard + 1 ErgoFlow Mouse -> 129.00 + 79.99 = 208.99
INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
(2, 4, 1, 129.00),
(2, 5, 1, 79.99);

-- Order 3: 1 SSD -> 119.99
INSERT INTO order_items (order_id, product_id, quantity, price) VALUES
(3, 7, 1, 119.99);

-- Update stock quantities to reflect the seeded orders
-- Order 1 reduced: Laptop stock from 15 -> 14, Headphones stock from 50 -> 49
UPDATE products SET stock_quantity = 14 WHERE id = 1;
UPDATE products SET stock_quantity = 49 WHERE id = 2;

-- Order 2 reduced: Keyboard stock from 25 -> 24, Mouse stock from 40 -> 39
UPDATE products SET stock_quantity = 24 WHERE id = 4;
UPDATE products SET stock_quantity = 39 WHERE id = 5;

-- Order 3 reduced: SSD stock from 30 -> 29
UPDATE products SET stock_quantity = 29 WHERE id = 7;
