
const express = require("express");
const router = express.Router();
const db = require("../config/db");

// PLACE ORDER
router.post("/", async (req, res) => {
    const { userId, items, deliveryDetails } = req.body;

    if (!userId || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            message: "User and cart items are required"
        });
    }

    const {
        name,
        phone,
        address,
        city,
        state,
        pincode
    } = deliveryDetails || {};

    if (!name || !phone || !address || !city || !state || !pincode) {
        return res.status(400).json({
            message: "All delivery details are required"
        });
    }

    if (!/^[0-9]{10}$/.test(phone)) {
        return res.status(400).json({
            message: "Enter a valid 10-digit mobile number"
        });
    }

    if (!/^[0-9]{6}$/.test(pincode)) {
        return res.status(400).json({
            message: "Enter a valid 6-digit pincode"
        });
    }

    const connection = db.promise();

    try {
        const conn = await connection.getConnection();

        try {
            await conn.beginTransaction();

            let totalAmount = 0;
            const orderItems = [];

            for (const item of items) {
                const [products] = await conn.query(
                    "SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE",
                    [item.productId]
                );

                if (products.length === 0) {
                    throw new Error("Product not found");
                }

                const product = products[0];
                const quantity = Number(item.quantity);

                if (!Number.isInteger(quantity) || quantity <= 0) {
                    throw new Error("Invalid product quantity");
                }

                if (product.stock < quantity) {
                    throw new Error(product.name + " is out of stock");
                }

                const price = Number(product.price);
                totalAmount += price * quantity;

                orderItems.push({
                    productId: product.id,
                    quantity,
                    price
                });

                await conn.query(
                    "UPDATE products SET stock = stock - ? WHERE id = ?",
                    [quantity, product.id]
                );
            }

            // SAVE ORDER WITH DELIVERY DETAILS
            const [orderResult] = await conn.query(
                `INSERT INTO orders
                (user_id, total_amount, delivery_name,
                delivery_phone, delivery_address,
                delivery_city, delivery_state, delivery_pincode)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    userId,
                    totalAmount,
                    name,
                    phone,
                    address,
                    city,
                    state,
                    pincode
                ]
            );

            const orderId = orderResult.insertId;

            for (const item of orderItems) {
                await conn.query(
                    `INSERT INTO order_items
                    (order_id, product_id, quantity, price)
                    VALUES (?, ?, ?, ?)`,
                    [
                        orderId,
                        item.productId,
                        item.quantity,
                        item.price
                    ]
                );
            }

            await conn.commit();

            res.status(201).json({
                message: "Order placed successfully",
                orderId,
                totalAmount
            });

        } catch (error) {
            await conn.rollback();
            throw error;
        } finally {
            conn.release();
        }

    } catch (error) {
        console.error("Order error:", error);

        res.status(400).json({
            message: error.message || "Unable to place order"
        });
    }
});


// GET CUSTOMER ORDERS
router.get("/:userId", (req, res) => {
    const userId = Number(req.params.userId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return res.status(400).json({
            message: "Invalid user ID"
        });
    }

    const sql = `
        SELECT
            o.id AS orderId,
            o.total_amount AS totalAmount,
            o.order_status AS orderStatus,
            o.created_at AS createdAt,
            o.delivery_name AS deliveryName,
            o.delivery_phone AS deliveryPhone,
            o.delivery_address AS deliveryAddress,
            o.delivery_city AS deliveryCity,
            o.delivery_state AS deliveryState,
            o.delivery_pincode AS deliveryPincode,
            oi.product_id AS productId,
            p.name AS productName,
            p.image AS productImage,
            oi.quantity,
            oi.price AS itemPrice
        FROM orders o
        JOIN order_items oi ON o.id = oi.order_id
        JOIN products p ON oi.product_id = p.id
        WHERE o.user_id = ?
        ORDER BY o.created_at DESC, o.id DESC
    `;

    db.query(sql, [userId], (err, results) => {
        if (err) {
            console.error("My Orders error:", err);

            return res.status(500).json({
                message: "Unable to fetch orders"
            });
        }

        res.json(results);
    });
});

module.exports = router;
