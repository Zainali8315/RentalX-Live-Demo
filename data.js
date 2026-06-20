(function () {
  'use strict';

  const Core = window.RentalXCore;
  const KEYS = {
    users: 'rentalx_users',
    currentUser: 'rentalx_currentUser',
    token: 'rentalx_token',
    cars: 'rentalx_cars',
    showrooms: 'rentalx_showrooms',
    bookings: 'rentalx_bookings',
    payments: 'rentalx_payments',
    deliveries: 'rentalx_deliveries',
    notifications: 'rentalx_notifications',
    reviews: 'rentalx_reviews',
    favourites: 'rentalx_favourites',
    smsLog: 'rentalx_sms_log',
  };

  const CONFIG = {
    companyName: 'RentalX',
    taxRate: 0.05,
    receiptMaxBytes: 2 * 1024 * 1024,
    allowedReceiptTypes: ['image/jpeg', 'image/png', 'application/pdf'],
    adminEmail: 'admin@rentalx.pk',
    demoAdminPassword: 'Admin@123',
  };

  const DEFAULT_SHOWROOMS = [
    {
      id: 'showroom-lahore', name: 'Lahore Showroom', city: 'Lahore',
      address: 'Main Boulevard, Gulberg III, Lahore, Punjab', phone: '+92 300 1000001',
      hours: '09:00 AM – 09:00 PM', mapUrl: 'https://maps.google.com/?q=Main+Boulevard+Gulberg+III+Lahore',
      coordinates: '31.5204, 74.3587', deliveryCharge: 2500,
      pickupInstructions: 'Bring original CNIC, driving licence, booking ID, and the applicable security deposit.',
      isSample: true,
    },
    {
      id: 'showroom-karachi', name: 'Karachi Showroom', city: 'Karachi',
      address: 'Shahrah-e-Faisal, PECHS, Karachi, Sindh', phone: '+92 300 1000002',
      hours: '09:00 AM – 10:00 PM', mapUrl: 'https://maps.google.com/?q=Shahrah-e-Faisal+PECHS+Karachi',
      coordinates: '24.8607, 67.0011', deliveryCharge: 3000,
      pickupInstructions: 'Bring original CNIC, driving licence, booking ID, and the applicable security deposit.',
      isSample: true,
    },
    {
      id: 'showroom-islamabad', name: 'Islamabad Showroom', city: 'Islamabad',
      address: 'Jinnah Avenue, Blue Area, Islamabad', phone: '+92 300 1000003',
      hours: '09:00 AM – 09:00 PM', mapUrl: 'https://maps.google.com/?q=Jinnah+Avenue+Blue+Area+Islamabad',
      coordinates: '33.6844, 73.0479', deliveryCharge: 2200,
      pickupInstructions: 'Bring original CNIC, driving licence, booking ID, and the applicable security deposit.',
      isSample: true,
    },
    {
      id: 'showroom-rawalpindi', name: 'Rawalpindi Showroom', city: 'Rawalpindi',
      address: 'Murree Road, Saddar, Rawalpindi, Punjab', phone: '+92 300 1000004',
      hours: '09:00 AM – 09:00 PM', mapUrl: 'https://maps.google.com/?q=Murree+Road+Saddar+Rawalpindi',
      coordinates: '33.5651, 73.0169', deliveryCharge: 2200,
      pickupInstructions: 'Bring original CNIC, driving licence, booking ID, and the applicable security deposit.',
      isSample: true,
    },
    {
      id: 'showroom-faisalabad', name: 'Faisalabad Showroom', city: 'Faisalabad',
      address: 'D-Ground, People’s Colony, Faisalabad, Punjab', phone: '+92 300 1000005',
      hours: '09:00 AM – 09:00 PM', mapUrl: 'https://maps.google.com/?q=D-Ground+Peoples+Colony+Faisalabad',
      coordinates: '31.4504, 73.1350', deliveryCharge: 2000,
      pickupInstructions: 'Bring original CNIC, driving licence, booking ID, and the applicable security deposit.',
      isSample: true,
    },
  ];

  const DEFAULT_CARS = [
    {
      id: 'car-corolla', name: 'Toyota Corolla', brand: 'Toyota', model: 'Corolla Altis', year: 2024,
      type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 8000,
      status: 'Available', image: 'assets/corolla.jpg', showroomIds: ['showroom-lahore', 'showroom-islamabad', 'showroom-faisalabad'],
      description: 'Reliable family sedan with excellent comfort, fuel economy, and luggage space.',
    },
    {
      id: 'car-civic', name: 'Honda Civic', brand: 'Honda', model: 'Civic Oriel', year: 2024,
      type: 'Sedan', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 11000,
      status: 'Available', image: 'assets/civic.jpg', showroomIds: ['showroom-lahore', 'showroom-karachi', 'showroom-rawalpindi'],
      description: 'Sporty premium sedan with modern safety, technology, and a refined cabin.',
    },
    {
      id: 'car-hyundai', name: 'Hyundai Tucson', brand: 'Hyundai', model: 'Tucson GLS Sport', year: 2023,
      type: 'SUV', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 15000,
      status: 'Available', image: 'assets/hyundai.jpg', showroomIds: ['showroom-karachi', 'showroom-islamabad', 'showroom-rawalpindi'],
      description: 'Spacious SUV suitable for family travel, highways, and comfortable city driving.',
    },
    {
      id: 'car-bmw', name: 'BMW 3 Series', brand: 'BMW', model: '320i', year: 2022,
      type: 'Luxury', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 26000,
      status: 'Available', image: 'assets/bmw.jpg', showroomIds: ['showroom-lahore', 'showroom-islamabad'],
      description: 'Luxury sports sedan offering responsive performance, premium comfort, and elegance.',
    },
    {
      id: 'car-audi', name: 'Audi A6', brand: 'Audi', model: 'A6 45 TFSI', year: 2022,
      type: 'Luxury', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 30000,
      status: 'Available', image: 'assets/audi.jpg', showroomIds: ['showroom-karachi', 'showroom-islamabad'],
      description: 'Executive luxury sedan with advanced technology, quiet comfort, and premium styling.',
    },
    {
      id: 'car-swift', name: 'Suzuki Swift', brand: 'Suzuki', model: 'Swift GLX CVT', year: 2024,
      type: 'Hatchback', transmission: 'Automatic', fuel: 'Petrol', seats: 5, dailyRate: 6500,
      status: 'Available', image: 'assets/maruti.jpg', showroomIds: ['showroom-lahore', 'showroom-karachi', 'showroom-faisalabad'],
      description: 'Compact and efficient city car with easy handling, modern features, and strong mileage.',
    },
  ];

  function read(key, fallback = []) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      return parsed ?? fallback;
    } catch (error) {
      console.warn(`Could not read ${key}`, error);
      return fallback;
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new CustomEvent('rentalx:data-changed', { detail: { key } }));
    return value;
  }

  function collection(name) {
    return read(KEYS[name], []);
  }

  function saveCollection(name, value) {
    return write(KEYS[name], value);
  }

  function upsert(name, record) {
    const items = collection(name);
    const index = items.findIndex((item) => item.id === record.id);
    if (index >= 0) items[index] = { ...items[index], ...record, updatedAt: new Date().toISOString() };
    else items.push({ ...record, createdAt: record.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() });
    saveCollection(name, items);
    return record;
  }

  function remove(name, id) {
    saveCollection(name, collection(name).filter((item) => item.id !== id));
  }

  function currentUser() {
    return read(KEYS.currentUser, null);
  }

  function setCurrentUser(user) {
    if (!user) {
      localStorage.removeItem(KEYS.currentUser);
      localStorage.removeItem(KEYS.token);
      return;
    }
    write(KEYS.currentUser, user);
  }

  function notify(userId, title, message, type = 'info', eventKey = '') {
    const notifications = collection('notifications');
    const uniqueKey = eventKey || `${userId}:${title}:${message}`;
    if (notifications.some((item) => item.eventKey === uniqueKey)) return null;
    const notification = {
      id: Core.generateId('NTF'), userId, title, message, type, eventKey: uniqueKey,
      isRead: false, createdAt: new Date().toISOString(), deliveryStatus: 'Queued', attempts: 0,
    };
    notifications.unshift(notification);
    saveCollection('notifications', notifications);

    const user = collection('users').find((item) => item.id === userId);
    if (user?.phone) {
      const smsLog = collection('smsLog');
      smsLog.unshift({
        id: Core.generateId('SMS'), notificationId: notification.id, userId,
        phone: Core.normalizePakistanPhone(user.phone), message, provider: 'MockSMS',
        status: 'Sent (Mock)', attempts: 1, createdAt: new Date().toISOString(),
      });
      saveCollection('smsLog', smsLog);
      notification.deliveryStatus = 'Sent (Mock)';
      notification.attempts = 1;
      saveCollection('notifications', notifications);
    }
    return notification;
  }

  function seed() {
    if (!localStorage.getItem(KEYS.cars)) saveCollection('cars', DEFAULT_CARS);
    if (!localStorage.getItem(KEYS.showrooms)) saveCollection('showrooms', DEFAULT_SHOWROOMS);
    ['bookings', 'payments', 'deliveries', 'notifications', 'reviews', 'favourites', 'smsLog'].forEach((name) => {
      if (!localStorage.getItem(KEYS[name])) saveCollection(name, []);
    });

    const users = collection('users');
    if (!users.some((user) => user.email?.toLowerCase() === CONFIG.adminEmail)) {
      users.push({
        id: 'user-admin', name: 'RentalX Administrator', email: CONFIG.adminEmail,
        phone: '+923001234567', role: 'admin', passwordHash: 'e86f78a8a3caf0b60d8e74e5942aa6d86dc150cd3c03338aef25b7d2d7e3acc7',
        mobileVerified: true, createdAt: new Date().toISOString(),
      });
      saveCollection('users', users);
    }
  }

  window.RentalXData = {
    KEYS, CONFIG, DEFAULT_CARS, DEFAULT_SHOWROOMS, read, write, collection, saveCollection,
    upsert, remove, currentUser, setCurrentUser, notify, seed,
  };

  seed();
})();
