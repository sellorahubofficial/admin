// firebase.js (ADMIN PANEL) - UPDATED

// 🔹 Imports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getFirestore,
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// 🔹 Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAjDDeUcvxV7pxi68Gw_CDmUXQPPr1HZ5A",
  authDomain: "sellorahubofficial-50a12.firebaseapp.com",
  projectId: "sellorahubofficial-50a12",
  storageBucket: "sellorahubofficial-50a12.appspot.com",
  messagingSenderId: "878513005460",
  appId: "1:878513005460:web:07042393ad3b6812d62581"
};

// 🔹 Initialize
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Global variables
let adminPassword = "";
let currentUser = null;
let unsubscribeChannels = null;

// 🔹 Anonymous Login
signInAnonymously(auth)
  .then(() => {
    console.log("✅ Admin: Signed in anonymously");
  })
  .catch(err => {
    console.error("❌ Auth error:", err);
  });

// 🔹 Auth State Listener
onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    console.log("✅ Admin Auth Ready:", user.uid);
    
    try {
      // Load admin password
      await loadAdminPassword();
      
      // Start listening to channels
      listenChannels();
      
      // Auto-show password section if already logged in (from previous session)
      const loginPage = document.getElementById('loginPage');
      const adminDashboard = document.getElementById('adminDashboard');
      
      if (loginPage && adminDashboard) {
        // Check if user was previously logged in
        const wasLoggedIn = localStorage.getItem('adminLoggedIn') === 'true';
        if (wasLoggedIn) {
          loginPage.style.display = "none";
          adminDashboard.style.display = "block";
          
          // Show password change section
          const passwordSection = document.getElementById('passwordChangeSection');
          if (passwordSection) {
            passwordSection.style.display = "block";
          }
        }
      }
    } catch (error) {
      console.error("❌ Error in auth state:", error);
    }
  } else {
    console.log("❌ No user signed in");
    currentUser = null;
  }
});

// 🔹 Load Admin Password
async function loadAdminPassword() {
  try {
    const ref = doc(db, "settings", "admin");
    const snap = await getDoc(ref);
    
    if (snap.exists()) {
      adminPassword = snap.data().password || "admin123";
      console.log("✅ Admin password loaded:", adminPassword.substring(0, 3) + "***");
    } else {
      // Create default admin password
      adminPassword = "admin123";
      await setDoc(ref, {
        password: adminPassword,
        updatedAt: serverTimestamp()
      });
      console.log("✅ Default admin password created");
    }
  } catch (error) {
    console.error("❌ Error loading admin password:", error);
    adminPassword = "admin123"; // Fallback
  }
}

// 🔹 Admin Login Function
window.loginAdmin = async () => {
  try {
    const input = document.getElementById("adminPasswordInput").value;
    const errElement = document.getElementById("loginError");
    
    if (!adminPassword) {
      await loadAdminPassword();
    }
    
    if (input === adminPassword) {
      // Hide login, show dashboard
      document.getElementById("loginPage").style.display = "none";
      document.getElementById("adminDashboard").style.display = "block";
      
      // Show password change section
      const passwordSection = document.getElementById('passwordChangeSection');
      if (passwordSection) {
        passwordSection.style.display = "block";
      }
      
      // Clear error
      if (errElement) {
        errElement.textContent = "";
      }
      
      // Store login state
      localStorage.setItem('adminLoggedIn', 'true');
      
      console.log("✅ Admin login successful");
    } else {
      if (errElement) {
        errElement.textContent = "❌ Wrong password. Try: admin123";
      }
      console.log("❌ Admin login failed");
    }
  } catch (error) {
    console.error("❌ Login error:", error);
    const errElement = document.getElementById("loginError");
    if (errElement) {
      errElement.textContent = "❌ Login error. Please refresh.";
    }
  }
};

// 🔹 Change Admin Password Function
window.changeAdminPasswordUI = async () => {
  try {
    const oldP = document.getElementById("oldPassword").value;
    const newP = document.getElementById("newPassword").value;
    const msgElement = document.getElementById("passwordMessage");
    
    // Validate inputs
    if (!oldP || !newP) {
      if (msgElement) {
        msgElement.textContent = "❌ Please fill both fields";
        msgElement.className = "password-message password-error";
        msgElement.style.display = "block";
      }
      return;
    }
    
    if (newP.length < 4) {
      if (msgElement) {
        msgElement.textContent = "❌ New password must be at least 4 characters";
        msgElement.className = "password-message password-error";
        msgElement.style.display = "block";
      }
      return;
    }
    
    // Check old password
    if (oldP !== adminPassword) {
      if (msgElement) {
        msgElement.textContent = "❌ Old password is incorrect";
        msgElement.className = "password-message password-error";
        msgElement.style.display = "block";
      }
      return;
    }
    
    // Update password in Firestore
    await updateDoc(doc(db, "settings", "admin"), {
      password: newP,
      updatedAt: serverTimestamp()
    });
    
    // Update local variable
    adminPassword = newP;
    
    // Show success message
    if (msgElement) {
      msgElement.textContent = "✅ Password changed successfully!";
      msgElement.className = "password-message password-success";
      msgElement.style.display = "block";
    }
    
    // Clear input fields
    document.getElementById("oldPassword").value = "";
    document.getElementById("newPassword").value = "";
    
    console.log("✅ Admin password changed");
    
    // Auto-hide message after 3 seconds
    setTimeout(() => {
      if (msgElement) {
        msgElement.style.display = "none";
      }
    }, 3000);
    
  } catch (error) {
    console.error("❌ Error changing password:", error);
    const msgElement = document.getElementById("passwordMessage");
    if (msgElement) {
      msgElement.textContent = "❌ Error: " + error.message;
      msgElement.className = "password-message password-error";
      msgElement.style.display = "block";
    }
  }
};

