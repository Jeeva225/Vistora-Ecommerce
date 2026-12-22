
const allowedStatuses = [
    "Pending",
    "Processing",
    "Shipped",
    "Delivered",
    "Cancelled"
];

// LOAD ADMIN STATISTICS
async function loadAdminStats() {
    try {
        const token = localStorage.getItem("shopKartToken");

        const response = await fetch("/api/admin/stats", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) throw new Error("Unable to load statistics");

        const data = await response.json();

        document.getElementById("total-orders").textContent = data.totalOrders;
        document.getElementById("total-products").textContent = data.totalProducts;
        document.getElementById("total-customers").textContent = data.totalCustomers;

    } catch (error) {
        console.error("Admin Stats Error:", error);
    }
}

// UPDATE ORDER STATUS
async function updateOrderStatus(orderId, status, button) {
    const token = localStorage.getItem("shopKartToken");

    button.disabled = true;
    button.textContent = "Updating...";

    try {
        const response = await fetch(`/api/admin/orders/${orderId}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Status update failed");
        }

        alert("Order status updated successfully!");
        await loadAdminOrders();

    } catch (error) {
        alert(error.message);
        button.disabled = false;
        button.textContent = "Update";
    }
}

// LOAD ALL ORDERS
async function loadAdminOrders() {
    const orderList = document.getElementById("admin-order-list");

    try {
        const token = localStorage.getItem("shopKartToken");

        const response = await fetch("/api/admin/orders", {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        if (!response.ok) {
            throw new Error("Unable to load orders");
        }

        const orders = await response.json();

        orderList.innerHTML = "";

        if (orders.length === 0) {
            orderList.innerHTML =
                '<tr><td colspan="8">No orders found.</td></tr>';
            return;
        }

        orders.forEach(order => {
            const row = document.createElement("tr");

            const values = [
                "#" + order.orderId,
                order.customerName,
                order.customerEmail,
                new Date(order.createdAt).toLocaleDateString("en-IN"),
                "₹" + Number(order.totalAmount).toLocaleString("en-IN"),
                order.orderStatus
            ];

            values.forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            // DELIVERY DETAILS
            const deliveryCell = document.createElement("td");

            deliveryCell.textContent = [
                order.deliveryName,
                order.deliveryPhone,
                order.deliveryAddress,
                order.deliveryCity,
                order.deliveryState,
                order.deliveryPincode
            ].filter(Boolean).join(", ") || "Not available";

            deliveryCell.style.minWidth = "220px";
            row.appendChild(deliveryCell);

            // STATUS UPDATE
            const updateCell = document.createElement("td");
            const statusSelect = document.createElement("select");

            allowedStatuses.forEach(status => {
                const option = document.createElement("option");
                option.value = status;
                option.textContent = status;

                if (status === order.orderStatus) {
                    option.selected = true;
                }

                statusSelect.appendChild(option);
            });

            const updateButton = document.createElement("button");
            updateButton.textContent = "Update";

            updateButton.addEventListener("click", () => {
                updateOrderStatus(
                    order.orderId,
                    statusSelect.value,
                    updateButton
                );
            });

            updateCell.appendChild(statusSelect);
            updateCell.appendChild(updateButton);

            row.appendChild(updateCell);
            orderList.appendChild(row);
        });

    } catch (error) {
        console.error("Admin Orders Error:", error);

        orderList.innerHTML =
            '<tr><td colspan="8">Unable to load orders.</td></tr>';
    }
}

// LOAD DASHBOARD
document.addEventListener("DOMContentLoaded", () => {

    const token = localStorage.getItem("shopKartToken");
    const userData = localStorage.getItem("shopKartUser");

    const adminContainer = document.querySelector(".admin-container");
    const accessDenied = document.getElementById("access-denied");

    let user = null;

    try {
        user = JSON.parse(userData);
    } catch (error) {
        user = null;
    }

    if (!token || !user || user.role !== "admin") {
        adminContainer.style.display = "none";
        accessDenied.style.display = "block";
        return;
    }

    loadAdminStats();
    loadAdminOrders();
});
