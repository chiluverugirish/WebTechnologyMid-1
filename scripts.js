/**
 * Fruits Market - JavaScript Application
 * Handles dynamic loading of products, cart functionality, filtering, and sorting
 */

(function () {
  // Configuration
  const DATA_URL = 'fruits.json';
  
  // Application state
  let products = [];      // All products from JSON
  let filtered = [];      // Filtered products for display
  let cart = {};          // Cart items: {productId: quantity}

  // DOM element references
  const productsGrid = document.getElementById('productsGrid');
  const typeFilter = document.getElementById('typeFilter');
  const sortSelect = document.getElementById('sortSelect');
  const clearFilters = document.getElementById('clearFilters');

  /**
   * Ensure cart UI elements exist (for fruits.html page compatibility)
   */
  function ensureCartUI() {
    // Create cart offcanvas if it doesn't exist
    if (!document.getElementById('cartCanvas')) {
      const cartHTML = `
        <div class="offcanvas offcanvas-end" tabindex="-1" id="cartCanvas" aria-labelledby="cartCanvasLabel">
          <div class="offcanvas-header">
            <h5 id="cartCanvasLabel">Your Cart 🛒</h5>
            <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close"></button>
          </div>
          <div class="offcanvas-body d-flex flex-column">
            <div id="cartItems" class="list-group mb-3"></div>
            <div class="mt-auto">
              <div class="d-flex justify-content-between fw-bold mb-2">
                <span>Total Amount</span>
                <span id="cartTotal">₹0</span>
              </div>
              <div class="d-grid">
                <button class="btn btn-success">Checkout</button>
              </div>
            </div>
          </div>
        </div>`;
      document.body.insertAdjacentHTML('beforeend', cartHTML);
    }

    // Create toast notification if it doesn't exist
    if (!document.getElementById('liveToast')) {
      const toastHTML = `
        <div class="position-fixed bottom-0 end-0 p-3" style="z-index: 1080">
          <div id="liveToast" class="toast align-items-center text-bg-success border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
              <div class="toast-body">Item added to cart</div>
              <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
          </div>
        </div>`;
      document.body.insertAdjacentHTML('beforeend', toastHTML);
    }
  }

  /**
   * Fetch product data from JSON file
   */
  function fetchData() {
    return fetch(DATA_URL)
      .then(response => {
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
      })
      .catch(error => {
        console.error('Error loading fruits data:', error);
        throw error;
      });
  }

  /**
   * Populate the type filter dropdown with available fruit types
   */
  function populateTypeFilter(items) {
    if (!typeFilter) return;
    
    // Get unique fruit types and sort them
    const types = Array.from(new Set(items.map(product => product.type))).sort();
    
    // Build options HTML
    const optionsHTML = types.map(type => 
      `<option value="${type}">${type}</option>`
    ).join('');
    
    // Update the dropdown
    typeFilter.innerHTML = `<option value="all">Filter by Type</option>${optionsHTML}`;
  }

  /**
   * Render products in the grid layout
   */
  function renderProducts(items) {
    if (!productsGrid) return;
    
    // Generate HTML for all product cards
    const cardsHTML = items.map(product => createProductCardHTML(product)).join('');
    productsGrid.innerHTML = cardsHTML;
    
    // Attach event listeners to the newly created elements
    attachProductEventListeners();
  }

  /**
   * Create HTML for a single product card with flip animation
   */
  function createProductCardHTML(product) {
    return `
      <div class="col-6 col-md-4 col-lg-3">
        <div class="card h-100 shadow-sm flip-card">
          <!-- Flip card container for hover effect -->
          <div class="flip-inner">
            <!-- Front of card: Product image -->
            <div class="flip-front">
              <img src="${product.image || 'https://via.placeholder.com/300x300?text=No+Image'}" 
                   class="product-image card-img-top" 
                   alt="${product.name}"
                   onerror="this.src='https://via.placeholder.com/300x300?text=No+Image'">
            </div>
            <!-- Back of card: Product description -->
            <div class="flip-back d-flex align-items-center justify-content-center p-3">
              <small class="text-center text-muted">
                ${product.description || `Fresh ${product.name} - delicious and nutritious!`}
              </small>
            </div>
          </div>
          
          <!-- Card body with product details -->
          <div class="card-body">
            <h6 class="card-title mb-1">${product.name}</h6>
            <small class="text-muted d-block">${product.type}</small>
            
            <!-- Star rating display -->
            <div class="rating-stars my-2">
              ${createStarRating(product.rating || 0)}
            </div>
            
            <!-- Price and like button row -->
            <div class="d-flex justify-content-between align-items-center mt-2">
              <span class="fw-bold text-danger">₹${product.price}</span>
              <button class="btn btn-sm btn-outline-danger like-btn" data-id="${product.id}">
                ❤️ <span class="like-count">${product.favorite || 0}</span>
              </button>
            </div>
          </div>
          
          <!-- Card footer with add to cart button -->
          <div class="card-footer bg-transparent border-0 pt-0">
            <button class="btn btn-success w-100 btn-sm add-to-cart" data-id="${product.id}">
              Add to Cart
            </button>
          </div>
        </div>
      </div>`;
  }

  /**
   * Create star rating HTML
   */
  function createStarRating(rating) {
    let starsHTML = '';
    for (let i = 1; i <= 5; i++) {
      starsHTML += `<span class="text-warning">${i <= rating ? '★' : '☆'}</span>`;
    }
    return starsHTML;
  }

  /**
   * Attach event listeners to product cards
   */
  function attachProductEventListeners() {
    // Add to cart button listeners
    document.querySelectorAll('.add-to-cart').forEach(button => {
      button.addEventListener('click', handleAddToCart);
    });

    // Like button listeners
    document.querySelectorAll('.like-btn').forEach(button => {
      button.addEventListener('click', handleLikeClick);
    });
  }

  /**
   * Apply filters and sorting to products
   */
  function applyFilters() {
    const selectedType = typeFilter ? typeFilter.value : 'all';
    const selectedSort = sortSelect ? sortSelect.value : 'default';
    
    // Start with all products
    filtered = [...products];
    
    // Apply type filter
    if (selectedType && selectedType !== 'all') {
      filtered = filtered.filter(product => product.type === selectedType);
    }
    
    // Apply sorting
    switch (selectedSort) {
      case 'name-asc':
        filtered.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'price-asc':
        filtered.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filtered.sort((a, b) => b.price - a.price);
        break;
      default:
        // Keep original order
        break;
    }
    
    // Re-render products with applied filters
    renderProducts(filtered);
  }

  /**
   * Handle add to cart button click
   */
  function handleAddToCart(event) {
    const productId = event.currentTarget.dataset.id;
    const product = products.find(p => String(p.id) === String(productId));
    
    if (!product) return;
    
    // Add to cart (increment quantity)
    cart[productId] = (cart[productId] || 0) + 1;
    
    // Save cart to localStorage
    saveCart();
    
    // Update cart UI
    updateCartUI();
    
    // Show toast notification
    showToast(`${product.name} added to cart`);
  }

  /**
   * Handle like button click
   */
  function handleLikeClick(event) {
    const productId = parseInt(event.currentTarget.dataset.id);
    const product = products.find(p => p.id === productId);
    
    if (!product) return;
    
    // Increment favorite count
    product.favorite = (product.favorite || 0) + 1;
    
    // Update the display count
    const likeCountSpan = event.currentTarget.querySelector('.like-count');
    if (likeCountSpan) {
      likeCountSpan.textContent = product.favorite;
    }
  }

  /**
   * Save cart to localStorage
   */
  function saveCart() {
    localStorage.setItem('fm_cart', JSON.stringify(cart));
  }

  /**
   * Load cart from localStorage
   */
  function loadCart() {
    try {
      cart = JSON.parse(localStorage.getItem('fm_cart')) || {};
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      cart = {};
    }
  }

  /**
   * Update cart UI elements
   */
  function updateCartUI() {
    // Update cart item count in navbar
    const totalItems = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
    const cartCountElements = document.querySelectorAll('#cartCount, #cartCountTop');
    cartCountElements.forEach(element => {
      if (element) element.textContent = totalItems;
    });

    // Update cart items list
    const cartItemsContainer = document.getElementById('cartItems');
    if (!cartItemsContainer) return;

    // Clear existing items
    cartItemsContainer.innerHTML = '';
    
    let totalAmount = 0;

    // Add each cart item
    Object.keys(cart).forEach(productId => {
      const quantity = cart[productId];
      const product = products.find(p => String(p.id) === String(productId));
      
      if (!product) return;

      const itemTotal = product.price * quantity;
      totalAmount += itemTotal;

      // Create cart item HTML
      const cartItemHTML = `
        <div class="list-group-item d-flex align-items-center">
          <img src="${product.image}" alt="${product.name}" 
               width="50" height="50" class="me-3 rounded">
          <div class="flex-grow-1">
            <div class="fw-bold">${product.name}</div>
            <small class="text-muted">₹${product.price} × ${quantity}</small>
          </div>
          <div class="text-end">
            <div class="fw-bold">₹${itemTotal}</div>
            <button class="btn btn-link btn-sm text-danger p-0 remove-item" 
                    data-id="${productId}">Remove</button>
          </div>
        </div>`;
      
      cartItemsContainer.insertAdjacentHTML('beforeend', cartItemHTML);
    });

    // Update total amount
    const cartTotalElement = document.getElementById('cartTotal');
    if (cartTotalElement) {
      cartTotalElement.textContent = `₹${totalAmount}`;
    }

    // Attach remove item listeners
    document.querySelectorAll('.remove-item').forEach(button => {
      button.addEventListener('click', (event) => {
        const productId = event.currentTarget.dataset.id;
        delete cart[productId];
        saveCart();
        updateCartUI();
      });
    });
  }

  /**
   * Show toast notification
   */
  function showToast(message) {
    const toastElement = document.getElementById('liveToast');
    if (!toastElement) return;

    // Update toast message
    const toastBody = toastElement.querySelector('.toast-body');
    if (toastBody) {
      toastBody.textContent = message;
    }

    // Show the toast
    const toast = new bootstrap.Toast(toastElement);
    toast.show();
  }

  /**
   * Initialize the application
   */
  function initializeApp() {
    // Ensure cart UI elements exist
    ensureCartUI();
    
    // Load cart from localStorage
    loadCart();
    
    // Fetch and load product data
    fetchData()
      .then(data => {
        products = data.products || [];
        
        // Populate filter dropdown
        populateTypeFilter(products);
        
        // Handle URL parameters for direct type filtering
        try {
          const urlParams = new URLSearchParams(window.location.search);
          const typeParam = urlParams.get('type');
          
          if (typeParam && typeFilter) {
            const decodedType = decodeURIComponent(typeParam);
            const matchingOption = Array.from(typeFilter.options).find(option => 
              option.value.toLowerCase() === decodedType.toLowerCase() ||
              option.text.toLowerCase() === decodedType.toLowerCase()
            );
            
            if (matchingOption) {
              typeFilter.value = matchingOption.value;
            }
          }
        } catch (error) {
          console.error('Error processing URL parameters:', error);
        }
        
        // Apply initial filters and render products
        applyFilters();
        
        // Update cart UI
        updateCartUI();
      })
      .catch(error => {
        console.error('Failed to initialize app:', error);
        
        // Show error message to user
        if (productsGrid) {
          productsGrid.innerHTML = `
            <div class="col-12">
              <div class="alert alert-danger" role="alert">
                <h4 class="alert-heading">Error Loading Products</h4>
                <p>We're having trouble loading the fruit catalog. Please refresh the page or try again later.</p>
              </div>
            </div>`;
        }
      });
  }

  /**
   * Attach event listeners for filters and controls
   */
  function attachFilterEventListeners() {
    // Type filter change listener
    if (typeFilter) {
      typeFilter.addEventListener('change', applyFilters);
    }

    // Sort filter change listener
    if (sortSelect) {
      sortSelect.addEventListener('change', applyFilters);
    }

    // Clear filters button listener
    if (clearFilters) {
      clearFilters.addEventListener('click', () => {
        if (sortSelect) sortSelect.value = 'default';
        if (typeFilter) typeFilter.value = 'all';
        applyFilters();
      });
    }
  }

  // Initialize the application when DOM is loaded
  document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    attachFilterEventListeners();
  });

  // Also initialize if DOM is already loaded
  if (document.readyState === 'loading') {
    // DOM is still loading, wait for DOMContentLoaded
  } else {
    // DOM is already loaded
    initializeApp();
    attachFilterEventListeners();
  }

})();
