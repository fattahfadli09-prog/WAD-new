// ============================================
// SELLER APP - WITH FIREBASE INTEGRATION & NOTIFICATIONS
// ============================================

// Seller Contact Info (Default values - empty so seller must fill)
const sellerDefaults = {
    1: { name: 'Pak Budi Supra', phone: '', location: '' },
    2: { name: 'Pak Dadang', phone: '', location: '' },
    3: { name: 'Dagangan Pak Haji', phone: '', location: '' },
    4: { name: 'Pak Sapri', phone: '', location: '' }
};

// ============================================
// SECURITY: HTML SANITIZATION
// ============================================
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// DOM Elements
const livePreview = document.getElementById('livePreview');
const notificationBadge = document.getElementById('notificationBadge');
const notificationText = document.getElementById('notificationText');

let currentMessageId = null;
let sellerResponses = [false, false, false, false];
let typingTimeout;

// ============================================
// LISTEN FOR NEW BUYER MESSAGES
// ============================================
if (rtdb) {
    rtdb.ref('messages').on('child_added', (snapshot) => {
        const messageData = snapshot.val();
        const messageId = snapshot.key;

        console.log('📥 New buyer message:', messageData);

        showNotification(`🔔 Buyer is looking for: "${messageData.text}"`);
        updateLivePreview(messageData.text);
        currentMessageId = messageId;
        resetSellerForms();
    });
}

// ============================================
// NOTIFICATION SYSTEM
// ============================================
function showNotification(message) {
    if (notificationText) notificationText.textContent = message;
    if (notificationBadge) notificationBadge.classList.add('show');

    console.log('🔔 NOTIFICATION:', message);

    setTimeout(() => {
        if (notificationBadge) notificationBadge.classList.remove('show');
    }, 5000);
}

// ============================================
// LIVE PREVIEW
// ============================================
function updateLivePreview(text) {
    if (livePreview) {
        livePreview.innerHTML = `
            <div class="preview-active">
                <div class="typing-dots">
                    <span></span><span></span><span></span>
                </div>
                <div class="preview-text">"${escapeHtml(text)}"</div>
            </div>
        `;
    }
}

// ============================================
// RESET SELLER FORMS
// ============================================
function resetSellerForms() {
    sellerResponses = [false, false, false, false];

    for (let i = 1; i <= 4; i++) {
        const productInput = document.getElementById(`seller${i}Product`);
        const priceInput = document.getElementById(`seller${i}Price`);
        const stockInput = document.getElementById(`seller${i}Stock`);
        const notesInput = document.getElementById(`seller${i}Notes`);
        const btn = document.getElementById(`sellerBtn${i}`);
        const status = document.getElementById(`seller${i}Status`);

        if (productInput) {
            productInput.disabled = false;
            productInput.value = '';
        }
        if (priceInput) {
            priceInput.disabled = false;
            priceInput.value = '';
        }
        if (stockInput) {
            stockInput.disabled = false;
            stockInput.value = '0';
        }
        if (notesInput) {
            notesInput.disabled = false;
            notesInput.value = '';
        }
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = '<span>Send Offer</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>';
        }
        if (status) {
            status.textContent = 'Ready';
            status.className = 'seller-status-display';
        }

        const deleteBtn = document.querySelector(`#sellerForm${i} .delete-inventory-btn`);
        if (deleteBtn) deleteBtn.remove();
    }
}

