
/* =====================================================
   GT ESPORTS INDIA — SHOP JAVASCRIPT
   PART 1 / 3
   FIREBASE + PRODUCTS + GALLERY + PRODUCT CARDS
===================================================== */

import {
    initializeApp,
    getApps
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
    getDatabase,
    ref,
    onValue,
    push,
    set,
    get
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-database.js";

/* ================= FIREBASE CONFIG ================= */

const firebaseConfig = {
    apiKey: "AIzaSyAxxvbQlbvqtedhoicrijzAlljIjKeejWw",
    authDomain: "grind-treager.firebaseapp.com",
    databaseURL: "https://grind-treager-default-rtdb.firebaseio.com",
    projectId: "grind-treager",
    storageBucket: "grind-treager.firebasestorage.app",
    messagingSenderId: "236334920342",
    appId: "1:236334920342:web:5ae959f81b41541f5608b7"
};

const app = getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig);

const db = getDatabase(app);

/* ================= DATABASE PATHS ================= */

const PRODUCTS_PATH = "shopProducts";
const ORDERS_PATH = "shopOrders";
const TRACKING_PATH = "orderTracking";
const SETTINGS_PATH = "shopSettings";

/* ================= PAYMENT SETTINGS ================= */

let paymentSettings = {
    upiId: "Q019241922@ybl",
    qrImage: "assets/image/upi-qr.png",
    paymentName: "GT ESPORTS INDIA",
    deliveryCharge: 0
};

/* ================= STATE ================= */

let allProducts = [];
let filteredProducts = [];

let selectedCategory = "all";
let searchQuery = "";

let selectedProduct = null;
let selectedGalleryIndex = 0;
let modalQuantity = 1;

let buyNowProduct = null;
let buyNowQuantity = 1;
let buyNowSize = "";

let cart = loadCart();
let toastTimer = null;

/* ================= DOM HELPERS ================= */

function getElement(id) {
    return document.getElementById(id);
}

