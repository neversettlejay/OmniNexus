-- OmniNexus Marketplace — MSSQL Schema (SA password: MSSQL@Admin)
-- OmniNexus Marketplace — MSSQL Schema
-- Run against the `ecommerce` database
-- ============================================================

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'ecommerce')
BEGIN
    CREATE DATABASE ecommerce;
END
GO

USE ecommerce;
GO

-- ----------------------------
-- Owned by Laravel Auth
-- ----------------------------
IF OBJECT_ID('users', 'U') IS NULL
CREATE TABLE users (
    id            INT IDENTITY PRIMARY KEY,
    name          NVARCHAR(100) NOT NULL,
    email         NVARCHAR(150) UNIQUE NOT NULL,
    password_hash NVARCHAR(255) NOT NULL,
    role          NVARCHAR(30)  DEFAULT 'customer',
    created_at    DATETIME2     DEFAULT GETDATE()
);
GO

-- ----------------------------
-- Owned by C# Commerce API
-- ----------------------------
IF OBJECT_ID('products', 'U') IS NULL
CREATE TABLE products (
    id             INT IDENTITY PRIMARY KEY,
    name           NVARCHAR(200) NOT NULL,
    price          DECIMAL(10,2) NOT NULL,
    stock          INT           DEFAULT 0,
    sku            NVARCHAR(100) UNIQUE NOT NULL,
    description    NVARCHAR(MAX) NULL,
    image_url      NVARCHAR(500) NULL,
    drupal_node_id NVARCHAR(100) NULL,
    created_at     DATETIME2     DEFAULT GETDATE()
);
GO

IF OBJECT_ID('orders', 'U') IS NULL
CREATE TABLE orders (
    id         INT IDENTITY PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    total      DECIMAL(10,2) NOT NULL,
    status     NVARCHAR(30)  DEFAULT 'pending',
    placed_at  DATETIME2     DEFAULT GETDATE()
);
GO

IF OBJECT_ID('order_items', 'U') IS NULL
CREATE TABLE order_items (
    id          INT IDENTITY PRIMARY KEY,
    order_id    INT NOT NULL REFERENCES orders(id),
    product_id  INT NOT NULL REFERENCES products(id),
    quantity    INT NOT NULL,
    unit_price  DECIMAL(10,2) NOT NULL
);
GO

IF OBJECT_ID('cart', 'U') IS NULL
CREATE TABLE cart (
    id         INT IDENTITY PRIMARY KEY,
    user_id    INT NOT NULL REFERENCES users(id),
    updated_at DATETIME2 DEFAULT GETDATE()
);
GO

IF OBJECT_ID('cart_items', 'U') IS NULL
CREATE TABLE cart_items (
    id         INT IDENTITY PRIMARY KEY,
    cart_id    INT NOT NULL REFERENCES cart(id),
    product_id INT NOT NULL REFERENCES products(id),
    quantity   INT NOT NULL
);
GO

IF OBJECT_ID('payments', 'U') IS NULL
CREATE TABLE payments (
    id         INT IDENTITY PRIMARY KEY,
    order_id   INT NOT NULL REFERENCES orders(id),
    stripe_id  NVARCHAR(200) NOT NULL,
    status     NVARCHAR(30)  NOT NULL,
    amount     DECIMAL(10,2) NOT NULL,
    paid_at    DATETIME2     DEFAULT GETDATE()
);
GO

-- ----------------------------
-- CRM Tables (owned by C#)
-- ----------------------------
IF OBJECT_ID('customers', 'U') IS NULL
CREATE TABLE customers (
    id              INT IDENTITY PRIMARY KEY,
    user_id         INT NOT NULL REFERENCES users(id),
    segment         NVARCHAR(50)  DEFAULT 'general',
    status          NVARCHAR(20)  DEFAULT 'active',
    lifetime_value  DECIMAL(10,2) DEFAULT 0,
    created_at      DATETIME2     DEFAULT GETDATE()
);
GO

IF OBJECT_ID('crm_notes', 'U') IS NULL
CREATE TABLE crm_notes (
    id          INT IDENTITY PRIMARY KEY,
    customer_id INT NOT NULL REFERENCES customers(id),
    admin_id    INT NOT NULL,
    body        NVARCHAR(MAX) NOT NULL,
    created_at  DATETIME2 DEFAULT GETDATE()
);
GO

IF OBJECT_ID('crm_tags', 'U') IS NULL
CREATE TABLE crm_tags (
    id    INT IDENTITY PRIMARY KEY,
    name  NVARCHAR(50) UNIQUE NOT NULL,
    color NVARCHAR(7) DEFAULT '#6366f1'
);
GO

IF OBJECT_ID('customer_tags', 'U') IS NULL
CREATE TABLE customer_tags (
    customer_id INT REFERENCES customers(id),
    tag_id      INT REFERENCES crm_tags(id),
    PRIMARY KEY (customer_id, tag_id)
);
GO

-- ----------------------------
-- Seed: default tags
-- ----------------------------
IF NOT EXISTS (SELECT 1 FROM crm_tags WHERE name = 'VIP')
    INSERT INTO crm_tags (name, color) VALUES ('VIP', '#f59e0b');
IF NOT EXISTS (SELECT 1 FROM crm_tags WHERE name = 'At Risk')
    INSERT INTO crm_tags (name, color) VALUES ('At Risk', '#ef4444');
IF NOT EXISTS (SELECT 1 FROM crm_tags WHERE name = 'New')
    INSERT INTO crm_tags (name, color) VALUES ('New', '#10b981');
GO
