# Appunti di progetto

Aggiornati al 26 dicembre 2026. Il design doc è stato approvato da Mara il 26 dicembre 2026, comprese tutte le proposte [P]: `docs/superpowers/specs/2026-12-26-top-pop-ville-design.md`. Anche il piano di sviluppo è stato approvato da Mara il 26 dicembre 2026, scelte tecniche comprese: `docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`.

## Deciso

- Nome del gioco: **Top Pop Ville**. Il progetto si chiama `top-pop`. Nel logo (`assets/logo-TopPop.png`) "ville" è in corsivo sotto "TOP POP". Google Play e registri dei marchi (UIBM, EUIPO) da controllare prima di pubblicare.
- Gioco 3D originale con lo spirito dei mondi tascabili anni 90, unisex, per bambini dai 7 anni che sanno leggere e per adulti nostalgici.
- Personaggio personalizzabile, NPC con missioni, edifici e zone che si aprono con livelli e relazioni.
- Mezzi per spostarsi tra case, luoghi comuni e luoghi esterni (bosco, spiaggia, montagna, capitali del mondo).
- Mobili e decorazioni da guadagnare per la propria casa.
- Pet sbloccabile a un certo livello, con missioni speciali e bisogni (giocare, mangiare, riposare) mai ripetitivi.
- Storie con un vero finale, più sorprese ogni giorno o settimana. Le giornate mondiali (gatto, sole, luce, pizza) fanno da spunto. Luoghi speciali o stagionali nel tempo, come il luna park con minigiochi.
- Gioco per mobile, giocabile anche da PC in una finestra che simula una console.
- Uscita sul web, all'indirizzo https://lab.maramelchiori.it/top-pop/: il Lab pubblica con il nome del repository in minuscolo. Lavoro tracciato su Workspace nel progetto TOP ("Lab: TopPop"), epica TOP-1.
- Prima versione con due pezzi di tappeto da srotolare: il bosco (storia di Nilo) e la spiaggia (storia di Ines). La cassetta di Ines, girata dalla torretta del bosco, mostra il mare. Finale comune: cinema all'aperto sulla sabbia (26 dicembre 2026).
- Spiaggia nella prima versione: porticciolo con pesca semplice, che resta dopo il finale, e barca visibile ma in riparazione. Dopo: viaggi in barca, con ogni isola come piccolo tappeto nuovo, giochi da spiaggia ed eventi estivi (26 dicembre 2026).
- Scuola: primo aggiornamento dopo l'uscita, con classi di matematica, italiano, scienze, storia e altre, piccoli giochi e qualche personaggio (26 dicembre 2026).
- Trovare le storie: un segno sulla casa giusta (fumetto con l'oggetto della storia) fa da guida. In più c'è una bacheca in una piazza piccola al centro della città di partenza, mai obbligatoria: biglietti degli abitanti, sorpresa del giorno, feste e aperture in arrivo. Un tocco sul biglietto mostra il posto sulla mappa (26 dicembre 2026).
- Giorno e notte: cambiano con la storia e il giocatore può impostarli con un orologio. Alcuni personaggi possono esserci solo di giorno o solo di notte (26 dicembre 2026).
- Giornate speciali: nessun elenco fisso. Il calendario delle giornate mondiali (amicizia, pizza, spazio...) dà gli spunti per i contenuti nuovi nel tempo (26 dicembre 2026).
- Capitali: un'altra espansione dopo l'uscita, con l'aeroporto (26 dicembre 2026).
- Telefono di prova: il Pocophone di Mara, Android di fascia media. POCO M4 Pro, Android 13, Chrome 159; variante 4G o 5G da confermare (26 dicembre 2026).
- iPhone: per ora si sviluppa per Android e si pubblica sul web senza aspettare. La prova su iPhone è l'ultima cosa da fare e serve per un'eventuale uscita sugli store (26 dicembre 2026).
- Tutto il lavoro si fa su `main`, senza il ramo `feat/first-version` previsto dal piano. Il mockup si pubblica subito su https://lab.maramelchiori.it/top-pop/ per provarlo dal telefono (`publish.json`, cartella `mockup`) (26 dicembre 2026).
- Tutto il lavoro va tracciato anche su Workspace: il design doc sta nel repository e in copia completa nella documentazione del progetto TOP (26 dicembre 2026).
- Stile visivo: cartone animato.
- La città cresce nel tempo: il gioco esce piccolo e poi si aggiungono pezzi di tappeto, abitanti e storie. Cambia anche con le stagioni e gli eventi (26 dicembre 2026).
- Tecnologia: Three.js. Ogni pezzo di città è una scheda (file di dati). Un editor visuale può arrivare dopo e leggerà le stesse schede. Scartati Godot e Unity (26 dicembre 2026).
- Mockup della città visto e approvato (26 dicembre 2026). Da tenere: lo srotolamento dopo lo sblocco e gli hint delle missioni.
- I luoghi stanno su una città di strade, come un tappeto delle macchinine: prati verdi, strade grigie con tratteggio bianco, rotonde, strisce pedonali, parcheggi, edifici piccoli con insegne colorate.

## Difetti da evitare

- My Tamagotchi Forever: sbloccato tutto non resta nulla da fare, ogni cosa costa troppo, chiede di continuo soldi veri.
- Il gioco di Polly: dopo poche settimane le 4 amiche ripetono le stesse missioni e ricompense.

## Proposte ancora da approvare

Le proposte per la prima versione e per la scuola sono nel design doc, segnate **[P]**, e sono approvate. Qui restano solo quelle per dopo:

- **Edifici speciali futuri:** walkman = discoteca, carillon = luna park, macchina fotografica = capitali.
- **Pet:** attività aperte, nessuna punizione per l'assenza.
- **Idee per allargare il mondo** (27 dicembre 2026): luoghi, storie, giochi, pet, giornate e un filo comune, in `docs/content/world-ideas.md`. Niente è ancora approvato.

## Stato del mockup

- Funziona: città-tappeto in stile cartone con strade, rotonda, traffico e 6 negozi con insegna in italiano; 4 luoghi che si aprono e da cui si torna in città; mappa; guida con tastiera e tocco, in monopattino o a piedi; missione di Nilo; zona arrotolata che si srotola dopo la missione e mostra Le capitali, ancora chiuse; personaggio; calendario; vista console e telefono.
- È finto: minigiochi, arredamento, eventi del calendario.
- Provato il 26 dicembre 2026 solo in Chrome su PC, anche con schermo e tocco da telefono simulati: nessun errore in console, circa 60 fps.
- Da verificare: velocità e comandi su un telefono vero (`node mockup/serve.mjs --lan`), altri browser.

## Prossimi passi

Il piano è approvato e le storie sono su Workspace sotto TOP-1, una per fase: TOP-6 (F0), TOP-7 (F1), TOP-8 (F2), TOP-9 (F3), TOP-10 (F4), TOP-11 (F5), TOP-12 (F6), TOP-13 (F7), TOP-14 (F8).

1. TOP-6, fase F0: prova di velocità del mockup sul Pocophone. Servono il modello esatto del telefono e la versione di Chrome.
2. Poi il codice del gioco, una fase alla volta: ogni fase parte solo dopo il sì di Mara sul Pocophone.