// ============================================
// SELLER: SUBMIT RESPONSE
// ============================================
function submitResponse(sellerNum) {
    if (!currentMessageId) {
        alert('⚠️ No buyer message yet!\n\nWait for a buyer to send a message first.');
        return;
    }

    if (sellerResponses[sellerNum - 1]) {
        alert('You have already submitted an offer!');
        return;
    }

    // Get values from form
    const phoneInput = document.getElementById(`seller${sellerNum}PhoneInput`);
    const locationInput = document.getElementById(`seller${sellerNum}LocationInput`);
    const productInput = document.getElementById(`seller${sellerNum}Product`);
    const priceInput = document.getElementById(`seller${sellerNum}Price`);
    const stockInput = document.getElementById(`seller${sellerNum}Stock`);
    const notesInput = document.getElementById(`seller${sellerNum}Notes`);

    const sellerPhone = phoneInput ? phoneInput.value.trim() : '';
    const sellerLocation = locationInput ? locationInput.value.trim() : '';
    const product = productInput ? productInput.value.trim() : '';
    const price = priceInput ? parseInt(priceInput.value) : 0;
    const stock = stockInput ? parseInt(stockInput.value) : 0;
    const notes = notesInput ? notesInput.value.trim() : '';

    if (!product || !price) {
        alert('⚠️ Product Name and Price must be filled!');
        return;
    }

    if (!sellerPhone || !sellerLocation) {
        alert('⚠️ Phone Number and Store Location must be filled!');
        return;
    }

    if (price <= 0) {
        alert('⚠️ Price must be greater than 0!');
        return;
    }

    if (stock < 0) {
        alert('⚠️ Stock cannot be negative!');
        return;
    }

    console.log(`📤 Seller ${sellerNum} submitting:`, { product, price, stock, sellerPhone, sellerLocation, notes });

    const btn = document.getElementById(`sellerBtn${sellerNum}`);
    const originalBtnContent = btn ? btn.innerHTML : '';
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<span>⏳ Sending...</span>';
    }

    const responseData = {
        sellerNum: sellerNum,
        sellerName: sellerDefaults[sellerNum].name,
        sellerPhone: sellerPhone,
        sellerLocation: sellerLocation,
        product: product,
        price: price,
        stock: stock,
        notes: notes,
        timestamp: Date.now()
    };

    if (!rtdb) {
        alert('⚠️ Firebase not connected!\n\nRefresh the page and try again.');
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = originalBtnContent;
        }
        return;
    }

    const refPath = 'responses/' + currentMessageId + '/seller' + sellerNum;
    console.log('📤 Sending to:', refPath);

    rtdb.ref(refPath).set(responseData)
        .then(() => {
            console.log('✅ Response sent to Firebase');

            if (productInput) productInput.disabled = true;
            if (priceInput) priceInput.disabled = true;
            if (stockInput) stockInput.disabled = true;
            if (phoneInput) phoneInput.disabled = true;
            if (locationInput) locationInput.disabled = true;
            if (notesInput) notesInput.disabled = true;

            if (btn) {
                btn.disabled = true;
                btn.innerHTML = '<span>✓ Sent</span>';
            }

            const status = document.getElementById(`seller${sellerNum}Status`);
            if (status) {
                status.textContent = '✓ Sent';
                status.className = 'seller-status-display success';
            }

            sellerResponses[sellerNum - 1] = true;
            addDeleteButton(sellerNum);
        })
        .catch((error) => {
            console.error('❌ Error sending response:', error);

            let errorMsg = '⚠️ Failed to send offer.\n\n';

            if (error.code === 'PERMISSION_DENIED') {
                errorMsg += 'Error: Permission Denied\n\n';
                errorMsg += 'Open Firebase Console and set Database Rules:\n';
                errorMsg += '{\n  "rules": {\n    ".read": true,\n    ".write": true\n  }\n}\n\n';
            } else if (!navigator.onLine) {
                errorMsg += 'Error: No internet connection.\n';
            } else {
                errorMsg += 'Error: ' + (error.message || 'Unknown error') + '\n';
            }

            alert(errorMsg);

            if (btn) {
                btn.disabled = false;
                btn.innerHTML = originalBtnContent;
            }
        });
}

// ============================================
// DELETE INVENTORY FUNCTION
// ============================================
function addDeleteButton(sellerNum) {
    const sellerCard = document.getElementById(`sellerForm${sellerNum}`);
    if (!sellerCard) return;

    if (sellerCard.querySelector('.delete-inventory-btn')) {
        return;
    }

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'delete-inventory-btn';
    deleteBtn.textContent = '🗑️ Delete Offer';
    deleteBtn.style.marginTop = '12px';
    deleteBtn.style.width = '100%';
    deleteBtn.style.padding = '12px';
    deleteBtn.style.background = 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)';
    deleteBtn.style.color = 'white';
    deleteBtn.style.border = 'none';
    deleteBtn.style.borderRadius = '10px';
    deleteBtn.style.fontSize = '14px';
    deleteBtn.style.fontWeight = '600';
    deleteBtn.style.cursor = 'pointer';
    deleteBtn.style.transition = 'all 0.3s ease';
    deleteBtn.onclick = () => deleteInventory(sellerNum);

    const submitBtn = document.getElementById(`sellerBtn${sellerNum}`);
    if (submitBtn) {
        submitBtn.parentNode.insertBefore(deleteBtn, submitBtn.nextSibling);
    }
}

