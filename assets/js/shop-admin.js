
/* =========================================
   GT ESPORTS INDIA SHOP ADMIN
   PRODUCTS + ORDERS + LIVE TRACKING
   NO LOGIN SYSTEM
========================================= */

import { initializeApp, getApps }
from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
    getDatabase,
    ref,
    onValue,
    push,
    set,
    update,
    remove
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
/* =========================================
   FIREBASE CONFIG
========================================= */

const firebaseConfig = {
    apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",
    authDomain: "grind-treager.firebaseapp.com",
    databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",
    projectId: "grind-treager",
    storageBucket: "grind-treager.firebasestorage.app",
    messagingSenderId: "236334920342",
    appId: "1:236334920342:web:5ae959f81b41541f5608b7"
};

const app = getApps().length ?
    getApps()[0] :
    initializeApp(firebaseConfig);

const db = getDatabase(app);

/* ADMIN AUTHENTICATION */

const auth = getAuth(app);

const ADMIN_UIDS = [
    "r4psC0GsRVOTUtotVBYhuusprI92",
    "bws5QSGZXFe4Ny8V6wYsArHezyZ2"
];

const ADMIN_EMAILS = [
    "gtdev.apps.india@gmail.com",
    "kazigaminghelpline@gmail.com"
];

/* =========================================
   DATABASE REFERENCES
========================================= */

const productsRef = ref(db, "shopProducts");
const ordersRef = ref(db, "shopOrders");

let products = {};
let orders = {};

let editingProductId = null;
let selectedOrderId = null;

let unsubscribeProducts = null;
let unsubscribeOrders = null;
let toastTimer = null;

/* =========================================
   ORDER STATUS CONFIG
========================================= */

const ORDER_STATUSES = {
    order_placed: "Order Submitted",
    payment_verified: "Payment Confirmed",
    processing: "Processing",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled"
};

const STATUS_ORDER = [
    "order_placed",
    "payment_verified",
    "processing",
    "shipped",
    "delivered"
];

/* =========================================
   DOM ELEMENTS
========================================= */

const productForm = document.getElementById("productForm");

const productName = document.getElementById("productName");
const productCategory = document.getElementById("productCategory");
const productPrice = document.getElementById("productPrice");
const productOriginalPrice = document.getElementById("productOriginalPrice");
const productStock = document.getElementById("productStock");
const productImages = document.getElementById("productImages");
const productDescription = document.getElementById("productDescription");

const productFeatured = document.getElementById("productFeatured");
const productEnabled = document.getElementById("productEnabled");

const editProductId = document.getElementById("editProductId");
const saveProductBtn = document.getElementById("saveProductBtn");
const productFormTitle = document.getElementById("productFormTitle");

const multiImagePreview = document.getElementById("multiImagePreview");

const allProductsTable = document.getElementById("allProductsTable");
const recentProductsTable = document.getElementById("recentProductsTable");
const inventoryTable = document.getElementById("inventoryTable");
const featuredProductsList = document.getElementById("featuredProductsList");

const adminProductSearch = document.getElementById("adminProductSearch");
const adminCategoryFilter = document.getElementById("adminCategoryFilter");
const adminStatusFilter = document.getElementById("adminStatusFilter");

const adminToast = document.getElementById("adminToast");
const adminToastText = document.getElementById("adminToastText");

/* =========================================
   GT ADMIN AUTHENTICATION
========================================= */

const adminLoginScreen = document.getElementById("adminLoginScreen");
const adminLoginForm = document.getElementById("adminLoginForm");
const adminLoginMessage = document.getElementById("adminLoginMessage");
const adminLoginBtn = document.getElementById("adminLoginBtn");
const adminDashboard = document.getElementById("adminDashboard");

function showAdminLogin(message = "") {
    if (adminLoginScreen) adminLoginScreen.style.display = "flex";
    if (adminDashboard) adminDashboard.style.display = "none";
    if (adminLoginMessage) adminLoginMessage.textContent = message;
}

function showAdminDashboard() {
    if (adminLoginScreen) adminLoginScreen.style.display = "none";
    if (adminDashboard) adminDashboard.style.display = "";
}

