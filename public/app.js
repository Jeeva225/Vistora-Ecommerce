let products = [];
let cart = [];
let selectedCategory = "All";

// LOAD SAVED CART
try {
    const savedCart = JSON.parse(
        localStorage.getItem("shopKartCart")
    );

    if (Array.isArray(savedCart)) {
        cart = savedCart;
    }
} catch (error) {
    cart = [];
}

// SAVE CART
function saveCart() {
    localStorage.setItem(
        "shopKartCart",
        JSON.stringify(cart)
    );
}
// LOAD PRODUCTS
async function loadProducts() {
    try {
        const response = await fetch("/api/products");

        if (!response.ok) {
            throw new Error("Unable to load products");
        }

        products = await response.json();
        applyProductFilters();

    } catch (error) {
        console.error("Products loading error:", error);
    }
}


// LOAD PRODUCT DETAILS

function loadProductDetails() {
    const productId = Number(
        new URLSearchParams(window.location.search).get("id")
    );

    const product = products.find(
        item => item.id === productId
    );

    const container = document.getElementById("product-details");

    if (!container) return;

    if (!product) {
        container.innerHTML = "<h2>Product not found!</h2>";
        return;
    }

    // Reset quantity whenever a product details page loads
    selectedProductQuantity = 1;

    container.innerHTML = `
        <div class="product-details-card">

            <img src="${product.image}"
                alt="${product.name}"
                onerror="this.src='https://placehold.co/400x400?text=No+Image'">

            <div class="product-details-info">

                <h2>${product.name}</h2>

                <h3>₹${Number(product.price).toLocaleString("en-IN")}</h3>

                <p><strong>Category:</strong> ${product.category}</p>

                <p><strong>Description:</strong></p>

                <p>${product.description || "No description available."}</p>

                <div class="stock-status">
                    <strong>Stock Status:</strong>

                    ${
                        Number(product.stock) === 0
                            ? '<span class="out-of-stock">Out of Stock</span>'
                            : Number(product.stock) <= 5
                                ? '<span class="low-stock">Only a few left!</span>'
                                : '<span class="in-stock">In Stock</span>'
                    }
                </div>

                <div class="quantity-wrapper">
                    <label>Quantity:</label>

                    <div class="quantity-selector">
                        <button type="button"
                            onclick="changeProductQuantity(-1)">−</button>

                        <span id="product-quantity">1</span>

                        <button type="button"
                            onclick="changeProductQuantity(1)">+</button>
                    </div>
                </div>

                <button
                    onclick="addToCart(${product.id})"
                    ${Number(product.stock) === 0 ? "disabled" : ""}
                >
                    ${Number(product.stock) === 0 ? "Out of Stock" : "Add to Cart"}
                </button>

                <br><br>

                <a href="/">← Back to Shopping</a>

            </div>
        </div>
    `;
}

//ChangeProductQuantity
let selectedProductQuantity = 1;

function changeProductQuantity(change) {
    const productId = Number(
        new URLSearchParams(window.location.search).get("id")
    );

    const product = products.find(
        item => item.id === productId
    );

    const quantityElement = document.getElementById("product-quantity");

    if (!product || !quantityElement) return;

    const newQuantity = selectedProductQuantity + change;

    if (newQuantity < 1) return;

    if (newQuantity > Number(product.stock)) {
        alert("Only " + product.stock + " items are available!");
        return;
    }

    selectedProductQuantity = newQuantity;

    quantityElement.textContent = selectedProductQuantity;
}



// DISPLAY PRODUCTS

function displayProducts(productList) {
    const container = document.getElementById("product-container");

    if (!container) return;

    if (productList.length === 0) {
        container.innerHTML = "<p>No products found!</p>";
        return;
    }

    container.innerHTML = productList.map(product => `
        <div class="product-card">

            <img src="${product.image}" alt="${product.name}"
                onerror="this.src='https://placehold.co/300x200?text=No+Image'">

            <h3>${product.name}</h3>

            <p>₹${Number(product.price).toLocaleString("en-IN")}</p>

            <div class="product-actions">
                <button class="add-cart-btn"
                    onclick="addToCart(${product.id})">
                    Add to Cart
                </button>

                <button class="view-details-btn"
                    onclick="window.location.href='product.html?id=${product.id}'">
                    View Details
                </button>
            </div>

        </div>
    `).join("");
}



// CATEGORY FILTER
function filterCategory(category) {
    selectedCategory = category;
    applyProductFilters();
}

// SEARCH PRODUCTS
function searchProducts() {
    applyProductFilters();
}

// SORT PRODUCTS
function sortProducts() {
    applyProductFilters();
}

