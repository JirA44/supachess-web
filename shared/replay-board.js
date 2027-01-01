/* Plateau de replay local — sans jQuery ni chessboard.js CDN.
   Réutilise les SVG assets/chess-pieces et expose l’API Chessboard minimale
   (position, resize, destroy, orientation) pour les pages déjà écrites. */
(function (global) {
  'use strict';

  var FILES = 'abcdefgh';
  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  var STYLE_ID = 'supa-replay-board-style';

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.supa-replay-board{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));grid-template-rows:repeat(8,minmax(0,1fr));width:100%;height:100%;aspect-ratio:1;box-sizing:border-box;touch-action:manipulation;user-select:none}',
      '.supa-replay-board .square-55d63{position:relative;display:flex;align-items:center;justify-content:center;min-width:0;min-height:0;padding:0;border:0;margin:0;background-size:cover}',
      '.supa-replay-board .square-55d63.light{background:#f0d9b5}',
      '.supa-replay-board .square-55d63.dark{background:#b58863}',
      '.supa-replay-board .square-55d63 img{width:92%;height:92%;object-fit:contain;pointer-events:none;-webkit-user-drag:none}',
      '.supa-replay-board .square-55d63.dragging img{opacity:.35}'
    ].join('');
    document.head.appendChild(style);
  }

  function parsePlacement(fen) {
    var text = String(fen || '').trim();
    if (!text || text === 'start') text = START_FEN;
    var rows = text.split(/\s+/)[0].split('/');
    if (rows.length !== 8) return null;
    var board = [];
    for (var r = 0; r < 8; r++) {
      var row = [];
      var rank = rows[r];
      for (var i = 0; i < rank.length; i++) {
        var ch = rank[i];
        if (/^[1-8]$/.test(ch)) {
          for (var n = 0; n < Number(ch); n++) row.push(null);
        } else if (/^[prnbqkPRNBQK]$/.test(ch)) {
          row.push(ch);
        } else {
          return null;
        }
      }
      if (row.length !== 8) return null;
      board.push(row);
    }
    return board;
  }

  function pieceCode(ch) {
    if (!ch) return '';
    var white = ch === ch.toUpperCase();
    return (white ? 'w' : 'b') + ch.toUpperCase();
  }

  function themeUrl(theme, code) {
    var pattern = theme || 'assets/chess-pieces/{piece}.svg';
    return pattern.replace('{piece}', code);
  }

  function squareName(x, y) {
    return FILES[x] + String(8 - y);
  }

  function create(target, config) {
    config = config || {};
    var el = typeof target === 'string' ? document.getElementById(target) : target;
    if (!el) throw new Error('Plateau introuvable');
    ensureStyle();

    var orientation = config.orientation === 'black' ? 'black' : 'white';
    var theme = config.pieceTheme || 'assets/chess-pieces/{piece}.svg';
    var fen = config.position === 'start' || !config.position ? START_FEN : String(config.position);
    var dragFrom = null;

    el.innerHTML = '';
    el.classList.add('supa-replay-board');
    el.setAttribute('role', 'grid');
    el.setAttribute('aria-label', config.label || 'Échiquier');

    function render() {
      var placement = parsePlacement(fen);
      if (!placement) return;
      el.setAttribute('data-fen', fen);
      el.innerHTML = '';
      var orderY = orientation === 'black' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      var orderX = orientation === 'black' ? [7, 6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6, 7];
      orderY.forEach(function (y) {
        orderX.forEach(function (x) {
          var name = squareName(x, y);
          var piece = placement[y][x];
          var square = document.createElement('div');
          square.className = 'square-55d63 ' + ((x + y) % 2 === 0 ? 'light' : 'dark');
          square.setAttribute('data-square', name);
          square.setAttribute('role', 'gridcell');
          square.setAttribute('aria-label', name + (piece ? ' ' + pieceCode(piece) : ' vide'));
          if (piece) {
            var img = document.createElement('img');
            img.src = themeUrl(theme, pieceCode(piece));
            img.alt = '';
            img.draggable = false;
            square.appendChild(img);
          }
          el.appendChild(square);
        });
      });
    }

    function squareFromPoint(clientX, clientY, fallbackNode) {
      var node = null;
      if (typeof document.elementFromPoint === 'function') {
        node = document.elementFromPoint(clientX, clientY);
      }
      if (!node) node = fallbackNode || null;
      if (!node) return null;
      var square = node.closest ? node.closest('[data-square]') : null;
      return square && el.contains(square) ? square.getAttribute('data-square') : null;
    }

    function onPointerDown(event) {
      if (!config.draggable) return;
      var squareEl = event.target.closest ? event.target.closest('[data-square]') : null;
      if (!squareEl || !el.contains(squareEl)) return;
      var from = squareEl.getAttribute('data-square');
      var placement = parsePlacement(fen);
      if (!placement) return;
      var x = FILES.indexOf(from[0]);
      var y = 8 - Number(from[1]);
      var piece = placement[y] && placement[y][x];
      if (!piece) return;
      var code = pieceCode(piece);
      if (typeof config.onDragStart === 'function' && config.onDragStart(from, code) === false) return;
      dragFrom = from;
      squareEl.classList.add('dragging');
      if (squareEl.setPointerCapture && event.pointerId != null) {
        try { squareEl.setPointerCapture(event.pointerId); } catch (_) {}
      }
      event.preventDefault();
    }

    function onPointerUp(event) {
      if (!dragFrom) return;
      var from = dragFrom;
      dragFrom = null;
      Array.prototype.forEach.call(el.querySelectorAll('.dragging'), function (node) {
        node.classList.remove('dragging');
      });
      var to = squareFromPoint(event.clientX, event.clientY, event.target);
      // Same-square release is a tap, not a drop: training pages handle click-to-move.
      var dropResult;
      if (to && to !== from && typeof config.onDrop === 'function') {
        dropResult = config.onDrop(from, to);
      }
      if (dropResult === 'snapback') {
        render();
        return;
      }
      if (to !== from && typeof config.onSnapEnd === 'function') config.onSnapEnd();
    }

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', function () {
      dragFrom = null;
    });

    render();

    return {
      position: function (next) {
        if (next === 'start' || next == null) fen = START_FEN;
        else fen = String(next);
        render();
        return fen;
      },
      resize: function () {
        return el.getBoundingClientRect();
      },
      destroy: function () {
        el.removeEventListener('pointerdown', onPointerDown);
        el.removeEventListener('pointerup', onPointerUp);
        el.innerHTML = '';
        el.classList.remove('supa-replay-board');
      },
      orientation: function (next) {
        if (next === 'black' || next === 'white') {
          orientation = next;
          render();
        }
        return orientation;
      },
      fen: function () {
        return fen;
      }
    };
  }

  function ChessboardAdapter(target, config) {
    return create(target, config || {});
  }

  global.SupaReplayBoard = { create: create, START_FEN: START_FEN };
  if (typeof global.Chessboard !== 'function') {
    global.Chessboard = ChessboardAdapter;
  }
})(window);
