/* Identification des concepts à partir de positions sans indice préalable. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SupaProgressionRecognition = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  function options(card, lessons) {
    const ids = [...new Set(lessons.map(l => l.id))];
    if (!ids.includes(card.lessonId)) return [];
    const others = ids.filter(id => id !== card.lessonId);
    const seed = [...card.id].reduce((n, c) => n + c.charCodeAt(0), 0);
    const choices = [card.lessonId, ...Array.from({ length: Math.min(3, others.length) },
      (_, i) => others[(seed + i * Math.max(1, Math.floor(others.length / 3))) % others.length])];
    const shift = seed % choices.length;
    return choices.slice(shift).concat(choices.slice(0, shift));
  }
  return { options };
});
