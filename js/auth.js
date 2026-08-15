/**
 * Agri-Load Auth UI & Navigation Handler
 * Coordinates login/signup flows, language preference storage, and user session sync.
 */

(function () {
  function updateNavbarAuth(user) {
    const authContainer = document.getElementById('navbarAuthContainer');
    if (!authContainer) return;

    if (user) {
      const displayName = user.displayName || user.email.split('@')[0];
      const initial = displayName.charAt(0).toUpperCase();

      authContainer.innerHTML = `
        <div class="dropdown">
          <button class="btn btn-outline-success rounded-pill d-flex align-items-center gap-2 px-3 py-2 dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">
            <span class="rounded-circle bg-success text-white d-inline-flex align-items-center justify-content-center fw-bold" style="width: 26px; height: 26px; font-size: 0.85rem;">
              ${initial}
            </span>
            <span class="fw-semibold text-truncate" style="max-width: 140px;">${displayName}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm border-0 rounded-3 mt-2">
            <li class="px-3 py-2 border-bottom">
              <small class="text-muted d-block">Signed in as</small>
              <strong class="text-truncate d-block small">${user.email}</strong>
            </li>
            <li><a class="dropdown-item py-2" href="#payment-history">📜 <span data-i18n="nav.paymentHistory">Payment History</span></a></li>
            <li><a class="dropdown-item py-2" href="#farmer-portal">🌾 <span data-i18n="nav.farmerPortal">Farmer Portal</span></a></li>
            <li><a class="dropdown-item py-2" href="#traveler-portal">🚗 <span data-i18n="nav.travelerPortal">Traveler Portal</span></a></li>
            <li><hr class="dropdown-divider"></li>
            <li>
              <button class="dropdown-item py-2 text-danger fw-semibold" id="logoutButton" type="button">
                🚪 <span data-i18n="nav.logout">Logout</span>
              </button>
            </li>
          </ul>
        </div>
      `;

      const logoutBtn = document.getElementById('logoutButton');
      if (logoutBtn) {
        logoutBtn.addEventListener('click', async () => {
          await window.AgriAuth.signOut();
          if (window.i18n) {
            window.i18n.speak('auth.loggedOut');
          }
          window.location.reload();
        });
      }
    } else {
      authContainer.innerHTML = `
        <a href="login.html" class="btn btn-outline-success rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-2">
          <span>👤</span>
          <span data-i18n="nav.login">Login / Sign Up</span>
        </a>
      `;
    }
  }

  // Bind auth forms if on login.html
  function initLoginPage() {
    const authForm = document.getElementById('agriAuthForm');
    if (!authForm) return;

    const emailInput = document.getElementById('authEmail');
    const passwordInput = document.getElementById('authPassword');
    const confirmPasswordInput = document.getElementById('authConfirmPassword');
    const confirmPasswordContainer = document.getElementById('confirmPasswordContainer');
    const authLangSelect = document.getElementById('authLanguageSelect');
    const submitBtn = document.getElementById('authSubmitBtn');
    const formTitle = document.getElementById('authFormTitle');
    const formSubtitle = document.getElementById('authFormSubtitle');
    const switchModeBtn = document.getElementById('authSwitchModeBtn');
    const authErrorAlert = document.getElementById('authErrorAlert');
    const demoFarmerBtn = document.getElementById('demoFarmerBtn');
    const demoTravelerBtn = document.getElementById('demoTravelerBtn');

    let isSignUp = false;

    // Pre-select language if stored
    const savedLang = localStorage.getItem('agri-load-lang') || sessionStorage.getItem('agri-load-lang') || 'en';
    if (authLangSelect) {
      authLangSelect.value = savedLang;
    }

    function saveSelectedLanguage() {
      const chosen = authLangSelect ? authLangSelect.value : (window.i18n ? window.i18n.getLanguage() : 'en');
      localStorage.setItem('agri-load-lang', chosen);
      sessionStorage.setItem('agri-load-lang', chosen);
      if (window.i18n) {
        window.i18n.setLanguage(chosen);
      }
      return chosen;
    }

    function setMode(signUp) {
      isSignUp = signUp;
      if (isSignUp) {
        if (confirmPasswordContainer) confirmPasswordContainer.style.display = 'block';
        if (confirmPasswordInput) confirmPasswordInput.setAttribute('required', 'required');
        if (formTitle) formTitle.setAttribute('data-i18n', 'auth.signupTitle');
        if (formSubtitle) formSubtitle.setAttribute('data-i18n', 'auth.subtitle');
        if (submitBtn) submitBtn.setAttribute('data-i18n', 'auth.signupBtn');
        if (switchModeBtn) switchModeBtn.setAttribute('data-i18n', 'auth.switchLogin');
      } else {
        if (confirmPasswordContainer) confirmPasswordContainer.style.display = 'none';
        if (confirmPasswordInput) confirmPasswordInput.removeAttribute('required');
        if (formTitle) formTitle.setAttribute('data-i18n', 'auth.loginTitle');
        if (formSubtitle) formSubtitle.setAttribute('data-i18n', 'auth.subtitle');
        if (submitBtn) submitBtn.setAttribute('data-i18n', 'auth.loginBtn');
        if (switchModeBtn) switchModeBtn.setAttribute('data-i18n', 'auth.switchSignup');
      }
      if (window.i18n) {
        window.i18n.init();
      }
      if (authErrorAlert) {
        authErrorAlert.classList.add('d-none');
      }
    }

    if (switchModeBtn) {
      switchModeBtn.addEventListener('click', (e) => {
        e.preventDefault();
        setMode(!isSignUp);
      });
    }

    // Demo login buttons
    if (demoFarmerBtn) {
      demoFarmerBtn.addEventListener('click', async () => {
        try {
          saveSelectedLanguage();
          await window.AgriAuth.signInAsDemo('farmer');
          if (window.i18n) {
            window.i18n.speak('auth.signedInSuccess');
          }
          window.location.href = 'index.html#farmer-portal';
        } catch (err) {
          console.error(err);
        }
      });
    }

    if (demoTravelerBtn) {
      demoTravelerBtn.addEventListener('click', async () => {
        try {
          saveSelectedLanguage();
          await window.AgriAuth.signInAsDemo('traveler');
          if (window.i18n) {
            window.i18n.speak('auth.signedInSuccess');
          }
          window.location.href = 'index.html#traveler-portal';
        } catch (err) {
          console.error(err);
        }
      });
    }

    // Submit handler
    authForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      const confirmPassword = confirmPasswordInput ? confirmPasswordInput.value : '';

      // Save language choice
      saveSelectedLanguage();

      if (authErrorAlert) authErrorAlert.classList.add('d-none');

      try {
        if (isSignUp) {
          if (password !== confirmPassword) {
            throw new Error(window.i18n ? window.i18n.t('auth.passwordsDoNotMatch') : 'Passwords do not match');
          }
          if (password.length < 6) {
            throw new Error(window.i18n ? window.i18n.t('auth.passwordTooShort') : 'Password must be at least 6 characters');
          }
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Creating Account...`;

          await window.AgriAuth.signUp(email, password);
          if (window.i18n) window.i18n.speak('auth.signedUpSuccess');
        } else {
          submitBtn.disabled = true;
          submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Signing In...`;

          await window.AgriAuth.signIn(email, password);
          if (window.i18n) window.i18n.speak('auth.signedInSuccess');
        }

        // Redirect to homepage
        window.location.href = 'index.html';
      } catch (err) {
        if (authErrorAlert) {
          authErrorAlert.textContent = err.message || 'Authentication error. Please check your credentials.';
          authErrorAlert.classList.remove('d-none');
        }
        submitBtn.disabled = false;
        if (isSignUp) {
          submitBtn.textContent = window.i18n ? window.i18n.t('auth.signupBtn') : 'Create Account';
        } else {
          submitBtn.textContent = window.i18n ? window.i18n.t('auth.loginBtn') : 'Sign In';
        }
        if (window.i18n) {
          window.i18n.speak(err.message || 'Authentication error');
        }
      }
    });

    // Check if query param wants signup
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('mode') === 'signup') {
      setMode(true);
    }
  }

  // Initialize
  if (window.AgriAuth) {
    window.AgriAuth.onAuthStateChanged((user) => {
      updateNavbarAuth(user);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      initLoginPage();
      if (window.AgriAuth) updateNavbarAuth(window.AgriAuth.getCurrentUser());
    });
  } else {
    initLoginPage();
    if (window.AgriAuth) updateNavbarAuth(window.AgriAuth.getCurrentUser());
  }
})();
