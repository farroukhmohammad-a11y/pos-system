import React, { createContext, useState, useContext, useEffect } from 'react';
import { auth } from '../services/firebase';
import {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from 'firebase/auth';
import { getItem, updateItem, getAllItems } from '../services/offlineDB';
import { ROLES, ROLE_PERMISSIONS } from '../utils/constants';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [currentUser, setCurrentUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [userData, setUserData] = useState(null);
    const [permissions, setPermissions] = useState([]);

    // Check if user has permission
    const hasPermission = (permission) => {
        if (!userData) return false;
        if (userData.role === ROLES.ADMIN) return true;
        return permissions.includes(permission);
    };

    // Check if user has any of the given permissions
    const hasAnyPermission = (permissionArray) => {
        if (!userData) return false;
        if (userData.role === ROLES.ADMIN) return true;
        return permissionArray.some(permission => permissions.includes(permission));
    };

    // Get user data - FIXED VERSION
    const getUserData = async (uid) => {
        try {
            console.log('=== 🔍 getUserData START ===');
            console.log('Looking for user with UID:', uid);

            // STEP 1: Check localStorage FIRST (fastest)
            const storedUser = localStorage.getItem('currentUser');
            if (storedUser) {
                try {
                    const parsedUser = JSON.parse(storedUser);
                    console.log('📱 Found in localStorage:', parsedUser.email);

                    // Check if this is the right user
                    if (parsedUser.uid === uid || parsedUser.userId === uid || parsedUser.id === uid) {
                        console.log('✅ localStorage user matches UID');
                        return parsedUser;
                    } else {
                        console.log('⚠️ localStorage user UID mismatch:', {
                            storedUID: parsedUser.uid,
                            requestedUID: uid
                        });
                    }
                } catch (e) {
                    console.log('Error parsing localStorage user:', e);
                }
            }

            // STEP 2: If online, check Firestore
            if (navigator.onLine) {
                console.log('🌐 Online - checking Firestore...');

                try {
                    const { db } = await import('../services/firebase');
                    const { collection, query, where, getDocs, doc, getDoc } = await import('firebase/firestore');

                    const usersRef = collection(db, 'users');

                    // Method 1: Try document ID = UID
                    console.log('Trying document ID = UID...');
                    const userDocRef = doc(db, 'users', uid);
                    const userDocSnap = await getDoc(userDocRef);

                    if (userDocSnap.exists()) {
                        const userData = { id: userDocSnap.id, ...userDocSnap.data() };
                        console.log('✅ Found by document ID:', userData.email);
                        localStorage.setItem('currentUser', JSON.stringify(userData));
                        return userData;
                    }

                    // Method 2: Query by uid field
                    console.log('Querying by uid field...');
                    const q1 = query(usersRef, where('uid', '==', uid));
                    const snapshot1 = await getDocs(q1);

                    if (!snapshot1.empty) {
                        const userDoc = snapshot1.docs[0];
                        const userData = { id: userDoc.id, ...userDoc.data() };
                        console.log('✅ Found by uid field:', userData.email);
                        localStorage.setItem('currentUser', JSON.stringify(userData));
                        return userData;
                    }

                    // Method 3: Query by email (if we have current auth user)
                    const currentAuthUser = auth.currentUser;
                    if (currentAuthUser && currentAuthUser.email) {
                        console.log('Querying by email:', currentAuthUser.email);
                        const q2 = query(usersRef, where('email', '==', currentAuthUser.email));
                        const snapshot2 = await getDocs(q2);

                        if (!snapshot2.empty) {
                            const userDoc = snapshot2.docs[0];
                            let userData = { id: userDoc.id, ...userDoc.data() };
                            console.log('✅ Found by email:', userData.email);

                            // If UID doesn't match, update it
                            if (userData.uid !== uid) {
                                console.log('Updating UID in Firestore...');
                                const { updateDoc } = await import('firebase/firestore');
                                await updateDoc(doc(db, 'users', userDoc.id), {
                                    uid: uid,
                                    updatedAt: new Date().toISOString()
                                });
                                userData.uid = uid;
                            }

                            localStorage.setItem('currentUser', JSON.stringify(userData));
                            return userData;
                        }
                    }

                    // Method 4: Get ALL users and search
                    console.log('Getting ALL users from Firestore...');
                    const allSnapshot = await getDocs(usersRef);
                    const allUsers = [];
                    allSnapshot.forEach(doc => {
                        allUsers.push({ id: doc.id, ...doc.data() });
                    });

                    console.log(`Total users in Firestore: ${allUsers.length}`);

                    const foundUser = allUsers.find(user =>
                        user.uid === uid ||
                        user.userId === uid ||
                        (currentAuthUser && user.email === currentAuthUser.email)
                    );

                    if (foundUser) {
                        console.log('✅ Found in all users search:', foundUser.email);
                        localStorage.setItem('currentUser', JSON.stringify(foundUser));
                        return foundUser;
                    }

                    console.log('❌ User not found in Firestore');

                } catch (firestoreError) {
                    console.error('Firestore error:', firestoreError);
                }
            }

            // STEP 3: Check offline DB
            console.log('📴 Checking offline DB...');
            const offlineUsers = await getAllItems('users');
            if (Array.isArray(offlineUsers)) {
                console.log(`Found ${offlineUsers.length} users in offline DB`);
                const offlineUser = offlineUsers.find(user =>
                    user.uid === uid || user.userId === uid
                );
                if (offlineUser) {
                    console.log('✅ Found in offline DB:', offlineUser.email);
                    localStorage.setItem('currentUser', JSON.stringify(offlineUser));
                    return offlineUser;
                }
            }

            // STEP 4: If we have Firebase Auth user but no data, create temporary
            const currentAuthUser = auth.currentUser;
            if (currentAuthUser && currentAuthUser.uid === uid) {
                console.log('⚠️ No user data found anywhere, creating temporary...');
                const tempUser = {
                    userId: uid,
                    uid: uid,
                    email: currentAuthUser.email,
                    name: currentAuthUser.email.split('@')[0] || 'مستخدم',
                    role: 'admin',
                    isActive: true,
                    permissions: ['all'],
                    storeId: 'main-store',
                    language: 'ar',
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString()
                };

                console.log('Temporary user created:', tempUser.email);
                localStorage.setItem('currentUser', JSON.stringify(tempUser));
                return tempUser;
            }

            console.log('❌ No user found for UID:', uid);
            return null;

        } catch (error) {
            console.error('❌ Error in getUserData:', error);
            return null;
        } finally {
            console.log('=== 🔍 getUserData END ===');
        }
    };

    // Login function - SIMPLIFIED
    const login = async (email, password) => {
        try {
            console.log('🔐 Login attempt for:', email);
            setLoading(true);

            // Try Firebase Auth
            const userCredential = await signInWithEmailAndPassword(auth, email, password);
            const user = userCredential.user;

            console.log('✅ Firebase Auth success!');
            console.log('User UID:', user.uid);
            console.log('User email:', user.email);

            // Get user data
            const userData = await getUserData(user.uid);
            console.log('User data from getUserData:', userData);

            if (!userData) {
                console.log('⚠️ getUserData returned null, using auth data');
                // Create from auth data
                const tempUser = {
                    userId: user.uid,
                    uid: user.uid,
                    email: user.email,
                    name: user.email.split('@')[0] || 'مستخدم',
                    role: 'admin',
                    isActive: true,
                    permissions: ['all'],
                    storeId: 'main-store',
                    language: 'ar',
                    createdAt: new Date().toISOString()
                };

                localStorage.setItem('currentUser', JSON.stringify(tempUser));
                setCurrentUser(user);
                setUserData(tempUser);
                setPermissions(['all']);

                return { success: true, user: tempUser, temporary: true };
            }

            if (!userData.isActive) {
                throw new Error('User account is deactivated');
            }

            console.log('✅ User data loaded successfully');

            // Save to localStorage
            localStorage.setItem('currentUser', JSON.stringify(userData));
            localStorage.setItem('lastLogin', new Date().toISOString());

            setCurrentUser(user);
            setUserData(userData);
            setPermissions(ROLE_PERMISSIONS[userData.role] || []);

            return { success: true, user: userData };

        } catch (error) {
            console.error('❌ Login error:', error);
            return {
                success: false,
                error: error.message
            };
        } finally {
            setLoading(false);
        }
    };

    // Logout function
    const logout = async () => {
        try {
            if (navigator.onLine) {
                await signOut(auth);
            }
        } catch (error) {
            console.error('Logout error:', error);
        } finally {
            setCurrentUser(null);
            setUserData(null);
            setPermissions([]);
            localStorage.removeItem('currentUser');
            localStorage.removeItem('offlineMode');
        }
    };

    // Update user last login
    const updateUserLastLogin = async (userId) => {
        try {
            await updateItem('users', userId, {
                lastLogin: new Date().toISOString()
            });
        } catch (error) {
            console.error('Error updating last login:', error);
        }
    };

    // Update user profile
    const updateProfile = async (updates) => {
        try {
            if (!userData) throw new Error('No user data');

            const updatedUser = {
                ...userData,
                ...updates,
                updatedAt: new Date().toISOString()
            };

            await updateItem('users', userData.userId, updatedUser);

            setUserData(updatedUser);
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));

            return { success: true, user: updatedUser };
        } catch (error) {
            console.error('Error updating profile:', error);
            return { success: false, error: error.message };
        }
    };

    // Check auth state on mount
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            console.log('🔄 Auth state changed, user:', user?.email);

            if (user) {
                // Try to get user data
                const userData = await getUserData(user.uid);

                if (userData) {
                    console.log('✅ Setting user data from getUserData');
                    setCurrentUser(user);
                    setUserData(userData);
                    setPermissions(ROLE_PERMISSIONS[userData.role] || []);
                } else {
                    // Check localStorage as fallback
                    const storedUser = localStorage.getItem('currentUser');
                    if (storedUser) {
                        try {
                            const parsedUser = JSON.parse(storedUser);
                            console.log('📱 Using localStorage user');
                            setCurrentUser({ uid: parsedUser.userId });
                            setUserData(parsedUser);
                            setPermissions(ROLE_PERMISSIONS[parsedUser.role] || []);
                        } catch (e) {
                            console.log('Error parsing localStorage user:', e);
                        }
                    }
                }
            } else {
                console.log('🚫 No Firebase auth user');
                // Check for offline user in localStorage
                const storedUser = localStorage.getItem('currentUser');
                if (storedUser) {
                    try {
                        const parsedUser = JSON.parse(storedUser);
                        console.log('📱 Using offline localStorage user');
                        setCurrentUser({ uid: parsedUser.userId });
                        setUserData(parsedUser);
                        setPermissions(ROLE_PERMISSIONS[parsedUser.role] || []);
                    } catch (e) {
                        console.log('Error parsing localStorage user:', e);
                    }
                }
            }

            setLoading(false);
        });

        return unsubscribe;
    }, []);

    const value = {
        currentUser,
        userData,
        loading,
        login,
        logout,
        updateProfile,
        hasPermission,
        hasAnyPermission,
        permissions,
        isAuthenticated: !!currentUser,
        isAdmin: userData?.role === ROLES.ADMIN,
        isShopkeeper: userData?.role === ROLES.SHOPKEEPER,
        isCashier: userData?.role === ROLES.CASHIER
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};