// 🔹 Listen to Channels
function listenChannels() {
  try {
    const q = query(
      collection(db, "channels"),
      orderBy("createdAt", "desc")
    );
    
    unsubscribeChannels = onSnapshot(q, (snap) => {
      const channels = [];
      snap.forEach(doc => {
        channels.push({ 
          id: doc.id, 
          ...doc.data() 
        });
      });
      
      // Update UI
      if (window.adminApp && window.adminApp.setChannels) {
        window.adminApp.setChannels(channels);
      }
      
      console.log("✅ Channels loaded:", channels.length);
      
    }, (error) => {
      console.error("❌ Error listening to channels:", error);
      
      // Show permission error in UI
      const channelsTableBody = document.getElementById('channelsTableBody');
      if (channelsTableBody) {
        channelsTableBody.innerHTML = `
          <tr>
            <td colspan="6" style="text-align: center; padding: 40px; color: var(--danger);">
              <i class="fas fa-exclamation-triangle"></i>
              <p>Firestore Permission Error</p>
              <small>Check Firestore rules</small>
            </td>
          </tr>
        `;
      }
    });
    
  } catch (error) {
    console.error("❌ Error setting up channel listener:", error);
  }
}

// 🔹 Add Channel
async function addChannel(channelData) {
  try {
    // Add timestamp
    channelData.createdAt = serverTimestamp();
    
    const docRef = await addDoc(collection(db, "channels"), channelData);
    console.log("✅ Channel added with ID:", docRef.id);
    return { success: true, id: docRef.id };
  } catch (error) {
    console.error("❌ Error adding channel:", error);
    return { 
      success: false, 
      error: error.message || "Failed to add channel" 
    };
  }
}

// 🔹 Update Channel
async function updateChannel(id, data) {
  try {
    await updateDoc(doc(db, "channels", id), data);
    console.log("✅ Channel updated:", id);
    return { success: true };
  } catch (error) {
    console.error("❌ Error updating channel:", error);
    return { 
      success: false, 
      error: error.message || "Failed to update channel" 
    };
  }
}

// 🔹 Delete Channel
async function deleteChannel(id) {
  try {
    await deleteDoc(doc(db, "channels", id));
    console.log("✅ Channel deleted:", id);
    return { success: true };
  } catch (error) {
    console.error("❌ Error deleting channel:", error);
    return { 
      success: false, 
      error: error.message || "Failed to delete channel" 
    };
  }
}

// 🔹 Logout Function
window.logoutAdmin = function() {
  try {
    // Hide dashboard, show login
    document.getElementById("loginPage").style.display = "block";
    document.getElementById("adminDashboard").style.display = "none";
    
    // Hide password section
    const passwordSection = document.getElementById('passwordChangeSection');
    if (passwordSection) {
      passwordSection.style.display = "none";
    }
    
    // Clear login state
    localStorage.removeItem('adminLoggedIn');
    
    // Clear inputs
    const adminPasswordInput = document.getElementById("adminPasswordInput");
    const oldPasswordInput = document.getElementById("oldPassword");
    const newPasswordInput = document.getElementById("newPassword");
    
    if (adminPasswordInput) adminPasswordInput.value = "";
    if (oldPasswordInput) oldPasswordInput.value = "";
    if (newPasswordInput) newPasswordInput.value = "";
    
    // Clear any form data
    const channelForm = document.getElementById("channelForm");
    if (channelForm && channelForm.style.display !== "none") {
      channelForm.style.display = "none";
      const channelFormElement = document.getElementById("channelFormElement");
      if (channelFormElement) channelFormElement.reset();
    }
    
    // Clear error messages
    const loginError = document.getElementById("loginError");
    const passwordMessage = document.getElementById("passwordMessage");
    
    if (loginError) loginError.textContent = "";
    if (passwordMessage) {
      passwordMessage.textContent = "";
      passwordMessage.style.display = "none";
    }
    
    console.log("✅ Admin logged out");
    
  } catch (error) {
    console.error("❌ Logout error:", error);
  }
};

// 🔹 Export functions
window.firebaseApp = {
  addChannel,
  updateChannel,
  deleteChannel,
  db,
  auth,
  currentUser: () => currentUser,
  signOut: () => auth.signOut()
};