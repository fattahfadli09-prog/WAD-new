// ============================================
// BUYER APP - WITH FIREBASE INTEGRATION
// ============================================

// Global State
let buyerProfile = {
    name: '',
    phone: '',
    address: ''
};
let currentCheckoutData = null;

// ============================================
// SECURITY: HTML SANITIZATION
// ============================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// DOM Elements
const buyerInput = document.getElementById('buyerInput');
const sendBtn = document.getElementById('sendBtn');
const buyerMessages = document.getElementById('buyerMessages');

// Load buyer profile from localStorage
function loadBuyerProfile() {
    const saved = localStorage.getItem('buyerProfile');
    if (saved) {
        buyerProfile = JSON.parse(saved);
        document.getElementById('buyerName').value = buyerProfile.name || '';
        document.getElementById('buyerPhone').value = buyerProfile.phone || '';
        document.getElementById('buyerAddress').value = buyerProfile.address || '';
    }
}

// ============================================
// BUYER PROFILE MODAL
// ============================================
function showBuyerProfile() {
    document.getElementById('profileModal').style.display = 'flex';
}

function closeBuyerProfile() {
    document.getElementById('profileModal').style.display = 'none';
}

function saveBuyerProfile() {
    buyerProfile = {
        name: document.getElementById('buyerName').value.trim(),
        phone: document.getElementById('buyerPhone').value.trim(),
        address: document.getElementById('buyerAddress').value.trim()
    };

    if (!buyerProfile.name || !buyerProfile.phone || !buyerProfile.address) {
        alert('⚠️ All fields must be filled!');
        return;
    }

    localStorage.setItem('buyerProfile', JSON.stringify(buyerProfile));
    alert('✅ Profile saved successfully!');
    closeBuyerProfile();
}

function resetBuyerProfile() {
    const confirmReset = confirm('⚠️ RESET PROFILE?\n\nAll your profile data will be deleted:\n- Name\n- Phone Number\n- Address\n\nThis action cannot be undone.\n\nContinue?');

    if (!confirmReset) {
        return;
    }

    // Clear from localStorage
    localStorage.removeItem('buyerProfile');
    
    // Reset global variable
    buyerProfile = {
        name: '',
        phone: '',
        address: ''
    };

    // Clear form fields
    document.getElementById('buyerName').value = '';
    document.getElementById('buyerPhone').value = '';
    document.getElementById('buyerAddress').value = '';

    alert('✅ Profile has been reset!\n\nPlease fill in a new profile before checkout.');
}

// ============================================
// HELPER: Close Orders and Open Profile
// ============================================
function closeOrdersAndOpenProfile() {
    // Switch to Chat view first
    document.getElementById('chatContainer').style.display = 'block';
    document.getElementById('ordersContainer').style.display = 'none';
    
    // Update active nav items
    document.querySelectorAll('.sidebar .nav-item').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.sidebar .nav-item')[0].classList.add('active');
    document.querySelectorAll('.bottom-nav .nav-item').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.bottom-nav .nav-item')[0].classList.add('active');
    
    // Open profile modal
    document.getElementById('profileModal').style.display = 'flex';
}