adminLoginForm?.addEventListener("submit", async event => {
    event.preventDefault();

    const email = document.getElementById("adminEmail")
        ?.value.trim().toLowerCase();

    const password = document.getElementById("adminPassword")?.value;

    if (!email || !password) {
        showAdminLogin("Email aur password enter karo.");
        return;
    }

    if (!ADMIN_EMAILS.includes(email)) {
        showAdminLogin("Unauthorized admin email.");
        return;
    }

    const oldText = adminLoginBtn?.innerHTML;

    if (adminLoginBtn) {
        adminLoginBtn.disabled = true;
        adminLoginBtn.textContent = "AUTHENTICATING...";
    }

    try {
        const credential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        if (
            !ADMIN_UIDS.includes(credential.user.uid) ||
            credential.user.email?.toLowerCase() !== email
        ) {
            await signOut(auth);
            showAdminLogin("Access denied. Unauthorized account.");
            return;
        }

        if (adminLoginMessage) {
            adminLoginMessage.textContent = "";
        }

    } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);

        showAdminLogin(
            error.code === "auth/invalid-credential"
                ? "Incorrect email or password."
                : error.message
        );

    } finally {
        if (adminLoginBtn) {
            adminLoginBtn.disabled = false;
            adminLoginBtn.innerHTML = oldText;
        }
    }
});

/* =========================================
   AUTH STATE CHECK
========================================= */

let adminAuthReady = false;

onAuthStateChanged(auth, async user => {
    if (!user) {
        adminAuthReady = false;

        if (unsubscribeProducts) {
            unsubscribeProducts();
            unsubscribeProducts = null;
        }

        if (unsubscribeOrders) {
            unsubscribeOrders();
            unsubscribeOrders = null;
        }

        showAdminLogin();
        return;
    }

    const authorized =
        ADMIN_UIDS.includes(user.uid) &&
        ADMIN_EMAILS.includes(user.email?.toLowerCase());

    if (!authorized) {
        await signOut(auth);
        showAdminLogin("Unauthorized account. Access denied.");
        return;
    }

    adminAuthReady = true;

    showAdminDashboard();

    startProductListener();
    startOrdersListener();

    console.log("GT ADMIN AUTHENTICATED:", user.email);
});

/* =========================================
   ADMIN LOGOUT
========================================= */

document.getElementById("adminLogoutBtn")
    ?.addEventListener("click", async () => {
        try {
            await signOut(auth);
        } catch (error) {
            showToast("Logout failed: " + error.message, "error");
        }
    });

