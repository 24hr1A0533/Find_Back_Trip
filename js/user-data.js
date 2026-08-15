/**
 * Agri-Load User Data & Payment History Manager
 * Tiers all trip requests, farm loads, and payment receipts directly to logged-in user accounts.
 */

(function () {
  const STORAGE_PREFIX = 'agri-load-data-';

  // Seed default history for demo users
  const defaultUserHistory = {
    'usr_demo_farmer_01': [
      { id: 'PAY-1001', date: '2026-08-14', trip: 'Nashik → Pune (Pooja / Rice)', distance: '120 km', weight: '420 kg', amount: 1560, status: 'Completed', mode: 'UPI QR', timestamp: 1786684800000 },
      { id: 'PAY-1002', date: '2026-08-12', trip: 'Sinnar → Mumbai (Wheat)', distance: '190 km', weight: '310 kg', amount: 2140, status: 'Completed', mode: 'Razorpay', timestamp: 1786512000000 },
      { id: 'PAY-1003', date: '2026-08-08', trip: 'Sinnar → Nashik (Tomatoes)', distance: '25 km', weight: '260 kg', amount: 480, status: 'Completed', mode: 'UPI QR', timestamp: 1786166400000 }
    ],
    'usr_demo_traveler_02': [
      { id: 'PAY-2001', date: '2026-08-13', trip: 'Nashik → Pune (Ride Pool)', distance: '120 km', travelers: 2, amount: 840, status: 'Completed', mode: 'UPI QR', timestamp: 1786598400000 },
      { id: 'PAY-2002', date: '2026-08-09', trip: 'Nagpur → Aurangabad', distance: '90 km', travelers: 1, amount: 620, status: 'Completed', mode: 'Razorpay', timestamp: 1786252800000 }
    ],
    'guest_user': [
      { id: 'PAY-0001', date: '2026-08-14', trip: 'Nashik → Pune', distance: '120 km', amount: 1560, status: 'Completed', mode: 'UPI QR', timestamp: 1786684800000 },
      { id: 'PAY-0002', date: '2026-08-12', trip: 'Sinnar → Mumbai', distance: '190 km', amount: 2140, status: 'Completed', mode: 'Razorpay', timestamp: 1786512000000 },
      { id: 'PAY-0003', date: '2026-08-10', trip: 'Nagpur → Aurangabad', distance: '90 km', amount: 840, status: 'Completed', mode: 'UPI QR', timestamp: 1786339200000 },
      { id: 'PAY-0004', date: '2026-08-08', trip: 'Pune → Aurangabad', distance: '230 km', amount: 2890, status: 'Pending', mode: 'Pending', timestamp: 1786166400000 }
    ]
  };

  function getCurrentUid() {
    const user = window.AgriAuth ? window.AgriAuth.getCurrentUser() : null;
    return user ? user.uid : 'guest_user';
  }

  function getUserKey(keyName) {
    return `${STORAGE_PREFIX}${getCurrentUid()}-${keyName}`;
  }

  const UserData = {
    getPayments: function () {
      const uid = getCurrentUid();
      try {
        const raw = localStorage.getItem(getUserKey('payments'));
        if (raw) return JSON.parse(raw);
      } catch (e) {
        console.warn('Failed to parse payments', e);
      }
      return defaultUserHistory[uid] || defaultUserHistory['guest_user'] || [];
    },

    savePayments: function (paymentsList) {
      try {
        localStorage.setItem(getUserKey('payments'), JSON.stringify(paymentsList));
      } catch (e) {
        console.warn('Failed to save payments', e);
      }
      this.renderPaymentHistory();
    },

    addPayment: function (paymentData) {
      const user = window.AgriAuth ? window.AgriAuth.getCurrentUser() : null;
      const uid = user ? user.uid : 'guest_user';
      const userEmail = user ? user.email : 'guest@agriload.in';

      const payments = this.getPayments();
      const newRecord = {
        id: `PAY-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString().split('T')[0],
        trip: paymentData.trip || 'Nashik → Pune Pooled Trip',
        distance: paymentData.distance || '120 km',
        amount: Number(paymentData.amount) || 1560,
        status: paymentData.status || 'Completed',
        mode: paymentData.mode || 'UPI QR',
        userId: uid,
        userEmail: userEmail,
        timestamp: Date.now()
      };

      payments.unshift(newRecord);
      this.savePayments(payments);
      return newRecord;
    },

    getFarmerLoads: function () {
      try {
        const raw = localStorage.getItem(getUserKey('farmer-loads'));
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    },

    saveFarmerLoad: function (loadData) {
      const user = window.AgriAuth ? window.AgriAuth.getCurrentUser() : null;
      const loads = this.getFarmerLoads();
      const record = {
        id: `LOAD-${Date.now()}`,
        date: new Date().toISOString().split('T')[0],
        cropType: loadData.cropType,
        weightKg: loadData.weightKg,
        villageLocation: loadData.villageLocation,
        userId: user ? user.uid : 'guest',
        timestamp: Date.now()
      };
      loads.unshift(record);
      try {
        localStorage.setItem(getUserKey('farmer-loads'), JSON.stringify(loads));
      } catch (e) {}
      return record;
    },

    getTravelerTrips: function () {
      try {
        const raw = localStorage.getItem(getUserKey('traveler-trips'));
        return raw ? JSON.parse(raw) : [];
      } catch (e) {
        return [];
      }
    },

    saveTravelerTrip: function (tripData) {
      const user = window.AgriAuth ? window.AgriAuth.getCurrentUser() : null;
      const trips = this.getTravelerTrips();
      const record = {
        id: `TRIP-${Date.now()}`,
        startLocation: tripData.startLocation,
        destination: tripData.destination,
        travelDate: tripData.travelDate,
        travelersCount: tripData.travelersCount,
        userId: user ? user.uid : 'guest',
        timestamp: Date.now()
      };
      trips.unshift(record);
      try {
        localStorage.setItem(getUserKey('traveler-trips'), JSON.stringify(trips));
      } catch (e) {}
      return record;
    },

    renderPaymentHistory: function () {
      const tableBody = document.getElementById('paymentHistoryBody');
      const totalSpentContainer = document.getElementById('userTotalSpentBadge');
      if (!tableBody) return;

      const payments = this.getPayments();
      tableBody.innerHTML = '';

      if (payments.length === 0) {
        tableBody.innerHTML = `
          <tr>
            <td colspan="6" class="text-center py-4 text-muted" data-i18n="history.emptyState">
              ${window.i18n ? window.i18n.t('history.emptyState') : 'No payment records found yet.'}
            </td>
          </tr>
        `;
        if (totalSpentContainer) {
          totalSpentContainer.innerHTML = `<strong class="text-success-emphasis">₹ 0</strong> total spent (0 trips)`;
        }
        return;
      }

      let totalSpent = 0;
      payments.forEach((p, idx) => {
        if (p.status === 'Completed') {
          totalSpent += Number(p.amount) || 0;
        }

        const isCompleted = p.status === 'Completed';
        const badgeClass = isCompleted ? 'bg-success-subtle text-success' : 'bg-warning-subtle text-warning';
        const btnClass = isCompleted ? 'btn-outline-success' : 'btn-outline-warning';

        const row = document.createElement('tr');
        row.innerHTML = `
          <td class="text-muted small align-middle">${p.date}</td>
          <td class="align-middle">
            <span class="fw-semibold text-dark">${p.trip}</span>
            <small class="d-block text-muted">ID: ${p.id || '-'}</small>
          </td>
          <td class="align-middle">${p.distance || '120 km'}</td>
          <td class="fw-bold text-success align-middle">₹ ${(p.amount || 0).toLocaleString()}</td>
          <td class="align-middle"><span class="badge ${badgeClass}">${p.status}</span></td>
          <td class="align-middle">
            <button class="btn btn-sm ${btnClass} rounded-pill px-3" onclick="UserData.viewPaymentDetails(${idx})" aria-label="View payment receipt for ${p.trip}">
              ${window.i18n ? window.i18n.t('history.viewBtn') : 'View Receipt'}
            </button>
          </td>
        `;
        tableBody.appendChild(row);
      });

      if (totalSpentContainer) {
        const user = window.AgriAuth ? window.AgriAuth.getCurrentUser() : null;
        const userLabel = user ? ` (${user.email})` : '';
        totalSpentContainer.innerHTML = `
          <strong class="text-success-emphasis fs-5">₹ ${totalSpent.toLocaleString()}</strong> 
          <span class="text-muted ms-2">total spent across ${payments.length} pooled trips${userLabel}</span>
        `;
      }
    },

    viewPaymentDetails: function (index) {
      const payments = this.getPayments();
      const payment = payments[index];
      if (!payment) return;

      const modalTitle = document.getElementById('paymentSuccessTitle');
      const modalBody = document.getElementById('paymentSuccessBody');
      const modalAmount = document.getElementById('paymentSuccessAmount');
      const modalId = document.getElementById('paymentSuccessId');
      const modalElement = document.getElementById('paymentSuccessModal');

      if (modalTitle && modalBody && modalAmount && modalId && modalElement) {
        modalTitle.textContent = `Receipt - ${payment.trip}`;
        modalAmount.textContent = `₹ ${(payment.amount || 0).toLocaleString()}`;
        modalId.textContent = payment.id || `PAY-${Date.now()}`;
        modalBody.innerHTML = `
          <div class="mb-3 text-start">
            <p class="mb-1"><strong>Date:</strong> ${payment.date}</p>
            <p class="mb-1"><strong>Trip / Produce:</strong> ${payment.trip}</p>
            <p class="mb-1"><strong>Distance:</strong> ${payment.distance}</p>
            <p class="mb-1"><strong>Payment Mode:</strong> ${payment.mode || 'UPI QR'}</p>
            <p class="mb-1"><strong>Status:</strong> <span class="badge bg-success-subtle text-success">${payment.status}</span></p>
            <p class="mb-0 text-muted small"><strong>Account:</strong> ${payment.userEmail || getCurrentUid()}</p>
          </div>
        `;
        const modal = new bootstrap.Modal(modalElement);
        modal.show();

        if (window.i18n && document.body.classList.contains('accessibility-mode')) {
          window.i18n.speak(`Receipt for ${payment.trip}. Amount paid: ${payment.amount} rupees on ${payment.date}. Status: ${payment.status}.`);
        }
      } else {
        alert(`Payment Receipt:\n\nID: ${payment.id}\nDate: ${payment.date}\nTrip: ${payment.trip}\nDistance: ${payment.distance}\nAmount: ₹${payment.amount}\nMode: ${payment.mode}\nStatus: ${payment.status}`);
      }
    }
  };

  window.UserData = UserData;

  // Auto-render on load and whenever auth changes
  if (window.AgriAuth) {
    window.AgriAuth.onAuthStateChanged(() => {
      UserData.renderPaymentHistory();
    });
  }
})();
