(function () {
  'use strict';

  const Core = window.RentalXCore;
  const Store = window.RentalXData;

  async function hashPassword(password) {
    const data = new TextEncoder().encode(password);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
  }

  function safeUser(user) {
    if (!user) return null;
    const { password, passwordHash, ...publicUser } = user;
    return publicUser;
  }

  async function register(form) {
    const payload = Object.fromEntries(new FormData(form).entries());
    const users = Store.collection('users');
    const email = String(payload.email || '').trim().toLowerCase();
    const phone = Core.normalizePakistanPhone(payload.phone);

    if (String(payload.password || '').length < 8) throw new Error('Password must contain at least 8 characters.');
    if (payload.password !== payload.confirmPassword) throw new Error('Passwords do not match.');
    if (!Core.isPakistanPhone(phone)) throw new Error('Enter a valid Pakistan mobile number, such as 03001234567.');
    if (users.some((user) => user.email?.toLowerCase() === email)) throw new Error('An account already exists with this email address.');

    const user = {
      id: Core.generateId('USR'), name: String(payload.fullname || '').trim(), email, phone,
      cnic: String(payload.cnic || '').trim(), drivingLicense: String(payload.drivingLicense || '').trim(),
      address: String(payload.address || '').trim(), role: 'customer', mobileVerified: false,
      passwordHash: await hashPassword(payload.password), createdAt: new Date().toISOString(),
    };
    users.push(user);
    Store.saveCollection('users', users);
    Store.setCurrentUser(safeUser(user));
    localStorage.setItem(Store.KEYS.token, Core.generateId('SESSION'));
    Store.notify(user.id, 'Account created', 'Your RentalX account has been created successfully.', 'success', `account-created:${user.id}`);
    Store.notify(user.id, 'Mobile verification required', 'Please verify your mobile number before production use. Demo mode records this notification only.', 'warning', `mobile-verification:${user.id}`);
    return user;
  }

  async function login(form) {
    const payload = Object.fromEntries(new FormData(form).entries());
    const email = String(payload.email || '').trim().toLowerCase();
    const hash = await hashPassword(payload.password || '');
    const users = Store.collection('users');
    const user = users.find((item) => item.email?.toLowerCase() === email);
    if (!user) throw new Error('Invalid email address or password.');

    const valid = user.passwordHash ? user.passwordHash === hash : user.password === payload.password;
    if (!valid) throw new Error('Invalid email address or password.');

    if (!user.passwordHash) {
      user.passwordHash = hash;
      delete user.password;
      Store.saveCollection('users', users);
    }
    Store.setCurrentUser(safeUser(user));
    localStorage.setItem(Store.KEYS.token, Core.generateId('SESSION'));
    sessionStorage.setItem('rentalx_flash', 'Signed in successfully.');
    return user;
  }

  function logout() {
    Store.setCurrentUser(null);
    sessionStorage.setItem('rentalx_flash', 'You have been logged out successfully.');
    window.location.replace('signin.html');
  }

  function requireAuth(role) {
    const user = Store.currentUser();
    const token = localStorage.getItem(Store.KEYS.token);
    if (!user || !token) {
      sessionStorage.setItem('rentalx_flash', 'Please sign in to access that page.');
      window.location.replace('signin.html');
      return null;
    }
    if (role && user.role !== role) {
      sessionStorage.setItem('rentalx_flash', 'You are not authorised to access that page.');
      window.location.replace('index.html');
      return null;
    }
    return user;
  }

  async function handleForm(form, action) {
    const button = form.querySelector('button[type="submit"]');
    const original = button?.innerHTML;
    try {
      if (button) {
        button.disabled = true;
        button.innerHTML = '<i class="ri-loader-4-line spin"></i> Please wait';
      }
      await action(form);
      window.location.replace('index.html');
    } catch (error) {
      window.RentalXUI?.toast(error.message || 'Unable to complete the request.', 'error');
    } finally {
      if (button) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const signupForm = document.getElementById('signup-form');
    const signinForm = document.getElementById('signin-form');
    signupForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      handleForm(signupForm, register);
    });
    signinForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      handleForm(signinForm, login);
    });
  });

  window.RentalXAuth = { hashPassword, register, login, logout, requireAuth, currentUser: Store.currentUser };
})();
