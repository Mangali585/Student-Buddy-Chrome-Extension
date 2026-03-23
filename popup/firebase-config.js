// ============================
// Your Firebase Configuration
// ============================
// Replace the placeholder values with your real Firebase Project keys.
const firebaseConfig = {
  apiKey: "AIzaSyCxLj0baUep98mp1fJ6ByIokKk7dRb3t78",
  authDomain: "student-buddy-55a89.firebaseapp.com",
  projectId: "student-buddy-55a89",
  storageBucket: "student-buddy-55a89.firebasestorage.app",
  messagingSenderId: "835964509133",
  appId: "1:835964509133:web:312c56bf7e534a785f0284"
};

// Initialize Firebase only if the user has provided actual keys
if (typeof firebase !== 'undefined') {
    if (firebaseConfig.apiKey !== "YOUR_API_KEY") {
        firebase.initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully.");
    } else {
        console.warn("⚠️ Firebase keys missing! Extension will run in Local-Only mode. Please update firebase-config.js.");
    }
}
