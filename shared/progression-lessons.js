/* Positions pédagogiques composées pour SupaChess. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionLessons = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  function fen(pieces) {
    const board = {};
    for (const token of pieces.split(" ")) {
      const m = /^(w|b)([KQRBNP])([a-h][1-8])$/.exec(token);
      if (!m || board[m[3]]) throw new Error("Pièce invalide " + token);
      board[m[3]] = m[1] === "w" ? m[2] : m[2].toLowerCase();
    }
    const rows = [];
    for (let rank = 8; rank >= 1; rank--) {
      let row = "", empty = 0;
      for (const file of "abcdefgh") {
        const piece = board[file + rank];
        if (!piece) { empty++; continue; }
        if (empty) { row += empty; empty = 0; }
        row += piece;
      }
      if (empty) row += empty;
      rows.push(row);
    }
    return rows.join("/") + " w - - 0 1";
  }
  function lesson(id, title, group, level, definition, cues, pieces, line, explanation, question, answers, correct) {
    return { id, title, group, level, definition, cues, fen: pieces === "start" ?
      "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1" : fen(pieces),
      line, explanation, question, answers, correct };
  }
  const lessons = [
    lesson("pin", "Clouage absolu", "Tactique", 1,
      "Une pièce est clouée lorsque son déplacement exposerait une pièce située derrière elle. Le clouage est absolu si cette pièce est le roi.",
      ["Repère une ligne de tour, fou ou dame.", "Vérifie quelle pièce se trouve derrière la pièce attaquée.", "Un coup qui laisserait son roi en échec est interdit."],
      "wKg1 wRe1 wBb4 bKe8 bRe7", ["Rxe7+"],
      "La tour e7 est clouée au roi e8 par la tour e1. Le fou b4 protège e7.",
      "Pourquoi la tour e7 ne peut-elle pas quitter la colonne e ?", ["Parce que le roi serait en échec", "Parce qu’une tour ne peut pas reculer", "Parce que le fou est protégé"], 0),
    lesson("relative-pin", "Clouage relatif", "Tactique", 2,
      "Un clouage est relatif lorsque la pièce située derrière est une pièce autre que le roi. Le déplacement reste légal si le roi reste en sécurité.",
      ["Compare la valeur des pièces.", "Cherche si le déplacement apporte une menace plus forte.", "Vérifie les réponses tactiques avant de conclure."],
      "wKg1 wBg5 bKg8 bNf6 bQd8", ["Bxf6", "Qxf6"],
      "Le cavalier f6 est aligné avec la dame d8. Après Bxf6, la dame peut reprendre. Il faut donc calculer la suite.",
      "Un cavalier cloué à sa dame peut-il légalement bouger ?", ["Jamais", "Oui, si son roi reste en sécurité", "Seulement s’il donne échec"], 1),
    lesson("royal-fork", "Fourchette royale", "Tactique", 1,
      "Une fourchette attaque plusieurs pièces à la fois. On parle de fourchette royale lorsqu’elle attaque le roi et la dame.",
      ["Cherche les cases où le cavalier attaque roi et dame.", "Calcule la réponse à l’échec.", "Vérifie que la pièce qui donne l’échec ne peut pas être prise."],
      "wKg1 wNb5 bKe8 bQa8", ["Nc7+", "Kd7", "Nxa8"],
      "Nc7+ attaque simultanément le roi e8 et la dame a8. Après la réponse montrée, le cavalier prend la dame.",
      "Que menace le cavalier après Nc7+ ?", ["Deux pions", "Le roi et la dame", "Seulement la dame"], 1),
    lesson("pawn-fork", "Fourchette de pion", "Tactique", 1,
      "Un pion peut attaquer deux pièces sur ses diagonales après avoir avancé.",
      ["Observe les deux diagonales d’arrivée.", "Vérifie si le pion peut être capturé.", "Compare les menaces après l’avance."],
      "wKg1 wPd4 wBg2 bKg8 bNc6 bBe6", ["d5"],
      "Le pion d5 attaque le cavalier c6 et le fou e6. Vérifie toujours si l’adversaire peut prendre le pion.",
      "Depuis d5, quelles cases attaque un pion blanc ?", ["c5 et e5", "c6 et e6", "d6 et e6"], 1),
    lesson("skewer", "Enfilade", "Tactique", 2,
      "Une enfilade attaque une pièce importante qui doit se déplacer et dévoile une pièce derrière elle sur la même ligne.",
      ["Cherche un roi ou une dame alignés avec une autre pièce.", "Vérifie les cases de fuite.", "Calcule la capture après le déplacement."],
      "wKg1 wRb1 bKa7 bQa8", ["Ra1+", "Kb7", "Rxa8"],
      "La tour attaque le roi sur la colonne a. Après Kb7, la dame a8 devient accessible.",
      "Quelle pièce est attaquée en premier dans cet exemple ?", ["La dame", "Le roi", "La tour"], 1),
    lesson("discovery", "Attaque à la découverte", "Tactique", 2,
      "Une pièce se déplace et libère la ligne d’attaque d’une autre pièce.",
      ["Repère les pièces alignées.", "Cherche un déplacement utile de la pièce qui bloque.", "Vérifie la réponse à la nouvelle menace."],
      "wKg1 wRe1 wBe3 bKa8 bQe8", ["Bc5"],
      "Le fou quitte e3 et ouvre la colonne e. La tour e1 attaque alors la dame e8.",
      "Quelle pièce crée la menace après Bc5 ?", ["La tour e1", "Le fou c5", "Le roi g1"], 0),
    lesson("double-check", "Double échec", "Tactique", 2,
      "Un double échec se produit lorsque deux pièces donnent échec en même temps. Le roi doit se déplacer.",
      ["Cherche une attaque directe et une ligne qui s’ouvre.", "Repère les cases accessibles au roi.", "Vérifie les captures possibles du roi."],
      "wKg1 wRe1 wBe2 bKe8", ["Bb5+"],
      "Le fou b5 donne échec sur la diagonale et libère la colonne de la tour e1.",
      "Comment répondre à un double échec ?", ["Interposer une pièce sur une seule ligne", "Déplacer le roi vers une case sûre", "Faire une menace ailleurs"], 1),
    lesson("back-rank", "Mat du couloir", "Tactique", 1,
      "Un roi enfermé sur sa dernière rangée par ses propres pièces peut être maté par une tour ou une dame.",
      ["Vérifie les cases de fuite du roi.", "Cherche un échec sur la dernière rangée.", "Contrôle les possibilités de capture ou d’interposition."],
      "wKg1 wRe1 bKg8 bPf7 bPg7 bPh7", ["Re8#"],
      "Re8 est mat. Les pions noirs empêchent le roi de sortir du couloir.",
      "Que peuvent faire les pions f7, g7 et h7 ici ?", ["Créer des cases de fuite", "Bloquer les cases de fuite du roi", "Protéger la tour blanche"], 1),
    lesson("mate-queen", "Mat dame et roi", "Finales", 1,
      "Avec roi et dame contre roi seul, réduis progressivement l’espace du roi adverse et rapproche ton roi.",
      ["Garde les deux rois à distance légale.", "Soutiens la dame avec ton roi.", "Évite le pat avant le mat."],
      "wKf6 wQg6 bKh8", ["Qg7#"],
      "La dame g7 donne mat et le roi f6 la protège.",
      "Pourquoi la dame g7 ne peut-elle pas être prise ?", ["Elle est protégée par le roi f6", "Une dame ne peut jamais être prise", "Le roi noir est trop loin"], 0),
    lesson("opposition", "Opposition des rois", "Finales", 2,
      "Quand les rois se font face sur une même colonne ou rangée avec une case entre eux, celui qui doit jouer peut devoir céder le passage.",
      ["Repère les cases interdites par le roi adverse.", "Identifie le camp au trait.", "Cherche les cases clés du pion s’il y en a un."],
      "wKe4 bKe6", ["Kd4", "Kd6"],
      "Les blancs doivent jouer. Après Kd4, les noirs peuvent répondre Kd6 et conserver l’opposition directe.",
      "Dans la position initiale, qui détient l’opposition directe ?", ["Les blancs au trait", "Les noirs", "Aucun des deux"], 1),
    lesson("passed-pawn", "Pion passé", "Finales", 1,
      "Un pion est passé si aucun pion adverse ne peut le bloquer ou le capturer sur sa route par les colonnes voisines.",
      ["Examine la colonne du pion et les deux colonnes adjacentes.", "Calcule la course des rois.", "Cherche comment soutenir sa promotion."],
      "wKg1 wPd5 bKg8 bPa6 bPh6", ["d6"],
      "Le pion d5 est passé. Son avance reste à calculer avec les possibilités de blocage du roi.",
      "Quel pion adverse pourrait empêcher d5 d’être passé ?", ["Un pion sur c7", "Le pion a6", "Le pion h6"], 0),
    lesson("open-file", "Colonne ouverte", "Stratégie", 2,
      "Une colonne ouverte ne contient aucun pion. Une tour peut y trouver des cases d’invasion.",
      ["Repère les colonnes sans pion.", "Vérifie les cases d’entrée et leur défense.", "Coordonne les tours avant d’entrer."],
      "wKg1 wRa1 wPd2 bKg8 bPd7", ["Re1"],
      "La tour rejoint la colonne e, libre de pions. L’accès à une colonne ne garantit pas une invasion utile.",
      "Quand une colonne est-elle ouverte ?", ["Quand elle ne contient aucun pion", "Quand elle ne contient aucune tour", "Quand elle contient un pion de chaque camp"], 0),
    lesson("outpost", "Avant-poste", "Stratégie", 2,
      "Un avant-poste est une case avancée où une pièce peut s’installer durablement, souvent soutenue par un pion.",
      ["Cherche une case dans le camp adverse.", "Vérifie si un pion ennemi peut chasser la pièce.", "Évalue les échanges possibles."],
      "wKg1 wNf3 wPd4 bKg8 bPd5 bPf5", ["Ne5"],
      "Le cavalier s’installe en e5, soutenu par le pion d4. Les pions noirs d5 et f5 ne peuvent pas l’attaquer.",
      "Quel pion soutient le cavalier e5 ?", ["Le pion d4", "Le pion f5", "Le pion d5"], 0),
    lesson("isolated", "Pion isolé", "Stratégie", 2,
      "Un pion isolé n’a aucun pion allié sur les colonnes adjacentes. Il peut être une faiblesse à défendre ou apporter de l’activité.",
      ["Regarde les colonnes voisines du pion.", "Évalue les cases qu’il contrôle.", "Compare l’activité des pièces et la faiblesse du pion."],
      "wKg1 wRd1 wPd4 bKg8 bNf6", [],
      "Le pion d4 est isolé car les blancs n’ont pas de pion sur c ou e. La tour d1 le soutient.",
      "Qu’est-ce qui rend le pion d4 isolé ?", ["L’absence de pion blanc sur c et e", "La présence d’un cavalier noir", "Le fait qu’il soit au centre"], 0),
    lesson("prophylaxis", "Anticiper la menace adverse", "Stratégie", 2,
      "Avant de choisir un coup, demande-toi ce que l’adversaire ferait si tu lui laissais le trait.",
      ["Cherche les échecs et les menaces adverses.", "Vérifie les cases de fuite du roi.", "Compare la défense et une éventuelle contre-menace."],
      "wKg1 wPf2 wPg2 wPh2 bKg8 bRe8", ["h3", "Re1+", "Kh2"],
      "h3 crée une case de fuite. Dans la suite montrée, le roi peut répondre à Re1+ par Kh2.",
      "Quel est l’intérêt de h3 dans cette position ?", ["Créer une case de fuite", "Gagner la tour e8 immédiatement", "Donner échec"], 0),
    lesson("development", "Développement et centre", "Ouvertures", 1,
      "En ouverture, développe tes pièces, dispute le centre et prépare la sécurité du roi.",
      ["Évite de déplacer plusieurs fois la même pièce sans raison.", "Observe les cases centrales contrôlées.", "Prépare le roque quand la position le permet."],
      "start", ["e4", "e5", "Nf3", "Nc6", "Bc4"],
      "Les blancs occupent le centre avec e4 et développent cavalier et fou. Les pièces peuvent ensuite préparer le roque.",
      "Quel est le but principal de Nf3 ici ?", ["Développer une pièce et contrôler le centre", "Mettre le roi en échec", "Gagner une dame"], 0),
    lesson("defender", "Défense insuffisante", "Calcul", 1,
      "Une pièce attaquée et défendue mérite un calcul des échanges. Compte les attaquants, les défenseurs et leur valeur.",
      ["Repère les pièces en prise.", "Calcule les captures dans leur ordre réel.", "Vérifie les échecs et les clouages."],
      "wKg1 wBc4 bKg8 bNf7", ["Bxf7+", "Kxf7"],
      "Le fou peut prendre le cavalier, mais le roi noir protège f7 et peut reprendre le fou. L’échange doit être évalué.",
      "Après Bxf7+, quelle réponse est légale ici ?", ["Kxf7", "Kxh7", "Kg7"], 0),
    lesson("candidates", "Coups candidats", "Calcul", 2,
      "Avant de jouer une position critique, compare plusieurs coups plausibles et les meilleures réponses adverses.",
      ["Liste les échecs, prises et menaces.", "Ajoute un coup calme utile si nécessaire.", "Compare les positions finales des variantes."],
      "wKg1 wRe1 wBb4 bKe8 bRe7", ["Rxe7+"],
      "Rxe7+ est un candidat forcing. Vérifie aussi les réponses légales et compare toute autre idée avant de conclure.",
      "Que faut-il comparer entre deux coups candidats ?", ["Leur apparence seulement", "Les réponses adverses et les positions obtenues", "Seulement le nombre de prises"], 1),
    lesson("knight-fork", "Fourchette de cavalier", "Tactique", 1,
      "Un cavalier peut attaquer deux pièces à la fois grâce à ses huit cases de saut possibles.",
      ["Repère les deux cibles.", "Cherche une case depuis laquelle le cavalier attaque les deux.", "Vérifie que le cavalier ne sera pas capturé."],
      "wKg1 wNc3 bKg8 bQc7 bRf6", ["Nd5"],
      "Le cavalier d5 attaque la dame c7 et la tour f6. Calcule aussi les réponses adverses.",
      "Quelles pièces sont attaquées depuis d5 ?", ["La dame et la tour", "Le roi et la dame", "Deux pions"], 0),
    lesson("deflection", "Déviation d’un défenseur", "Tactique", 2,
      "Une déviation cherche à éloigner une pièce de sa tâche de défense. Une menace ou un sacrifice peut l’y contraindre.",
      ["Repère la case ou la pièce défendue.", "Identifie le défenseur qui remplit plusieurs tâches.", "Calcule les réponses qui refusent le sacrifice."],
      "wKg1 wRe1 wQh5 wBb4 bKg8 bRf8 bPf7 bPg7 bPh7", ["Qxf7+", "Rxf7", "Re8+", "Rf8", "Rxf8#"],
      "Dans cette variante, la tour quitte la huitième rangée pour prendre la dame. Re8+ exploite ce déplacement. Les autres réponses au premier échec sont à examiner.",
      "Dans la variante montrée, quelle pièce est attirée en f7 ?", ["La tour noire", "Le roi blanc", "Le fou blanc"], 0),
    lesson("blockade", "Blocage d’un pion passé", "Finales", 2,
      "Bloquer un pion passé consiste à placer une pièce devant lui pour l’empêcher d’avancer, si possible durablement.",
      ["Trouve la case immédiatement devant le pion.", "Choisis une pièce qui peut y rester.", "Vérifie si le roi adverse peut chasser le bloqueur."],
      "wKg1 wNf3 bKg8 bPd5", ["Nd4"],
      "Le cavalier d4 occupe la case d’avance du pion noir d5. Il faut ensuite surveiller l’arrivée du roi adverse.",
      "Quelle case doit occuper le bloqueur du pion noir d5 ?", ["d4", "d6", "e5"], 0)
  ];
  return { lessons, fen };
});
