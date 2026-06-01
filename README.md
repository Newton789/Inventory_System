# StockSync: Inventory & Order Management System

StockSync is a production-ready, full-stack Inventory & Order Management System built with **FastAPI**, **React.js (Vite)**, and **PostgreSQL**. The application is containerized using **Docker** and **Docker Compose** for easy, reproducible deployments.

## 🌟 Key Features

*   **Real-Time Dashboard**: Interactive visual KPIs detailing total revenue, product count, total orders, and critical stock alerts.
*   **Product Management**: CRUD actions for products with unique SKU validations.
*   **Customer Directory**: Manage customer database with unique email check constraints.
*   **Atomic Order Processing**: Order placement with live pricing calculations and real-time inventory checks.
*   **Inventory Tracking & Restocking**: Visual stock health meters with low-stock alerts (stock &le; 5) and one-click restocking inputs.
*   **Multi-Item Transactions**: Place single orders with multiple items under a strict PostgreSQL transaction.
*   **Full Containerization**: Out-of-the-box support for Postgres, API server, and Nginx.

---

## 🛠️ Tech Stack

*   **Backend**: FastAPI (Python 3.11), SQLAlchemy ORM, Pydantic v2 (Validation), Uvicorn.
*   **Frontend**: React (Vite, SPA Tab Router), Axios, Lucide Icons, Custom CSS (Dark Theme, Premium glassmorphism).
*   **Database**: PostgreSQL 15, SQL Seed scripts.
*   **Containerization**: Docker, Docker Compose (Nginx reverse proxy for React assets).

---

## 📐 Architecture & Database Schema

```mermaid
erDiagram
    CUSTOMERS ||--o{ ORDERS : "places"
    ORDERS ||--|{ ORDER_ITEMS : "contains"
    PRODUCTS ||--o{ ORDER_ITEMS : "referenced_by"

    CUSTOMERS {
        int id PK
        string name
        string email UK "Unique constraint"
    }

    PRODUCTS {
        int id PK
        string name
        string sku UK "Unique constraint"
        numeric price
        int stock_quantity
    }

    ORDERS {
        int id PK
        int customer_id FK
        numeric total_amount
        timestamp created_at
    }

    ORDER_ITEMS {
        int id PK
        int order_id FK "ON DELETE CASCADE"
        int product_id FK "ON DELETE RESTRICT"
        int quantity
        numeric price
    }
```

### Business Rules (Enforced at Transaction Level)
1.  **Unique SKU Constraint**: Attempts to create/edit products with duplicate SKUs reject with HTTP 400.
2.  **Unique Email Constraint**: Attempts to create/edit customers with duplicate emails reject with HTTP 400.
3.  **Strict Inventory Guard**: During order placement, product rows are locked (`SELECT FOR UPDATE`). If requested quantity > available stock, transaction is rolled back and returns HTTP 400.
4.  **Automatic Stock Reduction**: When an order succeeds, stock level is decremented (`stock_quantity = stock_quantity - ordered_quantity`) atomically.

---

## 🚀 Setup & Execution

### Option A: Run via Docker Compose (Recommended)
This runs the full stack (Nginx frontend, FastAPI, Postgres) out-of-the-box with seed data automatically loaded.

1. Ensure Docker Desktop is installed and running.
2. Navigate to the root directory `inventory_system` and execute:
   ```bash
   docker-compose up --build
   ```
3. Open your browser:
   *   **React Frontend Dashboard**: [http://localhost:3000](http://localhost:3000)
   *   **FastAPI REST Documentation**: [http://localhost:8000/docs](http://localhost:8000/docs)
   *   **PostgreSQL Server**: Running on `localhost:5432` (Username: `postgres`, Password: `postgres`, DB: `inventory_db`)

### Option B: Run Locally (Development mode)

#### 1. Database Setup
Ensure PostgreSQL is running locally. Execute [schema.sql](db/schema.sql) and [seed.sql](db/seed.sql) to create tables and load sample data.

#### 2. Backend Setup
1. Navigate to `backend/`
2. Create virtual environment and install packages:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Create `.env` file from `.env.example` and set your `DATABASE_URL`.
4. Run server:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```

#### 3. Frontend Setup
1. Navigate to `frontend/`
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start development server:
   ```bash
   npm run dev
   ```
4. Access app at [http://localhost:5173](http://localhost:5173).

---

## 🔌 API Endpoints

### Products
*   `GET /api/products` - List all products
*   `GET /api/products/{id}` - Fetch single product details
*   `POST /api/products` - Register a product (Unique SKU enforced)
*   `PUT /api/products/{id}` - Modify product properties
*   `DELETE /api/products/{id}` - Remove product (Blocked if order history exists)

### Customers
*   `GET /api/customers` - List all registered customers
*   `GET /api/customers/{id}` - Fetch single customer details
*   `POST /api/customers` - Register a customer (Unique email enforced)
*   `PUT /api/customers/{id}` - Modify customer information
*   `DELETE /api/customers/{id}` - Delete customer

### Orders
*   `GET /api/orders` - Fetch complete order transaction logs
*   `POST /api/orders` - Process new order (Atomic inventory validations and reductions)

### Dashboard Metrics
*   `GET /api/dashboard/metrics` - Fetch real-time analytical figures and stock warnings.

---

## 🌐 Production Deployment Guide

*   **Backend (FastAPI)**: Hosted on **Render** (linked to GitHub repo, configured environment variable `DATABASE_URL`).
*   **Frontend (React)**: Hosted on **Vercel** (Vite build settings, environment variable `VITE_API_URL` pointed to Render API).
*   **Database (PostgreSQL)**: Provisioned on **Neon PostgreSQL** serverless instance.
