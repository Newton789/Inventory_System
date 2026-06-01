# Testing Checklist - StockSync System

Use this checklist to perform complete manual or automated testing to verify the functional requirements and business invariants of the Inventory & Order Management System.

---

## 📦 1. Product Catalog Testing

- [ ] **Create New Product (Valid)**
  - *Action*: Click 'Add Product'. Enter Name: "Quantum Keyboard", SKU: "SKU-KB-999", Price: 89.99, Stock: 15. Click Create.
  - *Verification*: Product appears in catalog table, ID is assigned, and status badge shows 'In Stock'.
- [ ] **Negative / Invalid Pricing**
  - *Action*: Enter Price: -5.00 or Stock: -2. Click Save.
  - *Verification*: Form displays input validation error immediately: "Price must be a positive number".
- [ ] **Duplicate SKU Rejection**
  - *Action*: Attempt to register a product with SKU "SKU-LAP-001" (which already exists from seed).
  - *Verification*: Form displays API error message: "Product with SKU 'SKU-LAP-001' already exists."

---

## 👥 2. Customer Directory Testing

- [ ] **Register New Customer (Valid)**
  - *Action*: Click 'Add Customer'. Enter Name: "David Miller", Email: "david.miller@example.com".
  - *Verification*: Customer appears in registry, ID is assigned.
- [ ] **Invalid Email Syntax**
  - *Action*: Enter email "david.miller" or "david@example".
  - *Verification*: Browser form displays validation warning: "Please provide a valid email address".
- [ ] **Duplicate Email Rejection**
  - *Action*: Attempt to register customer with email "jane.doe@example.com".
  - *Verification*: Form displays backend validation error: "Customer with email 'jane.doe@example.com' already exists."

---

## 🛒 3. Order Processing & Inventory Validation Testing

- [ ] **Place Order (Valid / In Stock)**
  - *Action*: Select Customer: "Jane Doe". Select Product: "OptiMax 27-inch 4K Monitor" (Stock: 8). Set Quantity: 2. Click Place Order.
  - *Verification*: 
    - Success banner displays "Order placed successfully".
    - Order is appended to the Order History log.
    - Check *Dashboard* or *Inventory Status*: Monitor stock quantity has been reduced from 8 to 6.
- [ ] **Insufficient Stock Rejection**
  - *Action*: Select Customer: "Jane Doe". Select Product: "Low Stock Smartphone Case" (Stock: 2). Set Quantity: 3. Click Place Order.
  - *Verification*:
    - Pre-flight client validation displays warning or backend API rejects transaction.
    - Error message displays: "Insufficient stock for product 'Low Stock Smartphone Case'".
    - Verify stock is *not* decremented and remains at 2.
    - Verify order is *not* created in the history log.
- [ ] **Multi-Product Transactions**
  - *Action*: Create an order containing:
    - 1x "Apex Mechanical Keyboard"
    - 2x "Velox Portable SSD 1TB"
  - *Verification*: Live total calculation is correct, order registers, and stock for both items is reduced.

---

## 🐳 4. Deployment & Infrastructure Testing

- [ ] **Docker Compose Startup**
  - *Action*: Run `docker-compose up --build`.
  - *Verification*:
    - Postgres container boots first.
    - Seeding messages log in postgres outputs.
    - Backend starts after postgres health check resolves to `healthy`.
    - Nginx starts serving React assets.
- [ ] **Responsive CSS Grid Layout**
  - *Action*: Resize browser or simulate mobile device in Developer Tools.
  - *Verification*:
    - Under 768px, sidebar collapses to narrow icon bar.
    - Split screens (Order Creator / History) collapse to single stacked column.
    - Tables are scrollable horizontally to prevent breaking page structures.