// ============================================
// BUYER: SEND MESSAGE
// ============================================
function sendMessage() {
    const text = buyerInput.value.trim();
    if (!text) return;

    console.log('📤 Sending message:', text);

    buyerInput.value = '';

    const welcomeMessage = document.querySelector('.welcome-message');
    if (welcomeMessage) {
        welcomeMessage.remove();
    }

    const messageDiv = document.createElement('div');
    messageDiv.className = 'user-message';
    messageDiv.innerHTML = `<div class="user-bubble">${escapeHtml(text)}</div>`;
    buyerMessages.appendChild(messageDiv);

    const messageId = 'msg_' + Date.now();

    const placeholderContainer = document.createElement('div');
    placeholderContainer.className = 'placeholders-container';
    placeholderContainer.id = `placeholders-${messageId}`;

    for (let i = 0; i < 4; i++) {
        const placeholder = document.createElement('div');
        placeholder.className = 'bot-message';
        placeholder.innerHTML = `
            <div class="avatar">🏪</div>
            <div class="bubble placeholder-bubble" id="placeholder-${messageId}-${i}">
                <div class="placeholder-dots">
                    <span></span><span></span><span></span>
                </div>
                <span class="placeholder-text">Waiting for Seller ${i + 1}...</span>
            </div>
        `;
        placeholderContainer.appendChild(placeholder);
    }

    buyerMessages.appendChild(placeholderContainer);
    buyerMessages.scrollTop = buyerMessages.scrollHeight;

    rtdb.ref('messages/' + messageId).set({
        text: text,
        timestamp: Date.now(),
        buyerProfile: buyerProfile
    }).then(() => {
        console.log('✅ Message sent to Firebase');
        listenForSellerResponses(messageId);
    }).catch((error) => {
        console.error('❌ Error sending message:', error);
        alert('⚠️ Failed to send message. Check your internet connection.');
    });
}

sendBtn.addEventListener('click', sendMessage);
buyerInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// ============================================
// LISTEN FOR SELLER RESPONSES
// ============================================
function listenForSellerResponses(messageId) {
    rtdb.ref('responses/' + messageId).on('child_added', (snapshot) => {
        const responseData = snapshot.val();
        console.log('📥 Received seller response:', responseData);
        const slotIndex = responseData.sellerNum - 1;
        fillPlaceholder(messageId, slotIndex, responseData);
    });

    rtdb.ref('responses/' + messageId).on('child_removed', (snapshot) => {
        const responseData = snapshot.val();
        console.log('🗑️ Seller removed response:', responseData);
        const slotIndex = responseData.sellerNum - 1;
        removePlaceholder(messageId, slotIndex);
    });
}

