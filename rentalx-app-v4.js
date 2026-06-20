(function () {
  'use strict';

  const Core = window.RentalXCore;
  const Store = window.RentalXData;
  const Auth = window.RentalXAuth;
  const BUILD_ID = 'v4-date-fix';
  window.RENTALX_BUILD_ID = BUILD_ID;
  console.info(`[RentalX] ${BUILD_ID} loaded from`, window.location.href);

  const state = {
    selectedCarId: new URLSearchParams(window.location.search).get('car') || null,
    quote: null,
  };

  function toast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const item = document.createElement('div');
    item.className = `toast toast--${type}`;
    item.innerHTML = `<i class="${type === 'success' ? 'ri-checkbox-circle-line' : type === 'error' ? 'ri-error-warning-line' : type === 'warning' ? 'ri-alert-line' : 'ri-information-line'}"></i><span>${Core.escapeHtml(message)}</span><button aria-label="Close notification"><i class="ri-close-line"></i></button>`;
    item.querySelector('button').addEventListener('click', () => item.remove());
    container.appendChild(item);
    setTimeout(() => item.remove(), 5200);
  }

  window.RentalXUI = { toast };

  function pageName() {
    return document.body.dataset.page || '';
  }

  function isProtectedPage() {
    return ['rent', 'bookings', 'notifications', 'profile', 'admin'].includes(pageName());
  }

  function ensureAccess() {
    if (!isProtectedPage()) return true;
    if (pageName() === 'admin') return Boolean(Auth.requireAuth('admin'));
    return Boolean(Auth.requireAuth());
  }

  function notificationCount(userId) {
    return Store.collection('notifications').filter((item) => item.userId === userId && !item.isRead).length;
  }

  function buildHeader() {
    const host = document.getElementById('site-header');
    if (!host) return;
    const user = Store.currentUser();
    const unread = user ? notificationCount(user.id) : 0;
    const accountLinks = user
      ? `<li class="nav__account"><a href="${user.role === 'admin' ? 'admin.html' : 'bookings.html'}"><i class="ri-user-3-line"></i> ${Core.escapeHtml(user.name.split(' ')[0])}</a></li>
         <li class="nav__notification"><a href="notifications.html" aria-label="Notifications"><i class="ri-notification-3-line"></i><span class="notification-badge" id="notification-badge" ${unread ? '' : 'hidden'}>${unread}</span></a></li>
         <li><button class="btn btn__logout" id="logout-btn"><i class="ri-logout-box-r-line"></i> Logout</button></li>`
      : `<li class="nav__auth-mobile"><a href="signup.html">Sign Up</a></li><li class="nav__auth-mobile"><a href="signin.html">Sign In</a></li>`;
    const desktopAuth = user
      ? ''
      : `<div class="nav__btns"><a href="signup.html" class="btn btn__primary">Sign Up</a><a href="signin.html" class="btn btn__outline">Sign In</a></div>`;

    host.innerHTML = `
      <nav class="site-nav" aria-label="Primary navigation">
        <div class="nav__header">
          <a href="index.html" class="nav__logo">RentalX</a>
          <button class="nav__menu__btn" id="menu-btn" aria-label="Open menu" aria-expanded="false"><i class="ri-menu-line"></i></button>
        </div>
        <ul class="nav__links" id="nav-links">
          <li><a href="index.html">Home</a></li>
          <li><a href="rent.html">Rent</a></li>
          <li><a href="cars.html">Cars</a></li>
          ${user && user.role !== 'admin' ? '<li><a href="bookings.html">My Bookings</a></li>' : ''}
          ${user?.role === 'admin' ? '<li><a href="admin.html">Admin</a></li>' : ''}
          <li><a href="index.html#contact">Contact</a></li>
          ${accountLinks}
        </ul>
        ${desktopAuth}
      </nav>`;

    const menuBtn = document.getElementById('menu-btn');
    const navLinks = document.getElementById('nav-links');
    menuBtn?.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.querySelector('i').className = open ? 'ri-close-line' : 'ri-menu-line';
    });

    const current = window.location.pathname.split('/').pop() || 'index.html';
    navLinks.querySelectorAll('a').forEach((link) => {
      const href = link.getAttribute('href').split('#')[0];
      if (href === current) link.classList.add('active');
    });

    document.getElementById('logout-btn')?.addEventListener('click', () => {
      if (window.confirm('Are you sure you want to log out?')) Auth.logout();
    });
  }

  function handleFlash() {
    const flash = sessionStorage.getItem('rentalx_flash');
    if (flash) {
      sessionStorage.removeItem('rentalx_flash');
      setTimeout(() => toast(flash, 'success'), 80);
    }
  }

  function carStatus(car, pickup, returnDate) {
    if (car.status === 'Unavailable') return 'Unavailable';
    if (pickup && returnDate && !Core.isCarAvailable(car.id, pickup, returnDate, Store.collection('bookings'))) return 'Booked';
    return 'Available';
  }

  function showroomNames(car) {
    const showrooms = Store.collection('showrooms');
    return car.showroomIds.map((id) => showrooms.find((item) => item.id === id)?.city).filter(Boolean).join(', ');
  }

  function isFavourite(carId) {
    const user = Store.currentUser();
    return Boolean(user && Store.collection('favourites').some((item) => item.userId === user.id && item.carId === carId));
  }

  function renderCarCard(car, options = {}) {
    const status = carStatus(car, options.pickup, options.returnDate);
    const actionLabel = options.selectMode ? 'Select Car' : 'Rent Now';
    return `<article class="car-card" data-car-id="${car.id}">
      <div class="car-card__media">
        <img src="${car.image}" alt="${Core.escapeHtml(car.name)}" loading="lazy">
        <span class="status-badge status-badge--${status.toLowerCase()}">${status}</span>
        <button class="icon-btn favourite-btn ${isFavourite(car.id) ? 'is-active' : ''}" data-favourite="${car.id}" aria-label="Save ${Core.escapeHtml(car.name)} to favourites"><i class="${isFavourite(car.id) ? 'ri-heart-fill' : 'ri-heart-line'}"></i></button>
      </div>
      <div class="car-card__body">
        <div class="car-card__title"><div><p>${Core.escapeHtml(car.brand)} · ${car.year}</p><h3>${Core.escapeHtml(car.name)}</h3></div><strong>${Core.formatCurrency(car.dailyRate)}<small>/day</small></strong></div>
        <p class="car-card__description">${Core.escapeHtml(car.description)}</p>
        <div class="car-specs">
          <span><i class="ri-settings-3-line"></i>${car.transmission}</span>
          <span><i class="ri-gas-station-line"></i>${car.fuel}</span>
          <span><i class="ri-group-line"></i>${car.seats} seats</span>
          <span><i class="ri-car-line"></i>${car.type}</span>
        </div>
        <p class="car-card__locations"><i class="ri-map-pin-2-line"></i>${Core.escapeHtml(showroomNames(car))}</p>
        <button class="btn ${status === 'Available' ? 'btn__primary' : 'btn__disabled'} car-action-btn" data-car-action="${car.id}" ${status !== 'Available' ? 'disabled' : ''}>${actionLabel}</button>
      </div>
    </article>`;
  }

  function bindCarActions(container, selectMode = false) {
    container?.querySelectorAll('[data-favourite]').forEach((button) => {
      button.addEventListener('click', () => toggleFavourite(button.dataset.favourite));
    });
    container?.querySelectorAll('[data-car-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const user = Store.currentUser();
        if (!user) {
          sessionStorage.setItem('rentalx_flash', 'Please sign in before renting a car.');
          window.location.href = 'signin.html';
          return;
        }
        if (selectMode) selectCar(button.dataset.carAction);
        else window.location.href = `rent.html?car=${encodeURIComponent(button.dataset.carAction)}`;
      });
    });
  }

  function toggleFavourite(carId) {
    const user = Store.currentUser();
    if (!user) {
      toast('Please sign in to save favourite cars.', 'warning');
      return;
    }
    const favourites = Store.collection('favourites');
    const index = favourites.findIndex((item) => item.userId === user.id && item.carId === carId);
    if (index >= 0) {
      favourites.splice(index, 1);
      toast('Removed from favourites.', 'info');
    } else {
      favourites.push({ id: Core.generateId('FAV'), userId: user.id, carId, createdAt: new Date().toISOString() });
      toast('Car saved to favourites.', 'success');
    }
    Store.saveCollection('favourites', favourites);
    renderCurrentPage();
  }

  function renderHome() {
    const grid = document.getElementById('home-car-grid');
    if (grid) {
      grid.innerHTML = Store.collection('cars').map((car) => renderCarCard(car)).join('');
      bindCarActions(grid);
    }
    const showroomGrid = document.getElementById('showroom-grid');
    if (showroomGrid) {
      showroomGrid.innerHTML = Store.collection('showrooms').map((showroom) => `
        <article class="showroom-card">
          <span><i class="ri-building-2-line"></i></span>
          <h3>${Core.escapeHtml(showroom.name)}</h3>
          <p>${Core.escapeHtml(showroom.address)}</p>
          <p><i class="ri-phone-line"></i> ${Core.escapeHtml(showroom.phone)}</p>
          <p><i class="ri-time-line"></i> ${Core.escapeHtml(showroom.hours)}</p>
          <a href="${showroom.mapUrl}" target="_blank" rel="noopener" class="text-link">View map <i class="ri-external-link-line"></i></a>
        </article>`).join('');
    }
  }

  function populateFilterOptions() {
    const cars = Store.collection('cars');
    const showrooms = Store.collection('showrooms');
    const map = {
      'filter-city': [...new Set(showrooms.map((item) => item.city))],
      'filter-brand': [...new Set(cars.map((item) => item.brand))],
      'filter-transmission': [...new Set(cars.map((item) => item.transmission))],
      'filter-fuel': [...new Set(cars.map((item) => item.fuel))],
      'filter-seats': [...new Set(cars.map((item) => String(item.seats)))],
    };
    Object.entries(map).forEach(([id, values]) => {
      const select = document.getElementById(id);
      if (!select || select.options.length > 1) return;
      values.sort().forEach((value) => select.insertAdjacentHTML('beforeend', `<option value="${Core.escapeHtml(value)}">${Core.escapeHtml(value)}</option>`));
    });
  }

  function filteredCars() {
    const cars = Store.collection('cars');
    const get = (id) => document.getElementById(id)?.value || '';
    const city = get('filter-city');
    const showroom = Store.collection('showrooms').find((item) => item.city === city);
    const maxPrice = Number(get('filter-price') || Infinity);
    const pickup = get('search-pickup') || get('pickup-date');
    const returnDate = get('search-return') || get('return-date');
    return cars.filter((car) => {
      const status = carStatus(car, pickup, returnDate);
      return (!city || car.showroomIds.includes(showroom?.id)) &&
        (!get('filter-brand') || car.brand === get('filter-brand')) &&
        (!get('filter-transmission') || car.transmission === get('filter-transmission')) &&
        (!get('filter-fuel') || car.fuel === get('filter-fuel')) &&
        (!get('filter-seats') || String(car.seats) === get('filter-seats')) &&
        (!get('filter-availability') || status === get('filter-availability')) &&
        car.dailyRate <= maxPrice;
    });
  }

  function renderCarsPage() {
    populateFilterOptions();
    const grid = document.getElementById('cars-grid');
    if (!grid) return;
    const pickup = document.getElementById('search-pickup')?.value;
    const returnDate = document.getElementById('search-return')?.value;
    const cars = filteredCars();
    grid.innerHTML = cars.length
      ? cars.map((car) => renderCarCard(car, { pickup, returnDate })).join('')
      : '<div class="empty-state"><i class="ri-car-line"></i><h3>No matching cars</h3><p>Adjust the filters or rental dates and try again.</p></div>';
    bindCarActions(grid);
    const result = document.getElementById('car-result-count');
    if (result) result.textContent = `${cars.length} car${cars.length === 1 ? '' : 's'} found`;
  }

  function initCarsFilters() {
    const ids = ['filter-city', 'filter-brand', 'filter-transmission', 'filter-fuel', 'filter-seats', 'filter-availability', 'filter-price', 'search-pickup', 'search-return'];
    ids.forEach((id) => document.getElementById(id)?.addEventListener('input', renderCarsPage));
    const price = document.getElementById('filter-price');
    const output = document.getElementById('filter-price-output');
    price?.addEventListener('input', () => { if (output) output.textContent = Core.formatCurrency(price.value); });
    document.getElementById('reset-filters')?.addEventListener('click', () => {
      document.getElementById('car-filters')?.reset();
      if (output && price) output.textContent = Core.formatCurrency(price.max);
      renderCarsPage();
    });
  }

  function populateBookingForm() {
    const user = Store.currentUser();
    const fields = {
      'customer-name': user?.name, 'customer-email': user?.email, 'customer-phone': user?.phone,
      'customer-cnic': user?.cnic, 'customer-license': user?.drivingLicense, 'delivery-address': user?.address,
    };
    Object.entries(fields).forEach(([id, value]) => { const el = document.getElementById(id); if (el && value) el.value = value; });

    const showroomSelect = document.getElementById('showroom-id');
    if (showroomSelect) {
      showroomSelect.innerHTML = '<option value="">Select pickup showroom</option>' + Store.collection('showrooms').map((item) => `<option value="${item.id}">${Core.escapeHtml(item.name)} — ${Core.escapeHtml(item.city)}</option>`).join('');
    }
    const citySelect = document.getElementById('delivery-city');
    if (citySelect) {
      citySelect.innerHTML = '<option value="">Select city</option>' + Store.collection('showrooms').map((item) => `<option value="${Core.escapeHtml(item.city)}">${Core.escapeHtml(item.city)}</option>`).join('');
    }
    const today = Core.localTodayISO();
    ['pickup-date', 'return-date'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.min = today;
    });
    const buildMarker = document.getElementById('rentalx-build-marker');
    if (buildMarker) buildMarker.textContent = `Build ${BUILD_ID} · Browser date ${today}`;
  }

  function renderRentCars() {
    populateFilterOptions();
    const grid = document.getElementById('rent-car-grid');
    if (!grid) return;
    const pickup = document.getElementById('pickup-date')?.value;
    const returnDate = document.getElementById('return-date')?.value;
    const cars = filteredCars();
    grid.innerHTML = cars.length
      ? cars.map((car) => renderCarCard(car, { pickup, returnDate, selectMode: true })).join('')
      : '<div class="empty-state"><i class="ri-calendar-close-line"></i><h3>No cars available</h3><p>Try different dates, a different city, or another filter.</p></div>';
    bindCarActions(grid, true);
    if (state.selectedCarId && cars.some((item) => item.id === state.selectedCarId)) selectCar(state.selectedCarId, false);
  }

  function selectCar(carId, scroll = true) {
    const car = Store.collection('cars').find((item) => item.id === carId);
    if (!car) return;
    const pickup = document.getElementById('pickup-date')?.value;
    const returnDate = document.getElementById('return-date')?.value;
    if (pickup && returnDate && !Core.isCarAvailable(car.id, pickup, returnDate, Store.collection('bookings'))) {
      toast('This car is already reserved for the selected dates.', 'error');
      return;
    }
    state.selectedCarId = carId;
    document.querySelectorAll('.car-card').forEach((card) => card.classList.toggle('is-selected', card.dataset.carId === carId));
    const panel = document.getElementById('selected-car-panel');
    if (panel) {
      panel.innerHTML = `<img src="${car.image}" alt="${Core.escapeHtml(car.name)}"><div><span class="eyebrow">SELECTED CAR</span><h3>${Core.escapeHtml(car.name)}</h3><p>${car.transmission} · ${car.fuel} · ${car.seats} seats</p><strong>${Core.formatCurrency(car.dailyRate)} / day</strong></div>`;
    }
    updateShowroomsForCar(car);
    updateAvailabilityCalendar();
    updateBookingSummary();
    if (scroll) document.getElementById('booking-details')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function updateShowroomsForCar(car) {
    const select = document.getElementById('showroom-id');
    if (!select) return;
    const showrooms = Store.collection('showrooms').filter((item) => car.showroomIds.includes(item.id));
    const previous = select.value;
    select.innerHTML = '<option value="">Select pickup showroom</option>' + showrooms.map((item) => `<option value="${item.id}">${Core.escapeHtml(item.name)} — ${Core.escapeHtml(item.city)}</option>`).join('');
    if (showrooms.some((item) => item.id === previous)) select.value = previous;
  }

  function updateAvailabilityCalendar() {
    const host = document.getElementById('availability-calendar');
    if (!host || !state.selectedCarId) return;
    const bookings = Store.collection('bookings').filter((item) => item.carId === state.selectedCarId && Core.BLOCKING_BOOKING_STATUSES.includes(item.bookingStatus));
    host.innerHTML = bookings.length
      ? bookings.map((item) => `<span><i class="ri-calendar-event-line"></i>${Core.formatDate(item.pickupDate)} – ${Core.formatDate(item.returnDate)}</span>`).join('')
      : '<span class="available-message"><i class="ri-checkbox-circle-line"></i>No reserved dates are currently recorded.</span>';
  }

  function updateConditionalFields() {
    const deliveryOption = document.querySelector('[name="deliveryOption"]:checked')?.value || 'showroom_pickup';
    const paymentMethod = document.getElementById('payment-method')?.value || '';
    const deliveryFields = document.getElementById('delivery-fields');
    const paymentFields = document.getElementById('payment-fields');
    if (deliveryFields) deliveryFields.hidden = deliveryOption !== 'home_delivery';
    if (paymentFields) {
      if (paymentMethod === 'pay_on_pickup' || !paymentMethod) paymentFields.innerHTML = '';
      else if (paymentMethod === 'bank_transfer') paymentFields.innerHTML = `
        <div class="form-grid form-grid--2"><div class="form-group"><label for="bank-name">Bank name</label><input id="bank-name" name="bankName" required></div><div class="form-group"><label for="account-title">Account title</label><input id="account-title" name="accountTitle" required></div><div class="form-group"><label for="bank-account-number">Account number / IBAN</label><input id="bank-account-number" name="bankAccountNumber" required></div><div class="form-group"><label for="transaction-id">Transaction reference</label><input id="transaction-id" name="transactionId" required></div></div>
        <div class="payment-account-note"><strong>RentalX Bank Transfer (demo)</strong><span>Account details must be configured through environment variables in production.</span></div>
        ${receiptField()}`;
      else paymentFields.innerHTML = `
        <div class="form-grid form-grid--3"><div class="form-group"><label for="payer-name">Account holder name</label><input id="payer-name" name="payerName" required></div><div class="form-group"><label for="payer-phone">Account mobile number</label><input id="payer-phone" name="payerPhone" placeholder="03001234567" required></div><div class="form-group"><label for="transaction-id">Transaction ID</label><input id="transaction-id" name="transactionId" required></div></div>
        <div class="payment-account-note"><strong>${paymentMethod === 'jazzcash' ? 'JazzCash' : 'Easypaisa'} payment (demo)</strong><span>Production merchant credentials must be configured securely on the backend.</span></div>
        ${receiptField()}`;
    }
    if (deliveryOption === 'home_delivery' && paymentMethod === 'pay_on_pickup') {
      document.getElementById('payment-method').value = '';
      toast('Home delivery requires a verified advance payment. Pay on pickup is available for showroom collection only.', 'warning');
      updateConditionalFields();
      return;
    }
    updateBookingSummary();
  }

  function receiptField() {
    return `<div class="form-group"><label for="payment-amount">Payment amount</label><input id="payment-amount" name="paymentAmount" readonly></div><div class="form-group"><label for="payment-receipt">Payment receipt (JPG, PNG, or PDF; maximum 2 MB)</label><input type="file" id="payment-receipt" name="paymentReceipt" accept=".jpg,.jpeg,.png,.pdf" required><small>Submitting a receipt creates a Pending Verification payment. It does not mark the booking as paid.</small></div>`;
  }

  function updateBookingSummary() {
    const host = document.getElementById('booking-summary');
    const car = Store.collection('cars').find((item) => item.id === state.selectedCarId);
    if (!host || !car) return;
    const pickup = document.getElementById('pickup-date')?.value;
    const returnDate = document.getElementById('return-date')?.value;
    const deliveryOption = document.querySelector('[name="deliveryOption"]:checked')?.value || 'showroom_pickup';
    const city = document.getElementById('delivery-city')?.value;
    const showroom = Store.collection('showrooms').find((item) => item.city === city) || Store.collection('showrooms').find((item) => item.id === document.getElementById('showroom-id')?.value);
    state.quote = Core.calculateQuote({
      dailyRate: car.dailyRate, pickup, returnDate, deliveryOption,
      deliveryCharge: showroom?.deliveryCharge || 0, taxRate: Store.CONFIG.taxRate,
    });
    const quote = state.quote;
    const paymentAmount = document.getElementById('payment-amount');
    if (paymentAmount) paymentAmount.value = Core.formatCurrency(quote.totalAmount);
    host.innerHTML = `<h3>Booking Summary</h3>
      <dl><div><dt>Car</dt><dd>${Core.escapeHtml(car.name)}</dd></div><div><dt>Rental days</dt><dd>${quote.rentalDays || '—'}</dd></div><div><dt>Daily rate</dt><dd>${Core.formatCurrency(car.dailyRate)}</dd></div><div><dt>Rental amount</dt><dd>${Core.formatCurrency(quote.baseAmount)}</dd></div><div><dt>Delivery charge</dt><dd>${Core.formatCurrency(quote.deliveryCharge)}</dd></div><div><dt>Service tax (5%)</dt><dd>${Core.formatCurrency(quote.taxAmount)}</dd></div><div class="summary-total"><dt>Total payable</dt><dd>${Core.formatCurrency(quote.totalAmount)}</dd></div></dl>
      <p class="summary-note"><i class="ri-information-line"></i>${deliveryOption === 'home_delivery' ? 'Home delivery is available after successful verification of the required advance payment.' : 'Bring your original CNIC, driving licence, and applicable security deposit at pickup.'}</p>`;
  }

  function validateBooking(payload) {
    // Read the visible controls directly and compare numeric UTC day values.
    // This avoids locale-formatted strings, timezone shifts, and lexicographic comparisons.
    const pickupInput = document.getElementById('pickup-date');
    const returnInput = document.getElementById('return-date');
    const pickupValue = String(pickupInput?.value || payload.pickupDate || '').trim();
    const returnValue = String(returnInput?.value || payload.returnDate || '').trim();
    const todayValue = Core.localTodayISO();
    const pickupDay = Core.isoDateToUtcDay(pickupValue);
    const returnDay = Core.isoDateToUtcDay(returnValue);
    const todayDay = Core.isoDateToUtcDay(todayValue);

    payload.pickupDate = pickupValue;
    payload.returnDate = returnValue;

    if (!state.selectedCarId) throw new Error('Select a car before confirming the booking.');
    if (!Number.isFinite(pickupDay)) throw new Error('Select a valid pickup date.');
    if (pickupDay < todayDay) {
      throw new Error(`Pickup date cannot be in the past. Selected: ${pickupValue}; browser date: ${todayValue}.`);
    }
    if (!Number.isFinite(returnDay) || returnDay <= pickupDay) throw new Error('Return date must be after the pickup date.');

    const pickup = Core.toDate(pickupValue);
    const returnDate = Core.toDate(returnValue);
    if (!Core.isPakistanPhone(payload.customerPhone)) throw new Error('Enter a valid Pakistan mobile number.');
    if (!Core.isValidCnic(payload.customerCnic)) throw new Error('Enter a valid CNIC, such as 35202-1234567-1.');
    if (String(payload.customerLicense || '').trim().length < 5) throw new Error('Enter a valid driving licence number.');
    if (!payload.showroomId) throw new Error('Select a pickup showroom.');
    if (!payload.paymentMethod) throw new Error('Select a payment method.');
    if (payload.deliveryOption === 'home_delivery' && payload.paymentMethod === 'pay_on_pickup') throw new Error('Home delivery is only available with verified advance payment.');
    if (payload.deliveryOption === 'home_delivery' && (!payload.deliveryAddress || !payload.deliveryCity || !payload.deliveryArea)) throw new Error('Complete all required home-delivery address fields.');
    if (!Core.isCarAvailable(state.selectedCarId, pickup, returnDate, Store.collection('bookings'))) throw new Error('The selected car is already booked for these dates.');
  }

  function readReceipt(file) {
    if (!file) return Promise.resolve(null);
    if (!Store.CONFIG.allowedReceiptTypes.includes(file.type)) return Promise.reject(new Error('Receipt must be a JPG, PNG, or PDF file.'));
    if (file.size > Store.CONFIG.receiptMaxBytes) return Promise.reject(new Error('Receipt file must not exceed 2 MB.'));
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve({ name: file.name, type: file.type, size: file.size, dataUrl: reader.result });
      reader.onerror = () => reject(new Error('Could not read the payment receipt.'));
      reader.readAsDataURL(file);
    });
  }

  async function createBooking(form) {
    const user = Store.currentUser();
    const data = Object.fromEntries(new FormData(form).entries());
    // The date controls are displayed above the booking form, so copy them explicitly.
    data.pickupDate = document.getElementById('pickup-date')?.value || data.pickupDate || '';
    data.returnDate = document.getElementById('return-date')?.value || data.returnDate || '';
    data.deliveryOption = document.querySelector('[name="deliveryOption"]:checked')?.value || 'showroom_pickup';
    validateBooking(data);
    const car = Store.collection('cars').find((item) => item.id === state.selectedCarId);
    const showroom = Store.collection('showrooms').find((item) => item.id === data.showroomId);
    const quote = Core.calculateQuote({ dailyRate: car.dailyRate, pickup: data.pickupDate, returnDate: data.returnDate, deliveryOption: data.deliveryOption, deliveryCharge: showroom.deliveryCharge, taxRate: Store.CONFIG.taxRate });
    const isAdvance = data.paymentMethod !== 'pay_on_pickup';
    const bookingId = Core.generateId('RX');
    const booking = {
      id: bookingId, userId: user.id, carId: car.id, showroomId: showroom.id,
      pickupDate: data.pickupDate, returnDate: data.returnDate,
      bookingStatus: isAdvance ? 'Awaiting Payment Verification' : 'Confirmed',
      paymentMethod: data.paymentMethod, paymentStatus: isAdvance ? 'Pending Verification' : 'Pay on Pickup',
      baseRentalAmount: quote.baseAmount, deliveryCharges: quote.deliveryCharge, taxAmount: quote.taxAmount, totalAmount: quote.totalAmount,
      deliveryOption: data.deliveryOption, customerName: data.customerName, customerEmail: data.customerEmail,
      customerPhone: Core.normalizePakistanPhone(data.customerPhone), customerCnic: data.customerCnic,
      customerLicense: data.customerLicense, emergencyContact: Core.normalizePakistanPhone(data.emergencyContact),
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };

    let receipt = null;
    if (isAdvance) receipt = await readReceipt(document.getElementById('payment-receipt')?.files?.[0]);
    Store.upsert('bookings', booking);

    if (isAdvance) {
      Store.upsert('payments', {
        id: Core.generateId('PAY'), bookingId, userId: user.id, method: data.paymentMethod,
        status: 'Pending Verification', amount: quote.totalAmount, transactionId: data.transactionId,
        accountTitle: data.accountTitle || data.payerName || '', bankName: data.bankName || '',
        bankAccountMasked: data.bankAccountNumber ? `••••${String(data.bankAccountNumber).replace(/\s/g, '').slice(-4)}` : '',
        payerPhoneMasked: data.payerPhone ? `*******${Core.normalizePakistanPhone(data.payerPhone).slice(-4)}` : '', receipt,
      });
      Store.notify(user.id, 'Payment submitted', `Your advance payment for Booking ID ${bookingId} is pending verification.`, 'warning', `payment-submitted:${bookingId}`);
    }

    if (data.deliveryOption === 'home_delivery') {
      Store.upsert('deliveries', {
        id: Core.generateId('DEL'), bookingId, userId: user.id, status: 'Payment Verification Pending',
        fullName: data.customerName, mobile: Core.normalizePakistanPhone(data.customerPhone),
        address: data.deliveryAddress, city: data.deliveryCity, area: data.deliveryArea,
        landmark: data.deliveryLandmark || '', postalCode: data.postalCode || '',
        preferredTime: data.preferredDeliveryTime || '', instructions: data.deliveryInstructions || '',
        charge: quote.deliveryCharge, estimatedTime: 'Within 2–4 hours of dispatch approval',
      });
    }

    Store.notify(user.id, 'Booking submitted', `Your booking ${bookingId} for ${car.name} has been submitted.`, 'info', `booking-submitted:${bookingId}`);
    Store.notify(user.id, 'Car reserved', `Car ${car.name} is reserved for ${Core.formatDate(data.pickupDate)}. Booking ID: ${bookingId}.`, 'success', `car-reserved:${bookingId}`);
    if (!isAdvance) {
      Store.notify(user.id, 'Booking confirmed', `Your car booking has been confirmed. Booking ID: ${bookingId}. Car: ${car.name}. Pickup Date: ${Core.formatDate(data.pickupDate)}. Payment Status: Pay on Pickup.`, 'success', `booking-confirmed:${bookingId}`);
    }
    sessionStorage.setItem('rentalx_flash', `Booking ${bookingId} created successfully.`);
    window.location.replace('bookings.html');
  }

  function initRentPage() {
    populateBookingForm();
    populateFilterOptions();
    const filterIds = ['filter-city', 'filter-brand', 'filter-transmission', 'filter-fuel', 'filter-seats', 'filter-availability', 'filter-price', 'pickup-date', 'return-date'];
    filterIds.forEach((id) => document.getElementById(id)?.addEventListener('input', () => { renderRentCars(); updateBookingSummary(); }));
    document.querySelectorAll('[name="deliveryOption"]').forEach((item) => item.addEventListener('change', updateConditionalFields));
    document.getElementById('payment-method')?.addEventListener('change', updateConditionalFields);
    ['showroom-id', 'delivery-city'].forEach((id) => document.getElementById(id)?.addEventListener('change', updateBookingSummary));
    document.getElementById('booking-form')?.addEventListener('input', updateBookingSummary);
    document.getElementById('booking-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const button = event.currentTarget.querySelector('button[type="submit"]');
      try {
        button.disabled = true;
        button.innerHTML = '<i class="ri-loader-4-line spin"></i> Creating booking';
        await createBooking(event.currentTarget);
      } catch (error) {
        toast(error.message || 'Booking could not be created.', 'error');
        button.disabled = false;
        button.innerHTML = '<i class="ri-check-line"></i> Confirm Booking';
      }
    });
    renderRentCars();
    updateConditionalFields();
  }

  function bookingDetails(booking) {
    const car = Store.collection('cars').find((item) => item.id === booking.carId);
    const showroom = Store.collection('showrooms').find((item) => item.id === booking.showroomId);
    const delivery = Store.collection('deliveries').find((item) => item.bookingId === booking.id);
    return { car, showroom, delivery };
  }

  function bookingCard(booking) {
    const { car, showroom, delivery } = bookingDetails(booking);
    const cancellable = ['Pending', 'Awaiting Payment Verification', 'Confirmed'].includes(booking.bookingStatus);
    const reviewable = booking.bookingStatus === 'Completed' && !Store.collection('reviews').some((item) => item.bookingId === booking.id);
    return `<article class="booking-card">
      <div class="booking-card__image"><img src="${car?.image || ''}" alt="${Core.escapeHtml(car?.name || 'Car')}"></div>
      <div class="booking-card__content">
        <div class="booking-card__heading"><div><span class="eyebrow">${Core.escapeHtml(booking.id)}</span><h3>${Core.escapeHtml(car?.name || 'Unknown car')}</h3></div><span class="status-badge status-badge--neutral">${Core.escapeHtml(booking.bookingStatus)}</span></div>
        <div class="booking-meta"><span><i class="ri-calendar-line"></i>${Core.formatDate(booking.pickupDate)} – ${Core.formatDate(booking.returnDate)}</span><span><i class="ri-map-pin-line"></i>${Core.escapeHtml(showroom?.name || '—')}</span><span><i class="ri-bank-card-line"></i>${Core.escapeHtml(booking.paymentStatus)}</span>${delivery ? `<span><i class="ri-truck-line"></i>${Core.escapeHtml(delivery.status)}</span>` : ''}</div>
        <div class="booking-card__footer"><strong>${Core.formatCurrency(booking.totalAmount)}</strong><div class="button-row"><button class="btn btn__outline btn--small" data-receipt="${booking.id}"><i class="ri-download-2-line"></i> Receipt</button>${cancellable ? `<button class="btn btn__danger-outline btn--small" data-cancel-booking="${booking.id}">Cancel</button>` : ''}${reviewable ? `<button class="btn btn__primary btn--small" data-review-booking="${booking.id}">Review</button>` : ''}</div></div>
      </div>
    </article>`;
  }

  function renderBookings() {
    const user = Store.currentUser();
    const host = document.getElementById('bookings-list');
    if (!host || !user) return;
    const filter = document.getElementById('booking-status-filter')?.value || '';
    let bookings = Store.collection('bookings').filter((item) => item.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (filter) bookings = bookings.filter((item) => item.bookingStatus === filter);
    host.innerHTML = bookings.length ? bookings.map(bookingCard).join('') : '<div class="empty-state"><i class="ri-calendar-check-line"></i><h3>No bookings found</h3><p>Your active and previous bookings will appear here.</p><a href="rent.html" class="btn btn__primary">Rent a Car</a></div>';
    host.querySelectorAll('[data-cancel-booking]').forEach((button) => button.addEventListener('click', () => cancelBooking(button.dataset.cancelBooking)));
    host.querySelectorAll('[data-receipt]').forEach((button) => button.addEventListener('click', () => downloadReceipt(button.dataset.receipt)));
    host.querySelectorAll('[data-review-booking]').forEach((button) => button.addEventListener('click', () => reviewBooking(button.dataset.reviewBooking)));
  }

  function cancelBooking(bookingId) {
    if (!window.confirm('Request cancellation for this booking?')) return;
    const bookings = Store.collection('bookings');
    const booking = bookings.find((item) => item.id === bookingId);
    if (!booking) return;
    booking.bookingStatus = 'Cancelled';
    booking.updatedAt = new Date().toISOString();
    Store.saveCollection('bookings', bookings);
    const delivery = Store.collection('deliveries').find((item) => item.bookingId === bookingId);
    if (delivery) Store.upsert('deliveries', { ...delivery, status: 'Delivery Cancelled' });
    Store.notify(booking.userId, 'Booking cancelled', `Booking ${bookingId} has been cancelled and the car dates have been released.`, 'warning', `booking-cancelled:${bookingId}`);
    toast('Booking cancelled successfully.', 'success');
    renderBookings();
  }

  function reviewBooking(bookingId) {
    const rating = Number(window.prompt('Rate this rental from 1 to 5:'));
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return toast('Enter a whole-number rating from 1 to 5.', 'error');
    const comment = window.prompt('Write a short review:') || '';
    const booking = Store.collection('bookings').find((item) => item.id === bookingId);
    Store.upsert('reviews', { id: Core.generateId('REV'), bookingId, userId: booking.userId, carId: booking.carId, rating, comment });
    toast('Thank you. Your review has been saved.', 'success');
    renderBookings();
  }

  function receiptHtml(booking) {
    const { car, showroom, delivery } = bookingDetails(booking);
    const user = Store.collection('users').find((item) => item.id === booking.userId);
    return `<!doctype html><html><head><meta charset="utf-8"><title>RentalX Receipt ${booking.id}</title><style>body{font-family:Arial,sans-serif;margin:40px;color:#25233a}.head{display:flex;justify-content:space-between;border-bottom:2px solid #6c63ff;padding-bottom:18px}.brand{font-size:28px;font-weight:700;color:#6c63ff}table{width:100%;border-collapse:collapse;margin-top:24px}td{padding:10px;border-bottom:1px solid #ddd}td:last-child{text-align:right;font-weight:600}.total{font-size:20px}.note{margin-top:30px;background:#f4f3ff;padding:15px}</style></head><body><div class="head"><div><div class="brand">RentalX</div><p>Professional Car Rental Service</p></div><div><strong>Booking Receipt</strong><p>${booking.id}</p><p>${Core.formatDate(booking.createdAt, true)}</p></div></div><h2>Customer</h2><p>${Core.escapeHtml(user?.name || booking.customerName)}<br>${Core.escapeHtml(user?.email || booking.customerEmail)}<br>${Core.escapeHtml(booking.customerPhone)}</p><h2>Rental Details</h2><table><tr><td>Car</td><td>${Core.escapeHtml(car?.name)}</td></tr><tr><td>Rental dates</td><td>${Core.formatDate(booking.pickupDate)} – ${Core.formatDate(booking.returnDate)}</td></tr><tr><td>Pickup showroom</td><td>${Core.escapeHtml(showroom?.name)} — ${Core.escapeHtml(showroom?.address)}</td></tr>${delivery ? `<tr><td>Delivery</td><td>${Core.escapeHtml(delivery.address)}, ${Core.escapeHtml(delivery.city)} (${Core.escapeHtml(delivery.status)})</td></tr>` : ''}<tr><td>Payment method</td><td>${Core.escapeHtml(booking.paymentMethod.replaceAll('_', ' '))}</td></tr><tr><td>Payment status</td><td>${Core.escapeHtml(booking.paymentStatus)}</td></tr><tr><td>Rental charges</td><td>${Core.formatCurrency(booking.baseRentalAmount)}</td></tr><tr><td>Delivery charges</td><td>${Core.formatCurrency(booking.deliveryCharges)}</td></tr><tr><td>Tax</td><td>${Core.formatCurrency(booking.taxAmount)}</td></tr><tr class="total"><td>Total</td><td>${Core.formatCurrency(booking.totalAmount)}</td></tr></table><div class="note">For showroom pickup, bring your original CNIC, driving licence, booking ID, and applicable security deposit.</div></body></html>`;
  }

  function downloadReceipt(bookingId) {
    const booking = Store.collection('bookings').find((item) => item.id === bookingId);
    if (!booking) return;
    const blob = new Blob([receiptHtml(booking)], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `RentalX-Receipt-${booking.id}.html`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function renderNotifications() {
    const user = Store.currentUser();
    const host = document.getElementById('notification-list');
    if (!host || !user) return;
    const notifications = Store.collection('notifications').filter((item) => item.userId === user.id).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    host.innerHTML = notifications.length ? notifications.map((item) => `<article class="notification-item ${item.isRead ? '' : 'is-unread'}" data-notification="${item.id}"><span class="notification-icon notification-icon--${item.type}"><i class="${item.type === 'success' ? 'ri-checkbox-circle-line' : item.type === 'warning' ? 'ri-alert-line' : 'ri-information-line'}"></i></span><div><div class="notification-item__heading"><h3>${Core.escapeHtml(item.title)}</h3><time>${Core.formatDate(item.createdAt, true)}</time></div><p>${Core.escapeHtml(item.message)}</p><small>SMS: ${Core.escapeHtml(item.deliveryStatus || 'Queued')}</small></div></article>`).join('') : '<div class="empty-state"><i class="ri-notification-off-line"></i><h3>No notifications</h3><p>Booking, payment, pickup, return, and delivery updates will appear here.</p></div>';
    host.querySelectorAll('[data-notification]').forEach((item) => item.addEventListener('click', () => markNotificationRead(item.dataset.notification)));
  }

  function markNotificationRead(id) {
    const items = Store.collection('notifications');
    const notification = items.find((item) => item.id === id);
    if (notification) notification.isRead = true;
    Store.saveCollection('notifications', items);
    renderNotifications();
    buildHeader();
  }

  function markAllRead() {
    const user = Store.currentUser();
    const items = Store.collection('notifications');
    items.forEach((item) => { if (item.userId === user.id) item.isRead = true; });
    Store.saveCollection('notifications', items);
    renderNotifications();
    buildHeader();
    toast('All notifications marked as read.', 'success');
  }

  function renderProfile() {
    const user = Store.currentUser();
    const form = document.getElementById('profile-form');
    if (!form || !user) return;
    ['name', 'email', 'phone', 'cnic', 'drivingLicense', 'address'].forEach((field) => {
      const input = form.elements[field];
      if (input) input.value = user[field] || '';
    });
    const favouriteGrid = document.getElementById('favourite-grid');
    if (favouriteGrid) {
      const ids = Store.collection('favourites').filter((item) => item.userId === user.id).map((item) => item.carId);
      const cars = Store.collection('cars').filter((item) => ids.includes(item.id));
      favouriteGrid.innerHTML = cars.length ? cars.map((car) => renderCarCard(car)).join('') : '<div class="empty-state"><i class="ri-heart-line"></i><h3>No favourite cars</h3><p>Use the heart button on any car to save it here.</p></div>';
      bindCarActions(favouriteGrid);
    }
  }

  async function saveProfile(form) {
    const user = Store.currentUser();
    const data = Object.fromEntries(new FormData(form).entries());
    if (!Core.isPakistanPhone(data.phone)) throw new Error('Enter a valid Pakistan mobile number.');
    const users = Store.collection('users');
    const record = users.find((item) => item.id === user.id);
    Object.assign(record, { name: data.name.trim(), email: data.email.trim().toLowerCase(), phone: Core.normalizePakistanPhone(data.phone), cnic: data.cnic.trim(), drivingLicense: data.drivingLicense.trim(), address: data.address.trim(), updatedAt: new Date().toISOString() });
    if (data.newPassword) {
      if (data.newPassword.length < 8) throw new Error('New password must contain at least 8 characters.');
      if (data.newPassword !== data.confirmNewPassword) throw new Error('New passwords do not match.');
      record.passwordHash = await Auth.hashPassword(data.newPassword);
    }
    Store.saveCollection('users', users);
    Store.setCurrentUser({ ...user, name: record.name, email: record.email, phone: record.phone, cnic: record.cnic, drivingLicense: record.drivingLicense, address: record.address });
    Store.notify(user.id, 'Profile updated', 'Your account profile was updated successfully.', 'success', `profile-updated:${Date.now()}`);
    toast('Profile updated successfully.', 'success');
    buildHeader();
  }

  function adminStats() {
    const bookings = Store.collection('bookings');
    const payments = Store.collection('payments');
    const cars = Store.collection('cars');
    return [
      ['Total users', Store.collection('users').filter((item) => item.role !== 'admin').length, 'ri-user-line'],
      ['Total cars', cars.length, 'ri-car-line'],
      ['Available cars', cars.filter((item) => item.status === 'Available').length, 'ri-checkbox-circle-line'],
      ['Pending bookings', bookings.filter((item) => ['Pending', 'Awaiting Payment Verification'].includes(item.bookingStatus)).length, 'ri-time-line'],
      ['Confirmed bookings', bookings.filter((item) => item.bookingStatus === 'Confirmed').length, 'ri-calendar-check-line'],
      ['Pending payments', payments.filter((item) => item.status === 'Pending Verification').length, 'ri-bank-card-line'],
      ['Verified payments', payments.filter((item) => item.status === 'Paid').length, 'ri-secure-payment-line'],
      ['Active rentals', bookings.filter((item) => item.bookingStatus === 'Active').length, 'ri-roadster-line'],
    ];
  }

  function renderAdmin() {
    const statHost = document.getElementById('admin-stats');
    if (statHost) statHost.innerHTML = adminStats().map(([label, value, icon]) => `<article class="stat-card"><span><i class="${icon}"></i></span><div><strong>${value}</strong><p>${label}</p></div></article>`).join('');
    renderAdminBookings();
    renderAdminUsers();
    renderAdminCars();
    renderAdminShowrooms();
    renderAdminSms();
  }

  function renderAdminBookings() {
    const host = document.getElementById('admin-bookings-body');
    if (!host) return;
    const payments = Store.collection('payments');
    const deliveries = Store.collection('deliveries');
    const bookings = Store.collection('bookings').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    host.innerHTML = bookings.length ? bookings.map((booking) => {
      const { car } = bookingDetails(booking);
      const payment = payments.find((item) => item.bookingId === booking.id);
      const delivery = deliveries.find((item) => item.bookingId === booking.id);
      return `<tr><td><strong>${Core.escapeHtml(booking.id)}</strong><small>${Core.formatDate(booking.createdAt, true)}</small></td><td>${Core.escapeHtml(booking.customerName)}<small>${Core.escapeHtml(booking.customerPhone)}</small></td><td>${Core.escapeHtml(car?.name)}</td><td>${Core.formatDate(booking.pickupDate)}<small>to ${Core.formatDate(booking.returnDate)}</small></td><td><span class="status-badge status-badge--neutral">${Core.escapeHtml(booking.bookingStatus)}</span></td><td>${Core.escapeHtml(booking.paymentStatus)}</td><td><div class="table-actions">
        ${payment?.receipt ? `<button data-admin-action="view-receipt" data-booking="${booking.id}" title="View uploaded receipt"><i class="ri-file-image-line"></i></button>` : ''}
        ${booking.paymentStatus === 'Pending Verification' ? `<button data-admin-action="verify-payment" data-booking="${booking.id}" title="Verify payment"><i class="ri-secure-payment-line"></i></button><button data-admin-action="reject-payment" data-booking="${booking.id}" title="Reject payment"><i class="ri-close-circle-line"></i></button>` : ''}
        ${booking.paymentStatus === 'Paid' ? `<button data-admin-action="refund" data-booking="${booking.id}" title="Mark refunded"><i class="ri-refund-2-line"></i></button>` : ''}
        <button data-admin-action="confirm" data-booking="${booking.id}" title="Confirm booking"><i class="ri-check-line"></i></button>
        <button data-admin-action="reject" data-booking="${booking.id}" title="Reject booking"><i class="ri-forbid-2-line"></i></button>
        <button data-admin-action="assign-car" data-booking="${booking.id}" title="Assign car"><i class="ri-car-line"></i></button>
        <button data-admin-action="assign-showroom" data-booking="${booking.id}" title="Assign showroom"><i class="ri-building-line"></i></button>
        <button data-admin-action="active" data-booking="${booking.id}" title="Mark picked up / active"><i class="ri-key-line"></i></button>
        <button data-admin-action="complete" data-booking="${booking.id}" title="Mark returned / completed"><i class="ri-flag-line"></i></button>
        ${delivery ? `<button data-admin-action="assign-driver" data-booking="${booking.id}" title="Assign driver"><i class="ri-steering-2-line"></i></button><button data-admin-action="out-for-delivery" data-booking="${booking.id}" title="Out for delivery"><i class="ri-truck-line"></i></button><button data-admin-action="delivered" data-booking="${booking.id}" title="Delivered"><i class="ri-home-smile-line"></i></button>` : ''}
        <button data-admin-action="cancel" data-booking="${booking.id}" title="Cancel"><i class="ri-delete-bin-line"></i></button>
      </div></td></tr>`;
    }).join('') : '<tr><td colspan="7"><div class="empty-state compact"><p>No bookings have been created.</p></div></td></tr>';
    host.querySelectorAll('[data-admin-action]').forEach((button) => button.addEventListener('click', () => adminBookingAction(button.dataset.adminAction, button.dataset.booking)));
  }

  function adminBookingAction(action, bookingId) {
    const bookings = Store.collection('bookings');
    const booking = bookings.find((item) => item.id === bookingId);
    if (!booking) return;
    const payment = Store.collection('payments').find((item) => item.bookingId === bookingId);
    const delivery = Store.collection('deliveries').find((item) => item.bookingId === bookingId);
    let car = Store.collection('cars').find((item) => item.id === booking.carId);

    if (action === 'view-receipt') {
      if (!payment?.receipt?.dataUrl) return toast('No payment receipt is available.', 'warning');
      const receiptWindow = window.open(payment.receipt.dataUrl, '_blank', 'noopener');
      if (!receiptWindow) toast('Allow pop-ups to view the receipt.', 'warning');
      return;
    }
    if (action === 'verify-payment') {
      if (payment) Store.upsert('payments', { ...payment, status: 'Paid', verifiedAt: new Date().toISOString() });
      booking.paymentStatus = 'Paid';
      booking.bookingStatus = 'Confirmed';
      if (delivery) Store.upsert('deliveries', { ...delivery, status: 'Delivery Approved' });
      Store.notify(booking.userId, 'Payment verified', `Your payment for Booking ID ${bookingId} has been verified successfully. Your car reservation is confirmed.`, 'success', `payment-verified:${bookingId}`);
      if (delivery) Store.notify(booking.userId, 'Home delivery approved', `Home delivery has been approved for Booking ID ${bookingId}.`, 'success', `delivery-approved:${bookingId}`);
    } else if (action === 'reject-payment') {
      if (payment) Store.upsert('payments', { ...payment, status: 'Rejected' });
      booking.paymentStatus = 'Rejected';
      booking.bookingStatus = 'Rejected';
      if (delivery) Store.upsert('deliveries', { ...delivery, status: 'Delivery Cancelled' });
      Store.notify(booking.userId, 'Payment rejected', `Payment for Booking ID ${bookingId} was rejected. Please contact support or submit valid payment evidence.`, 'error', `payment-rejected:${bookingId}`);
    } else if (action === 'refund') {
      if (payment) Store.upsert('payments', { ...payment, status: 'Refunded', refundedAt: new Date().toISOString() });
      booking.paymentStatus = 'Refunded';
      Store.notify(booking.userId, 'Refund completed', `A refund has been recorded for Booking ID ${bookingId}.`, 'success', `payment-refunded:${bookingId}`);
    } else if (action === 'confirm') {
      booking.bookingStatus = 'Confirmed';
      Store.notify(booking.userId, 'Booking confirmed', `Your car booking has been confirmed. Booking ID: ${bookingId}. Car: ${car?.name}. Pickup Date: ${Core.formatDate(booking.pickupDate)}. Payment Status: ${booking.paymentStatus}.`, 'success', `booking-confirmed:${bookingId}`);
    } else if (action === 'reject') {
      booking.bookingStatus = 'Rejected';
      if (delivery) Store.upsert('deliveries', { ...delivery, status: 'Delivery Cancelled' });
      Store.notify(booking.userId, 'Booking rejected', `Booking ${bookingId} has been rejected. Contact support for details.`, 'error', `booking-rejected:${bookingId}`);
    } else if (action === 'assign-car') {
      const cars = Store.collection('cars');
      const choices = cars.map((item, index) => `${index + 1}. ${item.name}`).join('\n');
      const selected = Number(window.prompt(`Select a car number:\n${choices}`));
      if (!Number.isInteger(selected) || !cars[selected - 1]) return;
      booking.carId = cars[selected - 1].id;
      car = cars[selected - 1];
      Store.notify(booking.userId, 'Car assigned', `${car.name} has been assigned to Booking ID ${bookingId}.`, 'info', `car-assigned:${bookingId}:${car.id}`);
    } else if (action === 'assign-showroom') {
      const showrooms = Store.collection('showrooms');
      const choices = showrooms.map((item, index) => `${index + 1}. ${item.name}`).join('\n');
      const selected = Number(window.prompt(`Select a showroom number:\n${choices}`));
      if (!Number.isInteger(selected) || !showrooms[selected - 1]) return;
      booking.showroomId = showrooms[selected - 1].id;
      Store.notify(booking.userId, 'Showroom assigned', `${showrooms[selected - 1].name} has been assigned to Booking ID ${bookingId}.`, 'info', `showroom-assigned:${bookingId}:${booking.showroomId}`);
    } else if (action === 'active') {
      booking.bookingStatus = 'Active';
      if (booking.paymentStatus === 'Pay on Pickup') booking.paymentStatus = 'Paid';
      Store.notify(booking.userId, 'Car picked up', `Your rental ${bookingId} is now active. Drive safely.`, 'success', `booking-active:${bookingId}`);
    } else if (action === 'complete') {
      booking.bookingStatus = 'Completed';
      Store.notify(booking.userId, 'Rental completed', `Booking ${bookingId} has been completed. You may now review the car.`, 'success', `booking-completed:${bookingId}`);
    } else if (action === 'cancel') {
      if (!window.confirm(`Cancel booking ${bookingId}?`)) return;
      booking.bookingStatus = 'Cancelled';
      if (delivery) Store.upsert('deliveries', { ...delivery, status: 'Delivery Cancelled' });
      Store.notify(booking.userId, 'Booking cancelled', `Booking ${bookingId} has been cancelled by the administrator.`, 'warning', `admin-cancelled:${bookingId}`);
    } else if (action === 'assign-driver') {
      if (!delivery) return toast('This booking does not include home delivery.', 'warning');
      const driver = window.prompt('Enter assigned driver name:');
      if (!driver) return;
      Store.upsert('deliveries', { ...delivery, driverName: driver, status: 'Driver Assigned' });
      Store.notify(booking.userId, 'Driver assigned', `${driver} has been assigned to deliver your car for Booking ID ${bookingId}.`, 'info', `driver-assigned:${bookingId}`);
    } else if (action === 'out-for-delivery') {
      if (!delivery) return;
      Store.upsert('deliveries', { ...delivery, status: 'Out for Delivery' });
      Store.notify(booking.userId, 'Car out for delivery', `Your booked car is out for delivery to your registered address. Booking ID: ${bookingId}.`, 'info', `out-for-delivery:${bookingId}`);
    } else if (action === 'delivered') {
      if (!delivery) return;
      Store.upsert('deliveries', { ...delivery, status: 'Delivered' });
      Store.notify(booking.userId, 'Car delivered', `Your booked car has been delivered. Booking ID: ${bookingId}.`, 'success', `delivered:${bookingId}`);
    }
    booking.updatedAt = new Date().toISOString();
    Store.saveCollection('bookings', bookings);
    toast('Booking updated successfully.', 'success');
    renderAdmin();
  }

  function renderAdminUsers() {
    const host = document.getElementById('admin-users-body');
    if (!host) return;
    const current = Store.currentUser();
    const bookings = Store.collection('bookings');
    const users = Store.collection('users').sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    host.innerHTML = users.map((user) => `<tr><td><strong>${Core.escapeHtml(user.name)}</strong><small>${Core.escapeHtml(user.id)}</small></td><td>${Core.escapeHtml(user.email)}</td><td>${Core.escapeHtml(user.phone || '—')}</td><td>${Core.escapeHtml(user.role || 'customer')}</td><td>${bookings.filter((item) => item.userId === user.id).length}</td><td>${user.id === current.id ? '<span class="status-badge status-badge--neutral">Current admin</span>' : `<button class="btn btn__outline btn--small" data-toggle-role="${user.id}">${user.role === 'admin' ? 'Make Customer' : 'Make Admin'}</button>`}</td></tr>`).join('');
    host.querySelectorAll('[data-toggle-role]').forEach((button) => button.addEventListener('click', () => {
      const allUsers = Store.collection('users');
      const user = allUsers.find((item) => item.id === button.dataset.toggleRole);
      user.role = user.role === 'admin' ? 'customer' : 'admin';
      Store.saveCollection('users', allUsers);
      toast('User role updated.', 'success');
      renderAdminUsers();
    }));
  }

  function renderAdminCars() {
    const host = document.getElementById('admin-cars-grid');
    if (!host) return;
    host.innerHTML = Store.collection('cars').map((car) => `<article class="admin-car"><img src="${car.image}" alt="${Core.escapeHtml(car.name)}"><div><h3>${Core.escapeHtml(car.name)}</h3><p>${Core.formatCurrency(car.dailyRate)} / day</p><span class="status-badge status-badge--${car.status.toLowerCase()}">${car.status}</span></div><button class="btn btn__outline btn--small" data-toggle-car="${car.id}">${car.status === 'Available' ? 'Set Unavailable' : 'Set Available'}</button></article>`).join('');
    host.querySelectorAll('[data-toggle-car]').forEach((button) => button.addEventListener('click', () => {
      const cars = Store.collection('cars');
      const car = cars.find((item) => item.id === button.dataset.toggleCar);
      car.status = car.status === 'Available' ? 'Unavailable' : 'Available';
      Store.saveCollection('cars', cars);
      renderAdmin();
    }));
  }

  function renderAdminShowrooms() {
    const host = document.getElementById('admin-showrooms-grid');
    if (!host) return;
    host.innerHTML = Store.collection('showrooms').map((item) => `<article class="showroom-card"><span><i class="ri-building-line"></i></span><h3>${Core.escapeHtml(item.name)}</h3><p>${Core.escapeHtml(item.address)}</p><p>${Core.escapeHtml(item.phone)} · ${Core.escapeHtml(item.hours)}</p><button class="btn btn__outline btn--small" data-edit-showroom="${item.id}"><i class="ri-edit-line"></i> Edit</button></article>`).join('');
    host.querySelectorAll('[data-edit-showroom]').forEach((button) => button.addEventListener('click', () => openShowroomDialog(button.dataset.editShowroom)));
  }

  function openShowroomDialog(showroomId) {
    const showroom = Store.collection('showrooms').find((item) => item.id === showroomId);
    const dialog = document.getElementById('showroom-dialog');
    const form = document.getElementById('showroom-form');
    if (!showroom || !dialog || !form) return;
    Object.keys(showroom).forEach((key) => { if (form.elements[key]) form.elements[key].value = showroom[key]; });
    dialog.showModal();
  }

  function saveShowroom(form) {
    const data = Object.fromEntries(new FormData(form).entries());
    const showrooms = Store.collection('showrooms');
    const showroom = showrooms.find((item) => item.id === data.id);
    Object.assign(showroom, { name: data.name, city: data.city, address: data.address, phone: data.phone, hours: data.hours, mapUrl: data.mapUrl, deliveryCharge: Number(data.deliveryCharge), pickupInstructions: data.pickupInstructions, isSample: false });
    Store.saveCollection('showrooms', showrooms);
    document.getElementById('showroom-dialog')?.close();
    toast('Showroom updated successfully.', 'success');
    renderAdminShowrooms();
  }

  function renderAdminSms() {
    const host = document.getElementById('admin-sms-body');
    if (!host) return;
    host.innerHTML = Store.collection('smsLog').slice(0, 50).map((item) => `<tr><td>${Core.formatDate(item.createdAt, true)}</td><td>${Core.escapeHtml(item.phone)}</td><td>${Core.escapeHtml(item.message)}</td><td>${Core.escapeHtml(item.provider)}</td><td>${Core.escapeHtml(item.status)}</td></tr>`).join('') || '<tr><td colspan="5">No SMS log entries.</td></tr>';
  }

  function initFormsAndButtons() {
    document.getElementById('booking-status-filter')?.addEventListener('change', renderBookings);
    document.getElementById('mark-all-read')?.addEventListener('click', markAllRead);
    document.getElementById('profile-form')?.addEventListener('submit', async (event) => {
      event.preventDefault();
      try { await saveProfile(event.currentTarget); } catch (error) { toast(error.message, 'error'); }
    });
    document.getElementById('showroom-form')?.addEventListener('submit', (event) => { event.preventDefault(); saveShowroom(event.currentTarget); });
    document.querySelectorAll('[data-close-dialog]').forEach((button) => button.addEventListener('click', () => button.closest('dialog')?.close()));
  }

  function renderCurrentPage() {
    switch (pageName()) {
      case 'home': renderHome(); break;
      case 'cars': renderCarsPage(); break;
      case 'rent': renderRentCars(); break;
      case 'bookings': renderBookings(); break;
      case 'notifications': renderNotifications(); break;
      case 'profile': renderProfile(); break;
      case 'admin': renderAdmin(); break;
      default: break;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.getRegistrations().then((items) => items.forEach((item) => item.unregister())).catch(() => {});
    if ('caches' in window) caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key)))).catch(() => {});
    if (!ensureAccess()) return;
    buildHeader();
    handleFlash();
    if (pageName() === 'cars') initCarsFilters();
    if (pageName() === 'rent') initRentPage();
    initFormsAndButtons();
    renderCurrentPage();
  });

  window.addEventListener('pageshow', (event) => {
    if (event.persisted && isProtectedPage() && !Store.currentUser()) window.location.replace('signin.html');
    buildHeader();
  });
})();
