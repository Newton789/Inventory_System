import sys
import os
import unittest
from decimal import Decimal
from fastapi import HTTPException

# Adjust sys.path to resolve 'app' module import from parent folder
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app import crud, schemas, models

class TestStockSyncFlow(unittest.TestCase):
    def setUp(self):
        # Set up an in-memory SQLite database for testing
        self.engine = create_engine("sqlite:///:memory:")
        TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)
        Base.metadata.create_all(bind=self.engine)
        self.db = TestingSessionLocal()

    def tearDown(self):
        self.db.close()
        Base.metadata.drop_all(bind=self.engine)

    def test_product_creation_and_sku_uniqueness(self):
        # 1. Register a valid product
        prod_in = schemas.ProductCreate(
            name="Test Monitor",
            sku="SKU-MON-TEST",
            price=Decimal("299.99"),
            stock_quantity=10
        )
        prod = crud.create_product(self.db, prod_in)
        self.assertEqual(prod.name, "Test Monitor")
        self.assertEqual(prod.sku, "SKU-MON-TEST")

        # 2. Try registering another product with the same SKU
        dup_prod_in = schemas.ProductCreate(
            name="Another Monitor",
            sku="SKU-MON-TEST",
            price=Decimal("150.00"),
            stock_quantity=5
        )
        with self.assertRaises(HTTPException) as context:
            crud.create_product(self.db, dup_prod_in)
        
        self.assertEqual(context.exception.status_code, 400)
        self.assertIn("already exists", context.exception.detail)

    def test_customer_creation_and_email_uniqueness(self):
        # 1. Register a customer
        cust_in = schemas.CustomerCreate(
            name="Alice Smith",
            email="alice.smith@example.com"
        )
        cust = crud.create_customer(self.db, cust_in)
        self.assertEqual(cust.name, "Alice Smith")
        self.assertEqual(cust.email, "alice.smith@example.com")

        # 2. Attempt duplicate email
        dup_cust_in = schemas.CustomerCreate(
            name="Alice Cooper",
            email="alice.smith@example.com"
        )
        with self.assertRaises(HTTPException) as context:
            crud.create_customer(self.db, dup_cust_in)
            
        self.assertEqual(context.exception.status_code, 400)
        self.assertIn("already exists", context.exception.detail)

    def test_order_placement_and_inventory_guard(self):
        # Seed customer
        cust = crud.create_customer(self.db, schemas.CustomerCreate(
            name="John Doe",
            email="john.doe@example.com"
        ))
        
        # Seed product with stock = 5
        prod = crud.create_product(self.db, schemas.ProductCreate(
            name="Gamer Mouse",
            sku="SKU-MSE-01",
            price=Decimal("49.99"),
            stock_quantity=5
        ))

        # Case 1: Order quantity = 2 (Valid, in-stock)
        order_in = schemas.OrderCreate(
            customer_id=cust.id,
            items=[
                schemas.OrderItemCreate(product_id=prod.id, quantity=2)
            ]
        )
        order = crud.create_order(self.db, order_in)
        
        # Assert total price calculated correctly: 2 * 49.99 = 99.98
        self.assertEqual(order.total_amount, Decimal("99.98"))
        
        # Assert stock is reduced: 5 - 2 = 3
        self.db.refresh(prod)
        self.assertEqual(prod.stock_quantity, 3)

        # Case 2: Order quantity = 4 (Invalid, insufficient stock - only 3 left)
        bad_order_in = schemas.OrderCreate(
            customer_id=cust.id,
            items=[
                schemas.OrderItemCreate(product_id=prod.id, quantity=4)
            ]
        )
        with self.assertRaises(HTTPException) as context:
            crud.create_order(self.db, bad_order_in)
            
        self.assertEqual(context.exception.status_code, 400)
        self.assertIn("Insufficient stock", context.exception.detail)
        
        # Assert stock was NOT changed (rolled back transaction)
        self.db.refresh(prod)
        self.assertEqual(prod.stock_quantity, 3)

if __name__ == "__main__":
    unittest.main()
