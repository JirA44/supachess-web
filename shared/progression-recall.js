/* Positions originales de rappel, distinctes des exemples des leçons. */
(function (root, factory) {
  const lessons = typeof module === "object" && module.exports
    ? require("./progression-lessons.js") : root.SupaProgressionLessons;
  const api = factory(lessons.fen);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionRecall = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function (fen) {
  "use strict";
  function card(id, lessonId, pieces, move, prompt, explanation) {
    return { id, lessonId, fen: fen(pieces), move, prompt, explanation };
  }
  const cards = [
    card("pin-bishop", "pin", "wKg1 wBa4 bKe8 bNc6", "Bb5", "Avec ton fou, cloue le cavalier c6 au roi.", "Le fou b5 attaque c6 sur la diagonale qui mène au roi e8."),
    card("pin-rook", "pin", "wKg1 wRb1 bKa8 bNa7", "Ra1", "Place ta tour pour clouer le cavalier a7 au roi.", "La tour a1 attaque le cavalier a7, qui protège le roi a8."),
    card("relative-bishop", "relative-pin", "wKg1 wBb3 bKg8 bNd5 bQe6", "Bc4", "Avec ton fou, cloue le cavalier d5 à la dame e6.", "Le cavalier reste libre de bouger légalement, mais la dame serait exposée."),
    card("relative-rook", "relative-pin", "wKg1 wRb1 bKg8 bBa6 bQa8", "Ra1", "Avec ta tour, attaque le fou a6 devant la dame a8.", "Le fou a6 masque la dame a8 sur la colonne a."),
    card("royal-c", "royal-fork", "wKg1 wNe5 bKe7 bQb8", "Nc6+", "Donne une fourchette royale avec ton cavalier.", "Nc6+ attaque simultanément le roi e7 et la dame b8."),
    card("royal-f", "royal-fork", "wKg1 wNd4 bKg7 bQd6", "Nf5+", "Trouve le saut qui attaque le roi et la dame.", "Depuis f5, le cavalier attaque le roi g7 et la dame d6."),
    card("pawn-e", "pawn-fork", "wKg1 wPe4 wBb2 bKg8 bNd6 bBf6", "e5", "Avance le pion pour attaquer deux pièces.", "Le pion e5 attaque le cavalier d6 et le fou f6. Le fou b2 soutient e5."),
    card("pawn-c", "pawn-fork", "wKg1 wPc4 wBa3 bKg8 bNb6 bRd6", "c5", "Avance le pion pour créer une fourchette.", "Le pion c5 attaque b6 et d6. Le fou a3 soutient c5."),
    card("skewer-f", "skewer", "wKg1 wRe1 bKf7 bQf8", "Rf1+", "Donne un échec qui enfile le roi et la dame.", "La tour f1 attaque le roi f7, avec la dame f8 derrière lui."),
    card("skewer-g", "skewer", "wKg1 wBc1 bKf6 bQe7", "Bg5+", "Donne un échec de fou avec la dame derrière le roi.", "Le fou g5 attaque le roi f6 sur la diagonale vers la dame e7."),
    card("discovery-e", "discovery", "wKg1 wRe1 wNe3 bKe8 bQe7", "Nc4", "Déplace le cavalier pour découvrir l’attaque de la tour sur e7.", "Le cavalier quitte la colonne e et la tour attaque la dame e7."),
    card("discovery-a", "discovery", "wKh1 wRa1 wNa4 bKa8 bQa7", "Nb6+", "Déplace le cavalier avec échec et libère la colonne a.", "Nb6+ donne échec au roi a8 et découvre l’attaque de la tour sur la dame a7."),
    card("back-queen", "back-rank", "wKg1 wQe2 bKg8 bPf7 bPg7 bPh7", "Qe8#", "Trouve le mat sur la dernière rangée.", "La dame e8 mate le roi enfermé par ses pions."),
    card("back-rook", "back-rank", "wKg1 wRh1 bKa8 bPa7 bPb7", "Rh8#", "Trouve le mat de couloir avec la tour.", "Rh8# attaque le roi a8, dont les cases a7 et b7 sont occupées."),
    card("knight-d", "knight-fork", "wKg1 wNf3 bKg8 bQd7 bBc6", "Ne5", "Attaque la dame d7 et le fou c6 avec le cavalier.", "Le cavalier e5 attaque d7 et c6."),
    card("knight-d5", "knight-fork", "wKg1 wNb4 bKg8 bQc7 bRf6", "Nd5", "Attaque la dame c7 et la tour f6 avec le cavalier.", "Le cavalier d5 attaque c7 et f6."),
    card("deflection", "deflection", "wKg1 wRe1 wQh5 wBa3 bKg8 bRf8 bPf7 bPg7 bPh7", "Qxf7+", "Cherche le sacrifice de dame qui peut attirer la tour en f7.", "Après Rxf7, Re8+ exploite le déplacement de la tour. D’autres réponses au premier échec existent."),
    card("deflection-c", "deflection", "wKb1 wRd1 wQa5 wBg4 bKb8 bRc8 bPc7 bPb7 bPa7", "Qxc7+", "Cherche le sacrifice qui peut attirer la tour en c7.", "Après Rxc7, Rd8+ exploite le déplacement de la tour. Vérifie aussi les autres réponses à l’échec."),
    card("blockade-e", "blockade", "wKg1 wNf1 bKg8 bPe4", "Ne3", "Place le cavalier devant le pion noir e4.", "Le cavalier e3 bloque l’avance immédiate du pion e4.")
  ];
  return { cards };
});