// ============================================
// FILL PLACEHOLDER WITH SELLER RESPONSE
// ============================================
function fillPlaceholder(messageId, slotIndex, responseData) {
    const placeholder = document.getElementById(`placeholder-${messageId}-${slotIndex}`);

    if (!placeholder) {
        console.error(`❌ Placeholder not found for message ${messageId} slot ${slotIndex}`);
        return;
    }

    console.log(`🎨 Filling placeholder ${slotIndex}`);

    placeholder.className = 'bubble filled-bubble';
    placeholder.innerHTML = `
        <div class="response-header">
            <span class="seller-badge">${responseData.sellerName}</span>
            <span class="response-time">${new Date(responseData.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
        </div>
        <div class="product-info">
            <div class="product-name">📦 ${responseData.product}</div>
            <div class="product-details">
                <span class="price">💰 Rp ${responseData.price.toLocaleString('id-ID')}</span>
                <span class="stock">📊 Stock: ${responseData.stock}</span>
            </div>
            <div class="seller-contact">
                📞 ${responseData.sellerPhone} | 📍 ${responseData.sellerLocation}
            </div>
        </div>
        <button class="checkout-btn" data-slot="${slotIndex}" data-response='${JSON.stringify(responseData).replace(/'/g, "&#39;")}'>
            🛒 Checkout
        </button>
    `;

    const checkoutBtn = placeholder.querySelector('.checkout-btn');
    if (checkoutBtn) {
        checkoutBtn.addEventListener('click', function () {
            const response = JSON.parse(this.dataset.response.replace(/&#39;/g, "'"));
            openCheckout(slotIndex, response);
        });
    }

    console.log(`✅ Placeholder ${slotIndex} filled!`);
}

// ============================================
// REMOVE PLACEHOLDER
// ============================================
function removePlaceholder(messageId, slotIndex) {
    const placeholder = document.getElementById(`placeholder-${messageId}-${slotIndex}`);

    if (!placeholder) {
        console.error(`❌ Placeholder not found for message ${messageId} slot ${slotIndex}`);
        return;
    }

    console.log(`🗑️ Removing placeholder ${slotIndex}`);

    placeholder.className = 'bubble placeholder-bubble';
    placeholder.innerHTML = `
        <div class="placeholder-dots">
            <span></span><span></span><span></span>
        </div>
        <span class="placeholder-text">Waiting for Seller ${slotIndex + 1}...</span>
    `;

    console.log(`✅ Placeholder ${slotIndex} restored to waiting state!`);
}

// ============================================
// CHECKOUT MODAL
// ============================================
function openCheckout(slotIndex, responseData) {
    console.log('🛒 Opening checkout with data:', responseData);

    if (!responseData) {
        alert('⚠️ Product data is invalid. Please refresh the page and try again.');
        return;
    }

    if (!responseData.product || !responseData.price || !responseData.sellerName) {
        alert('⚠️ Product data is incomplete. Please try again.');
        return;
    }

    if (!buyerProfile.name || !buyerProfile.phone || !buyerProfile.address) {
        alert('⚠️ Please complete your profile first!\n\nClick the "👤 Profile" button in the top right.');
        showBuyerProfile();
        return;
    }

    currentCheckoutData = {
        slotIndex: slotIndex,
        ...responseData
    };

    document.getElementById('checkoutDetails').innerHTML = `
        <div class="checkout-info">
            <h3>Order Details:</h3>
            <p><strong>Seller:</strong> ${escapeHtml(responseData.sellerName)}</p>
            <p><strong>Product:</strong> ${escapeHtml(responseData.product)}</p>
            <p><strong>Unit Price:</strong> Rp ${responseData.price.toLocaleString('id-ID')}</p>
            <p><strong>Available Stock:</strong> ${responseData.stock || 0}</p>
            <hr>
            <p><strong>Buyer:</strong> ${escapeHtml(buyerProfile.name)}</p>
            <p><strong>Phone:</strong> ${escapeHtml(buyerProfile.phone)}</p>
            <p><strong>Address:</strong> ${escapeHtml(buyerProfile.address)}</p>
        </div>
    `;

    document.getElementById('orderQuantity').max = responseData.stock || 0;
    document.getElementById('orderQuantity').value = 1;

    updateCheckoutTotal();

    document.getElementById('checkoutModal').style.display = 'block';
}

function closeCheckout() {
    document.getElementById('checkoutModal').style.display = 'none';
    currentCheckoutData = null;
}

function updateCheckoutTotal() {
    if (!currentCheckoutData || !currentCheckoutData.price) {
        console.error('❌ currentCheckoutData is null or invalid');
        return;
    }

    const quantity = parseInt(document.getElementById('orderQuantity').value) || 1;
    const unitPrice = currentCheckoutData.price;
    const total = unitPrice * quantity;

    document.getElementById('unitPrice').textContent = `Rp ${unitPrice.toLocaleString('id-ID')}`;
    document.getElementById('quantityDisplay').textContent = quantity;
    document.getElementById('totalPrice').textContent = `Rp ${total.toLocaleString('id-ID')}`;
    
    // Update QRIS total if exists
    const qrisTotal = document.getElementById('qrisTotal');
    if (qrisTotal) {
        qrisTotal.textContent = `Rp ${total.toLocaleString('id-ID')}`;
    }
}

function confirmCheckout() {
    if (!currentCheckoutData) {
        alert('⚠️ Checkout data is invalid. Please try again.');
        closeCheckout();
        return;
    }

    if (!currentCheckoutData.product || !currentCheckoutData.price) {
        alert('⚠️ Product data is incomplete. Please try again.');
        closeCheckout();
        return;
    }

    const quantity = parseInt(document.getElementById('orderQuantity').value);
    const paymentMethod = document.querySelector('input[name="payment"]:checked');

    if (!paymentMethod) {
        alert('⚠️ Please select a payment method first!');
        return;
    }

    if (quantity > currentCheckoutData.stock) {
        alert(`⚠️ Insufficient stock! Maximum: ${currentCheckoutData.stock}`);
        return;
    }

    const total = currentCheckoutData.price * quantity;
    const orderId = 'ORD-' + Date.now();
    const timestamp = Date.now();

    const orderData = {
        orderId: orderId,
        timestamp: timestamp,
        status: 'pending',
        buyer: {
            name: buyerProfile.name || 'N/A',
            phone: buyerProfile.phone || 'N/A',
            address: buyerProfile.address || 'N/A'
        },
        seller: {
            sellerNum: currentCheckoutData.sellerNum || 0,
            name: currentCheckoutData.sellerName || 'Unknown Seller',
            phone: currentCheckoutData.sellerPhone || 'N/A',
            location: currentCheckoutData.sellerLocation || 'N/A'
        },
        product: {
            name: currentCheckoutData.product,
            price: currentCheckoutData.price,
            quantity: quantity,
            total: total
        },
        payment: {
            method: paymentMethod.value,
            status: 'pending'
        }
    };

    console.log('Saving order to Firebase:', orderData);

    const ordersRef = rtdb.ref('orders/' + orderId);
    const sellerOrdersRef = rtdb.ref('sellerOrders/seller' + currentCheckoutData.sellerNum + '/' + orderId);

    Promise.all([
        ordersRef.set(orderData),
        sellerOrdersRef.set(orderData)
    ]).then(() => {
        console.log('Order saved to Firebase successfully:', orderId);

        const productName = currentCheckoutData.product;
        const sellerPhone = currentCheckoutData.sellerPhone;
        const sellerLocation = currentCheckoutData.sellerLocation;

        closeCheckout();

        const successDiv = document.createElement('div');
        successDiv.className = 'bot-message';
        
        // Show QRIS info if QRIS payment was selected
        if (paymentMethod.value === 'qris') {
            successDiv.innerHTML = `
                <div class="avatar">✅</div>
                <div class="bubble success-bubble">
                    <strong>🎉 Order Successfully Created!</strong><br><br>
                    <div style="background: rgba(16, 185, 129, 0.2); padding: 10px; border-radius: 8px; margin: 10px 0;">
                        <strong>Order ID:</strong> <span style="font-family: monospace; font-size: 16px;">${orderId}</span>
                    </div>
                    <strong>Order Details:</strong><br>
                    📦 ${escapeHtml(productName)}<br>
                    💰 Rp ${total.toLocaleString('id-ID')} (${quantity}x)<br>
                    💳 QRIS Payment<br>
                    📊 Status: <span style="color: #F59E0B; font-weight: 600;">Waiting for Payment</span><br><br>
                    <div style="background: #1A1A1A; padding: 16px; border-radius: 12px; margin: 16px 0; text-align: center; border: 1px solid #FFD70030;">
                        <div style="margin-bottom: 12px; color: #FFD700; font-weight: 600;">📱 Scan QRIS to Complete Payment</div>
                        <div style="background: white; padding: 16px; border-radius: 12px; display: inline-block;">
                            <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; width: 120px; height: 120px;">
                                <div style="background: #000; width: 100%; height: 100%;"></div>
                                <div style="background: #fff; width: 100%; height: 100%;"></div>
                                <div style="background: #000; width: 100%; height: 100%;"></div>
                                <div style="background: #fff; width: 100%; height: 100%;"></div>
                                <div style="background: #000; width: 100%; height: 100%;"></div>
                                <div style="background: #fff; width: 100%; height: 100%;"></div>
                                <div style="background: #000; width: 100%; height: 100%;"></div>
                                <div style="background: #fff; width: 100%; height: 100%;"></div>
                                <div style="background: #000; width: 100%; height: 100%;"></div>
                            </div>
                        </div>
                        <p style="color: #AAAAAA; font-size: 12px; margin-top: 12px;">Total: Rp ${total.toLocaleString('id-ID')}</p>
                    </div>
                    <strong>Seller will contact you via WhatsApp:</strong><br>
                    📞 ${escapeHtml(sellerPhone)}<br>
                    📍 ${escapeHtml(sellerLocation)}<br><br>
                    <em>Save your Order ID for order tracking!</em>
                </div>
            `;
        } else {
            successDiv.innerHTML = `
                <div class="avatar">✅</div>
                <div class="bubble success-bubble">
                    <strong>🎉 Order Successfully Created!</strong><br><br>
                    <div style="background: rgba(16, 185, 129, 0.2); padding: 10px; border-radius: 8px; margin: 10px 0;">
                        <strong>Order ID:</strong> <span style="font-family: monospace; font-size: 16px;">${orderId}</span>
                    </div>
                    <strong>Order Details:</strong><br>
                    📦 ${escapeHtml(productName)}<br>
                    💰 Rp ${total.toLocaleString('id-ID')} (${quantity}x)<br>
                    💳 ${paymentMethod.value.toUpperCase()}<br>
                    📊 Status: <span style="color: #F59E0B; font-weight: 600;">Waiting for Confirmation</span><br><br>
                    <strong>Seller will contact you via WhatsApp:</strong><br>
                    📞 ${escapeHtml(sellerPhone)}<br>
                    📍 ${escapeHtml(sellerLocation)}<br><br>
                    <em>Save your Order ID for order tracking!</em>
                </div>
            `;
        }
        
        buyerMessages.appendChild(successDiv);
        buyerMessages.scrollTop = buyerMessages.scrollHeight;

        document.querySelectorAll('.checkout-btn').forEach(btn => {
            btn.disabled = true;
            btn.textContent = '✓ Selected';
        });

        setTimeout(() => {
            showContinueShoppingPopup();
        }, 1000);

    }).catch((error) => {
        console.error('Error saving order:', error);
        let errorMsg = '⚠️ Failed to save order.\n\n';
        
        if (error.code === 'PERMISSION_DENIED') {
            errorMsg += 'Error: Permission Denied\n';
            errorMsg += 'Open Firebase Console and set Database Rules to test mode.\n\n';
            errorMsg += 'Rules:\n{\n  "rules": {\n    ".read": true,\n    ".write": true\n  }\n}';
        } else if (!navigator.onLine) {
            errorMsg += 'Error: No internet connection\n';
        } else {
            errorMsg += 'Error: ' + error.message + '\n';
        }
        alert(errorMsg);
    });
}

// ============================================
// ORDER HISTORY
// ============================================
function showOrderHistory() {
    document.getElementById('orderHistoryModal').style.display = 'block';
    loadOrderHistory();
}

function closeOrderHistory() {
    document.getElementById('orderHistoryModal').style.display = 'none';
}

function loadOrderHistory() {
    const orderHistoryList = document.getElementById('orderHistoryList');
    orderHistoryList.innerHTML = '<div style="text-align: center; padding: 20px;">⏳ Loading orders...</div>';

    if (!buyerProfile.phone || !buyerProfile.name) {
        orderHistoryList.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #F59E0B;">
                <div style="font-size: 48px; margin-bottom: 16px;">⚠️</div>
                <div style="font-size: 18px; font-weight: 600; margin-bottom: 8px;">Profile Incomplete</div>
                <div style="font-size: 14px; color: #6B7280; margin-bottom: 20px;">
                    Please complete your profile first to view order history
                </div>
                <button onclick="closeOrdersAndOpenProfile()" 
                    style="background: linear-gradient(135deg, #10B981 0%, #059669 100%); 
                           color: white; border: none; padding: 12px 24px; 
                           border-radius: 8px; cursor: pointer; font-weight: 600;">
                    👤 Complete Profile
                </button>
            </div>
        `;
        return;
    }

    rtdb.ref('orders').orderByChild('buyer/phone').equalTo(buyerProfile.phone).once('value')
        .then((snapshot) => {
            orderHistoryList.innerHTML = '';

            if (!snapshot.exists()) {
                orderHistoryList.innerHTML = '<div style="text-align: center; padding: 20px; color: #6B7280;">📭 No orders yet</div>';
                return;
            }

            const orders = [];
            snapshot.forEach((childSnapshot) => {
                orders.push(childSnapshot.val());
            });

            orders.sort((a, b) => b.timestamp - a.timestamp);

            orders.forEach(order => {
                const orderCard = createOrderCard(order);
                orderHistoryList.appendChild(orderCard);
            });
        })
        .catch((error) => {
            console.error('❌ Error loading orders:', error);
            orderHistoryList.innerHTML = '<div style="text-align: center; padding: 20px; color: #EF4444;">❌ Failed to load orders</div>';
        });
}

function createOrderCard(order) {
    const card = document.createElement('div');
    card.className = 'order-history-card';

    const statusColors = {
        'pending': '#F59E0B',
        'confirmed': '#3B82F6',
        'processing': '#8B5CF6',
        'shipped': '#14B8A6',
        'delivered': '#10B981',
        'cancelled': '#EF4444'
    };

    const statusLabels = {
        'pending': 'Waiting for Confirmation',
        'confirmed': 'Confirmed',
        'processing': 'Processing',
        'shipped': 'Shipped',
        'delivered': 'Completed',
        'cancelled': 'Cancelled'
    };

    const statusColor = statusColors[order.status] || '#6B7280';
    const statusLabel = statusLabels[order.status] || order.status;
    const orderDate = new Date(order.timestamp).toLocaleDateString('en-US', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    card.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 12px;">
            <div>
                <div style="font-family: monospace; font-weight: 600; color: #111827; margin-bottom: 4px;">
                    ${order.orderId}
                </div>
                <div style="font-size: 13px; color: #6B7280;">
                    📅 ${orderDate}
                </div>
            </div>
            <div style="background: ${statusColor}; color: white; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 600;">
                ${statusLabel}
            </div>
        </div>
        <div style="border-top: 1px solid #E5E7EB; padding-top: 12px;">
            <div style="margin-bottom: 8px;">
                <strong>📦 ${order.product.name}</strong>
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 14px; color: #4B5563; margin-bottom: 4px;">
                <span>Quantity: ${order.product.quantity}x</span>
                <span style="font-weight: 600; color: #111827;">Rp ${order.product.total.toLocaleString('id-ID')}</span>
            </div>
            <div style="font-size: 13px; color: #6B7280;">
                🏪 ${order.seller.name} | 📞 ${order.seller.phone}
            </div>
        </div>
    `;

    return card;
}

// ============================================
// CONTINUE SHOPPING POPUP
// ============================================
function showContinueShoppingPopup() {
    const popup = document.createElement('div');
    popup.className = 'modal';
    popup.style.display = 'block';
    popup.innerHTML = `
        <div class="modal-content" style="max-width: 400px; text-align: center;">
            <h2>🎉 Thank You!</h2>
            <p style="margin: 20px 0; color: #4B5563;">
                Your order has been successfully created.<br>
                The seller will contact you soon.
            </p>
            <div style="display: flex; gap: 12px; margin-top: 24px;">
                <button class="modal-btn" onclick="continueShopping()" style="flex: 1; background: linear-gradient(135deg, #10B981 0%, #059669 100%);">
                    🛍️ Continue Shopping
                </button>
                <button class="modal-btn" onclick="closeContinuePopup()" style="flex: 1; background: linear-gradient(135deg, #6B7280 0%, #4B5563 100%);">
                    ❌ Close
                </button>
            </div>
        </div>
    `;
    popup.id = 'continueShoppingPopup';
    document.body.appendChild(popup);
}

function continueShopping() {
    closeContinuePopup();
    buyerInput.focus();
}

function closeContinuePopup() {
    const popup = document.getElementById('continueShoppingPopup');
    if (popup) {
        popup.remove();
    }
}

window.onclick = function (event) {
    if (event.target.className === 'modal') {
        event.target.style.display = 'none';
    }
}

window.addEventListener('beforeunload', () => {
    console.log('🧹 Cleaning up Firebase listeners...');
    if (rtdb) {
        rtdb.ref('messages').off();
        rtdb.ref('responses').off();
        rtdb.ref('orders').off();
    }
});

function focusChat() {
    buyerInput.focus();
    document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
    document.querySelector('.nav-item').classList.add('active');
}

// Initialize
loadBuyerProfile();
console.log('✅ Buyer App initialized with your new Firebase!');