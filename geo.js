/* Fresh Basket: "Your Location" picker. Search an address, or use the phone's current location.
   Addresses come from OpenStreetMap (Nominatim). The browser asks the customer for permission before sharing a location. */
window.GEO = (function () {
  function h(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function pick(o) {
    var ov = h('div', 'position:fixed;inset:0;background:#0009;z-index:60;display:flex;align-items:flex-end;justify-content:center;font-family:inherit');
    var box = h('div', 'background:#fff;color:#1f2a22;width:100%;max-width:520px;max-height:88vh;overflow:auto;border-radius:18px 18px 0 0;padding:0 0 16px');
    var head = h('div', 'display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #e3e9e4;position:sticky;top:0;background:#fff');
    head.appendChild(h('b', 'font-size:18px', 'Your Location'));
    var x = h('button', 'border:0;background:#eef1ee;border-radius:50%;width:32px;height:32px;font-size:18px;cursor:pointer', '\u00d7'); x.setAttribute('aria-label', 'Close');
    head.appendChild(x); box.appendChild(head);
    var body = h('div', 'padding:14px 18px'); box.appendChild(body);
    var inp = h('input', 'width:100%;padding:13px 14px;border:1px solid #dfe5e0;border-radius:12px;font:inherit;background:#f4f6f4;box-sizing:border-box');
    inp.placeholder = 'Search a new address'; inp.type = 'search'; inp.setAttribute('aria-label', 'Search a new address'); body.appendChild(inp);
    var cur = h('div', 'display:flex;align-items:center;gap:12px;border:1px solid #e3e9e4;border-radius:14px;padding:14px;margin-top:14px');
    var ct = h('div', 'flex:1'); ct.appendChild(h('b', 'color:#0c831f;display:block', 'Use My Current Location')); ct.appendChild(h('span', 'font-size:14px;color:#667269', 'Share your current location for exact delivery'));
    var en = h('button', 'border:1.5px solid #0c831f;background:#fff;color:#0c831f;border-radius:10px;padding:8px 14px;font:inherit;font-weight:700;cursor:pointer', 'Enable');
    cur.appendChild(ct); cur.appendChild(en); body.appendChild(cur);
    var msg = h('div', 'margin-top:12px;font-size:14px;color:#667269'); body.appendChild(msg);
    var list = h('div', 'margin-top:8px'); body.appendChild(list);
    ov.appendChild(box); document.body.appendChild(ov);
    function close() { if (ov.parentNode) ov.parentNode.removeChild(ov); }
    function choose(p) { close(); o.onSelect(p); }
    x.onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
    function row(text, sub, fn) {
      var b = h('button', 'display:block;width:100%;text-align:left;border:0;border-bottom:1px solid #eef1ee;background:#fff;padding:12px 4px;font:inherit;cursor:pointer;color:#1f2a22', text);
      if (sub) b.appendChild(h('div', 'font-size:13px;color:#667269', sub));
      b.onclick = fn; list.appendChild(b);
    }
    var t = null;
    inp.oninput = function () {
      clearTimeout(t); var q = inp.value.trim(); list.innerHTML = '';
      if (q.length < 3) { msg.textContent = ''; return; }
      msg.textContent = 'Searching\u2026';
      t = setTimeout(function () {
        var words = q.replace(/[,.]/g, ' ').split(/\s+/).filter(Boolean);
        var tries = [q, q + ', Chennai', q + ', Tamil Nadu'];
        if (words.length > 1) {
          tries.push(words.slice(-2).join(' ') + ', Tamil Nadu');
          tries.push(words[words.length - 1] + ', Tamil Nadu');
          tries.push(words[0] + ' ' + words[words.length - 1] + ', Tamil Nadu');
        }
        var near = false, i = 0;
        function go() {
          if (i >= tries.length) { list.innerHTML = ''; msg.textContent = 'No match found. Try a nearby landmark or just the area name, or use your current location.'; return; }
          var tq = tries[i++];
          fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=in&viewbox=79.6,13.5,80.6,12.6&q=' + encodeURIComponent(tq))
            .then(function (r) { return r.json(); })
            .then(function (a) {
              if (!a.length) return go();
              list.innerHTML = ''; msg.textContent = (i > 3) ? 'Exact street not found. Showing the nearest area. Choose it, then fix the address in the box.' : '';
              a.forEach(function (r) { row(r.display_name, null, function () { choose({ address: r.display_name, lat: +(+r.lat).toFixed(6), lng: +(+r.lon).toFixed(6) }); }); });
            })
            .catch(function () { msg.textContent = 'Search is not available right now. Use your current location, or type your address in the box on the page.'; });
        }
        go();
      }, 600);
    };
    en.onclick = function () {
      list.innerHTML = '';
      if (!navigator.geolocation) { msg.textContent = 'This browser cannot share your location. Search your address instead.'; return; }
      msg.textContent = 'Finding your location\u2026';
      navigator.geolocation.getCurrentPosition(function (p) {
        var lat = +p.coords.latitude.toFixed(6), lng = +p.coords.longitude.toFixed(6), acc = Math.round(p.coords.accuracy || 0);
        function show(addr) {
          msg.textContent = ''; list.innerHTML = '';
          var c = h('div', 'border:1px solid #e3e9e4;border-radius:14px;padding:12px');
          c.appendChild(h('b', '', 'Your location')); c.appendChild(h('div', 'margin:4px 0', addr || (lat + ', ' + lng)));
          c.appendChild(h('div', 'font-size:13px;color:#667269', 'Accuracy about ' + acc + ' m'));
          var ok = h('button', 'display:block;width:100%;margin-top:10px;border:0;border-radius:12px;padding:13px;font:inherit;font-weight:700;background:#0c831f;color:#fff;cursor:pointer', 'Confirm this location');
          ok.onclick = function () { choose({ address: addr || '', lat: lat, lng: lng }); };
          c.appendChild(ok); list.appendChild(c);
        }
        fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + lat + '&lon=' + lng)
          .then(function (r) { return r.json(); }).then(function (j) { show(j && j.display_name); }).catch(function () { show(''); });
      }, function (e) {
        msg.textContent = e && e.code === 1 ? 'Location permission was denied. Allow location for this site in your browser settings, or search your address.'
          : 'Could not get your location. Try again, or search your address.';
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    };
    setTimeout(function () { inp.focus(); }, 50);
  }
  return { pick: pick, link: function (lat, lng) { return 'https://www.google.com/maps?q=' + lat + ',' + lng; } };
})();
