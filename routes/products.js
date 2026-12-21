const express = require("express");
const router = express.Router();
const db = require("../config/db");


router.get("/", (req, res) => {
    db.query("SELECT * FROM products", (err, results) => {
        if (err) {
            console.error("Products error:", err);
            return res.status(500).json({
                message: "Unable to fetch products"
            });
        }

        res.json(results);
    });
});

module.exports = router;
