(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  let selectedCurrency = 'IDR';
  let idrToUsd = 1 / 16000;
  let refreshBookingEstimate = null;
  try { selectedCurrency = localStorage.getItem('displayCurrency') === 'USD' ? 'USD' : 'IDR'; } catch (_) {}
  const formatMoney = value => new Intl.NumberFormat(selectedCurrency === 'USD' ? 'en-US' : 'id-ID', {
    style: 'currency', currency: selectedCurrency, maximumFractionDigits: selectedCurrency === 'USD' ? 2 : 0
  }).format(selectedCurrency === 'USD' ? value * idrToUsd : value);
  const todayISO = () => {
    const d = new Date();
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  };
  const toast = (message) => {
    const el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('show');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => el.classList.remove('show'), 2800);
  };

  // Footer year and minimum dates.
  const currentYear = $('#currentYear');
  if (currentYear) currentYear.textContent = new Date().getFullYear();
  const minDate = todayISO();
  const tomorrow = new Date(`${minDate}T12:00:00`);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowISO = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  ['#quickDate', '#checkIn', '#checkOut'].forEach(sel => { if ($(sel)) $(sel).min = minDate; });
  if ($('#quickDate')) $('#quickDate').value = minDate;
  if ($('#checkIn')) $('#checkIn').value = minDate;
  if ($('#checkOut')) { $('#checkOut').min = tomorrowISO; $('#checkOut').value = tomorrowISO; }

  // Mobile navigation.
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  if (menuToggle && mainNav) menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  $$('.main-nav a').forEach(link => link.addEventListener('click', () => {
    if (!menuToggle || !mainNav) return;
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  }));

  // Destination cards filter.
  $$('[data-dest-filter]').forEach(button => button.addEventListener('click', () => {
    $$('[data-dest-filter]').forEach(b => b.classList.toggle('selected', b === button));
    const filter = button.dataset.destFilter;
    $$('.destination-card').forEach(card => {
      const matches = filter === 'all' || card.dataset.category.split(' ').includes(filter);
      card.classList.toggle('is-hidden', !matches);
    });
  }));

  // Culture cards filter.
  $$('[data-culture-filter]').forEach(button => button.addEventListener('click', () => {
    $$('[data-culture-filter]').forEach(b => b.classList.toggle('active', b === button));
    const filter = button.dataset.cultureFilter;
    $$('.culture-card').forEach(card => {
      card.classList.toggle('is-hidden', filter !== 'all' && card.dataset.culture !== filter);
    });
  }));

  // Hotel cards lead to the separate planning page with the selected hotel prefilled.
  $$('.choose-hotel').forEach(button => button.addEventListener('click', () => {
    window.location.href = `rencana.html?hotel=${encodeURIComponent(button.dataset.hotel)}`;
  }));

  // Quick search scrolls to the destination or booking area with selected data.
  if ($('#quickSearchForm')) $('#quickSearchForm').addEventListener('submit', event => {
    event.preventDefault();
    const params = new URLSearchParams({ destination: $('#quickDestination').value.trim(), guests: $('#quickGuests').value, date: $('#quickDate').value });
    window.location.href = `rencana.html?${params}`;
  });

  if ($('#bookingForm')) {
  const hotelData = {
    apurva: { name: 'The Apurva Kempinski Bali', destination: 'Bali', price: 4900000 },
    tentrem: { name: 'Hotel Tentrem Yogyakarta', destination: 'Yogyakarta', price: 2025000 },
    meruorah: { name: 'Meruorah Komodo Labuan Bajo', destination: 'Labuan Bajo', price: 2170000 },
    pangeran: { name: 'Pangeran Beach Hotel', destination: 'Padang', price: 650000 },
    jwmedan: { name: 'JW Marriott Hotel Medan', destination: 'Medan', price: 1500000 }
  };
  const bookingHotel = $('#bookingHotel');
  const bookingDestination = $('#bookingDestination');
  const checkIn = $('#checkIn');
  const checkOut = $('#checkOut');
  const roomCount = $('#roomCount');
  const guestCount = $('#guestCount');

  const bookingParams = new URLSearchParams(window.location.search);
  const requestedHotel = bookingParams.get('hotel');
  const requestedDestination = bookingParams.get('destination');
  const requestedGuests = bookingParams.get('guests');
  const requestedDate = bookingParams.get('date');
  if (requestedHotel && hotelData[requestedHotel]) bookingHotel.value = requestedHotel;
  if (requestedDestination && [...bookingDestination.options].some(option => option.value === requestedDestination)) bookingDestination.value = requestedDestination;
  if (requestedGuests && [...guestCount.options].some(option => option.value === requestedGuests)) guestCount.value = requestedGuests;
  if (requestedDate && requestedDate >= minDate) {
    checkIn.value = requestedDate;
    const next = new Date(`${requestedDate}T12:00:00`);
    next.setDate(next.getDate() + 1);
    checkOut.value = new Date(next.getTime() - next.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  }

  function nightsBetween(start, end) {
    if (!start || !end) return 0;
    const a = new Date(`${start}T00:00:00`);
    const b = new Date(`${end}T00:00:00`);
    return Math.round((b - a) / 86400000);
  }

  function updateEstimate() {
    const hotel = hotelData[bookingHotel.value];
    const nights = nightsBetween(checkIn.value, checkOut.value);
    const rooms = Number(roomCount.value);
    const subtotal = nights > 0 ? hotel.price * nights * rooms : 0;
    const tax = Math.round(subtotal * 0.11);
    $('#nightLabel').textContent = nights > 0 ? `${nights} malam · ${rooms} kamar` : 'Pilih tanggal menginap';
    $('#roomSubtotal').textContent = formatMoney(subtotal);
    $('#taxAmount').textContent = formatMoney(tax);
    $('#grandTotal').textContent = formatMoney(subtotal + tax);
    return { hotel, nights, rooms, subtotal, tax, total: subtotal + tax };
  }

  // Keep hotel and destination coherent, while allowing the user to explore any destination.
  bookingHotel.addEventListener('change', () => {
    bookingDestination.value = hotelData[bookingHotel.value].destination;
    updateEstimate();
  });
  [checkIn, checkOut, roomCount].forEach(el => el.addEventListener('change', () => {
    if (el === checkIn && checkIn.value) {
      const next = new Date(`${checkIn.value}T12:00:00`);
      next.setDate(next.getDate() + 1);
      const minOut = new Date(next.getTime() - next.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      checkOut.min = minOut;
      if (!checkOut.value || checkOut.value <= checkIn.value) checkOut.value = minOut;
    }
    updateEstimate();
  }));
  guestCount.addEventListener('change', updateEstimate);

  // Hotel cards prefill the booking form.
  $$('.choose-hotel').forEach(button => button.addEventListener('click', () => {
    bookingHotel.value = button.dataset.hotel;
    bookingDestination.value = hotelData[button.dataset.hotel].destination;
    updateEstimate();
    $('#pesan').scrollIntoView({ behavior: 'smooth' });
    toast(`${hotelData[button.dataset.hotel].name} dipilih. Lengkapi detail perjalananmu.`);
  }));

  // Demo checkout: validate, calculate, create a receipt in the current page only.
  $('#bookingForm').addEventListener('submit', event => {
    event.preventDefault();
    const form = event.currentTarget;
    const estimate = updateEstimate();
    const name = $('#guestName').value.trim();
    const email = $('#guestEmail').value.trim();
    const payment = $('#paymentMethod').value;
    const guests = Number(guestCount.value);
    const destination = bookingDestination.value;
    const agreed = $('#agreeDemo').checked;

    if (!form.reportValidity()) return;
    if (estimate.nights < 1) { toast('Tanggal check-out harus setelah tanggal check-in.'); checkOut.focus(); return; }
    if (guests > estimate.rooms * 3) { toast('Jumlah tamu terlalu banyak untuk jumlah kamar yang dipilih. Tambahkan kamar.'); return; }
    if (!agreed) { toast('Centang persetujuan simulasi sebelum melanjutkan.'); return; }

    const code = `IDT-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    const dateText = date => new Date(`${date}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    const result = $('#bookingResult');
    result.hidden = false;
    result.innerHTML = `
      <h4>Pemesanan demo berhasil dibuat!</h4>
      <p>Terima kasih, <strong>${escapeHTML(name)}</strong>. Ringkasan ini ditampilkan di browser dan tidak dikirim ke hotel.</p>
      <p>Kode referensi: <span class="result-code">${code}</span></p>
      <p><strong>${escapeHTML(estimate.hotel.name)}</strong> · ${escapeHTML(destination)}<br>${dateText(checkIn.value)} – ${dateText(checkOut.value)} (${estimate.nights} malam) · ${estimate.rooms} kamar · ${guests} tamu</p>
      <p>Metode pembayaran pilihan: ${escapeHTML(payment)}<br>Email konfirmasi (tidak dikirim): ${escapeHTML(email)}</p>
      <p><strong>Total estimasi: <span data-idr="${estimate.total}">${formatMoney(estimate.total)}</span></strong> (termasuk estimasi pajak/layanan 11%).</p>
      <div class="result-actions"><button type="button" id="printReceipt">Cetak ringkasan</button><button type="button" id="newBooking">Buat pemesanan baru</button></div>
      <p class="result-caveat">DEMO SAJA · Tidak ada kamar yang dipesan dan tidak ada pembayaran yang diproses.</p>`;
    $('#printReceipt').addEventListener('click', () => window.print());
    $('#newBooking').addEventListener('click', () => {
      result.hidden = true;
      form.reset();
      checkIn.value = minDate;
      const next = new Date(`${minDate}T12:00:00`); next.setDate(next.getDate() + 1);
      const nextISO = new Date(next.getTime() - next.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
      checkOut.min = nextISO; checkOut.value = nextISO;
      updateEstimate();
      form.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    result.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  refreshBookingEstimate = updateEstimate;
  updateEstimate();
  }

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  }

  // Language menu: use the Google Translate page widget for a full-page ID/EN translation.
  const languageSelect = $('#languageSelect');
  languageSelect.addEventListener('change', () => {
    if (languageSelect.value === 'id') {
      document.cookie = 'googtrans=/id/id;path=/';
      document.cookie = 'googtrans=/id/id;path=/;domain=' + location.hostname;
      location.reload();
      return;
    }
    let attempts = 0;
    const applyEnglish = () => {
      const googleSelect = $('.goog-te-combo');
      if (googleSelect) {
        googleSelect.value = 'en';
        googleSelect.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (attempts++ < 20) window.setTimeout(applyEnglish, 250);
      else toast('Menu terjemahan belum siap. Periksa koneksi internet lalu coba lagi.');
    };
    applyEnglish();
  });

  // Currency converter uses the latest published IDR/USD rate with a clear fallback.
  const currencyToggle = $('#currencyToggle');
  const currencyPanel = $('#currencyPanel');
  const displayCurrency = $('#displayCurrency');
  const idrAmount = $('#idrAmount');
  const usdAmount = $('#usdAmount');
  const exchangeRateNote = $('#exchangeRateNote');
  let usingFallbackRate = true;
  const formatUSD = value => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(value);
  const updateCurrencyButton = () => {
    currencyToggle.innerHTML = `${selectedCurrency} <span>⌄</span>`;
    if (displayCurrency) displayCurrency.value = selectedCurrency;
  };
  const renderAllMoney = () => {
    document.querySelectorAll('[data-idr]').forEach(el => {
      const amount = Number(el.dataset.idr) || 0;
      el.textContent = `${formatMoney(amount)}${el.dataset.moneySuffix || ''}`;
    });
    if (refreshBookingEstimate) refreshBookingEstimate();
  };
  const refreshConversion = () => {
    const amount = Math.max(0, Number(idrAmount.value) || 0);
    usdAmount.textContent = formatUSD(amount * idrToUsd);
    exchangeRateNote.textContent = usingFallbackRate
      ? 'Kurs perkiraan (1 USD ≈ Rp16.000); kurs online belum tersedia.'
      : `Kurs referensi: 1 USD ≈ ${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(1 / idrToUsd)} IDR.`;
  };
  currencyToggle.addEventListener('click', () => {
    const open = currencyPanel.hidden;
    currencyPanel.hidden = !open;
    currencyToggle.setAttribute('aria-expanded', String(open));
  });
  if (displayCurrency) displayCurrency.addEventListener('change', () => {
    selectedCurrency = displayCurrency.value === 'USD' ? 'USD' : 'IDR';
    try { localStorage.setItem('displayCurrency', selectedCurrency); } catch (_) {}
    updateCurrencyButton();
    renderAllMoney();
  });
  idrAmount.addEventListener('input', refreshConversion);
  document.addEventListener('click', event => {
    if (!currencyPanel.contains(event.target) && !currencyToggle.contains(event.target)) {
      currencyPanel.hidden = true;
      currencyToggle.setAttribute('aria-expanded', 'false');
    }
  });
  refreshConversion();
  updateCurrencyButton();
  renderAllMoney();
  fetch('https://api.frankfurter.app/latest?from=IDR&to=USD')
    .then(response => { if (!response.ok) throw new Error('Rate unavailable'); return response.json(); })
    .then(data => {
      const rate = Number(data?.rates?.USD);
      if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
      idrToUsd = rate;
      usingFallbackRate = false;
      refreshConversion();
      renderAllMoney();
    })
    .catch(() => refreshConversion());

  const heroVideo = $('#heroVideo');
  const heroVideoToggle = $('#heroVideoToggle');
  if (heroVideo && heroVideoToggle) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) heroVideo.pause();
    const updateVideoControl = () => {
      const playing = !heroVideo.paused;
      heroVideoToggle.textContent = playing ? 'Jeda video' : 'Putar video';
      heroVideoToggle.setAttribute('aria-label', playing ? 'Jeda video latar' : 'Putar video latar');
      heroVideoToggle.setAttribute('aria-pressed', String(!playing));
    };
    heroVideoToggle.addEventListener('click', () => {
      if (heroVideo.paused) heroVideo.play().catch(() => {});
      else heroVideo.pause();
      updateVideoControl();
    });
    heroVideo.addEventListener('play', updateVideoControl);
    heroVideo.addEventListener('pause', updateVideoControl);
    updateVideoControl();
  }
})();
