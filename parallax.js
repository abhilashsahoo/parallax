/*!
 * parallax.js - Parallax scrolling (vanilla + jQuery)
 * @copyright Abhilash Sahoo
 * @license MIT (https://github.com/abhilashsahoo/parallax/blob/main/LICENSE)
 */

(function (root, factory) {
  'use strict';
  if (typeof define === 'function' && define.amd) {
    define(['jquery'], function (jq) { return factory(jq, root, root.document); });
  } else if (typeof module === 'object' && module.exports) {
    try { var $ = require('jquery'); } catch (e) { $ = null; }
    module.exports = factory($, root, root.document);
  } else {
    root.Parallax = factory(root.jQuery || root.$ || null, root, root.document);
  }
}(typeof self !== 'undefined' ? self : this, function ($, window, document) {
  'use strict';

  if (typeof window === 'undefined') return { init: function () {}, destroy: function () {} };

  // --- rAF polyfill ---
  (function () {
    var lastTime = 0;
    var vendors = ['ms', 'moz', 'webkit', 'o'];
    for (var x = 0; x < vendors.length && !window.requestAnimationFrame; ++x) {
      window.requestAnimationFrame = window[vendors[x] + 'RequestAnimationFrame'];
      window.cancelAnimationFrame = window[vendors[x] + 'CancelAnimationFrame'] || window[vendors[x] + 'CancelRequestAnimationFrame'];
    }
    if (!window.requestAnimationFrame) {
      window.requestAnimationFrame = function (cb) {
        var curr = Date.now();
        var t = Math.max(0, 16 - (curr - lastTime));
        var id = setTimeout(function () { cb(curr + t); lastTime = curr + t; }, t);
        return id;
      };
    }
    if (!window.cancelAnimationFrame) {
      window.cancelAnimationFrame = function (id) { clearTimeout(id); };
    }
  })();

  // --- Vanilla DOM helpers ---
  function getOffset(el) {
    var r = el.getBoundingClientRect();
    return { top: r.top + (window.pageYOffset || document.documentElement.scrollTop), left: r.left + (window.pageXOffset || document.documentElement.scrollLeft) };
  }
  function outerWidth(el) {
    var s = window.getComputedStyle(el);
    return el.offsetWidth + (parseFloat(s.marginLeft) || 0) + (parseFloat(s.marginRight) || 0);
  }
  function outerHeight(el) {
    var s = window.getComputedStyle(el);
    return el.offsetHeight + (parseFloat(s.marginTop) || 0) + (parseFloat(s.marginBottom) || 0);
  }
  function setStyles(el, o) {
    for (var k in o) if (o.hasOwnProperty(k)) el.style[k] = o[k];
  }
  function addClass(el, c) { el.classList ? el.classList.add(c) : (el.className += ' ' + c); }
  function findDirectChild(el, className) {
    var children = el.children;
    for (var i = 0; i < children.length; i++) {
      if (children[i].classList && children[i].classList.contains(className)) return children[i];
    }
    return null;
  }
  function dataGet(el, key) {
    var d = el.getAttribute && el.getAttribute('data-' + key.replace(/([A-Z])/g, '-$1').toLowerCase().replace(/^-/, ''));
    if (d != null) return d;
    return el[key] === undefined ? undefined : el[key];
  }
  function dataSet(el, key, val) {
    if (val === undefined || val === null) return;
    try { el[key] = val; } catch (e) {}
  }

  var instanceMap = typeof WeakMap !== 'undefined' ? new WeakMap() : (function () {
    var id = 0, cache = {};
    return {
      get: function (el) { return cache[el._pxId] || null; },
      set: function (el, v) { if (!el._pxId) el._pxId = ++id; cache[el._pxId] = v; },
      delete: function (el) { if (el._pxId) delete cache[el._pxId]; }
    };
  })();

  // --- Parallax instance (vanilla) ---
  function Parallax(element, options) {
    var self = this;
    this.element = element;

    var opts = options || {};
    if (typeof opts === 'object') {
      delete opts.refresh;
      delete opts.render;
    }
    this.speed = opts.speed !== undefined ? opts.speed : 0.2;
    this.bleed = opts.bleed !== undefined ? opts.bleed : 0;
    this.zIndex = opts.zIndex !== undefined ? opts.zIndex : -100;
    this.iosFix = opts.iosFix !== undefined ? opts.iosFix : true;
    this.androidFix = opts.androidFix !== undefined ? opts.androidFix : true;
    this.position = opts.position !== undefined ? opts.position : 'center';
    this.overScrollFix = opts.overScrollFix !== undefined ? opts.overScrollFix : false;
    this.mirrorContainer = (opts.mirrorContainer && typeof opts.mirrorContainer === 'string') ? document.querySelector(opts.mirrorContainer) : document.body;
    this.imageSrc = opts.imageSrc || dataGet(element, 'imageSrc') || (element.tagName === 'IMG' ? element.getAttribute('src') : null);
    this.naturalWidth = opts.naturalWidth;
    this.naturalHeight = opts.naturalHeight;

    var positions = (this.position + '').toLowerCase().match(/\S+/g) || [];
    if (positions.length < 1) positions.push('center');
    if (positions.length === 1) positions.push(positions[0]);
    if (positions[0] === 'top' || positions[0] === 'bottom' || positions[1] === 'left' || positions[1] === 'right') positions = [positions[1], positions[0]];
    if (opts.positionX !== undefined) positions[0] = (opts.positionX + '').toLowerCase();
    if (opts.positionY !== undefined) positions[1] = (opts.positionY + '').toLowerCase();
    self.positionX = positions[0];
    self.positionY = positions[1];
    if (self.positionX !== 'left' && self.positionX !== 'right') {
      self.positionX = isNaN(parseInt(self.positionX, 10)) ? 'center' : parseInt(self.positionX, 10);
    }
    if (self.positionY !== 'top' && self.positionY !== 'bottom') {
      self.positionY = isNaN(parseInt(self.positionY, 10)) ? 'center' : parseInt(self.positionY, 10);
    }
    this.positionCss = (isNaN(self.positionX) ? self.positionX : self.positionX + 'px') + ' ' + (isNaN(self.positionY) ? self.positionY : self.positionY + 'px');

    var ua = navigator.userAgent || '';
    if (/(iPod|iPhone|iPad)/.test(ua) && this.imageSrc && this.iosFix && element.tagName !== 'IMG') {
      setStyles(element, { backgroundImage: 'url(' + this.imageSrc + ')', backgroundSize: 'cover', backgroundPosition: this.positionCss });
      return this;
    }
    if (/Android/.test(ua) && this.imageSrc && this.androidFix && element.tagName !== 'IMG') {
      setStyles(element, { backgroundImage: 'url(' + this.imageSrc + ')', backgroundSize: 'cover', backgroundPosition: this.positionCss });
      return this;
    }

    var mirror = document.createElement('div');
    addClass(mirror, 'parallax-mirror');
    setStyles(mirror, { visibility: 'hidden', zIndex: this.zIndex, position: 'fixed', top: 0, left: 0, overflow: 'hidden' });
    var container = this.mirrorContainer || document.body;
    container.insertBefore(mirror, container.firstChild);
    this.mirror = mirror;

    var sliderEl = findDirectChild(element, 'parallax-slider');
    var sliderExisted = !!sliderEl;
    if (!sliderEl) {
      sliderEl = document.createElement('img');
      sliderEl.src = this.imageSrc;
    }
    addClass(sliderEl, 'parallax-slider');
    mirror.appendChild(sliderEl);
    this.slider = sliderEl;

    function onLoad() {
      if (!self.naturalHeight || !self.naturalWidth) {
        self.naturalHeight = sliderEl.naturalHeight || sliderEl.offsetHeight || 1;
        self.naturalWidth = sliderEl.naturalWidth || sliderEl.offsetWidth || 1;
      }
      self.aspectRatio = self.naturalWidth / self.naturalHeight;
      Parallax.setup();
      Parallax.sliders.push(self);
      Parallax.isFresh = false;
      Parallax.requestRender();
    }
    if (sliderEl.tagName === 'IMG') {
      if (sliderEl.complete && sliderEl.naturalWidth) onLoad();
      else sliderEl.addEventListener('load', onLoad);
    } else {
      onLoad();
    }
    return this;
  }

  Parallax.prototype.refresh = function () {
    var el = this.element;
    this.boxWidth = outerWidth(el);
    this.boxHeight = outerHeight(el) + this.bleed * 2;
    var off = getOffset(el);
    this.boxOffsetTop = off.top - this.bleed;
    this.boxOffsetLeft = off.left;
    this.boxOffsetBottom = this.boxOffsetTop + this.boxHeight;
    var winH = Parallax.winHeight;
    var docH = Parallax.docHeight;
    var maxOff = Math.min(this.boxOffsetTop, docH - winH);
    var minOff = Math.max(this.boxOffsetTop + this.boxHeight - winH, 0);
    var imageHeightMin = (this.boxHeight + (maxOff - minOff) * (1 - this.speed)) | 0;
    var imageOffsetMin = (this.boxOffsetTop - maxOff) * (1 - this.speed) | 0;
    var margin;
    if (imageHeightMin * this.aspectRatio >= this.boxWidth) {
      this.imageWidth = (imageHeightMin * this.aspectRatio) | 0;
      this.imageHeight = imageHeightMin;
      this.offsetBaseTop = imageOffsetMin;
      margin = this.imageWidth - this.boxWidth;
      if (this.positionX === 'left') this.offsetLeft = 0;
      else if (this.positionX === 'right') this.offsetLeft = -margin;
      else if (!isNaN(this.positionX)) this.offsetLeft = Math.max(this.positionX, -margin);
      else this.offsetLeft = (-margin / 2) | 0;
    } else {
      this.imageWidth = this.boxWidth;
      this.imageHeight = (this.boxWidth / this.aspectRatio) | 0;
      this.offsetLeft = 0;
      margin = this.imageHeight - imageHeightMin;
      if (this.positionY === 'top') this.offsetBaseTop = imageOffsetMin;
      else if (this.positionY === 'bottom') this.offsetBaseTop = imageOffsetMin - margin;
      else if (!isNaN(this.positionY)) this.offsetBaseTop = imageOffsetMin + Math.max(this.positionY, -margin);
      else this.offsetBaseTop = imageOffsetMin - (margin / 2) | 0;
    }
  };

  Parallax.prototype.render = function () {
    var scrollTop = Parallax.scrollTop;
    var scrollLeft = Parallax.scrollLeft;
    var overScroll = this.overScrollFix ? Parallax.overScroll : 0;
    var scrollBottom = scrollTop + Parallax.winHeight;
    if (this.boxOffsetBottom > scrollTop && this.boxOffsetTop <= scrollBottom) {
      this.visibility = 'visible';
      this.mirrorTop = this.boxOffsetTop - scrollTop;
      this.mirrorLeft = this.boxOffsetLeft - scrollLeft;
      this.offsetTop = this.offsetBaseTop - this.mirrorTop * (1 - this.speed);
    } else {
      this.visibility = 'hidden';
    }
    setStyles(this.mirror, {
      transform: 'translate3d(' + this.mirrorLeft + 'px, ' + (this.mirrorTop - overScroll) + 'px, 0)',
      visibility: this.visibility,
      height: this.boxHeight + 'px',
      width: this.boxWidth + 'px'
    });
    setStyles(this.slider, {
      transform: 'translate3d(' + this.offsetLeft + 'px, ' + this.offsetTop + 'px, 0)',
      position: 'absolute',
      height: this.imageHeight + 'px',
      width: this.imageWidth + 'px',
      maxWidth: 'none'
    });
  };

  Parallax.scrollTop = 0;
  Parallax.scrollLeft = 0;
  Parallax.winHeight = 0;
  Parallax.winWidth = 0;
  Parallax.docHeight = 1 << 30;
  Parallax.docWidth = 1 << 30;
  Parallax.sliders = [];
  Parallax.isReady = false;
  Parallax.isFresh = false;
  Parallax.isSetup = false;

  Parallax.setup = function () {
    if (this.isReady) return;
    var self = this;
    function loadDimensions() {
      Parallax.winHeight = window.innerHeight;
      Parallax.winWidth = window.innerWidth;
      Parallax.docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      Parallax.docWidth = Math.max(document.body.scrollWidth, document.documentElement.scrollWidth);
    }
    function loadScrollPosition() {
      var winScrollTop = window.pageYOffset || document.documentElement.scrollTop;
      var scrollTopMax = Parallax.docHeight - Parallax.winHeight;
      var scrollLeftMax = Parallax.docWidth - Parallax.winWidth;
      Parallax.scrollTop = Math.max(0, Math.min(scrollTopMax, winScrollTop));
      Parallax.scrollLeft = Math.max(0, Math.min(scrollLeftMax, window.pageXOffset || document.documentElement.scrollLeft));
      Parallax.overScroll = Math.max(winScrollTop - scrollTopMax, Math.min(winScrollTop, 0));
    }
    function onResize() {
      loadDimensions();
      self.refresh();
      Parallax.isFresh = false;
      Parallax.requestRender();
    }
    function onScroll() {
      loadScrollPosition();
      Parallax.requestRender();
    }
    window.addEventListener('resize', onResize);
    window.addEventListener('load', onResize);
    window.addEventListener('scroll', onScroll, { passive: true });
    loadDimensions();
    loadScrollPosition();
    this.isReady = true;
    this.isSetup = true;
    var lastPosition = -1;
    function frameLoop() {
      if (self.sliders.length > 0 && lastPosition !== window.pageYOffset) {
        lastPosition = window.pageYOffset;
        self.render();
      }
      window.requestAnimationFrame(frameLoop);
    }
    frameLoop();
  };

  Parallax.refresh = function () {
    for (var i = 0; i < this.sliders.length; i++) this.sliders[i].refresh();
    this.isFresh = true;
  };

  Parallax.render = function () {
    if (!this.isFresh) this.refresh();
    for (var i = 0; i < this.sliders.length; i++) this.sliders[i].render();
  };

  Parallax.requestRender = function () {
    this.render();
  };

  Parallax.destroy = function (el) {
    var instance = instanceMap.get(el);
    if (!instance) return;
    if (instance.mirror && instance.mirror.parentNode) instance.mirror.parentNode.removeChild(instance.mirror);
    for (var i = 0; i < Parallax.sliders.length; i++) {
      if (Parallax.sliders[i] === instance) {
        Parallax.sliders.splice(i, 1);
        break;
      }
    }
    instanceMap.delete(el);
    if (Parallax.sliders.length === 0) {
      this.isReady = false;
      Parallax.isSetup = false;
    }
  };

  // --- Public API (vanilla / React / Node) ---
  function getOptionsFromElement(el) {
    var o = {};
    var keys = ['imageSrc', 'speed', 'position', 'positionX', 'positionY', 'zIndex', 'bleed', 'iosFix', 'androidFix', 'overScrollFix', 'mirrorContainer', 'naturalWidth', 'naturalHeight'];
    for (var i = 0; i < keys.length; i++) {
      var val = dataGet(el, keys[i]);
      if (val !== undefined && val !== null) {
        if (keys[i] === 'speed' || keys[i] === 'bleed' || keys[i] === 'zIndex' || keys[i] === 'naturalWidth' || keys[i] === 'naturalHeight') val = parseFloat(val);
        if (keys[i] === 'iosFix' || keys[i] === 'androidFix' || keys[i] === 'overScrollFix') val = val === 'true' || val === '1';
        o[keys[i]] = val;
      }
    }
    return o;
  }

  function init(element, options) {
    if (!element || !element.nodeType) return null;
    var opts = options && typeof options === 'object' ? options : {};
    var fromData = getOptionsFromElement(element);
    for (var k in fromData) if (fromData.hasOwnProperty(k) && opts[k] === undefined) opts[k] = fromData[k];
    var instance = new Parallax(element, opts);
    instanceMap.set(element, instance);
    return instance;
  }

  function destroy(element) {
    if (!element || !element.nodeType) return;
    Parallax.destroy(element);
  }

  // --- jQuery plugin (optional) ---
  if ($ && $.fn) {
    function plugin(option) {
      var that = this;
      return that.each(function () {
        var el = this;
        if (el === window || el === document || (el.tagName && el.tagName.toUpperCase() === 'BODY')) {
          if (typeof option === 'object') {
            for (var key in option) if (Parallax.prototype.hasOwnProperty(key)) Parallax.prototype[key] = option[key];
          }
          return;
        }
        if (typeof option === 'string') {
          if (option === 'destroy') { destroy(el); return; }
          if (Parallax[option]) Parallax[option]();
          return;
        }
        var instance = instanceMap.get(el);
        if (instance && typeof option === 'object') {
          for (var k in option) if (option.hasOwnProperty(k)) instance[k] = option[k];
          return;
        }
        if (!instance) init(el, option && typeof option === 'object' ? option : {});
      });
    }
    $.fn.parallax = plugin;
    $.fn.parallax.Constructor = Parallax;
    var old = $.fn.parallax;
    $.fn.parallax.noConflict = function () { $.fn.parallax = old; return this; };
    (function () {
      var nodes = document.querySelectorAll('[data-parallax="scroll"]');
      for (var i = 0; i < nodes.length; i++) init(nodes[i], getOptionsFromElement(nodes[i]));
    })();
  }

  return {
    init: init,
    destroy: destroy,
    Parallax: Parallax
  };
}));
