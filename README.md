# Top Pop Ville

<img src="assets/logo-TopPop.png" alt="Logo di Top Pop Ville" width="360">

Gioco 3D originale per bambini dai 7 anni in su e per nostalgici degli anni 90.

**Stato:** fase di progettazione. In `mockup/` c'è un prototipo usa e getta che serve a scegliere aspetto e idee. Non è ancora il gioco.

## Avviare il mockup

Serve Node.js e una connessione a internet (Three.js e i caratteri arrivano da CDN). Non c'è nulla da installare.

```
node mockup/serve.mjs
```

Poi apri http://localhost:4173.

- **Tastiera:** le frecce guidano, Invio entra o conferma, Esc torna indietro.
- **Tocco o mouse:** tocca una strada, un luogo o un negozio per andarci. Il pulsante "Mappa" mostra tutta la città.
- **Vista:** i pulsanti in basso passano dalla console al telefono.

Per provarlo su un telefono vero, collegato alla stessa rete Wi-Fi:

```
node mockup/serve.mjs --lan
```

Sul telefono apri `http://<indirizzo IP del PC>:4173`. Con `--lan` il mockup è visibile a tutta la rete locale: usalo solo su una rete di cui ti fidi.

## Contenuto

- `assets/`: logo del gioco.
- `mockup/`: prototipo in Three.js.
  - `main.js`: luoghi, personaggio, missione di Nilo, comandi e telecamera.
  - `city.js`: la città-tappeto, con strade, negozi, zona arrotolata e percorsi.
  - `kit.js`: materiali da cartone animato e forme di base.
  - `serve.mjs`: server locale.
- `docs/game-notes.md`: decisioni prese, proposte da approvare e prossimi passi.
- `reference/`: immagini di riferimento, solo in locale (non pubblicate, perché di altri autori).
