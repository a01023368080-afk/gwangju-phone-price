(function () {
  'use strict';

  var DATA = null;
  var state = {
    carrier: 'SKT',
    join: 'transfer',
    query: '',
    view: 'prices'
  };
  var WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  var JOIN_LABEL = { transfer: '번호이동', change: '기기변경' };

  function $(id) {
    return document.getElementById(id);
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function parseIso(iso) {
    var parts = String(iso).split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function fmtDot(iso) {
    var d = parseIso(iso);
    return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0') + ' (' + WEEKDAYS[d.getDay()] + ')';
  }

  function fmtMD(iso) {
    var d = parseIso(iso);
    return String(d.getMonth() + 1).padStart(2, '0') + '/' + String(d.getDate()).padStart(2, '0');
  }

  function fmtNum(value) {
    return (value < 0 ? '-' : '') + Math.abs(value);
  }

  function carrierInfo(id) {
    for (var i = 0; i < DATA.carriers.length; i++) {
      if (DATA.carriers[i].id === id) return DATA.carriers[i];
    }
    return { id: id, name: id, color: '#64748b' };
  }

  function isToday(store) {
    return store.baseDate === DATA.site.updatedAt;
  }

  function storeOrder(store) {
    for (var i = 0; i < DATA.stores.length; i++) {
      if (DATA.stores[i].id === store.id) return i;
    }
    return 999;
  }

  function normalize(text) {
    return String(text || '').toLowerCase().replace(/\s+/g, '');
  }

  /* ---------- static parts ---------- */
  function renderStatic() {
    var site = DATA.site;
    document.title = site.title + ' | ' + site.name;

    $('date-chip').textContent = '기준일 ' + fmtDot(site.updatedAt);

    var topDisclaimer = $('disclaimer-top-text');
    if (topDisclaimer) topDisclaimer.textContent = site.disclaimer;
    var inlineTexts = document.querySelectorAll('.disclaimer-text');
    for (var i = 0; i < inlineTexts.length; i++) {
      inlineTexts[i].textContent = site.disclaimer;
    }

    var dateCounts = {};
    var order = [];
    DATA.stores.forEach(function (store) {
      if (!dateCounts[store.baseDate]) {
        dateCounts[store.baseDate] = 0;
        order.push(store.baseDate);
      }
      dateCounts[store.baseDate] += 1;
    });
    order.sort(function (a, b) { return a < b ? 1 : -1; });

    var stats = [
      '<li><strong>' + DATA.stores.length + '</strong>개 매장</li>',
      '<li><strong>' + DATA.carriers.length + '</strong>개 통신사</li>',
      '<li><strong>' + DATA.devices.length + '</strong>개 기종</li>'
    ].concat(order.map(function (date) {
      return '<li><strong>' + dateCounts[date] + '</strong>곳 ' + fmtMD(date) + ' 기준</li>';
    }));
    $('hero-stats').innerHTML = stats.join('');

    $('carrier-tabs').innerHTML = DATA.carriers.map(function (carrier) {
      var active = carrier.id === state.carrier;
      return '<button class="seg-btn' + (active ? ' is-active' : '') + '" type="button" role="tab" aria-selected="' + (active ? 'true' : 'false') + '" data-carrier="' + esc(carrier.id) + '">' +
        '<span class="carrier-dot" style="background:' + esc(carrier.color) + '"></span>' + esc(carrier.name) +
        '</button>';
    }).join('');

    $('price-guide').textContent = '※ ' + site.priceGuide;
    $('footer-meta').textContent = '기준일 ' + fmtDot(site.updatedAt) + ' · 총 ' + DATA.stores.length + '개 매장 · ' + DATA.devices.length + '개 기종 · 단위: ' + site.unit + ' (번호이동/기기변경)';
  }

  /* ---------- prices view ---------- */
  function entryFor(store, dev) {
    var carrierPrices = store.prices && store.prices[state.carrier];
    var p = carrierPrices && carrierPrices[dev.id];
    if (!p) return null;

    var raw = p[state.join];
    var value = (typeof raw === 'number' && isFinite(raw)) ? raw : null;
    var status = null;
    if (value === null) {
      status = p.status || '미공개';
    }
    var flag = null;
    if (value !== null && p.flags && p.flags[state.join]) {
      flag = p.flags[state.join];
    }
    return { store: store, value: value, status: status, flag: flag };
  }

  function devicesForCarrier() {
    return DATA.devices.filter(function (dev) {
      for (var i = 0; i < DATA.stores.length; i++) {
        var carrierPrices = DATA.stores[i].prices && DATA.stores[i].prices[state.carrier];
        if (carrierPrices && carrierPrices[dev.id]) return true;
      }
      return false;
    });
  }

  function renderPrices() {
    var q = normalize(state.query);
    var base = devicesForCarrier();
    var visible = base.filter(function (dev) {
      if (!q) return true;
      return normalize(dev.name + ' ' + dev.short + ' ' + dev.brand).indexOf(q) !== -1;
    });

    var carrier = carrierInfo(state.carrier);
    var statusText = carrier.name + ' · ' + JOIN_LABEL[state.join] + ' 기준 · ';
    if (q) {
      statusText += carrier.name + ' 공개 ' + base.length + '개 기종 중 ' + visible.length + '개 검색됨';
    } else {
      statusText += '공개 ' + visible.length + '개 기종';
    }
    $('filter-status').textContent = statusText;

    var list = $('device-list');
    var empty = $('device-empty');

    if (!visible.length) {
      list.innerHTML = '';
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    list.innerHTML = visible.map(buildDeviceCard).join('');
  }

  function buildDeviceCard(dev) {
    var entries = [];
    DATA.stores.forEach(function (store) {
      var entry = entryFor(store, dev);
      if (entry) entries.push(entry);
    });

    entries.sort(function (a, b) {
      if (a.value !== null && b.value !== null) {
        if (a.value !== b.value) return a.value - b.value;
        return storeOrder(a.store) - storeOrder(b.store);
      }
      if (a.value !== null) return -1;
      if (b.value !== null) return 1;
      return storeOrder(a.store) - storeOrder(b.store);
    });

    var todayValues = [];
    entries.forEach(function (entry) {
      if (entry.value !== null && isToday(entry.store)) todayValues.push(entry.value);
    });
    var minToday = todayValues.length ? Math.min.apply(null, todayValues) : null;

    var todayCount = 0;
    var bestCount = 0;
    var oldCheaper = null;

    var rowsHtml = entries.map(function (entry) {
      var store = entry.store;
      var old = !isToday(store);
      var isBest = entry.value !== null && !old && minToday !== null && entry.value === minToday;
      if (!old && entry.value !== null) todayCount += 1;
      if (isBest) bestCount += 1;
      if (old && entry.value !== null && minToday !== null && entry.value < minToday) {
        if (!oldCheaper || entry.value < oldCheaper.value) oldCheaper = entry;
      }

      var tags = '';
      if (isBest) tags += '<span class="badge badge-best">최저가</span>';
      if (old) tags += '<span class="badge badge-date">' + fmtMD(store.baseDate) + ' 기준</span>';

      var priceHtml;
      if (entry.value !== null) {
        var numClass = 'price-num' + (entry.value < 0 ? ' is-neg' : (entry.value === 0 ? ' is-zero' : ''));
        priceHtml = '<span class="' + numClass + '">' + fmtNum(entry.value) + '</span>' +
          '<span class="price-unit">만원</span>' +
          (entry.flag ? '<span class="badge badge-flag">' + esc(entry.flag) + '</span>' : '');
      } else {
        priceHtml = '<span class="price-status">' + esc(entry.status) + '</span>';
      }

      return '<li class="price-row' + (isBest ? ' is-best' : '') + (old ? ' is-old' : '') + '">' +
        '<div class="row-store">' +
          '<div class="store-line">' +
            '<span class="store-name">' + esc(store.name) + '</span>' +
            '<span class="store-area">' + esc(store.area) + '</span>' +
          '</div>' +
          '<div class="row-tags">' + tags + '</div>' +
        '</div>' +
        '<div class="row-price">' + priceHtml + '</div>' +
      '</li>';
    }).join('');

    var bestHtml;
    if (minToday !== null) {
      bestHtml = '<span class="best-label">오늘 최저</span>' +
        '<span class="best-price">' + fmtNum(minToday) + '<small>만원</small></span>';
    } else {
      bestHtml = '<span class="device-nobest">오늘 공개 시세 없음</span>';
    }

    var footParts = [];
    footParts.push('오늘(' + fmtMD(DATA.site.updatedAt) + ') 공개 ' + todayCount + '곳 게시');
    if (bestCount > 0) {
      footParts.push('최저가 ' + (bestCount > 1 ? bestCount + '곳 공동' : '1곳'));
    }
    var footHtml = footParts.join(' · ');
    if (oldCheaper) {
      footHtml += '<br>참고: ' + fmtMD(oldCheaper.store.baseDate) + ' 기준 ' + esc(oldCheaper.store.name) + ' ' + fmtNum(oldCheaper.value) + '만원이 더 낮게 표기되어 있으나 오늘 기준 최저가 배지에서는 제외했어요.';
    }

    return '<article class="device-card" aria-label="' + esc(dev.name) + ' 매장별 시세">' +
      '<div class="device-head">' +
        '<div class="device-title">' +
          '<div class="device-title-top">' +
            '<span class="brand-chip">' + esc(dev.brand) + '</span>' +
            '<h3>' + esc(dev.short) + '</h3>' +
          '</div>' +
          '<span class="device-full">' + esc(dev.name) + '</span>' +
        '</div>' +
        '<div class="device-best">' + bestHtml + '</div>' +
      '</div>' +
      '<ul class="price-list">' + rowsHtml + '</ul>' +
      '<div class="device-foot">' + footHtml + '</div>' +
    '</article>';
  }

  /* ---------- stores view ---------- */
  function renderStores() {
    var list = $('store-list');
    list.innerHTML = DATA.stores.map(function (store) {
      var old = !isToday(store);
      var dateLabel = fmtMD(store.baseDate) + ' 기준' + (old ? ' · 이전 자료' : '');

      var conds = DATA.carriers.map(function (carrier) {
        var text = store.conditions && store.conditions[carrier.id];
        if (!text) return '';
        var active = carrier.id === state.carrier;
        return '<li class="cond-item' + (active ? ' is-active-carrier' : '') + '">' +
          '<span class="cond-tag"><span class="carrier-dot" style="background:' + esc(carrier.color) + '"></span>' + esc(carrier.name) + '</span>' +
          '<span class="cond-text">' + esc(text) + '</span>' +
        '</li>';
      }).join('');

      var blocks = '';
      if (old) {
        blocks += '<p class="store-old-note">' + fmtMD(store.baseDate) + '에 공개된 자료 기준이며, 오늘(' + fmtMD(DATA.site.updatedAt) + ') 시세와 다를 수 있습니다.</p>';
      }
      if (store.commonCondition) {
        blocks += '<p class="common-condition">공통 조건: ' + esc(store.commonCondition) + '</p>';
      }
      if (conds) {
        blocks += '<ul class="cond-list">' + conds + '</ul>';
      }

      return '<article class="store-card" aria-label="' + esc(store.name) + ' 조건 및 채널">' +
        '<div class="store-head">' +
          '<div class="store-title">' +
            '<h3>' + esc(store.name) + '</h3>' +
            '<p class="store-sub">' + esc(store.area) + ' · ' + esc(store.source) + '</p>' +
          '</div>' +
          '<span class="date-badge' + (old ? ' is-old' : '') + '">' + dateLabel + '</span>' +
        '</div>' +
        blocks +
        '<a class="channel-btn" href="' + esc(store.url) + '" target="_blank" rel="noopener noreferrer">' +
          esc(store.urlLabel) + ' <span class="arrow" aria-hidden="true">↗</span>' +
        '</a>' +
      '</article>';
    }).join('');
  }

  /* ---------- interactions ---------- */
  function setView(view) {
    if (view !== 'prices' && view !== 'stores') return;
    state.view = view;

    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      var on = tabs[i].getAttribute('data-view') === view;
      tabs[i].classList.toggle('is-active', on);
      tabs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    $('view-prices').hidden = view !== 'prices';
    $('view-stores').hidden = view !== 'stores';
    if (view === 'stores') renderStores();

    var anchor = document.querySelector('.tabbar-wrap');
    if (anchor) {
      var top = anchor.getBoundingClientRect().top + window.pageYOffset;
      if (window.pageYOffset > top + 4) window.scrollTo(0, top);
    }
  }

  function updateCarrierButtons() {
    var buttons = $('carrier-tabs').querySelectorAll('[data-carrier]');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-carrier') === state.carrier;
      buttons[i].classList.toggle('is-active', on);
      buttons[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
  }

  function updateJoinButtons() {
    var buttons = $('join-toggle').querySelectorAll('[data-join]');
    for (var i = 0; i < buttons.length; i++) {
      var on = buttons[i].getAttribute('data-join') === state.join;
      buttons[i].classList.toggle('is-active', on);
      buttons[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function clearSearch(focus) {
    state.query = '';
    var input = $('device-search');
    input.value = '';
    $('search-clear').hidden = true;
    renderPrices();
    if (focus) input.focus();
  }

  function bindEvents() {
    $('carrier-tabs').addEventListener('click', function (event) {
      var btn = event.target.closest('[data-carrier]');
      if (!btn) return;
      var id = btn.getAttribute('data-carrier');
      if (id === state.carrier) return;
      state.carrier = id;
      updateCarrierButtons();
      renderPrices();
      renderStores();
    });

    $('join-toggle').addEventListener('click', function (event) {
      var btn = event.target.closest('[data-join]');
      if (!btn) return;
      var join = btn.getAttribute('data-join');
      if (join === state.join) return;
      state.join = join;
      updateJoinButtons();
      renderPrices();
    });

    $('device-search').addEventListener('input', function (event) {
      state.query = event.target.value;
      $('search-clear').hidden = state.query.length === 0;
      renderPrices();
    });

    $('search-clear').addEventListener('click', function () {
      clearSearch(true);
    });

    $('empty-reset').addEventListener('click', function () {
      clearSearch(false);
    });

    var tabs = document.querySelectorAll('.tab-btn');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        setView(this.getAttribute('data-view'));
      });
    }
  }

  function showLoadError() {
    $('device-list').innerHTML = '';
    var empty = $('device-empty');
    empty.hidden = false;
    empty.querySelector('.empty-title').textContent = '시세 데이터를 불러오지 못했어요';
    empty.querySelector('.empty-sub').textContent = '잠시 후 페이지를 새로고침해 주세요.';
    $('empty-reset').hidden = true;
    $('filter-status').textContent = '데이터를 불러오는 중 문제가 발생했습니다.';
  }

  function init() {
    fetch('data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        DATA = data;
        if (!DATA.carriers.some(function (c) { return c.id === state.carrier; })) {
          state.carrier = DATA.carriers[0].id;
        }
        renderStatic();
        renderPrices();
        renderStores();
        bindEvents();
      })
      .catch(function () {
        showLoadError();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
