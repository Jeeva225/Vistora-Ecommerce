
const express = require("express");
const router = express.Router();
const db = require("../config/db");


router.post("/", async (req, res) => {
    const { userId, items } = req.body;

    if (!userId || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({
            message: "User and cart items are required"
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

            const [orderResult] = await conn.query(
                "INSERT INTO orders (user_id, total_amount) VALUES (?, ?)",
                [userId, totalAmount]
            );

            const orderId = orderResult.insertId;

            for (const item of orderItems) {
                await conn.query(
                    "INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)",
                    [orderId, item.productId, item.quantity, item.price]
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
