(function () {
  'use strict';
  /* Phần vé chỉ còn nút Đăng ký. Nút hiện ngay, chỉ đổi lại khi dòng DIENANH trong tab Workshop không còn open = yes. */
  var CODE = 'DIENANH';
  var box = document.getElementById('cinema-register');
  if (!box) return;
  var section = box.closest('.ticket');
  var button = box.querySelector('a');
  function show(open) {
    box.hidden = !open;
    section.classList.toggle('open', open);
  }
  show(true);
  fetch('/assets/content/registration.json', { cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (c) { return fetch(c.endpoint + '?view=workshops', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer' }); })
    .then(function (r) { return r.json(); })
    .then(function (d) {
      if (!d || d.ok !== true) return;
      var w = d.workshops.filter(function (x) { return x.code === CODE; })[0];
      if (w && w.remaining === 0) button.textContent = 'Đã hết chỗ · Đăng ký tư vấn';
      show(!!w);
    })
    .catch(function () { /* Giữ nút; trang đăng ký sẽ kiểm tra lại. */ });
})();