function deleteInventory(sellerNum) {
    if (!currentMessageId) {
        alert('⚠️ No offer to delete!');
        return;
    }

    const product = document.getElementById(`seller${sellerNum}Product`).value;
    const confirmDelete = confirm(`⚠️ Delete this offer?\n\nProduct: ${product}\n\nThe offer will be removed from the buyer's view.`);

    if (!confirmDelete) return;

    console.log(`🗑️ Deleting inventory for Seller ${sellerNum}`);

    rtdb.ref('responses/' + currentMessageId + '/seller' + sellerNum).remove()
        .then(() => {
            console.log('✅ Inventory deleted from Firebase');

            const productInput = document.getElementById(`seller${sellerNum}Product`);
            const priceInput = document.getElementById(`seller${sellerNum}Price`);
            const stockInput = document.getElementById(`seller${sellerNum}Stock`);
            const phoneInput = document.getElementById(`seller${sellerNum}PhoneInput`);
            const locationInput = document.getElementById(`seller${sellerNum}LocationInput`);
            const notesInput = document.getElementById(`seller${sellerNum}Notes`);
            
            if (productInput) {
                productInput.disabled = false;
                productInput.value = '';
            }
            if (priceInput) {
                priceInput.disabled = false;
                priceInput.value = '';
            }
            if (stockInput) {
                stockInput.disabled = false;
                stockInput.value = '0';
            }
            if (phoneInput) {
                phoneInput.disabled = false;
            }
            if (locationInput) {
                locationInput.disabled = false;
            }
            if (notesInput) {
                notesInput.disabled = false;
                notesInput.value = '';
            }

            const btn = document.getElementById(`sellerBtn${sellerNum}`);
            if (btn) {
                btn.disabled = false;
                btn.innerHTML = '<span>Send Offer</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>';
            }

            const status = document.getElementById(`seller${sellerNum}Status`);
            if (status) {
                status.textContent = 'Ready';
                status.className = 'seller-status-display';
            }

            const sellerCard = document.getElementById(`sellerForm${sellerNum}`);
            const deleteBtn = sellerCard?.querySelector('.delete-inventory-btn');
            if (deleteBtn) deleteBtn.remove();

            sellerResponses[sellerNum - 1] = false;
            alert('✅ Offer successfully deleted!');
        })
        .catch((error) => {
            console.error('❌ Error deleting inventory:', error);
            alert('⚠️ Failed to delete offer. Please try again.');
        });
}

// ============================================
// CLEAR ALL INVENTORY
// ============================================
function clearAllInventory() {
    if (!currentMessageId) {
        alert('⚠️ No inventory to clear!');
        return;
    }

    const activeCount = sellerResponses.filter(r => r).length;

    if (activeCount === 0) {
        alert('⚠️ No active offers to clear!');
        return;
    }

    const confirmClear = confirm(`⚠️ CLEAR ALL INVENTORY?\n\n${activeCount} active offer(s) will be deleted.\n\nAll offers will disappear from the buyer's view.\n\nContinue?`);

    if (!confirmClear) return;

    console.log('🗑️ Clearing all inventory...');

    rtdb.ref('responses/' + currentMessageId).remove()
        .then(() => {
            console.log('✅ All inventory cleared from Firebase');

            for (let i = 1; i <= 4; i++) {
                const productInput = document.getElementById(`seller${i}Product`);
                const priceInput = document.getElementById(`seller${i}Price`);
                const stockInput = document.getElementById(`seller${i}Stock`);
                const phoneInput = document.getElementById(`seller${i}PhoneInput`);
                const locationInput = document.getElementById(`seller${i}LocationInput`);
                const notesInput = document.getElementById(`seller${i}Notes`);
                
                if (productInput) {
                    productInput.disabled = false;
                    productInput.value = '';
                }
                if (priceInput) {
                    priceInput.disabled = false;
                    priceInput.value = '';
                }
                if (stockInput) {
                    stockInput.disabled = false;
                    stockInput.value = '0';
                }
                if (phoneInput) {
                    phoneInput.disabled = false;
                }
                if (locationInput) {
                    locationInput.disabled = false;
                }
                if (notesInput) {
                    notesInput.disabled = false;
                    notesInput.value = '';
                }

                const btn = document.getElementById(`sellerBtn${i}`);
                if (btn) {
                    btn.disabled = false;
                    btn.innerHTML = '<span>Send Offer</span><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>';
                }

                const status = document.getElementById(`seller${i}Status`);
                if (status) {
                    status.textContent = 'Ready';
                    status.className = 'seller-status-display';
                }

                const deleteBtn = document.querySelector(`#sellerForm${i} .delete-inventory-btn`);
                if (deleteBtn) deleteBtn.remove();
            }

            sellerResponses = [false, false, false, false];
            alert('✅ All inventory successfully cleared!');
        })
        .catch((error) => {
            console.error('❌ Error clearing inventory:', error);
            alert('⚠️ Failed to clear inventory. Please try again.');
        });
}

