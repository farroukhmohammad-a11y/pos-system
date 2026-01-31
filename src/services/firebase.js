import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
    apiKey: "AIzaSyDQZ-NLc82G8CiEbu-ldmQIqygG4C_2DPg",
    authDomain: "mypos-system-c3971.firebaseapp.com",
    projectId: "mypos-system-c3971",
    storageBucket: "mypos-system-c3971.firebasestorage.app",
    messagingSenderId: "224410267983",
    appId: "1:224410267983:web:36890ca3e80f042d17553a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Get Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

// Collections references
export const collections = {
    suppliers: 'suppliers',
    products: 'products',
    customers: 'customers',
    sales: 'sales',
    movements: 'movements',
    payments: 'payments',
    users: 'users',
    settings: 'settings'
};

// Export the app instance
export default app;