// APPLY SEARCH, CATEGORY AND SORTING
function applyProductFilters() {
    const searchInput = document.getElementById("search-input");
    const sortSelect = document.getElementById("sort-products");

    const searchValue = searchInput
        ? searchInput.value.toLowerCase().trim()
        : "";

    let filteredProducts = [...products];

    // CATEGORY FILTER
    if (selectedCategory !== "All") {
        filteredProducts = filteredProducts.filter(
            product => product.category === selectedCategory
        );
    }

    // SEARCH FILTER
    filteredProducts = filteredProducts.filter(
        product => product.name.toLowerCase().includes(searchValue)
    );

    // SORTING
    const sortValue = sortSelect ? sortSelect.value : "default";

    if (sortValue === "low-high") {
        filteredProducts.sort(
            (a, b) => Number(a.price) - Number(b.price)
        );

    } else if (sortValue === "high-low") {
        filteredProducts.sort(
            (a, b) => Number(b.price) - Number(a.price)
        );

    } else if (sortValue === "a-z") {
        filteredProducts.sort(
            (a, b) => a.name.localeCompare(b.name)
        );

    } else if (sortValue === "z-a") {
        filteredProducts.sort(
            (a, b) => b.name.localeCompare(a.name)
        );
    }

    displayProducts(filteredProducts);
}

// ADD TO CART

function addToCart(productId) {
    const product = products.find(
        item => item.id === productId
    );

    if (!product) return;

    if (Number(product.stock) <= 0) {
        alert("Sorry! This product is out of stock.");
        return;
    }

    const quantity = selectedProductQuantity;

    if (quantity > Number(product.stock)) {
        alert("Sorry! Only " + product.stock + " items are available.");
        return;
    }

    const existingItem = cart.find(
        item => item.id === productId
    );

    const totalQuantity = quantity + (existingItem ? existingItem.quantity : 0);

    if (totalQuantity > Number(product.stock)) {
        alert("Sorry! Only " + product.stock + " items are available.");
        return;
    }

    if (existingItem) {
        existingItem.quantity += quantity;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image: product.image,
            quantity: quantity
        });
    }

    displayCart();
    saveCart();

    alert(quantity + " item(s) added to cart successfully!");
}


// INCREASE QUANTITY
function increaseQuantity(productId) {
    const item = cart.find(
        item => item.id === productId
    );

    const product = products.find(
        product => product.id === productId
    );

    if (!item || !product) return;

    if (item.quantity >= Number(product.stock)) {
        alert("Available stock limit reached!");
        return;
    }

    item.quantity++;
    displayCart();
}

// DECREASE QUANTITY
function decreaseQuantity(productId) {
    const item = cart.find(
        item => item.id === productId
    );

    if (!item) return;

    if (item.quantity > 1) {
        item.quantity--;
    } else {
        cart = cart.filter(
            item => item.id !== productId
        );
    }

    displayCart();
}

// DISPLAY CART

function displayCart() {
    saveCart();

    const cartContainer = document.getElementById("cart-items");
    const totalElement = document.getElementById("cart-total");

    if (!cartContainer || !totalElement) return;

    if (cart.length === 0) {
        cartContainer.innerHTML = "<p>Your cart is empty.</p>";
        totalElement.textContent = "Total: ₹0";
        return;
    }

    cartContainer.innerHTML = cart.map(item => `
        <div class="cart-item">

            ${item.image ? `
                <img
                    src="${item.image}"
                    alt="${item.name}"
                    style="width:120px; height:120px; object-fit:contain; border-radius:8px;"
                >
            ` : ""}

            <div>
                <strong>${item.name}</strong>

                <p>Price: ₹${item.price.toLocaleString("en-IN")}</p>

                <div class="quantity-controls">
                    <button onclick="decreaseQuantity(${item.id})">−</button>

                    <span>${item.quantity}</span>

                    <button onclick="increaseQuantity(${item.id})">+</button>
                </div>

                <p>
                    Subtotal: ₹${(item.price * item.quantity).toLocaleString("en-IN")}
                </p>
            </div>

            <button onclick="removeFromCart(${item.id})">
                Remove
            </button>

        </div>
    `).join("");

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    totalElement.textContent =
        "Total: ₹" + total.toLocaleString("en-IN");
}

// REMOVE FROM CART
function removeFromCart(productId) {
    cart = cart.filter(
        item => item.id !== productId
    );

    displayCart();
}