// Add Enter key support (Ctrl+Enter to submit)
document.addEventListener('DOMContentLoaded', () => {
    for (let i = 1; i <= 4; i++) {
        ['Product', 'Price', 'Stock', 'PhoneInput', 'LocationInput', 'Notes'].forEach(field => {
            const el = document.getElementById(`seller${i}${field}`);
            if (el) {
                el.addEventListener('keypress', (e) => {
                    if (e.key === 'Enter' && e.ctrlKey) {
                        e.preventDefault();
                        submitResponse(i);
                    }
                });
            }
        });
    }
    console.log('⌨️ Enter key support enabled for all seller inputs (Ctrl+Enter to submit)');
    console.log('✅ Seller App initialized with your new Firebase!');
});

// ============================================
// ORDER MANAGEMENT FOR SELLERS
// ============================================
let activeOrders = [];
let shownOrderIds = new Set();
let isInitialLoad = true;

if (rtdb) {
    for (let sellerNum = 1; sellerNum <= 4; sellerNum++) {
        rtdb.ref('sellerOrders/seller' + sellerNum).once('value', (snapshot) => {
            snapshot.forEach((childSnapshot) => {
                shownOrderIds.add(childSnapshot.key);
            });
            console.log(`✅ Pre-loaded ${shownOrderIds.size} existing orders for Seller ${sellerNum}`);

            if (sellerNum === 4) {
                isInitialLoad = false;
                console.log('✅ Initial load complete, ready to show notifications for new orders');
            }
        });

        rtdb.ref('sellerOrders/seller' + sellerNum).on('child_added', (snapshot) => {
            const orderData = snapshot.val();
            const orderId = snapshot.key;

            console.log(`📦 Order detected for Seller ${sellerNum}:`, orderData);

            if (!activeOrders.find(o => o.orderId === orderId)) {
                activeOrders.push(orderData);
            }

            if (!isInitialLoad && !shownOrderIds.has(orderId)) {
                console.log(`🔔 Showing notification for NEW order: ${orderId}`);
                showOrderNotification(orderData);
                shownOrderIds.add(orderId);
            } else {
                console.log(`⏭️ Skipping notification for existing order: ${orderId}`);
                shownOrderIds.add(orderId);
            }
        });

        rtdb.ref('sellerOrders/seller' + sellerNum).on('child_changed', (snapshot) => {
            const orderData = snapshot.val();
            console.log(`🔄 Order updated:`, orderData);

            const index = activeOrders.findIndex(o => o.orderId === orderData.orderId);
            if (index !== -1) {
                activeOrders[index] = orderData;
            }
        });

        rtdb.ref('sellerOrders/seller' + sellerNum).on('child_removed', (snapshot) => {
            const orderId = snapshot.key;
            console.log(`🗑️ Order deleted:`, orderId);

            const index = activeOrders.findIndex(o => o.orderId === orderId);
            if (index !== -1) {
                activeOrders.splice(index, 1);
            }

            shownOrderIds.delete(orderId);

            const notification = document.querySelector(`.order-notification[data-order-id="${orderId}"]`);
            if (notification) {
                notification.remove();
                console.log(`✅ Notification popup removed for order: ${orderId}`);
            }
        });
    }
}

setTimeout(() => {
    isInitialLoad = false;
    console.log('✅ Initial load complete, ready to show notifications for new orders');
}, 2000);

