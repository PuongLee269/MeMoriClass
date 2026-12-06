(function () {
  'use strict';
  var content = window.MemoriContent;
  if (!content) return;
  var fields = document.querySelectorAll('[data-workshop-content]');
  var frames = document.querySelectorAll('[data-storyboard-frame]');
  var defaults = {};
  frames.forEach(function (el) { defaults[el.dataset.storyboardFrame] = ''; });
  fields.forEach(function (el) { defaults[el.dataset.workshopContent] = el.textContent.trim(); });
  content.load('workshop-cinema-page', defaults).then(function (data) {
    fields.forEach(function (el) {
      var next = data[el.dataset.workshopContent].trim();
      if (!next || next === el.textContent.trim()) return;
      el.textContent = next;
      if (el.tagName === 'P') el.style.whiteSpace = 'pre-line';
    });
    frames.forEach(function (el) {
      var source = content.url(data[el.dataset.storyboardFrame], '');
      if (!source) return;
      var img = el.querySelector('img');
      var placeholder = el.querySelector('span');
      img.addEventListener('load', function () { img.hidden = false; placeholder.hidden = true; });
      img.addEventListener('error', function () { img.hidden = true; placeholder.hidden = false; });
      img.src = new URL(source, window.location.origin + '/').href;
    });
    if (data.title.trim() && data.title.trim() !== defaults.title) {
      document.title = data.title.trim() + ' | Me.Mori Class';
    }
  });
})();
