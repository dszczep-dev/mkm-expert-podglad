(function () {
  var cfgEl = document.getElementById('calc-config');
  var root = document.getElementById('calc');
  if (!cfgEl || !root) return;
  var cfg = JSON.parse(cfgEl.textContent);
  var tiles = root.querySelector('.calc-tiles');
  var fieldsBox = root.querySelector('.calc-fields');
  var out = root.querySelector('.calc-range');
  var hint = root.querySelector('.calc-hint');
  var send = document.getElementById('calc-send');
  var baseUrl = send.getAttribute('href');
  // separator tysięcy zawsze (Intl w pl-PL pomija go dla liczb 4-cyfrowych)
  var fmt = { format: function (n) { var s = String(n), o = ''; for (var k = 0; k < s.length; k++) { if (k && (s.length - k) % 3 === 0) o += String.fromCharCode(160); o += s.charAt(k); } return o; } };
  var current = null;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  Object.keys(cfg.products).forEach(function (key, i) {
    var p = cfg.products[key];
    var id = 'p-' + key;
    var lab = el('label', 'tile');
    lab.innerHTML = '<input type="radio" name="product" value="' + key + '" id="' + id + '"><span>' + p.label + '</span>';
    tiles.appendChild(lab);
    lab.querySelector('input').addEventListener('change', function () { select(key); });
  });

  function select(key) {
    current = key;
    var p = cfg.products[key];
    fieldsBox.innerHTML = '';
    p.fields.forEach(function (f) {
      var wrap = el('label', 'cf');
      wrap.appendChild(el('span', 'cf-l', f.label + (f.suffix ? ' (' + f.suffix + ')' : '')));
      var input;
      if (f.type === 'select') {
        input = el('select');
        f.options.forEach(function (o, i) { var op = el('option'); op.value = i; op.textContent = o.label; input.appendChild(op); });
      } else {
        input = el('input');
        input.type = 'number'; input.inputMode = 'numeric'; input.min = f.min; input.max = f.max; input.step = 1; input.value = f.value;
      }
      input.id = 'f-' + f.id; input.setAttribute('data-f', f.id);
      input.addEventListener('input', update);
      input.addEventListener('change', update);
      wrap.appendChild(input);
      fieldsBox.appendChild(wrap);
    });
    update();
  }

  function round100(n, up) { return (up ? Math.ceil(n / 100) : Math.floor(n / 100)) * 100; }

  function update() {
    if (!current) return;
    var p = cfg.products[current];
    var rl = 0, rh = 0, al = 0, ah = 0, mul = 1, w = 0, h = 0, qty = 1, valid = true, parts = [], dims = '', color = '';
    p.fields.forEach(function (f) {
      var input = fieldsBox.querySelector('[data-f="' + f.id + '"]');
      if (f.type === 'select') {
        var o = f.options[parseInt(input.value, 10) || 0];
        rl += o.rateLow || 0; rh += o.rateHigh || 0; al += o.addLow || 0; ah += o.addHigh || 0; mul *= o.mul || 1;
        parts.push(f.label.toLowerCase() + ': ' + o.label);
        if (f.id === 'color') color = o.label;
      } else {
        var v = parseFloat(input.value);
        if (isNaN(v) || v < f.min || v > f.max) { valid = false; input.classList.add('bad'); } else input.classList.remove('bad');
        if (f.role === 'width') w = v; else if (f.role === 'height') h = v; else if (f.role === 'qty') qty = Math.round(v);
      }
    });
    if (!valid) {
      out.textContent = '—';
      hint.textContent = 'Uzupełnij poprawne wymiary i ilość (zakresy: szerokość/wysokość 30 cm i więcej, do limitu podanego w polu). Przy większych realizacjach wyceniamy indywidualnie.';
      send.setAttribute('aria-disabled', 'true'); send.classList.add('disabled'); send.removeAttribute('href');
      return;
    }
    var units = p.unit === 'm2' ? Math.max(w * h / 10000, p.minArea || 0) : 1;
    var low = round100((rl * units + al) * mul * qty, false);
    var high = round100((rh * units + ah) * mul * qty, true);
    out.innerHTML = 'od <strong>' + fmt.format(low) + '</strong> do <strong>' + fmt.format(high) + '</strong> zł';
    hint.textContent = p.unit === 'm2' ? 'Powierzchnia do wyceny: ' + fmt.format(Math.round(units * 100) / 100) + ' m² na sztukę' + (units === (p.minArea || 0) && w * h / 10000 < units ? ' (minimalna powierzchnia rozliczeniowa)' : '') + '.' : '';
    if (p.unit === 'm2') dims = w + ' × ' + h + ' cm'; 
    var summary = 'Kalkulator – ' + p.label + ': ' + parts.join('; ') + (dims ? '; wymiar: ' + dims : '') + '; ilość: ' + qty + ' szt. Orientacyjny przedział: ' + fmt.format(low) + '–' + fmt.format(high) + ' zł (niewiążący).';
    var q = '?kategoria=' + encodeURIComponent(current) + '&konfiguracja=' + encodeURIComponent(summary);
    if (dims) q += '&wymiary=' + encodeURIComponent(dims);
    if (color) q += '&kolor=' + encodeURIComponent(color);
    send.setAttribute('href', baseUrl + q);
    send.removeAttribute('aria-disabled'); send.classList.remove('disabled');
  }

  var first = tiles.querySelector('input');
  if (first) { first.checked = true; select(first.value); }
})();
