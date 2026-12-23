// Wat een FIT-, TCX- of GPX-lezer teruggeeft, voor er gerekend wordt.
/** Een bestand dat we niet kunnen gebruiken. De tekst voor de loper staat in js/schermen/lopen.js. */
export class BestandFout extends Error {
  reden;
  constructor(reden) {
    super(`Bestand niet bruikbaar: ${reden}`);
    this.reden = reden;
    this.name = 'BestandFout';
  }
}