/* =========================================
   HELPER FUNCTIONS
========================================= */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function formatPrice(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function formatDate(value) {
    if (!value) return "Not available";

    const date = new Date(Number(value));

    if (Number.isNaN(date.getTime())) {
        return "Not available";
    }

    return date.toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

function getProductEntries() {
    return Object.entries(products);
}

function getOrderEntries() {
    return Object.entries(orders).sort((a, b) => {
        return Number(b[1]?.createdAt || 0) -
            Number(a[1]?.createdAt || 0);
    });
}

function getProductImages(value) {
    if (Array.isArray(value)) {
        return value
            .filter(url => typeof url === "string" && url.trim())
            .map(url => url.trim());
    }

    if (typeof value === "string" && value.trim()) {
        return [value.trim()];
    }

    return [];
}

function getOrderStatus(order) {
    const status = order?.status || "order_placed";
    return ORDER_STATUSES[status] || status;
}

function getOrderStatusClass(status) {
    const classes = {
        order_placed: "status-order-placed",
        payment_verified: "status-payment-verified",
        processing: "status-processing",
        shipped: "status-shipped",
        delivered: "status-delivered",
        cancelled: "status-cancelled"
    };

    return classes[status] || "status-order-placed";
}

function showToast(message, type = "success") {
    if (!adminToast || !adminToastText) {
        console.log(message);
        return;
    }

    clearTimeout(toastTimer);

    adminToastText.textContent = message;

    const icon = adminToast.querySelector("i");

    if (icon) {
        icon.className = type === "error"
            ? "fa-solid fa-circle-exclamation"
            : "fa-solid fa-circle-check";

        icon.style.color = type === "error"
            ? "#ef4444"
            : "#22c55e";
    }

    adminToast.classList.add("show");

    toastTimer = setTimeout(() => {
        adminToast.classList.remove("show");
    }, 4000);
}

/* =========================================
   MULTIPLE IMAGE URLS
========================================= */

function readImageUrls() {
    if (!productImages) return [];

    return productImages.value
        .split(/\r?\n/)
        .map(url => url.trim())
        .filter(Boolean);
}

function updateImagePreview() {
    if (!multiImagePreview || !productImages) return;

    multiImagePreview.innerHTML = "";

    readImageUrls().forEach((url, index) => {
        const wrapper = document.createElement("div");
        wrapper.className = "admin-image-preview-item";

        const image = document.createElement("img");
        image.src = url;
        image.alt = "Product Image " + (index + 1);

        image.onerror = () => {
            wrapper.classList.add("image-error");
            image.alt = "Image could not load";
        };

        const label = document.createElement("span");
        label.textContent = "IMAGE " + (index + 1);

        wrapper.appendChild(image);
        wrapper.appendChild(label);

        multiImagePreview.appendChild(wrapper);
    });
}

productImages?.addEventListener("input", updateImagePreview);

/* =========================================
   FIREBASE PRODUCT LISTENER
========================================= */

function startProductListener() {
    if (unsubscribeProducts) return;

    unsubscribeProducts = onValue(
        productsRef,

        snapshot => {
            products = snapshot.val() || {};
            renderAll();
        },

        error => {
            console.error("PRODUCT LOAD ERROR:", error);
            showToast("Unable to load products: " + error.message, "error");
        }
    );
}

/* =========================================
   FIREBASE ORDER LISTENER
========================================= */

function startOrdersListener() {
    if (unsubscribeOrders) return;

    unsubscribeOrders = onValue(
        ordersRef,

        snapshot => {
            orders = snapshot.val() || {};

            renderOrders();
            renderOrderStatistics();
        },

        error => {
            console.error("ORDER LOAD ERROR:", error);
            showToast("Unable to load orders: " + error.message, "error");
        }
    );
}

/* =========================================
   RENDER ALL PRODUCTS
========================================= */

function renderAll() {
    renderDashboard();
    renderAllProducts();
    renderRecentProducts();
    renderInventory();
    renderFeaturedProducts();
    renderCategoryCounts();
}

/* =========================================
   DASHBOARD STATISTICS
========================================= */

function renderDashboard() {
    const entries = getProductEntries();

    const total = entries.length;

    const active = entries.filter(
        ([id, p]) => p.enabled !== false
    ).length;

    const outOfStock = entries.filter(
        ([id, p]) => Number(p.stock || 0) <= 0
    ).length;

    const featured = entries.filter(
        ([id, p]) => p.featured === true
    ).length;

    const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    };

    setText("totalProducts", total);
    setText("activeProducts", active);
    setText("outOfStock", outOfStock);
    setText("featuredProducts", featured);
}

/* =========================================
   PRODUCT TABLE ROW
========================================= */

function productTableRow(id, p) {
    const images = getProductImages(p.images || p.image);
    const firstImage = images[0] || "";

    const status = p.enabled !== false
        ? `<span class="status-badge status-active">Active</span>`
        : `<span class="status-badge status-disabled">Disabled</span>`;

    const featured = p.featured
        ? `<span class="status-badge status-stock">Featured</span>`
        : `<span style="color:#777">No</span>`;

    return `
        <tr>
            <td>
                <div class="table-product">
                    <img src="${escapeHTML(firstImage)}"
                         alt="${escapeHTML(p.name)}">

                    <div>
                        <h4>${escapeHTML(p.name)}</h4>
                        <small>${images.length} Images</small>
                    </div>
                </div>
            </td>

            <td>${escapeHTML(p.category || "-")}</td>
            <td><strong>${formatPrice(p.price)}</strong></td>
            <td>${Number(p.stock || 0)}</td>
            <td>${featured}</td>
            <td>${status}</td>

            <td>
                <div class="action-buttons">

                    <button type="button"
                        class="action-btn"
                        data-action="edit"
                        data-id="${escapeHTML(id)}"
                        title="Edit Product">
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button type="button"
                        class="action-btn"
                        data-action="toggle"
                        data-id="${escapeHTML(id)}"
                        title="Enable / Disable">
                        <i class="fa-solid fa-power-off"></i>
                    </button>

                    <button type="button"
                        class="action-btn delete"
                        data-action="delete"
                        data-id="${escapeHTML(id)}"
                        title="Delete Product">
                        <i class="fa-solid fa-trash"></i>
                    </button>

                </div>
            </td>
        </tr>
    `;
}

/* =========================================
   ALL PRODUCTS
========================================= */

function renderAllProducts() {
    if (!allProductsTable) return;

    const search = (
        adminProductSearch?.value || ""
    ).toLowerCase().trim();

    const category = adminCategoryFilter?.value || "all";
    const status = adminStatusFilter?.value || "all";

    const filtered = getProductEntries().filter(([id, p]) => {
        const matchesSearch =
            String(p.name || "").toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || p.category === category;

        const matchesStatus =
            status === "all" ||
            (status === "active" && p.enabled !== false) ||
            (status === "disabled" && p.enabled === false);

        return matchesSearch && matchesCategory && matchesStatus;
    });

    if (!filtered.length) {
        allProductsTable.innerHTML = `
            <tr>
                <td colspan="7" class="empty-table">
                    No products found.
                </td>
            </tr>
        `;
        return;
    }

    allProductsTable.innerHTML = filtered
        .map(([id, p]) => productTableRow(id, p))
        .join("");
}

/* =========================================
   RECENT PRODUCTS
========================================= */

function renderRecentProducts() {
    if (!recentProductsTable) return;

    const entries = getProductEntries()
        .sort((a, b) => {
            return Number(b[1]?.createdAt || 0) -
                Number(a[1]?.createdAt || 0);
        })
        .slice(0, 5);

    if (!entries.length) {
        recentProductsTable.innerHTML = `
            <tr>
                <td colspan="5" class="empty-table">
                    No products available.
                </td>
            </tr>
        `;
        return;
    }

    recentProductsTable.innerHTML = entries.map(([id, p]) => {
        const images = getProductImages(p.images || p.image);

        const status = p.enabled !== false
            ? `<span class="status-badge status-active">Active</span>`
            : `<span class="status-badge status-disabled">Disabled</span>`;

        return `
            <tr>
                <td>
                    <div class="table-product">
                        <img src="${escapeHTML(images[0] || "")}"
                             alt="${escapeHTML(p.name)}">
                        <h4>${escapeHTML(p.name)}</h4>
                    </div>
                </td>

                <td>${escapeHTML(p.category || "-")}</td>
                <td>${formatPrice(p.price)}</td>
                <td>${Number(p.stock || 0)}</td>
                <td>${status}</td>
            </tr>
        `;
    }).join("");
}

/* =========================================
   INVENTORY
========================================= */

function renderInventory() {
    if (!inventoryTable) return;

    const entries = getProductEntries();

    if (!entries.length) {
        inventoryTable.innerHTML = `
            <tr>
                <td colspan="5" class="empty-table">
                    No inventory available.
                </td>
            </tr>
        `;
        return;
    }

    inventoryTable.innerHTML = entries.map(([id, p]) => {
        const stock = Number(p.stock || 0);

        let status = "";

        if (stock <= 0) {
            status = `<span class="status-badge status-out">Out of Stock</span>`;
        } else if (stock <= 5) {
            status = `<span class="status-badge status-low">Low Stock</span>`;
        } else {
            status = `<span class="status-badge status-active">In Stock</span>`;
        }

        return `
            <tr>
                <td>${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category || "-")}</td>
                <td>${stock}</td>
                <td>${status}</td>
                <td>
                    <button type="button"
                        class="action-btn"
                        data-action="edit"
                        data-id="${escapeHTML(id)}"
                        title="Update Stock">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

/* =========================================
   FEATURED PRODUCTS
========================================= */

function renderFeaturedProducts() {
    if (!featuredProductsList) return;

    const entries = getProductEntries().filter(
        ([id, p]) => p.featured === true
    );

    if (!entries.length) {
        featuredProductsList.innerHTML = `
            <p class="empty-table">
                No featured products selected.
            </p>
        `;
        return;
    }

    featuredProductsList.innerHTML = entries.map(([id, p]) => {
        const images = getProductImages(p.images || p.image);

        return `
            <div class="featured-item">
                <img src="${escapeHTML(images[0] || "")}"
                     alt="${escapeHTML(p.name)}">

                <div style="flex:1">
                    <h3>${escapeHTML(p.name)}</h3>
                    <p>${formatPrice(p.price)}</p>
                </div>

                <button type="button"
                    class="action-btn"
                    data-action="edit"
                    data-id="${escapeHTML(id)}"
                    title="Edit Product">
                    <i class="fa-solid fa-pen"></i>
                </button>
            </div>
        `;
    }).join("");
}

/* =========================================
   CATEGORY COUNTS
========================================= */

function renderCategoryCounts() {
    [
        "jerseys",
        "clothing",
        "accessories",
        "gaming"
    ].forEach(category => {
        const count = getProductEntries().filter(
            ([id, p]) => p.category === category
        ).length;

        const element = document.getElementById(
            category + "Count"
        );

        if (element) {
            element.textContent = count + " Products";
        }
    });
}

/* =========================================
   ADD / UPDATE PRODUCT
========================================= */

productForm?.addEventListener("submit", async event => {
    event.preventDefault();

    if (
        !productName ||
        !productCategory ||
        !productPrice ||
        !productStock ||
        !productDescription ||
        !productFeatured ||
        !productEnabled ||
        !saveProductBtn
    ) {
        showToast("Product form HTML is incomplete.", "error");
        return;
    }

    const name = productName.value.trim();
    const category = productCategory.value;
    const price = Number(productPrice.value);
    const originalPrice = Number(productOriginalPrice?.value || 0);
    const stock = Number(productStock.value);
    const description = productDescription.value.trim();
    const images = readImageUrls();

    const sizes = [
        ...document.querySelectorAll(".productSize:checked")
    ].map(input => input.value);

    if (!name || !category || !description || !images.length) {
        showToast("Please fill all required fields and add images.", "error");
        return;
    }

    if (
        !Number.isFinite(price) || price < 0 ||
        !Number.isFinite(stock) || stock < 0 ||
        !Number.isFinite(originalPrice) || originalPrice < 0
    ) {
        showToast("Enter valid price and stock.", "error");
        return;
    }

    if (originalPrice > 0 && originalPrice < price) {
        showToast(
            "Original price cannot be lower than selling price.",
            "error"
        );
        return;
    }

    const now = Date.now();

    const productData = {
        name,
        category,
        price,
        originalPrice,
        stock,
        image: images[0],
        images,
        description,
        sizes,
        featured: productFeatured.checked,
        enabled: productEnabled.checked,
        updatedAt: now
    };

    const wasEditing = Boolean(editingProductId);
    const oldText = saveProductBtn.innerHTML;

    saveProductBtn.disabled = true;
    saveProductBtn.textContent = "Saving...";

    try {
        if (wasEditing) {
            await update(
                ref(db, "shopProducts/" + editingProductId),
                productData
            );

            showToast("Product updated successfully.");

        } else {
            const newProductRef = push(productsRef);

            await set(newProductRef, {
                ...productData,
                createdAt: now
            });

            showToast("Product added successfully.");
        }

        resetForm();
        openPage("products");

    } catch (error) {
        console.error("PRODUCT SAVE ERROR:", error);

        showToast(
            (error.code || "Firebase Error") + ": " + error.message,
            "error"
        );

    } finally {
        saveProductBtn.disabled = false;
        saveProductBtn.innerHTML = oldText;
    }
});

/* =========================================
   EDIT PRODUCT
========================================= */

function editProduct(id) {
    const p = products[id];

    if (!p) {
        showToast("Product not found.", "error");
        return;
    }

    editingProductId = id;

    if (editProductId) editProductId.value = id;

    if (productName) productName.value = p.name || "";
    if (productCategory) productCategory.value = p.category || "";
    if (productPrice) productPrice.value = p.price ?? "";
    if (productOriginalPrice) {
        productOriginalPrice.value = p.originalPrice ?? "";
    }
    if (productStock) productStock.value = p.stock ?? "";
    if (productDescription) {
        productDescription.value = p.description || "";
    }

    const images = getProductImages(p.images || p.image);

    if (productImages) {
        productImages.value = images.join("\n");
    }

    if (productFeatured) {
        productFeatured.checked = p.featured === true;
    }

    if (productEnabled) {
        productEnabled.checked = p.enabled !== false;
    }

    document.querySelectorAll(".productSize").forEach(input => {
        input.checked = Array.isArray(p.sizes) &&
            p.sizes.includes(input.value);
    });

    if (productFormTitle) {
        productFormTitle.textContent = "Edit Product";
    }

    if (saveProductBtn) {
        saveProductBtn.innerHTML = `
            <i class="fa-solid fa-floppy-disk"></i>
            Update Product
        `;
    }

    updateImagePreview();
    openPage("add-product");
}

/* =========================================
   DELETE PRODUCT
========================================= */

async function deleteProduct(id) {
    const p = products[id];

    if (!p) {
        showToast("Product not found.", "error");
        return;
    }

    if (!confirm(`Are you sure you want to delete "${p.name}"?`)) {
        return;
    }

    try {
        await remove(ref(db, "shopProducts/" + id));
        showToast("Product deleted successfully.");

    } catch (error) {
        console.error("DELETE ERROR:", error);
        showToast(error.message, "error");
    }
}

/* =========================================
   ENABLE / DISABLE PRODUCT
========================================= */

async function toggleProduct(id) {
    const p = products[id];

    if (!p) return;

    try {
        await update(
            ref(db, "shopProducts/" + id),
            {
                enabled: p.enabled === false,
                updatedAt: Date.now()
            }
        );

        showToast(
            p.enabled === false
                ? "Product activated."
                : "Product disabled."
        );

    } catch (error) {
        console.error("TOGGLE ERROR:", error);
        showToast(error.message, "error");
    }
}

/* =========================================
   PRODUCT TABLE ACTIONS
========================================= */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-action]");

    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (!id) return;

    if (action === "edit") {
        editProduct(id);
    } else if (action === "delete") {
        deleteProduct(id);
    } else if (action === "toggle") {
        toggleProduct(id);
    }
});

/* =========================================
   RESET PRODUCT FORM
========================================= */

function resetForm() {
    productForm?.reset();

    editingProductId = null;

    if (editProductId) editProductId.value = "";

    if (productFormTitle) {
        productFormTitle.textContent = "Add New Product";
    }

    if (saveProductBtn) {
        saveProductBtn.innerHTML = `
            <i class="fa-solid fa-floppy-disk"></i>
            Save Product
        `;
    }

    document.querySelectorAll(".productSize").forEach(input => {
        input.checked = false;
    });

    if (productEnabled) productEnabled.checked = true;
    if (productImages) productImages.value = "";
    if (multiImagePreview) multiImagePreview.innerHTML = "";
}

document.getElementById("resetProductForm")
    ?.addEventListener("click", resetForm);

/* =========================================
   PRODUCT SEARCH AND FILTER
========================================= */

adminProductSearch?.addEventListener("input", renderAllProducts);
adminCategoryFilter?.addEventListener("change", renderAllProducts);
adminStatusFilter?.addEventListener("change", renderAllProducts);

/* =========================================
   ORDER STATISTICS
========================================= */

function renderOrderStatistics() {
    const entries = getOrderEntries();

    const values = {
        totalOrders: entries.length,

        pendingOrders: entries.filter(
            ([id, order]) =>
                (order.status || "order_placed") === "order_placed"
        ).length,

        shippedOrders: entries.filter(
            ([id, order]) => order.status === "shipped"
        ).length,

        deliveredOrders: entries.filter(
            ([id, order]) => order.status === "delivered"
        ).length
    };

    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });
}

/* =========================================
   ORDER TABLE
========================================= */

function renderOrders() {
    const table = document.getElementById("adminOrdersTable");

    if (!table) return;

    const search = (
        document.getElementById("adminOrderSearch")?.value || ""
    ).toLowerCase().trim();

    const filter = (
        document.getElementById("adminOrderStatusFilter")?.value || "all"
    );

    const filtered = getOrderEntries().filter(([id, order]) => {
        const customer = order.customer || {};
        const product = order.product || {};

        const searchable = [
            id,
            order.trackingId,
            customer.name,
            customer.email,
            customer.mobile,
            product.name
        ].join(" ").toLowerCase();

        const status = order.status || "order_placed";

        return searchable.includes(search) &&
            (filter === "all" || status === filter);
    });

    const count = document.getElementById("adminOrderCount");

    if (count) {
        count.textContent = filtered.length + " ORDERS";
    }

    if (!filtered.length) {
        table.innerHTML = `
            <tr>
                <td colspan="6" class="empty-table">
                    No orders found.
                </td>
            </tr>
        `;
        return;
    }

    table.innerHTML = filtered.map(([id, order]) => {
        const customer = order.customer || {};
        const product = order.product || {};
        const payment = order.payment || {};
        const status = order.status || "order_placed";

        return `
            <tr>
                <td>
                    <strong>${escapeHTML(order.trackingId || id)}</strong>
                    <small>${formatDate(order.createdAt)}</small>
                </td>

                <td>
                    <strong>${escapeHTML(customer.name || "-")}</strong>
                    <small>${escapeHTML(customer.mobile || "-")}</small>
                </td>

                <td>
                    <strong>${escapeHTML(product.name || "-")}</strong>
                    <small>Quantity: ${Number(product.quantity || 1)}</small>
                </td>

                <td>
                    ${formatPrice(
                        order.pricing?.total ?? payment.amount ?? 0
                    )}
                </td>

                <td>
                    <span class="order-status-badge ${getOrderStatusClass(status)}">
                        ${escapeHTML(getOrderStatus(order))}
                    </span>
                </td>

                <td>
                    <button type="button"
                        class="admin-view-order-btn"
                        data-open-order="${escapeHTML(id)}">
                        <i class="fa-solid fa-eye"></i>
                        VIEW
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

/* =========================================
   ORDER SEARCH AND FILTER
========================================= */

document.getElementById("adminOrderSearch")
    ?.addEventListener("input", renderOrders);

document.getElementById("adminOrderStatusFilter")
    ?.addEventListener("change", renderOrders);

/* =========================================
   ORDER DETAILS
========================================= */

function viewOrderDetails(id) {
    const order = orders[id];

    if (!order) {
        showToast("Order not found.", "error");
        return;
    }

    selectedOrderId = id;

    const customer = order.customer || {};
    const product = order.product || {};
    const payment = order.payment || {};
    const pricing = order.pricing || {};

    const details = document.getElementById("adminOrderDetails");

    if (!details) {
        showToast("Order details HTML is missing.", "error");
        return;
    }

    details.innerHTML = `
        <div class="admin-order-details-grid">

            <div class="admin-order-detail-item">
                <span>ORDER ID</span>
                <strong>${escapeHTML(id)}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>TRACKING ID</span>
                <strong>${escapeHTML(order.trackingId || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>ORDER DATE</span>
                <strong>${formatDate(order.createdAt)}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>ORDER STATUS</span>
                <strong>${escapeHTML(getOrderStatus(order))}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>CUSTOMER NAME</span>
                <strong>${escapeHTML(customer.name || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>MOBILE</span>
                <strong>${escapeHTML(customer.mobile || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>EMAIL</span>
                <strong>${escapeHTML(customer.email || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>PRODUCT</span>
                <strong>${escapeHTML(product.name || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>QUANTITY / SIZE</span>
                <strong>
                    ${Number(product.quantity || 1)}
                    / ${escapeHTML(product.size || "N/A")}
                </strong>
            </div>

            <div class="admin-order-detail-item">
                <span>TOTAL AMOUNT</span>
                <strong>${formatPrice(pricing.total ?? payment.amount ?? 0)}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>PAYMENT METHOD</span>
                <strong>${escapeHTML(payment.method || "-")}</strong>
            </div>

            <div class="admin-order-detail-item">
                <span>TRANSACTION ID</span>
                <strong>
                    ${escapeHTML(
                        payment.transactionId ||
                        customer.transactionId ||
                        "-"
                    )}
                </strong>
            </div>

            <div class="admin-order-detail-item">
                <span>PAYMENT STATUS</span>
                <strong>${escapeHTML(payment.status || "-")}</strong>
            </div>

        </div>

        <div class="admin-order-address">
            <span>DELIVERY ADDRESS</span>
            <p>
                ${escapeHTML(customer.address || "-")}<br>
                ${escapeHTML(customer.city || "")},
                ${escapeHTML(customer.country || "")}
            </p>
        </div>

        <div class="admin-order-address">
            <span>CANCELLATION REASON</span>
            <p>${escapeHTML(order.cancellationReason || "Not cancelled")}</p>
        </div>
    `;

    const statusSelect = document.getElementById("adminOrderStatus");

    if (statusSelect) {
        statusSelect.value = order.status || "order_placed";
    }

    const reason = document.getElementById("cancelOrderDescription");

    if (reason) {
        reason.value = order.cancellationReason || "";
    }

    updateCancelFieldVisibility();

    document.getElementById("adminOrderModal")
        ?.classList.add("active");
}

/* =========================================
   CANCEL REASON VISIBILITY
========================================= */

function updateCancelFieldVisibility() {
    const status = document.getElementById("adminOrderStatus")?.value;
    const group = document.getElementById("cancelDescriptionGroup");

    if (group) {
        group.hidden = status !== "cancelled";
    }
}

document.getElementById("adminOrderStatus")
    ?.addEventListener("change", updateCancelFieldVisibility);

/* =========================================
   CLOSE ORDER MODAL
========================================= */

function closeOrderModal() {
    document.getElementById("adminOrderModal")
        ?.classList.remove("active");

    selectedOrderId = null;
}

document.getElementById("closeAdminOrderModal")
    ?.addEventListener("click", closeOrderModal);

document.getElementById("adminOrderModal")
    ?.addEventListener("click", event => {
        if (event.target.id === "adminOrderModal") {
            closeOrderModal();
        }
    });

/* =========================================
   UPDATE ORDER STATUS
========================================= */

async function saveOrderStatus() {
    if (!selectedOrderId) {
        showToast("Select an order first.", "error");
        return;
    }

    const order = orders[selectedOrderId];

    if (!order) {
        showToast("Order not found.", "error");
        return;
    }

    const status = document.getElementById("adminOrderStatus")?.value;

    const reason = (
        document.getElementById("cancelOrderDescription")?.value || ""
    ).trim();

    const trackingId = order.trackingId;

    if (!ORDER_STATUSES[status]) {
        showToast("Invalid status.", "error");
        return;
    }

    if (!trackingId) {
        showToast("Order tracking ID is missing.", "error");
        return;
    }

    if (status === "cancelled" && !reason) {
        showToast("Cancellation description is required.", "error");
        return;
    }

    const oldStatus = order.status || "order_placed";

    if (oldStatus === "delivered" && status !== "delivered") {
        showToast("Delivered order cannot be changed.", "error");
        return;
    }

    if (oldStatus === "cancelled" && status !== "cancelled") {
        showToast("Cancelled order cannot be reopened.", "error");
        return;
    }

    if (status === oldStatus) {
        showToast("This order already has this status.");
        return;
    }

    if (status !== "cancelled") {
        const oldIndex = STATUS_ORDER.indexOf(oldStatus);
        const newIndex = STATUS_ORDER.indexOf(status);

        if (newIndex === -1 || oldIndex === -1) {
            showToast("Invalid order status transition.", "error");
            return;
        }

        if (newIndex !== oldIndex + 1) {
            showToast("Complete the previous stage first.", "error");
            return;
        }
    }

    const button = document.getElementById("saveOrderStatus");
    const oldButtonText = button?.innerHTML;

    if (button) {
        button.disabled = true;
        button.textContent = "UPDATING...";
    }

    const now = Date.now();

    const historyData = {
        status,
        label: ORDER_STATUSES[status],
        timestamp: now
    };

    if (status === "cancelled") {
        historyData.reason = reason;
    }

    const updates = {};

    updates[`shopOrders/${selectedOrderId}/status`] = status;
    updates[`shopOrders/${selectedOrderId}/updatedAt`] = now;

    updates[`shopOrders/${selectedOrderId}/tracking/${status}`] =
        historyData;

    if (status === "payment_verified") {
        updates[`shopOrders/${selectedOrderId}/payment/status`] =
            "verified";
    }

    updates[`orderTracking/${trackingId}/orderId`] = selectedOrderId;
    updates[`orderTracking/${trackingId}/trackingId`] = trackingId;
    updates[`orderTracking/${trackingId}/status`] = status;
    updates[`orderTracking/${trackingId}/updatedAt`] = now;

    updates[`orderTracking/${trackingId}/history/${status}`] =
        historyData;

    if (status === "cancelled") {
        updates[`shopOrders/${selectedOrderId}/cancellationReason`] =
            reason;

        updates[`orderTracking/${trackingId}/cancellationReason`] =
            reason;
    } else {
        updates[`shopOrders/${selectedOrderId}/cancellationReason`] = null;
        updates[`orderTracking/${trackingId}/cancellationReason`] = null;
    }

    try {
        await update(ref(db), updates);

        showToast("Order status updated successfully.");
        closeOrderModal();

    } catch (error) {
        console.error("ORDER UPDATE ERROR:", error);

        showToast(
            (error.code || "Firebase Error") + ": " + error.message,
            "error"
        );

    } finally {
        if (button) {
            button.disabled = false;
            button.innerHTML = oldButtonText;
        }
    }
}

document.getElementById("saveOrderStatus")
    ?.addEventListener("click", saveOrderStatus);

/* =========================================
   ORDER TABLE VIEW BUTTON
========================================= */

document.addEventListener("click", event => {
    const button = event.target.closest("[data-open-order]");

    if (!button) return;

    viewOrderDetails(button.dataset.openOrder);
});

/* =========================================
   PAGE NAVIGATION
========================================= */

function openPage(pageId) {
    const target = document.getElementById(pageId);

    if (!target) {
        console.warn("ADMIN PAGE NOT FOUND:", pageId);
        return;
    }

    document.querySelectorAll(".admin-page").forEach(page => {
        page.classList.remove("active");
    });

    target.classList.add("active");

    document.querySelectorAll(".nav-link[data-page]").forEach(link => {
        link.classList.toggle(
            "active",
            link.dataset.page === pageId
        );
    });

    const titles = {
        dashboard: "Dashboard",
        products: "All Products",
        "add-product": "Product Management",
        categories: "Categories",
        featured: "Featured Products",
        inventory: "Inventory",
        orders: "Orders Management"
    };

    const pageTitle = document.getElementById("pageTitle");

    if (pageTitle) {
        pageTitle.textContent = titles[pageId] || "Shop Admin";
    }

    document.getElementById("sidebar")
        ?.classList.remove("open");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (pageId === "orders") {
        renderOrders();
        renderOrderStatistics();
    }
}
/* =========================================
   SIDEBAR LINKS
========================================= */

document.querySelectorAll(".nav-link[data-page]").forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();
        openPage(link.dataset.page);
    });
});

/* =========================================
   DASHBOARD QUICK BUTTONS
========================================= */

document.querySelectorAll("[data-open-page]").forEach(button => {
    button.addEventListener("click", () => {
        openPage(button.dataset.openPage);
    });
});

/* =========================================
   MOBILE MENU
========================================= */

document.getElementById("menuToggle")
    ?.addEventListener("click", () => {
        document.getElementById("sidebar")
            ?.classList.toggle("open");
    });

/* =========================================
   ESCAPE KEY
========================================= */

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeOrderModal();
    }
});

/* =========================================
   INITIALIZE ADMIN
========================================= */

showAdminLogin();

console.log("GT ESPORTS SHOP ADMIN READY");

/* =========================================
   END GT ESPORTS SHOP ADMIN
========================================= */