function formatPrice(value) {
    return "₹" + Number(value || 0).toLocaleString("en-IN");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function getProductStock(product) {
    return Math.max(0, Number(product.stock ?? 0));
}

function getProductPrice(product) {
    return Math.max(0, Number(product.price ?? 0));
}

function getProductOriginalPrice(product) {
    return Math.max(0, Number(product.originalPrice ?? 0));
}

function getProductCategory(product) {
    return String(product.category || "other").toLowerCase().trim();
}

function isProductAvailable(product) {
    return product.enabled !== false &&
        product.active !== false &&
        getProductStock(product) > 0;
}

function isProductFeatured(product) {
    return product.featured === true;
}

/* ================= PRODUCT IMAGES ================= */

function getProductImages(product) {
    let images = [];

    if (Array.isArray(product.images)) {
        images = product.images;
    } else if (typeof product.images === "string") {
        images = product.images.split(/\r?\n/);
    }

    if (!images.length && product.image) {
        images = [product.image];
    }

    return [...new Set(
        images
            .filter(url => typeof url === "string")
            .map(url => url.trim())
            .filter(Boolean)
    )];
}

function getProductImage(product) {
    return getProductImages(product)[0] || "assets/images/logo.png";
}

/* ================= TOAST ================= */

function showToast(message) {
    const toast = getElement("shopToast");
    const text = getElement("shopToastText");

    if (!toast || !text) {
        console.log(message);
        return;
    }

    text.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

/* ================= CART STORAGE ================= */

function loadCart() {
    try {
        const saved = localStorage.getItem("gtShopCart");
        const parsed = saved ? JSON.parse(saved) : [];
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error("Cart loading error:", error);
        return [];
    }
}

function saveCart() {
    try {
        localStorage.setItem("gtShopCart", JSON.stringify(cart));
    } catch (error) {
        console.error("Cart saving error:", error);
        showToast("Unable to save cart");
    }
}

/* ================= FIREBASE PRODUCTS ================= */

function loadProducts() {
    const productGrid = getElement("shopProductGrid");

    if (productGrid) {
        productGrid.innerHTML = `
            <div class="shop-loading">
                <div class="loading-spinner"></div>
                <span>LOADING PRODUCTS...</span>
            </div>
        `;
    }

    onValue(
        ref(db, PRODUCTS_PATH),

        snapshot => {
            const data = snapshot.val();

            allProducts = [];

            if (data && typeof data === "object") {
                Object.entries(data).forEach(([id, product]) => {
                    if (!product || typeof product !== "object") return;
                    if (product.enabled === false) return;

                    allProducts.push({
                        ...product,
                        id
                    });
                });
            }

            allProducts.sort((a, b) =>
                Number(isProductFeatured(b)) -
                Number(isProductFeatured(a))
            );

            cart = cart.filter(item => {
                const product = allProducts.find(p => p.id === item.id);
                return product && isProductAvailable(product);
            });

            saveCart();
            renderProducts();
            updateCartUI();
            updateHeroProduct();
        },

        error => {
            console.error("Firebase product error:", error);

            if (productGrid) {
                productGrid.innerHTML = `
                    <div class="shop-empty">
                        <h3>UNABLE TO LOAD PRODUCTS</h3>
                        <p>Check your internet connection and Firebase read permissions.</p>
                        <button type="button" id="retryShopProducts">
                            RETRY
                        </button>
                    </div>
                `;
            }

            showToast("Unable to load shop products");
        }
    );
}

document.addEventListener("click", event => {
    if (event.target.closest("#retryShopProducts")) {
        loadProducts();
    }
});

/* ================= PAYMENT SETTINGS ================= */

function loadPaymentSettings() {
    onValue(
        ref(db, SETTINGS_PATH),

        snapshot => {
            const settings = snapshot.val() || {};

            paymentSettings = {
                ...paymentSettings,
                ...settings
            };

            paymentSettings.deliveryCharge =
                Math.max(0, Number(paymentSettings.deliveryCharge || 0));

            updateCartTotals();

            if (buyNowProduct) {
                renderCheckoutPayment();
                updateCheckoutTotal();
            }
        },

        error => {
            console.error("Payment settings error:", error);
            showToast("Unable to load payment settings");
        }
    );
}

/* ================= HERO PRODUCT ================= */

function updateHeroProduct() {
    const heroImage = getElement("heroProductImage");
    if (!heroImage) return;

    const featured = allProducts.find(product =>
        isProductFeatured(product) && isProductAvailable(product)
    );

    if (featured) {
        heroImage.src = getProductImage(featured);
        heroImage.alt = featured.name || "GT Merchandise";
    }
}

/* ================= FILTER PRODUCTS ================= */

function filterProducts() {
    filteredProducts = allProducts.filter(product => {
        const category = getProductCategory(product);

        const matchesCategory =
            selectedCategory === "all" ||
            category === selectedCategory;

        const name = String(product.name || "").toLowerCase();
        const description = String(product.description || "").toLowerCase();

        const matchesSearch =
            name.includes(searchQuery) ||
            description.includes(searchQuery) ||
            category.includes(searchQuery);

        return matchesCategory && matchesSearch;
    });

    renderProductCards();
}

function renderProducts() {
    filterProducts();
}

/* ================= PRODUCT CARDS ================= */

function renderProductCards() {
    const grid = getElement("shopProductGrid");
    const count = getElement("productCount");
    const empty = getElement("shopEmptyState");

    if (!grid) return;

    if (count) {
        count.textContent = filteredProducts.length + " PRODUCTS";
    }

    if (!filteredProducts.length) {
        grid.innerHTML = "";
        if (empty) empty.hidden = false;
        return;
    }

    if (empty) empty.hidden = true;

    grid.innerHTML = filteredProducts.map(product => {
        const price = getProductPrice(product);
        const originalPrice = getProductOriginalPrice(product);
        const stock = getProductStock(product);
        const images = getProductImages(product);
        const soldOut = stock <= 0;

        const discount = originalPrice > price && originalPrice > 0
            ? Math.round((originalPrice - price) / originalPrice * 100)
            : 0;

        let badge = "";

        if (soldOut) {
            badge = `<span class="product-badge sold-out">SOLD OUT</span>`;
        } else if (discount > 0) {
            badge = `<span class="product-badge sale">${discount}% OFF</span>`;
        } else if (isProductFeatured(product)) {
            badge = `<span class="product-badge">FEATURED</span>`;
        }

        return `
            <article class="shop-product-card"
                data-id="${escapeHTML(product.id)}">

                <div class="product-image-wrap">
                    <img
                        src="${escapeHTML(images[0] || "assets/images/logo.png")}"
                        alt="${escapeHTML(product.name || "GT Product")}"
                        loading="lazy">

                    ${badge}

                    ${images.length > 1
                        ? `<span class="product-image-count">${images.length} PHOTOS</span>`
                        : ""}

                    <button
                        type="button"
                        class="product-view-btn"
                        data-view-product="${escapeHTML(product.id)}"
                        aria-label="View product">
                        <i class="ri-eye-line"></i>
                    </button>
                </div>

                <div class="product-info">
                    <span class="product-category">
                        ${escapeHTML(product.category || "Merchandise")}
                    </span>

                    <h3 class="product-name">
                        ${escapeHTML(product.name || "GT Product")}
                    </h3>

                    <div class="product-price">
                        <strong>${formatPrice(price)}</strong>
                        ${originalPrice > price
                            ? `<del>${formatPrice(originalPrice)}</del>`
                            : ""}
                    </div>

                    <div class="product-stock ${soldOut ? "out-stock" : "in-stock"}">
                        ${soldOut ? "OUT OF STOCK" : stock + " AVAILABLE"}
                    </div>

                    <button
                        type="button"
                        class="product-add-btn"
                        data-add-product="${escapeHTML(product.id)}"
                        ${soldOut ? "disabled" : ""}>
                        <i class="ri-shopping-bag-3-line"></i>
                        ${soldOut ? "OUT OF STOCK" : "VIEW DETAILS"}
                    </button>

                
                </div>
            </article>
        `;
    }).join("");
}

/* ================= CATEGORY FILTER ================= */

getElement("productCategories")?.addEventListener("click", event => {
    const button = event.target.closest(".shop-category");
    if (!button) return;

    selectedCategory = button.dataset.category || "all";

    getElement("productCategories")
        .querySelectorAll(".shop-category")
        .forEach(item => item.classList.remove("active"));

    button.classList.add("active");
    renderProducts();
});

/* ================= SEARCH ================= */

getElement("productSearch")?.addEventListener("input", event => {
    searchQuery = event.target.value.toLowerCase().trim();
    renderProducts();
});

/* ================= PRODUCT GALLERY ================= */

function renderProductGallery() {
    if (!selectedProduct) return;

    const images = getProductImages(selectedProduct);
    const image = getElement("modalProductImage");
    const dots = getElement("modalImageDots");
    const counter = getElement("modalImageCounter");

    if (!image) return;

    if (!images.length) {
        image.src = "assets/images/logo.png";
        return;
    }

    selectedGalleryIndex = Math.max(
        0,
        Math.min(selectedGalleryIndex, images.length - 1)
    );

    image.src = images[selectedGalleryIndex];
    image.alt = selectedProduct.name || "Product";

    if (counter) {
        counter.textContent =
            `${selectedGalleryIndex + 1} / ${images.length}`;
    }

    if (dots) {
        dots.innerHTML = images.map((url, index) => `
            <button
                type="button"
                class="gallery-dot ${index === selectedGalleryIndex ? "active" : ""}"
                data-gallery-index="${index}"
                aria-label="Show image ${index + 1}">
            </button>
        `).join("");
    }

    const previous = getElement("galleryPrevious");
    const next = getElement("galleryNext");

    if (previous) previous.disabled = images.length <= 1;
    if (next) next.disabled = images.length <= 1;
}

function changeGalleryImage(direction) {
    if (!selectedProduct) return;

    const images = getProductImages(selectedProduct);
    if (images.length <= 1) return;

    selectedGalleryIndex =
        (selectedGalleryIndex + direction + images.length) % images.length;

    renderProductGallery();
}

getElement("galleryPrevious")?.addEventListener("click", () => {
    changeGalleryImage(-1);
});

getElement("galleryNext")?.addEventListener("click", () => {
    changeGalleryImage(1);
});

getElement("modalImageDots")?.addEventListener("click", event => {
    const button = event.target.closest("[data-gallery-index]");
    if (!button) return;

    selectedGalleryIndex = Number(button.dataset.galleryIndex);
    renderProductGallery();
});

/* ================= MOBILE SWIPE ================= */

const galleryArea = getElement("productGallery");
let touchStartX = 0;

galleryArea?.addEventListener("touchstart", event => {
    touchStartX = event.changedTouches[0].clientX;
}, { passive: true });

galleryArea?.addEventListener("touchend", event => {
    const difference = event.changedTouches[0].clientX - touchStartX;

    if (Math.abs(difference) < 45) return;

    changeGalleryImage(difference < 0 ? 1 : -1);
}, { passive: true });

/* =====================================================
   GT ESPORTS INDIA — SHOP JAVASCRIPT
   PART 2 / 3
   PRODUCT MODAL + CART + BUY NOW + UPI CHECKOUT
===================================================== */

/* ================= PRODUCT MODAL ================= */

function openProductModal(productId) {
    const product = allProducts.find(item => item.id === productId);
    if (!product) return;

    selectedProduct = product;
    selectedGalleryIndex = 0;
    modalQuantity = 1;

    const stock = getProductStock(product);

    renderProductGallery();

    getElement("modalProductCategory").textContent =
        product.category || "MERCHANDISE";

    getElement("modalProductName").textContent =
        product.name || "GT Product";

    getElement("modalProductPrice").textContent =
        formatPrice(getProductPrice(product));

    const originalPrice = getProductOriginalPrice(product);

    getElement("modalOriginalPrice").textContent =
        originalPrice > getProductPrice(product)
            ? formatPrice(originalPrice)
            : "";

    getElement("modalProductDescription").textContent =
        product.description || "Official GT ESPORTS INDIA merchandise.";

    getElement("modalProductStock").textContent =
        stock > 0 ? stock + " AVAILABLE" : "OUT OF STOCK";

    getElement("modalQuantity").textContent = "1";

    const sizeSection = getElement("productVariantSection");
    const sizeSelect = getElement("modalProductSize");

    const hasSizes =
        Array.isArray(product.sizes) && product.sizes.length > 0;

    if (sizeSection) {
        sizeSection.style.display = hasSizes ? "block" : "none";
    }

    if (sizeSelect) {
        sizeSelect.innerHTML = `<option value="">Select Size</option>`;

        if (hasSizes) {
            product.sizes.forEach(size => {
                const option = document.createElement("option");
                option.value = String(size);
                option.textContent = String(size);
                sizeSelect.appendChild(option);
            });
        }
    }

    const addButton = getElement("modalAddToCart");
    const buyButton = getElement("modalBuyNow");

    if (addButton) {
        addButton.disabled = stock <= 0;
        addButton.innerHTML = stock > 0
            ? '<i class="ri-shopping-bag-3-line"></i> ADD TO CART'
            : "OUT OF STOCK";
    }

    if (buyButton) {
        buyButton.disabled = stock <= 0;
        buyButton.innerHTML = stock > 0
            ? '<i class="ri-flashlight-line"></i> BUY NOW'
            : "OUT OF STOCK";
    }

    getElement("productModal")?.classList.add("active");
    document.body.classList.add("modal-open");
}

function closeProductModal() {
    getElement("productModal")?.classList.remove("active");

    if (
        !getElement("cartDrawer")?.classList.contains("active") &&
        !getElement("buyNowModal")?.classList.contains("active") &&
        !getElement("orderSuccessModal")?.classList.contains("active")
    ) {
        document.body.classList.remove("modal-open");
    }
}

getElement("closeProductModal")?.addEventListener("click", closeProductModal);

getElement("productModal")?.addEventListener("click", event => {
    if (event.target === getElement("productModal")) {
        closeProductModal();
    }
});
function updateModalQuantityPrice() {
    if (!selectedProduct) return;

    const price = getProductPrice(selectedProduct);
    const originalPrice = getProductOriginalPrice(selectedProduct);

    getElement("modalProductPrice").textContent =
        formatPrice(price * modalQuantity);

    getElement("modalOriginalPrice").textContent =
        originalPrice > price
            ? formatPrice(originalPrice * modalQuantity)
            : "";

    getElement("modalQuantity").textContent = modalQuantity;
}
/* ================= MODAL QUANTITY ================= */

/* ================= MODAL QUANTITY ================= */

getElement("modalQuantityMinus")?.addEventListener("click", () => {
    if (modalQuantity > 1) {
        modalQuantity--;
        updateModalQuantityPrice();
    }
});

getElement("modalQuantityPlus")?.addEventListener("click", () => {
    if (!selectedProduct) return;
    
    if (modalQuantity < getProductStock(selectedProduct)) {
        modalQuantity++;
        updateModalQuantityPrice();
    } else {
        showToast("Maximum stock reached");
    }
});

/* ================= CART OPEN / CLOSE ================= */

function openCart() {
    getElement("cartDrawer")?.classList.add("active");
    getElement("cartOverlay")?.classList.add("active");
    document.body.classList.add("modal-open");
}

function closeCart() {
    getElement("cartDrawer")?.classList.remove("active");
    getElement("cartOverlay")?.classList.remove("active");

    if (
        !getElement("productModal")?.classList.contains("active") &&
        !getElement("buyNowModal")?.classList.contains("active")
    ) {
        document.body.classList.remove("modal-open");
    }
}

getElement("openCartBtn")?.addEventListener("click", openCart);
getElement("closeCartBtn")?.addEventListener("click", closeCart);
getElement("cartOverlay")?.addEventListener("click", closeCart);

/* ================= CART UI ================= */

function updateCartUI() {
    saveCart();
    renderCartItems();
    updateCartCount();
    updateCartTotals();
}

function updateCartCount() {
    const totalItems = cart.reduce(
        (sum, item) => sum + Number(item.quantity || 0),
        0
    );

    if (getElement("headerCartCount")) {
        getElement("headerCartCount").textContent = totalItems;
    }
}

function updateCartTotals() {
    const subtotal = cart.reduce(
        (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 0),
        0
    );

    const delivery = Number(paymentSettings.deliveryCharge || 0);

    if (getElement("cartSubtotal")) {
        getElement("cartSubtotal").textContent = formatPrice(subtotal);
    }

    if (getElement("cartDelivery")) {
        getElement("cartDelivery").textContent =
            delivery ? formatPrice(delivery) : "Calculated at checkout";
    }

    if (getElement("cartTotal")) {
        getElement("cartTotal").textContent =
            formatPrice(subtotal + delivery);
    }
}

/* ================= RENDER CART ================= */

function renderCartItems() {
    const container = getElement("cartItems");
    if (!container) return;

    if (!cart.length) {
        container.innerHTML = `
            <div class="cart-empty">
                <i class="ri-shopping-bag-3-line"></i>
                <h3>YOUR BAG IS EMPTY</h3>
                <p>Explore the GT ESPORTS collection.</p>
                <button type="button" id="continueShopping">
                    EXPLORE SHOP
                </button>
            </div>
        `;
        return;
    }

    container.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image">
                <img
                    src="${escapeHTML(item.image || "assets/images/logo.png")}"
                    alt="${escapeHTML(item.name)}">
            </div>

            <div class="cart-item-info">
                <h4>${escapeHTML(item.name)}</h4>

                ${item.size
                    ? `<span>SIZE: ${escapeHTML(item.size)}</span><br>`
                    : ""}

                <span>${formatPrice(item.price)} × ${item.quantity}</span>

<strong class="cart-item-total">
    ${formatPrice(item.price * item.quantity)}
</strong>

                <div class="cart-item-quantity">
                    <button
                        type="button"
                        data-cart-action="decrease"
                        data-id="${escapeHTML(item.id)}"
                        data-size="${escapeHTML(item.size || "")}">
                        -
                    </button>

                    <span>${item.quantity}</span>

                    <button
                        type="button"
                        data-cart-action="increase"
                        data-id="${escapeHTML(item.id)}"
                        data-size="${escapeHTML(item.size || "")}">
                        +
                    </button>
                </div>
            </div>

            <button
                type="button"
                class="cart-item-remove"
                data-cart-action="remove"
                data-id="${escapeHTML(item.id)}"
                data-size="${escapeHTML(item.size || "")}">
                <i class="ri-delete-bin-line"></i>
            </button>
        </div>
    `).join("");
}

/* ================= CART ADD FUNCTION ================= */

function addProductToCart(product, quantity = 1, size = "") {
    if (!product || !isProductAvailable(product)) {
        showToast("Product is unavailable");
        return false;
    }

    const stock = getProductStock(product);

    const existing = cart.find(item =>
        item.id === product.id && item.size === size
    );

    const currentQuantity = existing ? existing.quantity : 0;

    if (currentQuantity + quantity > stock) {
        showToast("Not enough stock available");
        return false;
    }

    if (existing) {
        existing.quantity += quantity;
    } else {
        cart.push({
            id: product.id,
            name: product.name || "GT Product",
            image: getProductImage(product),
            price: getProductPrice(product),
            quantity,
            size
        });
    }

    updateCartUI();
    showToast("Product added to cart");
    return true;
}

/* ================= CART BUTTON ACTIONS ================= */

getElement("modalAddToCart")?.addEventListener("click", () => {
    if (!selectedProduct) return;

    const hasSizes =
        Array.isArray(selectedProduct.sizes) &&
        selectedProduct.sizes.length > 0;

    const size = hasSizes
        ? getElement("modalProductSize")?.value || ""
        : "";

    if (hasSizes && !size) {
        showToast("Please select a size");
        return;
    }

    if (addProductToCart(selectedProduct, modalQuantity, size)) {
        closeProductModal();
    }
});

getElement("cartItems")?.addEventListener("click", event => {
    if (event.target.closest("#continueShopping")) {
        closeCart();
        return;
    }

    const button = event.target.closest("[data-cart-action]");
    if (!button) return;

    const id = button.dataset.id;
    const size = button.dataset.size || "";
    const action = button.dataset.cartAction;

    const index = cart.findIndex(item =>
        item.id === id && item.size === size
    );

    if (index < 0) return;

    const item = cart[index];
    const product = allProducts.find(p => p.id === id);

    if (action === "increase") {
        const stock = product ? getProductStock(product) : 0;

        if (item.quantity < stock) {
            item.quantity++;
        } else {
            showToast("Maximum stock reached");
        }
    } else if (action === "decrease") {
        item.quantity--;

        if (item.quantity <= 0) {
            cart.splice(index, 1);
        }
    } else if (action === "remove") {
        cart.splice(index, 1);
        showToast("Product removed");
    }

    updateCartUI();
});

/* ================= PRODUCT GRID ACTIONS ================= */

getElement("shopProductGrid")?.addEventListener("click", event => {
    const viewButton = event.target.closest("[data-view-product]");
    const addButton = event.target.closest("[data-add-product]");
    const buyButton = event.target.closest("[data-buy-now]");

    if (viewButton) {
        openProductModal(viewButton.dataset.viewProduct);
        return;
    }

    if (addButton) {
        openProductModal(addButton.dataset.addProduct);
        return;
    }

    if (buyButton) {
        openBuyNowPopup(buyButton.dataset.buyNow);
    }
});

/* ================= MODAL BUY NOW ================= */

getElement("modalBuyNow")?.addEventListener("click", () => {
    if (!selectedProduct) return;

    const hasSizes =
        Array.isArray(selectedProduct.sizes) &&
        selectedProduct.sizes.length > 0;

    const size = hasSizes
        ? getElement("modalProductSize")?.value || ""
        : "";

    if (hasSizes && !size) {
        showToast("Please select a size");
        return;
    }

    openBuyNowPopup(selectedProduct.id, modalQuantity, size);
});

/* ================= OPEN BUY NOW ================= */

function openBuyNowPopup(productId, quantity = 1, size = "") {
    const product = allProducts.find(p => p.id === productId);

    if (!product || !isProductAvailable(product)) {
        showToast("Product is unavailable");
        return;
    }

    if (quantity > getProductStock(product)) {
        showToast("Not enough stock available");
        return;
    }

    buyNowProduct = product;
    buyNowQuantity = quantity;
    buyNowSize = size;

    const popup = getElement("buyNowModal");

    if (!popup) {
        showToast("Checkout popup HTML not found");
        return;
    }

    const form = getElement("buyNowForm");
    form?.reset();

    // Restore country default after reset.
    if (getElement("checkoutCountry")) {
        getElement("checkoutCountry").value = "India";
    }

    renderCheckoutProduct();
    renderCheckoutPayment();
    updateCheckoutTotal();

    popup.classList.add("active");
    document.body.classList.add("modal-open");

    closeProductModal();
}

function closeBuyNowPopup() {
    getElement("buyNowModal")?.classList.remove("active");
    buyNowProduct = null;

    if (
        !getElement("productModal")?.classList.contains("active") &&
        !getElement("cartDrawer")?.classList.contains("active") &&
        !getElement("orderSuccessModal")?.classList.contains("active")
    ) {
        document.body.classList.remove("modal-open");
    }
}

getElement("closeBuyNow")?.addEventListener("click", closeBuyNowPopup);

getElement("buyNowModal")?.addEventListener("click", event => {
    if (event.target === getElement("buyNowModal")) {
        closeBuyNowPopup();
    }
});

/* ================= CHECKOUT PRODUCT ================= */

function renderCheckoutProduct() {
    if (!buyNowProduct) return;

    const container = getElement("checkoutProductDetails");
    if (!container) return;

    const images = getProductImages(buyNowProduct);

    container.innerHTML = `
        <div class="checkout-product">
            <img
                src="${escapeHTML(images[0] || "assets/images/logo.png")}"
                alt="${escapeHTML(buyNowProduct.name)}">

            <div>
                <h3>${escapeHTML(buyNowProduct.name)}</h3>
                <p>Category: ${escapeHTML(buyNowProduct.category || "Merchandise")}</p>
                <p>Quantity: ${buyNowQuantity}</p>
                ${buyNowSize ? `<p>Size: ${escapeHTML(buyNowSize)}</p>` : ""}
                <strong>${formatPrice(getProductPrice(buyNowProduct) * buyNowQuantity)}</strong>
            </div>
        </div>
    `;
}

/* ================= CHECKOUT PAYMENT / QR ================= */

function renderCheckoutPayment() {
    const qrContainer = getElement("checkoutQR");
    const upi = getElement("checkoutUPI");
    const paymentName = getElement("checkoutPaymentName");

    if (qrContainer) {
        const qrPath = String(paymentSettings.qrImage || "").trim();

        if (qrPath) {
            qrContainer.innerHTML = `
                <img
                    id="checkoutQRImage"
                    src="${escapeHTML(qrPath)}"
                    alt="GT ESPORTS UPI QR Code">
            `;
        } else {
            qrContainer.innerHTML = `
                <p class="qr-missing">
                    ADD YOUR UPI QR IMAGE IN SHOP SETTINGS
                </p>
            `;
        }
    }

    if (upi) {
        upi.textContent = paymentSettings.upiId || "UPI ID NOT SET";
    }

    if (paymentName) {
        paymentName.textContent =
            paymentSettings.paymentName || "GT ESPORTS INDIA";
    }

    // Add copy button automatically if HTML doesn't already contain it.
    const upiDetails = document.querySelector(".checkout-upi-details");

    if (upiDetails && !getElement("copyCheckoutUPI")) {
        const copyButton = document.createElement("button");

        copyButton.type = "button";
        copyButton.id = "copyCheckoutUPI";
        copyButton.innerHTML =
            '<i class="ri-file-copy-line"></i> COPY UPI ID';

        upiDetails.appendChild(copyButton);

        copyButton.addEventListener("click", copyUPI);
    }
}

/* ================= COPY UPI ================= */

async function copyUPI() {
    const upiId = String(paymentSettings.upiId || "").trim();

    if (!upiId) {
        showToast("UPI ID is not configured");
        return;
    }

    try {
        await navigator.clipboard.writeText(upiId);
        showToast("UPI ID copied successfully");
    } catch (error) {
        showToast("Unable to copy UPI ID");
    }
}

getElement("copyCheckoutUPI")?.addEventListener("click", copyUPI);

/* ================= CHECKOUT TOTAL ================= */

function updateCheckoutTotal() {
    if (!buyNowProduct) return;

    const subtotal =
        getProductPrice(buyNowProduct) * buyNowQuantity;

    const delivery =
        Number(paymentSettings.deliveryCharge || 0);

    const total = subtotal + delivery;

    if (getElement("checkoutSubtotal")) {
        getElement("checkoutSubtotal").textContent = formatPrice(subtotal);
    }

    if (getElement("checkoutDelivery")) {
        getElement("checkoutDelivery").textContent = formatPrice(delivery);
    }

    if (getElement("checkoutTotal")) {
        getElement("checkoutTotal").textContent = formatPrice(total);
    }
}

/* =====================================================
   GT ESPORTS INDIA — SHOP JAVASCRIPT
   PART 3 / 3
   ORDER SUBMISSION + TRACKING + INITIALIZATION
===================================================== */

/* ================= TRACKING ID GENERATOR ================= */

function generateTrackingId() {
    const random = Math.random()
        .toString(36)
        .substring(2, 8)
        .toUpperCase();

    const time = Date.now().toString(36).toUpperCase();

    return "GT-" + time + "-" + random;
}

/* ================= CUSTOMER DETAILS ================= */

function getCustomerDetails() {
    const name = getElement("checkoutName")?.value.trim() || "";
    const email = getElement("checkoutEmail")?.value.trim() || "";
    const mobile = getElement("checkoutMobile")?.value.trim() || "";
    const country = getElement("checkoutCountry")?.value.trim() || "";
    const city = getElement("checkoutCity")?.value.trim() || "";
    const address = getElement("checkoutAddress")?.value.trim() || "";
    const transactionId =
        getElement("checkoutTransactionId")?.value.trim() || "";

    if (
        !name ||
        !email ||
        !mobile ||
        !country ||
        !city ||
        !address ||
        !transactionId
    ) {
        throw new Error("Please fill all required fields");
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("Enter a valid email address");
    }

    if (!/^[0-9]{10}$/.test(mobile)) {
        throw new Error("Enter a valid 10 digit mobile number");
    }

    if (!/^[A-Za-z0-9-]{6,40}$/.test(transactionId)) {
        throw new Error("Enter a valid transaction ID / UTR");
    }

    if (!paymentSettings.upiId || !paymentSettings.qrImage) {
        throw new Error("Please configure your UPI ID and QR image in Firebase");
    }

    return {
        name,
        email,
        mobile,
        country,
        city,
        address,
        transactionId
    };
}

/* ================= SUBMIT ORDER ================= */

getElement("buyNowForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!buyNowProduct) {
        showToast("No product selected");
        return;
    }

    const submitButton = getElement("submitBuyNow");

    if (!submitButton) {
        showToast("Submit button not found");
        return;
    }

    const oldHTML = submitButton.innerHTML;

    submitButton.disabled = true;
    submitButton.innerHTML = "SUBMITTING ORDER...";

    try {
        const customer = getCustomerDetails();

        if (!isProductAvailable(buyNowProduct)) {
            throw new Error("Product is no longer available");
        }

        if (buyNowQuantity > getProductStock(buyNowProduct)) {
            throw new Error("Requested quantity is unavailable");
        }

        const trackingId = generateTrackingId();
        const orderRef = push(ref(db, ORDERS_PATH));
        const orderId = orderRef.key;

        const subtotal =
            getProductPrice(buyNowProduct) * buyNowQuantity;

        const delivery =
            Number(paymentSettings.deliveryCharge || 0);

        const total = subtotal + delivery;

        const now = Date.now();

        const orderData = {
            orderId,
            trackingId,

            product: {
                productId: buyNowProduct.id,
                name: buyNowProduct.name || "GT Product",
                image: getProductImage(buyNowProduct),
                images: getProductImages(buyNowProduct),
                price: getProductPrice(buyNowProduct),
                quantity: buyNowQuantity,
                size: buyNowSize
            },

            customer,

            payment: {
                method: "UPI",
                upiId: paymentSettings.upiId,
                transactionId: customer.transactionId,
                amount: total,
                status: "pending_verification"
            },

            pricing: {
                subtotal,
                delivery,
                total
            },

            status: "order_placed",

            tracking: {
                order_placed: {
                    status: "Order Submitted",
                    timestamp: now
                }
            },

            createdAt: now,
            updatedAt: now
        };

        // Save full order.
        await set(orderRef, orderData);
// Save tracking information separately.
await set(ref(db, TRACKING_PATH + "/" + trackingId), {
    orderId,
    trackingId,
    
    product: {
        productId: buyNowProduct.id,
        name: buyNowProduct.name || "GT Product",
        price: getProductPrice(buyNowProduct),
        quantity: buyNowQuantity,
        size: buyNowSize,
        image: getProductImage(buyNowProduct)
    },
    
    pricing: {
        subtotal,
        delivery,
        total
    },
    
    status: "order_placed",
    
    history: {
        order_placed: {
            status: "order_placed",
            label: "Order Submitted",
            timestamp: now
        }
    },
    
    createdAt: now,
    updatedAt: now
});

        showOrderSuccess(trackingId);

    } catch (error) {
        console.error("ORDER SUBMISSION ERROR:", error);
        showToast(error.message || "Order submission failed");

    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = oldHTML;
    }
});

/* ================= ORDER SUCCESS ================= */

function showOrderSuccess(trackingId) {
    closeBuyNowPopup();

    const popup = getElement("orderSuccessModal");

    if (!popup) {
        showToast("Order submitted. Tracking ID: " + trackingId);
        return;
    }

    const trackingElement = getElement("generatedTrackingId");

    if (trackingElement) {
        trackingElement.textContent = trackingId;
    }

    popup.classList.add("active");
    document.body.classList.add("modal-open");
}

/* ================= COPY TRACKING ID ================= */

async function copyTrackingId() {
    const id = getElement("generatedTrackingId")?.textContent.trim();

    if (!id) return;

    try {
        await navigator.clipboard.writeText(id);
        showToast("Tracking ID copied");
    } catch (error) {
        showToast("Unable to copy tracking ID");
    }
}

getElement("copyTrackingId")?.addEventListener(
    "click",
    copyTrackingId
);

/* ================= CLOSE SUCCESS ================= */

getElement("closeOrderSuccess")?.addEventListener("click", () => {
    getElement("orderSuccessModal")?.classList.remove("active");

    if (
        !getElement("productModal")?.classList.contains("active") &&
        !getElement("cartDrawer")?.classList.contains("active") &&
        !getElement("buyNowModal")?.classList.contains("active")
    ) {
        document.body.classList.remove("modal-open");
    }
});


/* ================= LIVE ORDER TRACKING ================= */

let unsubscribeOrderTracking = null;

getElement("trackOrderForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const trackingId = (
        getElement("trackingIdInput")?.value || ""
    ).trim().toUpperCase();

    const result = getElement("trackingResult");

    if (!trackingId) {
        showToast("Enter your tracking ID");
        return;
    }

    if (unsubscribeOrderTracking) {
        unsubscribeOrderTracking();
        unsubscribeOrderTracking = null;
    }

    if (result) {
        result.innerHTML = "<p>Searching order...</p>";
    }

    const statusSteps = [
        ["order_placed", "Order Submitted"],
        ["payment_verified", "Payment Confirmed"],
        ["processing", "Processing"],
        ["shipped", "Shipped"],
        ["delivered", "Delivered"]
    ];

    const statusDescriptions = {
        order_placed: "Your order has been received.",
        payment_verified: "Your payment has been confirmed.",
        processing: "Your order is being prepared.",
        shipped: "Your order is on its way.",
        delivered: "Your order has been delivered."
    };

    const trackingRef = ref(
        db,
        TRACKING_PATH + "/" + trackingId
    );

    unsubscribeOrderTracking = onValue(
        trackingRef,
        snapshot => {
            if (!snapshot.exists()) {
                if (result) {
                    result.innerHTML = `
                        <p class="tracking-error">
                            Order not found. Check your Tracking ID.
                        </p>
                    `;
                }
                return;
            }

            const data = snapshot.val() || {};
            const currentStatus = data.status || "order_placed";
            const history = data.history || {};

            const cancelled = currentStatus === "cancelled";

            const currentIndex = statusSteps.findIndex(
                step => step[0] === currentStatus
            );

            const timeline = statusSteps.map((step, index) => {
                const key = step[0];
                const label = step[1];
                const entry = history[key];

                const completed = currentIndex >= 0 ?
    index <= currentIndex :
    Boolean(entry);

const current = key === currentStatus;

                const timestamp = Number(entry?.timestamp || 0);

                return `
                    <div class="tracking-step
                        ${completed ? "completed" : ""}
                        ${current ? "current" : ""}">

                        <div class="tracking-step-marker">
                            ${completed
                                ? '<i class="fa-solid fa-check"></i>'
                                : index + 1}
                        </div>

                        <div class="tracking-step-content">
                            <h4>${label}</h4>

                            <p>
                                ${completed
                                    ? statusDescriptions[key]
                                    : "Waiting for previous stage."}
                            </p>

                            ${timestamp
                                ? `<small>${new Date(timestamp).toLocaleString("en-IN")}</small>`
                                : ""}
                        </div>
                    </div>
                `;
            }).join("");

            const latestTimestamp = Number(
                data.updatedAt || data.createdAt || 0
            );

            result.innerHTML = `
                <div class="tracking-card">

                    <h3>GT ESPORTS ORDER TRACKING</h3>

                    <div class="tracking-id">
                        TRACKING ID:
                        <strong>${escapeHTML(data.trackingId || trackingId)}</strong>
                    </div>

                    <div class="tracking-current-status">
                        ${escapeHTML(
                            cancelled ? "Order Cancelled" :
                            statusSteps[currentIndex]?.[1] || currentStatus
                        )}
                    </div>

                    <div class="tracking-product-info">
    <p><strong>Order ID:</strong>
        ${escapeHTML(data.orderId || "N/A")}
    </p>

    <p><strong>Product:</strong>
        ${escapeHTML(data.product?.name || "N/A")}
    </p>

    <p><strong>Price:</strong>
        ₹${Number(data.product?.price || 0).toLocaleString("en-IN")}
    </p>

    <p><strong>Quantity:</strong>
        ${Number(data.product?.quantity || 1)}
    </p>

    <p><strong>Size:</strong>
        ${escapeHTML(data.product?.size || "N/A")}
    </p>
</div>

                    <div class="tracking-timeline">
                        ${timeline}
                    </div>

                    ${cancelled ? `
                        <div class="tracking-cancelled">
                            <h4>Order Cancelled</h4>
                            <p>${escapeHTML(
                                data.cancellationReason ||
                                "Please contact GT ESPORTS INDIA."
                            )}</p>
                        </div>
                    ` : ""}

                    <p class="tracking-last-updated">
                        Last Updated:
                        ${latestTimestamp
                            ? new Date(latestTimestamp).toLocaleString("en-IN")
                            : "Not available"}
                    </p>

                </div>
            `;
        },
        error => {
            console.error("LIVE TRACKING ERROR:", error);

            if (result) {
                result.innerHTML = `
                    <p class="tracking-error">
                        Unable to track order. Please try again.
                    </p>
                `;
            }
        }
    );
});

/* ================= MOBILE NAVIGATION ================= */

getElement("mobileMenuBtn")?.addEventListener("click", () => {
    getElement("mobileNavigation")?.classList.toggle("active");
});

getElement("mobileNavigation")?.addEventListener("click", event => {
    if (event.target.closest("a")) {
        getElement("mobileNavigation")?.classList.remove("active");
    }
});

/* ================= CART CHECKOUT BUTTON ================= */

getElement("checkoutBtn")?.addEventListener("click", () => {
    if (!cart.length) {
        showToast("Your shopping bag is empty");
        return;
    }

    showToast("Please select BUY NOW on a product to checkout");
});

/* ================= KEYBOARD CONTROLS ================= */

document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
        closeProductModal();
        closeCart();
        closeBuyNowPopup();

        getElement("orderSuccessModal")?.classList.remove("active");

        document.body.classList.remove("modal-open");
    }

    if (
        getElement("productModal")?.classList.contains("active") &&
        (event.key === "ArrowLeft" || event.key === "ArrowRight")
    ) {
        changeGalleryImage(
            event.key === "ArrowRight" ? 1 : -1
        );
    }
});

/* ================= INITIALIZE SHOP ================= */

updateCartUI();

loadProducts();

loadPaymentSettings();

console.log("GT ESPORTS INDIA SHOP INITIALIZED");
