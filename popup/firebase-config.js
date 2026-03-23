// ============================
// Your Firebase Configuration
// ============================
// Replace the placeholder values with your real Firebase Project keys.
const firebaseConfig = {
  apiKey: "your apiKey",
  authDomain: "your authDomain",
  projectId: "your project ID",
  storageBucket: "your valid storageBucket",
  messagingSenderId: "your messagingSenderId",
  appId: "your appID"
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
