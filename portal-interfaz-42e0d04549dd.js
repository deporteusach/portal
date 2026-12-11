
/* USACH: 13 ilustraciones ORIGINALES adjuntadas por el usuario. Se mantienen las imágenes
   completas (sin recortes, cambios artísticos ni animación). WebP es solo codificación web. */
(function () {
  var originales = Object.freeze({
    "futbol":"futbol",
    "futsal":"futsal",
    "basquetbol":"basquetbol",
    "voleibol":"voleibol",
    "tenis":"tenis",
    "tenis de mesa":"tenis de mesa",
    "natacion":"natacion",
    "karate judo":"karate judo",
    "ajedrez":"ajedrez",
    "levantamiento de pesas":"levantamiento de pesas",
    "escalada":"escalada",
    "balonmano":"balonmano",
    "atletismo":"atletismo"
  });
  window.USACH_SELECTION_ART_DATA = Object.assign(Object.create(null), window.PORTAL_PAGES_CONFIG?.ilustraciones||{});
  window.USACH_SELECTION_ART = Object.freeze({
    "tenis de mesa": originales["tenis de mesa"],
    "ping pong": originales["tenis de mesa"],
    "ping-pong": originales["tenis de mesa"],
    "levantamiento de pesas": originales["levantamiento de pesas"],
    "levantamiento olimpico de pesas": originales["levantamiento de pesas"],
    "halterofilia": originales["levantamiento de pesas"],
    "pesas": originales["levantamiento de pesas"],
    "voleibol playa": originales["voleibol"],
    "voleibol sala": originales["voleibol"],
    "voleibol": originales["voleibol"],
    "volleyball": originales["voleibol"],
    "volley": originales["voleibol"],
    "voley": originales["voleibol"],
    "tenis": originales["tenis"],
    "natacion": originales["natacion"],
    "karate": originales["karate judo"],
    "judo": originales["karate judo"],
    "futsal": originales["futsal"],
    "futbol sala": originales["futsal"],
    "futbol": originales["futbol"],
    "football": originales["futbol"],
    "escalada": originales["escalada"],
    "basquetbol": originales["basquetbol"],
    "basketball": originales["basquetbol"],
    "basquet": originales["basquetbol"],
    "basket": originales["basquetbol"],
    "balonmano": originales["balonmano"],
    "handball": originales["balonmano"],
    "atletismo": originales["atletismo"],
    "ajedrez": originales["ajedrez"]
  });
})();