// CHECKOUT
async function checkout() {
    const message = document.getElementById("checkout-message");

    if (cart.length === 0) {
        message.textContent = "Your cart is empty!";
        message.style.color = "red";
        return;
    }

    const savedUser = localStorage.getItem("shopKartUser");

    if (!savedUser) {
        alert("Please login before placing an order.");
        window.location.href = "auth.html";
        return;
    }

    let user;

    try {
        user = JSON.parse(savedUser);
    } catch (error) {
        localStorage.removeItem("shopKartUser");
        alert("Please login again.");
        window.location.href = "auth.html";
        return;
    }

    if (!user || !user.id) {
        localStorage.removeItem("shopKartUser");
        alert("Please login again.");
        window.location.href = "auth.html";
        return;
    }

    const orderItems = cart.map(item => ({
        productId: item.id,
        quantity: item.quantity
    }));

    try {
        message.textContent = "Placing your order...";
        message.style.color = "blue";

        const response = await fetch("/api/orders", {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                userId: user.id,
                items: orderItems
            })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Order failed");
        }

        message.innerHTML = `
            <div class="order-success">
                <h2>✓ Order Placed Successfully!</h2>

                <p>Thank you for shopping with Vistora!</p>

                <p><strong>Order ID:</strong> #${data.orderId}</p>

                <p><strong>Total Amount:</strong>
                    ₹${Number(data.totalAmount).toLocaleString("en-IN")}
                </p>

                <p>Your order is now confirmed.</p>
            </div>
        `;

        cart = [];
        displayCart();

        await loadProducts();

    } catch (error) {
        message.textContent = error.message;
        message.style.color = "red";
    }
}

// LOAD MY ORDERS
async function loadMyOrders() {
    const container = document.getElementById("orders-container");

    if (!container) return;

    const savedUser = localStorage.getItem("shopKartUser");

    if (!savedUser) {
        container.innerHTML =
            "<p>Please login to view your orders.</p>";
        return;
    }

    let user;

    try {
        user = JSON.parse(savedUser);
    } catch (error) {
        container.innerHTML = "<p>Please login again.</p>";
        return;
    }

    if (!user || !user.id) {
        container.innerHTML = "<p>Please login again.</p>";
        return;
    }

    container.innerHTML = "<p>Loading your orders...</p>";

    try {
        const response = await fetch(`/api/orders/${user.id}`);
        const orders = await response.json();

        if (!response.ok) {
            throw new Error(orders.message || "Unable to load orders");
        }

        if (orders.length === 0) {
            container.innerHTML =
                "<p>You have not placed any orders yet.</p>";
            return;
        }

        const groupedOrders = {};

        orders.forEach(item => {
            if (!groupedOrders[item.orderId]) {
                groupedOrders[item.orderId] = {
                    totalAmount: item.totalAmount,
                    orderStatus: item.orderStatus,
                    createdAt: item.createdAt,
                    items: []
                };
            }

            groupedOrders[item.orderId].items.push(item);
        });

        container.innerHTML = Object.entries(groupedOrders).map(
            ([id, order]) => `
                <div class="order-card">
                    <h3>Order #${id}</h3>

                    <p><strong>Date:</strong>
                        ${new Date(order.createdAt).toLocaleString("en-IN")}
                    </p>

                    <p><strong>Status:</strong> ${order.orderStatus}</p>

                    ${order.items.map(item => `
                        <div class="order-product">
                            <img src="${item.productImage}"
                                alt="${item.productName}"
                                onerror="this.src='https://placehold.co/100x100?text=No+Image'">

                            <div>
                                <p>${item.productName}</p>
                                <p>Quantity: ${item.quantity}</p>
                                <p>Price: ₹${Number(item.itemPrice).toLocaleString("en-IN")}</p>
                            </div>
                        </div>
                    `).join("")}

                    <h3>
                        Total: ₹${Number(order.totalAmount).toLocaleString("en-IN")}
                    </h3>
                </div>
            `
        ).join("");

    } catch (error) {
        console.error("My Orders error:", error);
        container.innerHTML =
            "<p>Unable to load your orders.</p>";
    }
}

// UPDATE LOGIN / LOGOUT LINKS
function updateAuthLinks() {
    const savedUser = localStorage.getItem("shopKartUser");

    const loginLink = document.getElementById("login-link");
    const logoutLink = document.getElementById("logout-link");

    if (!loginLink || !logoutLink) return;

    if (savedUser) {
        loginLink.style.display = "none";
        logoutLink.style.display = "inline";
    } else {
        loginLink.style.display = "inline";
        logoutLink.style.display = "none";
    }
}

// LOGOUT
function logout() {
    localStorage.removeItem("shopKartUser");

    alert("You have logged out successfully!");

    window.location.href = "auth.html";
}

// PAGE LOAD
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById("product-details")) {
        loadProducts().then(() => {
            loadProductDetails();
        });
    } else {
        loadProducts();
        displayCart();
        updateAuthLinks();
    }
});


// REFRESH CART WHEN RETURNING TO HOME PAGE
window.addEventListener("pageshow", function () {
    const cartContainer = document.getElementById("cart-items");

    if (cartContainer) {
        try {
            const savedCart = JSON.parse(
                localStorage.getItem("shopKartCart")
            );

            cart = Array.isArray(savedCart) ? savedCart : [];
            displayCart();

        } catch (error) {
            console.error("Unable to refresh cart:", error);
        }
    }
});
