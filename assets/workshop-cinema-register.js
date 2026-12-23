(function () {
  'use strict';
  /* Nút đăng ký chỉ hiện khi dòng DIENANH trong tab Workshop có open = yes. */
  var CODE = 'DIENANH';
  var box = document.getElementById('cinema-register');
  if (!box) return;
  fetch('/assets/content/registration.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (c) { return fetch(c.endpoint + '?view=workshops', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      var w = d && d.ok && d.workshops.filter(function (x) { return x.code === CODE; })[0];
      if (!w) return;
      var facts = [w.schedule, w.location, typeof w.price === 'number' && w.price > 0 ? w.price.toLocaleString('vi-VN') + 'đ' : '', w.remaining === 0 ? 'Đã hết chỗ' : ''].filter(Boolean);
      box.querySelector('p').textContent = facts.join(' · ');
      box.hidden = false;
      var note = document.querySelector('[data-workshop-content="ticketBody"]');
      if (note) note.hidden = true;
    })
    .catch(function () { /* Giữ nguyên thông báo chưa mở đăng ký. */ });
})();
