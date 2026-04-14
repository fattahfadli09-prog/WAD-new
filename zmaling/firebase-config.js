// Firebase Configuration - YOUR NEW PROJECT
const firebaseConfig = {
  apiKey: "AIzaSyDhqWN3j1iTZqEhTGcKbs9nU0jLGN2DkWlI",
  authDomain: "wadrework.firebaseapp.com",
  databaseURL: "https://wadrework-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "wadrework",
  storageBucket: "wadrework.firebasestorage.app",
  messagingSenderId: "253333227056",
  appId: "1:253333227056:web:06e86983de3ce5c9c60ff5"
};

console.log("🔥 Initializing Firebase with YOUR new project: wadrework");

// Initialize Firebase
if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
        console.log("✅ Firebase initialized with YOUR config!");
    } else {
        console.log("✅ Using existing Firebase app");
    }
} else {
    console.error("❌ Firebase SDK not loaded! Make sure to include Firebase scripts.");
}

// Get Realtime Database instance
const rtdb = firebase.database();

// Test connection
rtdb.ref('.info/connected').on('value', (snapshot) => {
    if (snapshot.val() === true) {
        console.log('✅ YOUR Realtime Database: ONLINE!');
        console.log('📦 Database URL:', firebaseConfig.databaseURL);
        // Update connection status on page
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            statusEl.innerHTML = '🔌 Status: <span style="font-weight: 600; color: #10b981;">Online ✅</span>';
        }
    } else {
        console.log('❌ Realtime Database: OFFLINE');
        const statusEl = document.getElementById('connectionStatus');
        if (statusEl) {
            statusEl.innerHTML = '🔌 Status: <span style="font-weight: 600; color: #ef4444;">Offline ❌</span>';
        }
    }
});

console.log('🎉 Using YOUR Firebase project:', firebaseConfig.projectId);