function showOrderNotification(orderData) {
    const notification = document.createElement('div');
    notification.className = 'order-notification';
    notification.setAttribute('data-order-id', orderData.orderId);
    notification.innerHTML = `
        <button class="notif-close-btn" onclick="this.parentElement.remove()">✕</button>
        <div style="font-weight: 600; color: #111827; margin-bottom: 8px;">
            🎉 New Order!
        </div>
        <div style="font-family: monospace; font-size: 13px; color: #6B7280; margin-bottom: 8px;">
            ${orderData.orderId}
        </div>
        <div style="margin-bottom: 8px;">
            <strong>📦 ${orderData.product.name}</strong><br>
            <span style="font-size: 14px; color: #4B5563;">
                ${orderData.product.quantity}x @ Rp ${orderData.product.price.toLocaleString('id-ID')}
            </span>
        </div>
        <div style="font-size: 13px; color: #6B7280; margin-bottom: 8px;">
            👤 ${orderData.buyer.name}<br>
            📞 ${orderData.buyer.phone}
        </div>
        <div class="order-actions">
            <button class="order-btn confirm" onclick="quickConfirmOrder('${orderData.orderId}', ${orderData.seller.sellerNum})">
                ✓ Confirm
            </button>
            <button class="order-btn view" onclick="viewOrderDetails('${orderData.orderId}')">
                👁️ Details
            </button>
        </div>
    `;

    document.body.appendChild(notification);
    showNotification(`🎉 New order: ${orderData.product.name}`);

    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 15000);
}

function quickConfirmOrder(orderId, sellerNum) {
    updateOrderStatus(orderId, sellerNum, 'confirmed');
    alert('✅ Order confirmed!');
}

function updateOrderStatus(orderId, sellerNum, newStatus) {
    const updates = { status: newStatus };

    Promise.all([
        rtdb.ref('orders/' + orderId).update(updates),
        rtdb.ref('sellerOrders/seller' + sellerNum + '/' + orderId).update(updates)
    ]).then(() => {
        console.log(`✅ Order ${orderId} status updated to: ${newStatus}`);
    }).catch((error) => {
        console.error('❌ Error updating order status:', error);
        alert('⚠️ Failed to update order status');
    });
}

function viewOrderDetails(orderId) {
    const order = activeOrders.find(o => o.orderId === orderId);
    if (!order) {
        alert('⚠️ Order not found');
        return;
    }

    const statusOptions = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];
    const statusLabels = {
        'pending': 'Waiting for Confirmation',
        'confirmed': 'Confirmed',
        'processing': 'Processing',
        'shipped': 'Shipped',
        'delivered': 'Completed',
        'cancelled': 'Cancelled'
    };

    const orderDate = new Date(order.timestamp).toLocaleString('id-ID');

    let message = `📦 ORDER DETAILS\n\n`;
    message += `Order ID: ${order.orderId}\n`;
    message += `Date: ${orderDate}\n\n`;
    message += `BUYER:\n`;
    message += `Name: ${order.buyer.name}\n`;
    message += `Phone: ${order.buyer.phone}\n`;
    message += `Address: ${order.buyer.address}\n\n`;
    message += `PRODUCT:\n`;
    message += `${order.product.name}\n`;
    message += `${order.product.quantity}x @ Rp ${order.product.price.toLocaleString('id-ID')}\n`;
    message += `Total: Rp ${order.product.total.toLocaleString('id-ID')}\n\n`;
    message += `PAYMENT:\n`;
    message += `Method: ${order.payment.method.toUpperCase()}\n`;
    message += `Status: ${statusLabels[order.status]}\n`;

    alert(message);

    const newStatus = prompt(`Update order status?\n\nOptions:\n1. Pending\n2. Confirmed\n3. Processing\n4. Shipped\n5. Delivered\n6. Cancelled\n\nEnter choice (1-6):`);

    if (newStatus && newStatus >= '1' && newStatus <= '6') {
        const statusIndex = parseInt(newStatus) - 1;
        updateOrderStatus(order.orderId, order.seller.sellerNum, statusOptions[statusIndex]);
    }
}

window.addEventListener('beforeunload', () => {
    console.log('🧹 Cleaning up Firebase listeners...');
    if (rtdb) {
        rtdb.ref('messages').off();
        rtdb.ref('responses').off();
        rtdb.ref('sellerOrders').off();
    }
});

console.log('✅ Seller App initialized with your new Firebase & Notifications');