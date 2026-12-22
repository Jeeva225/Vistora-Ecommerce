
const express = require("express");
const router = express.Router();
const db = require("../config/db");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

router.use(verifyToken, verifyAdmin);

// ADMIN DASHBOARD STATISTICS
router.get("/stats", (req, res) => {
    const queries = {
        orders: "SELECT COUNT(*) AS total FROM orders",
        products: "SELECT COUNT(*) AS total FROM products",
        customers: "SELECT COUNT(*) AS total FROM users"
    };

    db.query(queries.orders, (err, orderResult) => {
        if (err) return res.status(500).json({ error: err.message });

        db.query(queries.products, (err, productResult) => {
            if (err) return res.status(500).json({ error: err.message });

            db.query(queries.customers, (err, customerResult) => {
                if (err) return res.status(500).json({ error: err.message });

                res.json({
                    totalOrders: orderResult[0].total,
                    totalProducts: productResult[0].total,
                    totalCustomers: customerResult[0].total
                });
            });
        });
    });
});


// GET ALL ORDERS WITH DELIVERY DETAILS
router.get("/orders", (req, res) => {

    const sql = `
        SELECT
            o.id AS orderId,
            u.name AS customerName,
            u.email AS customerEmail,
            o.total_amount AS totalAmount,
            o.order_status AS orderStatus,
            o.created_at AS createdAt,
            o.delivery_name AS deliveryName,
            o.delivery_phone AS deliveryPhone,
            o.delivery_address AS deliveryAddress,
            o.delivery_city AS deliveryCity,
            o.delivery_state AS deliveryState,
            o.delivery_pincode AS deliveryPincode
        FROM orders o
        JOIN users u ON o.user_id = u.id
        ORDER BY o.created_at DESC
    `;

    db.query(sql, (err, results) => {
        if (err) {
            console.error("Admin Orders Error:", err);
            return res.status(500).json({
                message: "Unable to fetch orders"
            });
        }

        res.json(results);
    });
});


// UPDATE ORDER STATUS
router.patch("/orders/:orderId/status", (req, res) => {

    const orderId = Number(req.params.orderId);
    const { status } = req.body;

    const allowedStatuses = [
        "Pending",
        "Processing",
        "Shipped",
        "Delivered",
        "Cancelled"
    ];

    if (!Number.isInteger(orderId) || orderId <= 0) {
        return res.status(400).json({
            message: "Invalid order ID"
        });
    }

    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
            message: "Invalid order status"
        });
    }

    const sql = `
        UPDATE orders
        SET order_status = ?
        WHERE id = ?
    `;

    db.query(sql, [status, orderId], (err, result) => {

        if (err) {
            console.error("Order Status Update Error:", err);

            return res.status(500).json({
                message: "Unable to update order status"
            });
        }

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        res.json({
            message: "Order status updated successfully",
            orderId,
            status
        });
    });
});

module.exports = router;
