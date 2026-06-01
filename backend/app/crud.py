from sqlalchemy.orm import Session
from sqlalchemy import select, func
from fastapi import HTTPException, status
from decimal import Decimal
from . import models, schemas

# ==================== PRODUCT CRUD ====================
def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Product).order_by(models.Product.id).offset(skip).limit(limit).all()

def get_product(db: Session, product_id: int):
    return db.query(models.Product).filter(models.Product.id == product_id).first()

def get_product_by_sku(db: Session, sku: str):
    return db.query(models.Product).filter(models.Product.sku == sku).first()

def create_product(db: Session, product: schemas.ProductCreate):
    # Validate SKU uniqueness
    db_product = get_product_by_sku(db, product.sku)
    if db_product:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Product with SKU '{product.sku}' already exists."
        )
    new_product = models.Product(**product.model_dump())
    db.add(new_product)
    db.commit()
    db.refresh(new_product)
    return new_product

def update_product(db: Session, product_id: int, product_update: schemas.ProductUpdate):
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Product with ID {product_id} not found."
        )
    
    update_data = product_update.model_dump(exclude_unset=True)
    
    # If SKU is changing, validate uniqueness
    if "sku" in update_data and update_data["sku"] != db_product.sku:
        existing = get_product_by_sku(db, update_data["sku"])
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Product with SKU '{update_data['sku']}' already exists."
            )
            
    for key, value in update_data.items():
        setattr(db_product, key, value)
        
    db.commit()
    db.refresh(db_product)
    return db_product

def delete_product(db: Session, product_id: int):
    db_product = get_product(db, product_id)
    if not db_product:
        raise HTTPException(
            status_code=status.HTTP_44_NOT_FOUND,
            detail=f"Product with ID {product_id} not found."
        )
    
    # Check if product has any associated order items
    # If so, prevent deletion or handle it. (db schema says ON DELETE RESTRICT)
    try:
        db.delete(db_product)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete product as it is referenced by existing orders."
        )
    return db_product


# ==================== CUSTOMER CRUD ====================
def get_customers(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Customer).order_by(models.Customer.id).offset(skip).limit(limit).all()

def get_customer(db: Session, customer_id: int):
    return db.query(models.Customer).filter(models.Customer.id == customer_id).first()

def get_customer_by_email(db: Session, email: str):
    return db.query(models.Customer).filter(models.Customer.email == email).first()

def create_customer(db: Session, customer: schemas.CustomerCreate):
    # Validate Email uniqueness
    db_customer = get_customer_by_email(db, customer.email)
    if db_customer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Customer with email '{customer.email}' already exists."
        )
    new_customer = models.Customer(**customer.model_dump())
    db.add(new_customer)
    db.commit()
    db.refresh(new_customer)
    return new_customer

def update_customer(db: Session, customer_id: int, customer_update: schemas.CustomerUpdate):
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID {customer_id} not found."
        )
    
    update_data = customer_update.model_dump(exclude_unset=True)
    
    # If email is changing, validate uniqueness
    if "email" in update_data and update_data["email"] != db_customer.email:
        existing = get_customer_by_email(db, update_data["email"])
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Customer with email '{update_data['email']}' already exists."
            )
            
    for key, value in update_data.items():
        setattr(db_customer, key, value)
        
    db.commit()
    db.refresh(db_customer)
    return db_customer

def delete_customer(db: Session, customer_id: int):
    db_customer = get_customer(db, customer_id)
    if not db_customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID {customer_id} not found."
        )
    try:
        db.delete(db_customer)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete customer as they have active orders."
        )
    return db_customer


# ==================== ORDER CRUD (WITH INVENTORY VALIDATION) ====================
def get_orders(db: Session, skip: int = 0, limit: int = 100):
    return db.query(models.Order).order_by(models.Order.id.desc()).offset(skip).limit(limit).all()

def get_order(db: Session, order_id: int):
    return db.query(models.Order).filter(models.Order.id == order_id).first()

def create_order(db: Session, order_data: schemas.OrderCreate):
    # Verify customer exists
    customer = get_customer(db, order_data.customer_id)
    if not customer:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Customer with ID {order_data.customer_id} not found."
        )
    
    total_amount = Decimal("0.00")
    order_items_to_create = []
    
    # Process within database transaction
    try:
        # We will use select ... for update to prevent concurrent updates on stock
        for item in order_data.items:
            # Query product with lock
            product = db.query(models.Product).filter(models.Product.id == item.product_id).with_for_update().first()
            
            if not product:
                raise HTTPException(
                    status_code=status.HTTP_44_NOT_FOUND,
                    detail=f"Product with ID {item.product_id} not found."
                )
            
            # Rule 1: Order cannot be placed if stock is insufficient
            if product.stock_quantity < item.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock for product '{product.name}' (SKU: {product.sku}). Available: {product.stock_quantity}, Requested: {item.quantity}."
                )
            
            # Rule 2: On successful order, reduce stock: stock = stock - ordered_quantity
            product.stock_quantity -= item.quantity
            
            # Calculate pricing
            item_total = Decimal(str(product.price)) * Decimal(str(item.quantity))
            total_amount += item_total
            
            # Prepare OrderItem database record
            order_item = models.OrderItem(
                product_id=product.id,
                quantity=item.quantity,
                price=product.price
            )
            order_items_to_create.append(order_item)
            
        # Save Order
        db_order = models.Order(
            customer_id=order_data.customer_id,
            total_amount=total_amount
        )
        db.add(db_order)
        db.flush() # Flush to get the db_order.id
        
        # Link order items to order
        for order_item in order_items_to_create:
            order_item.order_id = db_order.id
            db.add(order_item)
            
        db.commit()
        db.refresh(db_order)
        return db_order
        
    except HTTPException as e:
        db.rollback()
        raise e
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to place order: {str(e)}"
        )


# ==================== METRICS ====================
def get_dashboard_metrics(db: Session):
    total_products = db.query(models.Product).count()
    total_customers = db.query(models.Customer).count()
    total_orders = db.query(models.Order).count()
    
    # Calculate revenue
    revenue_result = db.query(func.sum(models.Order.total_amount)).scalar()
    total_revenue = Decimal(str(revenue_result or "0.00"))
    
    # Low stock: stock <= 5
    low_stock_count = db.query(models.Product).filter(models.Product.stock_quantity <= 5).count()
    
    # Get 5 recent orders
    recent_orders = db.query(models.Order).order_by(models.Order.id.desc()).limit(5).all()
    
    return {
        "total_products": total_products,
        "total_customers": total_customers,
        "total_orders": total_orders,
        "total_revenue": total_revenue,
        "low_stock_count": low_stock_count,
        "recent_orders": recent_orders
    }
