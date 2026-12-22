# The Library of the World

A library for every student, in every country: shelves of people and ideas worth knowing, made to pass between students. Every card points to its sources: the library sends you to the real books, it never copies them. Claude is the librarian.

**Open it:** https://ovidemetrian.github.io/LIBRARY-OF-THE-WORLD/ (installs from the browser menu as an app)

## What it does

- **Shelves of cards.** The first shelf: *Romanians who changed the world*, 58 cards across science, engineering, maths, the arts and sport. Each card links to Wikipedia and other sources, with a live Wikipedia summary shown under its CC BY-SA licence.
- **The narrator.** LISTEN reads every page aloud for anyone who cannot read it: names in their own language when the device has that voice, adjustable speed and voice, and KEEP READING to hear a whole shelf as an audiobook. It uses the voices already on the phone or computer, so it costs nothing and works offline.
- **Librarian's notes.** Claims historians dispute are marked on the card instead of being told as settled.
- **Ask the librarian.** Opens Claude with a question about that card already typed, asking for sources and for what is uncertain.
- **The world's reading room.** Links to free, legal libraries where the books themselves live: Project Gutenberg, Wikisource, Open Library, Internet Archive, Europeana, Library of Congress.
- **Share.** One card, a whole shelf or a quiz score, as a link or a QR code.
- **Quiz.** Ten questions: who did what?
- **Make a shelf.** A student or teacher writes `name | one line | source link`, one card per line. The whole shelf travels inside one link; nothing is uploaded.
- Fixed square stage, page to page, the same on phone and computer. Works offline once opened.

## Add a shelf

1. Copy `shelves/romanians.json` to `shelves/your-topic.json` and change the cards.
2. Add it to `shelves/index.json`.
3. Add the file to the list in `sw.js` so it reads offline.

## Next

- Shelves from every country and subject, from teachers and students.
- Romanian-language cards beside the English ones.
- The narrator reading whole public-domain books from the reading room.

---

Design by **Ovi Demetrian** · Media Content Delivery LLC, Phoenix · Claude: main contributor and curator
QR codes: qrcode-generator by Kazuhiko Arase (MIT). Summaries: Wikipedia, CC BY-SA 4.0.

## License
**The shelves** (`shelves/`) are free to copy, share and adapt with credit: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Credit: "The Library of the World, by Ovi Demetrian".

**The design and the code** are © 2026 Ovidiu Demetrian (Ovi) / Media Content Delivery LLC. All rights reserved. See [LICENSE](LICENSE).
