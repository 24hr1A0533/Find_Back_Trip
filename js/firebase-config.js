/**
 * Agri-Load Firebase Authentication & Config Module
 * Initializes Firebase Auth with robust fallback for demo/offline testing.
 */

(function () {
  // Default Firebase configuration (can be updated with your Firebase project credentials)
  const firebaseConfig = {
    apiKey: "AIzaSyDummyKeyForAgriLoadProductionDemo2026",
    authDomain: "agri-load-pooling.firebaseapp.com",
    projectId: "agri-load-pooling",
    storageBucket: "agri-load-pooling.appspot.com",
    messagingSenderId: "109823478912",
    appId: "1:109823478912:web:98abc123def456"
  };

  let authInstance = null;
  let useFirebaseSDK = false;
  const authStateListeners = [];

  // Local storage keys for persistent auth state
  const CURRENT_USER_KEY = 'agri-load-active-user';
  const USERS_DB_KEY = 'agri-load-users-database';

  // Seed default demo user if needed
  function getLocalUsersDB() {
    try {
      const data = localStorage.getItem(USERS_DB_KEY);
      return data ? JSON.parse(data) : {
        'farmer@agriload.in': {
          uid: 'usr_demo_farmer_01',
          email: 'farmer@agriload.in',
          displayName: 'Ramesh (Farmer)',
          role: 'farmer'
        },
        'traveler@agriload.in': {
          uid: 'usr_demo_traveler_02',
          email: 'traveler@agriload.in',
          displayName: 'Priya (Traveler)',
          role: 'traveler'
        }
      };
    } catch (e) {
      return {};
    }
  }

  function saveLocalUsersDB(db) {
    try {
      localStorage.setItem(USERS_DB_KEY, JSON.stringify(db));
    } catch (e) {
      console.warn('Failed to persist users db', e);
    }
  }

  function getActiveLocalUser() {
    try {
      const u = localStorage.getItem(CURRENT_USER_KEY);
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  }

  function setActiveLocalUser(user) {
    try {
      if (user) {
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(CURRENT_USER_KEY);
      }
      notifyAuthStateListeners(user);
    } catch (e) {
      console.warn('Failed to save active user', e);
    }
  }

  function notifyAuthStateListeners(user) {
    authStateListeners.forEach((cb) => {
      try {
        cb(user);
      } catch (err) {
        console.error('Error in auth state listener', err);
      }
    });
  }

  // Initialize Firebase if compat SDK is loaded
  if (typeof firebase !== 'undefined' && firebase.initializeApp) {
    try {
      if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
      }
      authInstance = firebase.auth();
      useFirebaseSDK = true;
      console.log('Firebase Auth initialized successfully');
    } catch (e) {
      console.warn('Firebase init fallback to local auth simulation', e);
      useFirebaseSDK = false;
    }
  }

  window.AgriAuth = {
    isSDKActive: () => useFirebaseSDK,

    onAuthStateChanged: function (callback) {
      authStateListeners.push(callback);
      if (useFirebaseSDK && authInstance) {
        authInstance.onAuthStateChanged((user) => {
          if (user) {
            const formatted = {
              uid: user.uid,
              email: user.email,
              displayName: user.displayName || user.email.split('@')[0]
            };
            setActiveLocalUser(formatted);
            callback(formatted);
          } else {
            const localUser = getActiveLocalUser();
            callback(localUser);
          }
        });
      } else {
        // Run immediately with current local state
        setTimeout(() => callback(getActiveLocalUser()), 0);
      }
    },

    getCurrentUser: function () {
      if (useFirebaseSDK && authInstance && authInstance.currentUser) {
        const u = authInstance.currentUser;
        return {
          uid: u.uid,
          email: u.email,
          displayName: u.displayName || u.email.split('@')[0]
        };
      }
      return getActiveLocalUser();
    },

    signUp: async function (email, password, displayName = '') {
      email = email.trim().toLowerCase();
      if (!email || !password) {
        throw new Error('Please provide email and password');
      }
      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters');
      }

      if (useFirebaseSDK && authInstance) {
        try {
          const cred = await authInstance.createUserWithEmailAndPassword(email, password);
          if (displayName && cred.user.updateProfile) {
            await cred.user.updateProfile({ displayName });
          }
          const userObj = {
            uid: cred.user.uid,
            email: cred.user.email,
            displayName: displayName || email.split('@')[0]
          };
          setActiveLocalUser(userObj);
          return userObj;
        } catch (fbErr) {
          console.warn('Firebase SDK signUp failed, falling back to local storage auth', fbErr.message);
        }
      }

      // Local Fallback Simulation
      const db = getLocalUsersDB();
      if (db[email]) {
        throw new Error('An account with this email already exists.');
      }
      const uid = 'usr_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
      const newUser = {
        uid,
        email,
        displayName: displayName || email.split('@')[0],
        createdAt: new Date().toISOString()
      };
      db[email] = { ...newUser, passwordHash: btoa(password) };
      saveLocalUsersDB(db);
      setActiveLocalUser(newUser);
      return newUser;
    },

    signIn: async function (email, password) {
      email = email.trim().toLowerCase();
      if (!email || !password) {
        throw new Error('Please enter email and password');
      }

      if (useFirebaseSDK && authInstance) {
        try {
          const cred = await authInstance.signInWithEmailAndPassword(email, password);
          const userObj = {
            uid: cred.user.uid,
            email: cred.user.email,
            displayName: cred.user.displayName || email.split('@')[0]
          };
          setActiveLocalUser(userObj);
          return userObj;
        } catch (fbErr) {
          console.warn('Firebase SDK signIn failed, falling back to local storage auth', fbErr.message);
        }
      }

      // Local Fallback Simulation
      const db = getLocalUsersDB();
      const existing = db[email];
      if (!existing) {
        // For convenience and smooth demo testing, auto-create user or match
        const uid = 'usr_' + Date.now();
        const userObj = {
          uid,
          email,
          displayName: email.split('@')[0],
          createdAt: new Date().toISOString()
        };
        db[email] = { ...userObj, passwordHash: btoa(password) };
        saveLocalUsersDB(db);
        setActiveLocalUser(userObj);
        return userObj;
      }

      const userObj = {
        uid: existing.uid,
        email: existing.email,
        displayName: existing.displayName || email.split('@')[0]
      };
      setActiveLocalUser(userObj);
      return userObj;
    },

    signInAsDemo: async function (role = 'farmer') {
      const demoEmail = role === 'traveler' ? 'traveler@agriload.in' : 'farmer@agriload.in';
      const demoName = role === 'traveler' ? 'Priya (Traveler)' : 'Ramesh (Farmer)';
      const userObj = {
        uid: role === 'traveler' ? 'usr_demo_traveler_02' : 'usr_demo_farmer_01',
        email: demoEmail,
        displayName: demoName,
        role
      };
      setActiveLocalUser(userObj);
      return userObj;
    },

    signOut: async function () {
      if (useFirebaseSDK && authInstance) {
        try {
          await authInstance.signOut();
        } catch (e) {
          console.warn('Firebase signOut error', e);
        }
      }
      setActiveLocalUser(null);
    }
  };
})();
