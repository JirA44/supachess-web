(function () {
  'use strict';
  function refresh() {
    var protocol = window.SupaChessBoardProtocol;
    if (!window.SupaChessRules) return;
    var boards = document.querySelectorAll('#board,#chessboard,#lesson-board,#analysisBoard,#complexBoard,[data-chessboard="true"],.chess-board,.analysis-board,.complex-board,.chess-diagram,.board');
    boards.forEach(function(board) {
      // Only count when the board supplies its own FEN. Piece placement alone
      // cannot determine castling or en passant rights.
      var fen = board.getAttribute('data-fen') || board.getAttribute('data-position');
      if (!fen && protocol && boards.length === 1) {
        var inspection = protocol.inspect(board, {allowUnmeasured:true});
        fen = inspection.fen;
      }
      var badge = board.__legalCount;
      if (!fen) { if (badge) { badge.remove(); board.__legalCount = null; } return; }
      if (badge && board.__legalFen === fen && badge.isConnected) return;
      var game = new window.SupaChessRules();
      if (!game.load(fen)) { if (badge) { badge.remove(); board.__legalCount = null; } return; }
      board.__legalFen = fen;
      var count = game.moves().length;
      var label = 'Coups légaux · ' + (game.turn() === 'w' ? 'Blancs' : 'Noirs') + ' au trait : ' + count;
      if (!badge) {
        badge = document.createElement('output');
        badge.className = 'supa-legal-count';
        badge.setAttribute('aria-live','polite');
        board.insertAdjacentElement('afterend', badge);
        board.__legalCount = badge;
      }
      if (badge.textContent !== label) badge.textContent = label;
    });
  }
  var pending = false;
  function schedule() { if (pending) return; pending = true; setTimeout(function(){ pending = false; refresh(); }, 120); }
  refresh();
  setTimeout(schedule, 1000);
  new MutationObserver(schedule).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-fen','data-position']});
})();
