(function () {
  'use strict';
  var content = window.MemoriContent;
  if (!content) return;
  var fields = document.querySelectorAll('[data-workshop-content]');
  var defaults = {};
  fields.forEach(function (el) { defaults[el.dataset.workshopContent] = el.textContent.trim(); });
  content.load('workshop-cinema-page', defaults).then(function (data) {
    fields.forEach(function (el) {
      var next = data[el.dataset.workshopContent].trim();
      if (!next || next === el.textContent.trim()) return;
      el.textContent = next;
      if (el.tagName === 'P') el.style.whiteSpace = 'pre-line';
    });
    if (data.title.trim() && data.title.trim() !== defaults.title) {
      document.title = data.title.trim() + ' | Me.Mori Class';
    }
  });
})();
