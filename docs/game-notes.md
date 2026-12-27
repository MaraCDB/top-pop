# Appunti di progetto

Aggiornati al 27 dicembre 2026. Il design doc è stato approvato da Mara il 26 dicembre 2026, comprese tutte le proposte [P]: `docs/superpowers/specs/2026-12-26-top-pop-ville-design.md`. Anche il piano di sviluppo è stato approvato da Mara il 26 dicembre 2026, scelte tecniche comprese: `docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`. Il 27 dicembre 2026 tutti e due sono stati modificati con le nuove decisioni di Mara: vanno rivisti prima della fase F1.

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
- Telefono di prova: il Pocophone di Mara, Android di fascia media. POCO M4 Pro 4G, Android 13, Chrome 159 (27 dicembre 2026).
- iPhone: per ora si sviluppa per Android e si pubblica sul web senza aspettare. La prova su iPhone è l'ultima cosa da fare e serve per un'eventuale uscita sugli store (26 dicembre 2026).
- Tutto il lavoro si fa su `main`, senza rami di lavoro. Il mockup si pubblica subito su https://lab.maramelchiori.it/top-pop/ per provarlo dal telefono (`publish.json`, cartella `mockup`) (26 dicembre 2026).
- Tutto il lavoro va tracciato anche su Workspace: il design doc sta nel repository e in copia completa nella documentazione del progetto TOP (26 dicembre 2026).
- Niente quartieri a tema: in città le cose sono mescolate, soprattutto i mezzi. La città allarga i confini srotolandosi sui quattro lati e svela i mezzi. Fuori dal centro: luna park, zoo, cantiere, aeroporto, bosco. Mappa approvata, in `docs/content/world-ideas.md` (27 dicembre 2026).
- Case degli amici: si vedono dall'inizio, chiuse, e si sbloccano una alla volta, così la città si popola. Nella prima versione solo l'esterno, con persiane, nome e luci di notte; gli interni dal primo aggiornamento (27 dicembre 2026).
- Filo di Adele approvato. Nella prima versione c'è un solo indizio: una "A" cucita sulla custodia vuota nella torretta, che nessuno spiega (27 dicembre 2026).
- Sul telefono ci si muove con un joystick virtuale classico: il personaggio segue la direzione del dito. Il movimento per puntamento, come sul PC, sul telefono non va bene (27 dicembre 2026).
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
- **Sette case degli amici** (27 dicembre 2026): Nilo, Teo e Ines si sistemano alla fine della loro storia, le altre quattro restano vuote. È segnata **[P nuova]** nel design doc e si approva con la revisione prima della F1.
- **Dettagli del joystick** (27 dicembre 2026): in basso a sinistra; toccare un luogo, una persona o un segno porta ancora lì il personaggio, toccare la strada no; frecce sullo schermo solo nella console su PC. **[P nuova]** nel design doc.
- **Idee per allargare il mondo** (27 dicembre 2026): storie, personaggi, giochi, pet, giornate e ordine delle uscite, in `docs/content/world-ideas.md`. Sono approvati solo il filo di Adele, la mappa e le case.
- **Forse, idea di Mara** (27 dicembre 2026): qualcuno di nuovo arriva da fuori con il treno, e gli insegnanti arrivano con la scuola.

## Stato del mockup

- Funziona: città-tappeto in stile cartone con strade, rotonda, traffico e 6 negozi con insegna in italiano; 4 luoghi che si aprono e da cui si torna in città; mappa; guida con tastiera e tocco, in monopattino o a piedi; missione di Nilo; zona arrotolata che si srotola dopo la missione e mostra Le capitali, ancora chiuse; personaggio; calendario; vista console e telefono.
- È finto: minigiochi, arredamento, eventi del calendario.
- Provato il 26 dicembre 2026 solo in Chrome su PC, anche con schermo e tocco da telefono simulati: nessun errore in console, circa 60 fps.
- Provato da Mara sul Pocophone il 27 dicembre 2026: la velocità basta, il movimento per puntamento no (vedi joystick).
- Da verificare: altri browser.

## Prova di velocità sul Pocophone (fase F0, 27 dicembre 2026)

Telefono: POCO M4 Pro 4G, Android 13, Chrome 159, scheda grafica Mali-G57 MC2. Pagina: https://lab.maramelchiori.it/top-pop/?fps, con l'aspetto normale (ombre, 95 alberi, contorni, pixel ratio 2). Soglia: p95 al massimo 34 ms, cioè almeno 95 fotogrammi su 100 disegnati entro 34 ms.

| Misura | Ora | Campioni | Media (ms) | p95 (ms) | Peggiore (ms) | Draw call | Triangoli |
|---|---|---|---|---|---|---|---|
| Giro in monopattino | 0:42 | 234 | 19,0 | 33,3 | 50,0 | 61 | 711.812 |
| Mappa aperta | 0:43 | 1263 | 20,4 | 16,8 | 4215,3 | 70 | 757.178 |
| Dentro il parco | 0:44 | 866 | 22,1 | 16,8 | 4198,7 | 71 | 323.272 |
| Srotolamento dopo la missione di Nilo | 0:45 | 3000 | 17,1 | 16,8 | 50,0 | 58 | 688.724 |

**Decisione:** la soglia è rispettata in tutte e quattro le misure. L'aspetto attuale resta com'è, senza riduzioni, ed è il livello di partenza di `quality.ts` nella F1. Le misure sono accettate e non si rifanno.

**Limiti:**

- Il giro in monopattino ha solo 234 campioni, circa 4 secondi, e il suo p95 è vicino alla soglia.
- La schermata delle 0:43 mostra la mappa chiusa: che la misura riguardi la mappa aperta si basa su quanto detto da Mara.
- Due misure contengono una pausa di circa 4,2 secondi. La causa è sconosciuta, probabilmente il caricamento della pagina: nel browser del PC è l'unico intervallo di secondi, ma sul telefono non è dimostrato. I rimedi sono già nel piano: città costruita a pezzi dietro una schermata di caricamento (Task 7) e contatore che parte a caricamento finito (Task 19).

## Prossimi passi

Il piano è approvato e le storie sono su Workspace sotto TOP-1, una per fase: TOP-6 (F0), TOP-7 (F1), TOP-8 (F2), TOP-9 (F3), TOP-10 (F4), TOP-11 (F5), TOP-12 (F6), TOP-13 (F7), TOP-14 (F8).

1. Mara rivede le modifiche del 27 dicembre a design doc, piano e idee per allargare il mondo (TOP-DOC-3, TOP-DOC-4, TOP-DOC-5, TOP-DOC-6). Da guardare soprattutto: le sette case, i dettagli del joystick, la schermata di caricamento e `publish.json`, dove la F1 cambia solo `build` e `output` e tiene `card`.
2. TOP-6, fase F0: la prova di velocità è conclusa e registrata qui sopra. Manca solo il sì di Mara per cominciare la F1 (TOP-7).
3. Poi il codice del gioco, una fase alla volta: ogni fase parte solo dopo il sì di Mara sul Pocophone.
