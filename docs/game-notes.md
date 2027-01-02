# Appunti di progetto

Aggiornati al 30 dicembre 2026. Il design doc è stato approvato da Mara il 26 dicembre 2026, comprese tutte le proposte [P]: `docs/superpowers/specs/2026-12-26-top-pop-ville-design.md`. Anche il piano di sviluppo è stato approvato da Mara il 26 dicembre 2026, scelte tecniche comprese: `docs/superpowers/plans/2026-12-26-top-pop-ville-first-version.md`. Il 27 dicembre 2026 tutti e due sono stati modificati con le nuove decisioni di Mara. Lo stesso giorno Mara li ha rivisti e approvati, e ha dato il sì alla fase F1. Alla chiusura della F1 sono cambiati di nuovo: Mara ha approvato quelle aggiunte il 28 dicembre 2026. La sera del 27 Mara ha dato il sì alla F2, il 28 dicembre alla F3.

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
- Case degli amici: si vedono dall'inizio, chiuse, e si sbloccano una alla volta, così la città si popola. Nella prima versione solo l'esterno, con persiane, nome e luci di notte; gli interni dal primo aggiornamento. Sono sette: Nilo, Teo e Ines si sistemano alla fine della loro storia, le altre quattro restano vuote. Un tocco mostra una frase (27 dicembre 2026).
- Filo di Adele approvato. Nella prima versione c'è un solo indizio: una "A" cucita sulla custodia vuota nella torretta, che nessuno spiega (27 dicembre 2026).
- Sul telefono ci si muove con un joystick virtuale classico: il personaggio segue la direzione del dito. Il movimento per puntamento, come sul PC, sul telefono non va bene. Il joystick sta in basso a destra e il pulsante monopattino/a piedi in basso a sinistra: a sinistra Mara trovava scomodo il joystick, e dopo la prova sul telefono ha confermato il lato destro. Il posto del pulsante è approvato (28 dicembre 2026). Toccare un luogo, una persona o un segno porta ancora lì il personaggio, toccare la strada no; le frecce sullo schermo ci sono solo nella console su PC (27 dicembre 2026).
- Su PC due pulsanti, "Telefono" e "Console", cambiano la vista come in Top-Pet. All'inizio c'è la console viola, uguale al mockup (27 dicembre 2026).
- Un pulsante "Torna al Lab" riporta a https://lab.maramelchiori.it/. In Top-Pet c'è già (`1630cfa`); nella Scatola dei giochi lo mette il suo agente (SCG-34); KoKiWord Learn e Studio Magico restano come sono (27 dicembre 2026). In Top Pop Ville il pulsante si vede solo nel browser, anche a schermo intero: nel gioco installato non c'è (29 dicembre 2026).
- Fino all'uscita la pagina resta visibile ai motori di ricerca, con la fascia "gioco in sviluppo" in alto e il link a www.maramelchiori.it (27 dicembre 2026). La fascia si vede solo quando si gioca nella pagina del browser: non nel gioco installato, non a schermo intero e non mentre è aperto il gioco dei fiori (29 dicembre 2026).
- Casa nella prima versione: armadio per cambiare il personaggio e balconata. Il pappagallino passa per un momento nel bosco di Teo. Top-Pet si integra dopo la F1. Tutte le decisioni sui pet sono in `docs/content/world-ideas.md` (27 dicembre 2026).
- Schermata di caricamento: la città si costruisce a pezzi dietro una barra che avanza, così il telefono non resta fermo (27 dicembre 2026).
- `publish.json`: la F1 cambia solo `build` e `output`. `card` resta, altrimenti il gioco sparisce dalla pagina iniziale del Lab (27 dicembre 2026).
- Prossimi mezzi: la bici nel primo aggiornamento dopo l'uscita, poi i pattini (28 dicembre 2026).
- Stanze: vista più lontana e più spazio per muoversi, soprattutto nel parco. Mara, dopo la prova sul telefono: "c'è davvero poco posto sullo schermo negli edifici". È il Task 14b, prima della videoteca (28 dicembre 2026).
- Sì di Mara alla fase F3 (28 dicembre 2026).
- Pulsante "Schermo intero" sul telefono e invito a installare il gioco: Task 15b, tra la videoteca e la storia di Teo. Il gioco senza rete resta alla F7. Su iPhone per ora solo l'icona: l'invito arriva alla F7 con la copia dei progressi, perché il gioco installato non vede i progressi salvati in Safari (28 dicembre 2026).
- Copia dei progressi in un file, oltre al codice: "Salva una copia" e "Apri una copia" nelle impostazioni, Task 28. Sul telefono si sceglie dove metterla, per esempio Google Drive o la memoria; sul PC si scarica. Nessun server nostro e nessun accesso con Google (28 dicembre 2026).
- Nei testi si dice "pala eolica" e non "mulino", perché il disegno è una pala eolica (28 dicembre 2026).
- Approvati da Mara i testi del gioco (`docs/content/texts.md`, al commit `e68cf48`), i nomi Duilio, Rocco, Pia e Fiorenza e i cinque dettagli del design doc scritti alla chiusura della F1. Lo srotolamento con gli uccelli che volano resta com'è: a Mara piace molto (28 dicembre 2026).
- Sì di Mara alla fase F4. Le 12 catture della pesca sono approvate, con "Nuovo!", "Già preso" e "n di 12". L'album c'è già nella F4: sulla spiaggia, un negozietto di pesca solo esterno ha sulla facciata una bacheca da toccare, che apre la pagina delle catture. Il Task 25 riusa quella pagina. Il negozietto sarà la casetta del vecchio pescatore, ma per ora nessun testo lo nomina (29 dicembre 2026).
- Dopo il film del finale gli amici tornano a casa e lo schermo resta acceso. I premi sono il videoregistratore e la sedia da regista. La F4 va online con un solo push, a finale pronto, dopo che Mara ha visto le immagini della spiaggia di giorno, di notte e in inverno (29 dicembre 2026).
- Il gioco si divide in capitoli. Il primo comprende la città, le tre storie, i fiori, la pesca, il cinema sulla spiaggia, la casa e l'armadio che cambia il personaggio (Task 20). Il secondo comprende la scuola, la bici e il pet. Dopo il film del finale un messaggio dice che il primo capitolo è finito, poi sul rotolo chiuso a nord compare un lucchetto: niente password e niente pagamenti (Task 19b). Testi approvati nella sezione 1 di `docs/superpowers/specs/2026-12-29-chapters-design.md`; la sezione 2 è solo una proposta (29 dicembre 2026).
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
- **Idee per allargare il mondo** (27 dicembre 2026): storie, personaggi, giochi, pet, giornate e ordine delle uscite, in `docs/content/world-ideas.md`. Quello che è già deciso è nell'elenco in cima a quel file. Due idee di Mara, l'incrocio dei fiori e il tiro a canestro, aspettano il suo sì.
- **Top Parking in città** (disegno e piano approvati da Mara il 29 dicembre 2026): il gioco finito di `../top-parking` si apre come gioco ospite, sul modello di Vasco, da un cartello blu con la P al parcheggio. Arriva con la scuola, nel secondo capitolo: una maestra è rimasta bloccata e si libera vincendo il livello 9. Poi la sua auto resta in un posto libero del parcheggio. I progressi del Lab non si copiano. Quale maestra e i dialoghi si decidono con il disegno della scuola. Disegno: `docs/superpowers/specs/2026-12-29-top-parking-design.md`; piano: `docs/superpowers/plans/2026-12-29-top-parking.md`.
- **Forse, idea di Mara** (27 dicembre 2026): qualcuno di nuovo arriva da fuori con il treno, e gli insegnanti arrivano con la scuola.
- **Service worker** (2 gennaio 2027, solo un'idea, nessun codice): un piccolo programma che il browser tiene in background e che salva i file del gioco sul telefono, per giocare senza rete e caricare più in fretta. Oggi il gioco non ne ha uno e la webapp installata può mostrare per un po' la versione vecchia dopo un push (si risolve chiudendo l'app e riaprendola, o svuotando la cache). Un service worker da solo peggiora il problema: serve anche un avviso "c'è una versione nuova". Da valutare con un design doc per l'uscita sul Play Store o se Mara vorrà giocare senza rete; il gioco del fiorista passa da un altro indirizzo e va gestito a parte.
- **Gioco leggero al tocco in città** (idea di Mara, 2 gennaio 2027, nessun codice, serve il suo sì per costruire): (1) togliere le auto che girano in loop, che le danno fastidio; (2) al tocco cespugli e alberi si muovono un po' e i palloncini scoppiano, come nell'app Oral-B dei denti (due schermate mandate da lei); (3) animaletti che sbucano da dietro i cespugli, piatti in 2D, presi dagli animali di `../top-pet`. Lei ha mandato una schermata della città con un gatto piatto che fa capolino da dietro un cespuglio: è così che va inteso "dietro". Costo stimato, non misurato: foglie con `src/scene/particles.ts`, palloncino già costruito e nascosto e sprite 2D quasi a zero; un dondolio vero degli alberi richiede di staccarli dalla mesh unita per pezzo (`src/scene/bake.ts`, `city.ts`), circa 2 disegni in più per albero, quindi solo per gli alberi vicini o mai. Quando farla (prima o dopo la parte 2 della fase 2) lo decide lei.

## Stato della fase 2, biglietti e travestimenti (2 gennaio 2027)

Disegno approvato da Mara il 2 gennaio 2027: `docs/superpowers/specs/2027-01-02-tickets-and-costumes-design.md`. Piano riletto e approvato da Mara lo stesso giorno: `docs/superpowers/plans/2027-01-02-tickets-and-costumes.md`, in tre parti (quadro e porta; percorso completo con il Gattino; altri cinque animali), da eseguire con subagent, un task alla volta. Ogni parte chiude con i controlli verdi e un push solo con un nuovo sì di Mara; i biglietti si provano sul telefono spostando l'orologio.

Parte 1 costruita, verificata e pubblicata il 2 gennaio 2027 con il sì di Mara (`origin/main` a `2741406`). Dentro: porta a muro della stanza tolta, l'uscita è lo zerbino (`6144eb7`); campo `picture` nel salvataggio, tollerante e con il bosco come valore di partenza (`f6254e5`); nodi di stanza che aprono un pannello con `opensPanel` (`2da5ce6`); cornice con tre immagini disegnate (bosco, spiaggia, città) e stanza che mostra quella scelta (`d9bc41f`); pannello "Quadri" con protezione contro il tocco immediato (`660c165`, `0dfada4`). Controlli verdi su `0dfada4`: lint, type check, 113 file e 2807 test, build con `check:sheets` e `check:dist`. Nel browser: salvataggio della fase 1 letto senza errori, scelta della spiaggia salvata e ritrovata dopo il ricaricamento, uscita dallo zerbino fino in città, console pulita. La cornice `home-picture` non ha blocco tondo; il tocco usa la forma disegnata. Dopo la prova di Mara sul telefono (2 gennaio 2027) la cornice è stata spostata sul muro alto sopra la balconata, in alto a sinistra (nodo a x -4,7, z -0,85, forma alta 7 e 2,1 volte più grande di prima, con uno spazio di circa 6 px dal bordo alto e 7 px dalla balconata sul telefono stretto; a 3,5 e 2,6 volte toccava o quasi la parete sopra), dove lei l'aveva indicata con un rettangolo: il muro basso a destra, accanto alle scale, non resta più occupato, quindi la scrivania della parte 2 non deve più tenerne conto. Il joystick con il pannello aperto non è stato visto dal vivo (il browser di prova non lo mostra): si guarda sul telefono.

Parte 2 costruita e verificata il 2 gennaio 2027 (commit `76a2861` .. `791ca6a`, 10 commit), non pubblicata. Controlli verdi su `791ca6a`: lint, type check, 118 file e 2908 test, build con `check:sheets` e `check:dist` (145 file). Vite avvisa che il pacchetto `index` è 899,98 kB (257,24 kB compresso), oltre i 500 kB: come prima, non blocca.

- **Biglietti:** uno al giorno, per il giorno di Roma (`Europe/Rome`, cambio a mezzanotte), massimo 99999; un pezzo costa 2 (`src/core/tickets.ts`). Il biglietto di un giorno saltato si perde: il controllo ogni 60 secondi gira solo a pagina visibile. Una data ricordata più di 2 giorni nel futuro riparte da oggi senza biglietto, quindi spostando l'orologio del telefono si possono guadagnare biglietti (scelta del piano). Avviso "È arrivato un biglietto!" per 4 secondi (`use-daily-ticket.ts`, `TicketNote.tsx`).
- **Salvataggio:** campo `wardrobe` tollerante (un valore sbagliato non rende nullo il salvataggio), nessuna versione nuova. Nell'aspetto tre campi facoltativi `headPiece`, `bodyPiece`, `backPiece`, valore `none`; gli abitanti non cambiano.
- **Gattino:** orecchie, tuta arancione `#f28c28` e coda in `src/scene/costumes.ts`, disegnate sul giocatore (anche sullo scooter).
- **Scrivania:** nodo `home-desk` a x 2,9 con il portatile (`opensPanel: 'laptop'`). Il pannello Portatile fa provare i pezzi gratis e li fa prendere a 2 biglietti.
- **Pannello del personaggio:** righe Testa, Corpo, Schiena solo per i pezzi posseduti (nascoste senza pezzi); la scheda "Travestimenti" compare solo con un animale intero. Le opzioni si chiamano "Niente" e "... da gattino": le chiavi sono le stesse del pannello Portatile.
- **Da dire a Mara:** la tuta sembra una tunica (felpa sopra i pantaloni, con una cucitura); la coda si vede poco di fronte e poco dalla camera della città; in verticale sul telefono il banner copre le orecchie nell'anteprima; sullo scooter i polpacci sembravano azzurri: è il pianale dello scooter (verde acqua `#16918d`, `avatar.ts:255`), non le gambe, e non è una novità; con i ricci la base delle orecchie è coperta.
- **Piccoli difetti rimasti:** un aspetto con un pezzo non posseduto non si può togliere (la riga è nascosta); quattro schede strette possono andare a capo 3+1; con un pezzo in testa Cuffie e Cappellino restano scelibili ma non si disegnano, senza avviso; la riga Dorso è tagliata in basso fino a quando si scorre (390x844 e 844x390); il percorso di apertura raccoglie il biglietto anche in una scheda in background; `isTravelling` non è reattivo; `TicketNote` ha `role="status"` già montato con il testo; `App.test.tsx:1745` usa eventi sintetici; il riflusso delle righe di `Laptop.tsx:38-41` non è visto sul telefono; il ramo `COVERS_HAIR === true` non è provato finché non esiste la Tartaruga; chi usa `headPieceParts` e `backPieceParts` deve clonare le geometrie. Riporti della parte 1: manca un assert su `roomViews` in `world.test.ts:471`; `place-view.ts:188` lascia che `picture` prevalga su una variante nascosta; `validate.test.ts:101` ha un `picture: 'wood'` inutile; manca uno spazio in `place-view.test.ts:163`.
- **Revisione finale** delle parti 1-2 (`e6dcb53..26a5692`, 22 commit) fatta il 2 gennaio 2027: approvata, nessun difetto grave. Minori rimasti, tutti rimandati: pezzo non posseduto che un salvataggio rovinato non lascia togliere; Cuffie/Cappellino (e Sopra/Sotto sotto la tuta) scelibili ma non disegnati, senza avviso; riga Dorso tagliata e riflusso di `Laptop.tsx` da guardare sul telefono; `role="status"` di `TicketNote`; il tetto 99999 vale anche in `collectTicket` e `repairWardrobe` azzera invece di limitare (irraggiungibile in gioco); il test "follows the scooter" è debole; `world.test.ts:471`, `place-view.ts:188`, `validate.test.ts:101`, `place-view.test.ts:163` come sopra.
- **Prossimo passo:** il sì di Mara al push e la sua prova sul telefono con l'orologio (un giorno alla volta, un biglietto a ogni riapertura; con 6 biglietti prende i tre pezzi gatto, li prova e li indossa uno alla volta; poi rimette la data). Poi la parte 3 (altri cinque animali).

## Stato della fase 1, il personaggio (31 dicembre 2026)

Piano: `docs/superpowers/plans/2026-12-31-character-phase-1.md`; disegno: `docs/superpowers/specs/2026-12-30-character-and-tickets-design.md`. Non c'è una card TOP dedicata: la storia F5 è TOP-11. La fase 1 è chiusa e pubblicata su `main` (`e6dcb53`, 31 dicembre 2026, con il pannello a tre schede con icone). Mara ha dato il suo ok a rotazione, capelli, maniche corte e orlo. Ogni nuova pubblicazione chiede un nuovo sì di Mara.

- **Schermata del titolo:** un solo pulsante bianco "ENTRA" per tutti. Niente tappeto arrotolato, niente `hasPlayed`, la chiave `title-continue` è tolta.
- **Capelli e accessori:** cappellino e cuffie più grandi per i ricci; corti con ciuffo sulla fronte e inclinati; lunghi con due ciocche ai lati; la coda resta com'era. Gli abitanti restano identici (fornaio ricci con cappellino, fioraia con la coda, pizzaiolo a punta con cappellino, Ines caschetto con occhiali), i test dei triangoli reggono.
- **Rotazione nel creatore:** si trascina sull'area del personaggio oppure si toccano due pulsanti tondi fuori dal pannello; il passo è 45 gradi.
- **Inquadratura del creatore:** `CREATOR_FIGURE` in `src/scene/camera.ts` è larga 1,65 e alta 1,9, con centro a 1,85. Larghezza 1,15 e 1,5 tagliavano la visiera del cappellino a 90 gradi. Il test di `camera.test.ts` ora controlla tutti gli otto giri e conta gli scarti a fine ciclo, perché una verifica per ogni vertice rendeva il file lento (60 secondi invece di 13) e a pieno carico andava in timeout.
- **Da dire a Mara:** il cappellino del fornaio cambia a vista; il look di partenza (ricci e cuffie) ha cuffie più grandi; il banner fisso in alto copre un po' le spalle di cappellino e fascia; i pulsanti di rotazione stanno fuori dal pannello, quindi tastiera e gamepad non li raggiungono col fuoco.
- **Lasciati stare, solo su ordine di Mara:** la gonna che nasconde le scarpe, il colore dei capelli che vira al viola, il testo che si seleziona trascinando sul pannello.
- **Prova di velocità:** la prova sul telefono con `?fps` non serve per la fase 1, perché non aggiunge carico 3D. Si chiede solo quando una modifica lo aumenta (soglia p95 34 ms).

## Stato della F4 (30 dicembre 2026)

- Fase F4 costruita, controllata e pubblicata (`fa5f5fa..c42b4eb`): il terzo capitolo di Ines, la spiaggia che si srotola, la pesca con le 12 catture e la bacheca sul negozietto, il cinema sulla spiaggia con il messaggio di fine capitolo e il lucchetto sul rotolo a nord.
- Controlli su `c42b4eb`: 2665 test in 108 file, lint, typecheck e build verdi; revisione finale senza errori gravi; i 144 file online sono uguali a quelli costruiti.
- Provato da Mara sul Pocophone il 30 dicembre 2026: pesca bene, finale bene con la pizza e con il gelato.

Velocità sul Pocophone, pagina con `?fps`, inverno. Soglia: p95 al massimo 34 ms.

| Misura | Campioni | p95 (ms) | Peggiore (ms) | Draw call | Triangoli |
|---|---|---|---|---|---|
| Paese di notte | 2118 | 16,7 | 266,6 | 41 | 212.863 |
| Molo di giorno | 3000 | 16,7 | 50,0 | 23 | 73.265 |
| Film del finale | 706 | 16,7 | 16,8 | 46 | 212.984 |

Il caricamento dura 3,2 secondi. La soglia è rispettata in tutte e tre le misure. Non misurati sul telefono: il bosco e gli srotolamenti.

Tasto Indietro del telefono, provato da Mara nel gioco installato il 30 dicembre 2026:

- **Da Vasco:** la prima pressione riporta in città, la seconda mette il gioco in background. Riaprendolo si riprende da dove si era, senza caricamento. È il comportamento voluto, non un difetto.
- Nel gioco installato e a schermo intero i tasti del telefono sono nascosti finché non si tira giù la tendina. "Torna in città" si tocca nel vivaio, all'incrocio e in giardino; da erbario, carte e spedizione serve prima un altro tocco; durante il caricamento non c'è ancora.

Difetto aperto:

- **Il gioco installato è sparito** al tocco di "Va bene" dopo il film, una volta sola, ed è apparsa la schermata del telefono. Spiegazione più probabile, non dimostrata: il dito ha preso il tasto Indietro, comparso per la schermata sopra un angolo del pulsante, e il gioco è andato in background. La storia sarebbe ripartita da capo perché la pagina con `?fps` non salva niente. Esclusi il codice del gioco, la memoria JavaScript e la perdita della grafica; non esclusa una chiusura da parte di Android per mancanza di memoria: secondo Mara il telefono è vecchio e pieno e c'erano altre app aperte, e la batteria era al 17%. Per evitare il tocco sbagliato, nel gioco installato e a schermo intero, in verticale, i pulsanti in fondo ai pannelli stanno ad almeno 52 px dal bordo. Provato in Chrome sul computer, non ancora sul telefono. Monopattino, joystick e "Torna in città" restano dov'erano.

## Stato del gioco dei fiori (gruppo 1, 29 dicembre 2026)

- Il negozio di Fiorenza si apre: dentro c'è il banco con Vasco, e toccarlo apre "Il vaso di Vasco". "Torna in città" riporta davanti al banco. Fiorenza sta fuori, vicino alla porta, solo di giorno: di notte il suo cartello offre di fare giorno, come per Teo e Nilo.
- Il gioco è una copia di `../fiori` in `public/flower-shop`, aperta in un iframe dello stesso sito. Intanto il 3D si ferma. I progressi stanno nel salvataggio della città, campo `flowerShop`, con una seconda copia nella chiave `top-pop:flower-shop`. La città non legge e non scrive il gioco del Lab (`fiori.v1`): la prima volta si parte dal banco vuoto (deciso da Mara il 29 dicembre 2026, costruito in `10ad66d`, online dal 30 dicembre 2026). Se ci sono già fiori, al banco un pannello chiede "Gioca" o "Ricomincia i fiori", con una conferma: ricominciare svuota solo i fiori della città e tiene i semi regalati dalle storie.
- Non pubblicare mai una copia del gioco più vecchia di quella online: potrebbe perdere le piante aggiunte dopo.
- Per un secondo dopo la chiusura del gioco i link sotto l'uscita non rispondono: un doppio tocco su "Torna in città" portava al Lab.
- Controlli: 1984 test, lint, typecheck e build verdi; revisione indipendente, revisione di sicurezza e prova nel browser a sette misure senza errori gravi aperti.
- Non provato: telefono vero, Safari, Firefox, suoni a orecchio, schermo intero vero.
- Da provare sul Pocophone: negozio e gioco in verticale e in orizzontale, schermo intero, doppio tocco su "Torna in città", gioco installato senza fascia, velocità davanti al negozio (la facciata ha 21.288 triangoli, la videoteca 4.840).
- Da sistemare quando si cambierà `../fiori`: altezza minima di 340 px (a 568 x 320 resta da scorrere di 20 px; per Mara basta lo schermo intero); uscita coperta nell'erbario e dalle carte; nessuna pausa se si carica in una pagina nascosta; misure strette a 375 x 553; il ponte non controlla la versione dei messaggi, accetta lo stato prima di `open` e non verifica che `contentWindow` ci sia; la copia pubblicata, aperta da sola, scrive in `fiori.v1`.
- Domanda chiusa: dopo "Ricomincia da capo" (Task 22) i fiori ripartono dal banco vuoto, perché la città non copia più le piante del gioco del Lab.

## Stato del gioco (fine della F3, 28 dicembre 2026)

- Fase F3 costruita, controllata al computer e pubblicata: stanze più grandi, parco 24 x 16 e uscita lontana dall'ingresso (Task 14b); videoteca con i primi due capitoli di Ines (Task 15); schermo intero e invito a installare il gioco sul telefono (Task 15b); i tre capitoli di Teo, il bosco completo e la torretta con la vista sulla città (Task 16).
- Controlli finali: 1843 test, lint, typecheck e build verdi. La revisione indipendente di tutta la fase non ha trovato errori gravi: tre punti minori sono corretti, gli altri sono assegnati ai task che toccano lo stesso codice.
- Testi nuovi della F3 in `docs/content/texts.md`, da guardare: videoteca, Ines, Teo, casa di Teo, torretta. L'ultimo cambiato è il primo obiettivo di Teo: "Vai nel bosco di notte: tra gli alberi c’è una luce che lampeggia. Parla con chi le sta vicino."
- Scelte su Teo da confermare: niente cappello, pelle più chiara, pila a sinistra della porta dell'edicola, un lampione del bosco spostato.
- Domande aperte per Mara: la città sul televisore della videoteca si legge? Il pulsante per le foto deve dire "Usa" o "Fotografa"?
- Da provare sul Pocophone: videoteca, parco e casa più grandi, storia di Teo, schermo intero, installazione, progressi salvati nel gioco installato, velocità nel bosco completo di notte.
- Non provato: lettore di schermo, il bosco con Teo in primavera, estate e autunno, la storia intera dopo le ultime modifiche ai testi.
- Il gioco senza rete arriva con il Task 28.

### Dalla F2

- Fase F2 costruita e controllata al computer: la storia di Nilo intera, dal barattolo viola alla festa, con segni, hint, biglietto della missione e "Portami lì"; il rotolo del bosco si scioglie e il bosco si apre; giorno e notte con l'orologio; colori delle stagioni; parco e negozi con le loro frasi; anteprima per Mara (`npm run dev`, poi `?preview`), assente dal gioco pubblicato.
- Casa del personaggio anticipata su richiesta di Mara: stanza, armadio, televisore, scala e balconata. Per ora si visita soltanto. Si arreda con il Task 23, l'armadio cambia il personaggio dal Task 20.
- I tre premi di Nilo si salvano subito, ma in casa si vedranno solo con il Task 23. Per questo il messaggio dice "Hai vinto" e non "Ti aspetta a casa".
- Tutti i testi del gioco sono in `docs/content/texts.md`, scritto da `npm run texts`. Mara li ha approvati il 28 dicembre 2026, con i nomi Duilio, Rocco, Pia e Fiorenza.
- Mara ha provato la F2 sul telefono: il gioco piace, ma nelle stanze c'è poco posto e dal parco si esce subito (Task 14b). Non ha detto nulla sulla velocità di notte e nel bosco. Manca la prova con un bambino di 7 anni che non ha mai visto il gioco.
- Da guardare sul telefono: la scala di casa con il joystick (spingendo in su ai suoi piedi il personaggio scivola verso la porta), la scala quasi fuori vista entrando, la folla alla festa di Nilo, la velocità con i lampioni accesi e con il bosco aperto, mai misurata.
- Non provato: Safari, Firefox, iPhone, un vero lettore di schermo.

### Dalla F1

- Online su https://lab.maramelchiori.it/top-pop/, commit `10feb3e`: la città vera al posto del mockup. Si gira in monopattino o a piedi con joystick, frecce o tocco; la posizione resta salvata; ci sono traffico, case degli amici chiuse e due rotoli chiusi con il lucchetto, per ora solo da vedere.
- Provato: 753 test, lint, typecheck e build verdi; controllo nel browser su PC, anche con tocco simulato, 8 prove su 8.
- Provato da Mara sul telefono la sera del 27 dicembre 2026: il joystick a destra va "sicuramente meglio". Mancavano le frasi vicino agli edifici, che nel mockup c'erano: Mara le ha volute subito, con i testi del mockup.
- Frasi alle porte chiuse: vicino a un edificio, a una casa degli amici o a un rotolo compare il pulsante "Guarda". Il pulsante, il tocco, Invio e A mostrano la frase. Scuola e videoteca hanno di nuovo il testo del mockup. Tre scelte di Claude, da confermare: il fioraio nomina la pala eolica, perché il luna park del mockup nella città non c'è; casa e parco tengono la loro frase, perché nel mockup si aprivano; sul rotolo c'è solo la prima frase del mockup, finché Nilo non arriva.
- Limiti accettati: la tenda dell'edicola si sovrappone di circa 0,65; nessun messaggio quando il dispositivo rifiuta il salvataggio; su tablet si vedono insieme croce e joystick fino al Task 22.
- Da tenere d'occhio: in una sola prova su PC le frecce hanno spostato il personaggio più del dovuto. In quattro prove dopo non è successo e la causa non è nota.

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

1. TOP-6, fase F0: chiusa il 27 dicembre 2026 con il sì di Mara.
2. TOP-7, fase F1: Task 2-7 fatti e pubblicati il 27 dicembre 2026. Mara l'ha provata sul telefono la sera stessa.
3. TOP-8, fase F2: costruita il 27 e 28 dicembre 2026. Mara l'ha provata sul telefono; si chiude con la prova del bambino. Ogni fase dopo parte solo con un altro sì.
4. TOP-9, fase F3: costruita e pubblicata il 28 dicembre 2026, con TOP-15 (stanze più grandi) e TOP-17 (schermo intero e installazione). Chiusa: Mara l'ha provata sul Pocophone il 29 dicembre 2026, "fluido, tutto perfetto".
5. TOP-10, fase F4: costruita il 29 e 30 dicembre 2026 e online dal 30 dicembre (`c42b4eb`), con il sì di Mara. Restano un difetto visto una volta sola sul telefono, la velocità nel bosco e il sì di Mara per la F5: vedi "Stato della F4".
6. TOP-16, gioco dei fiori: il gruppo 1 (si gioca dalla città) è costruito il 29 dicembre 2026; il gruppo 2 (vasi davanti al negozio e storia "Il girasole testardo") parte dopo la F4. Finito il gruppo 2 ci si ferma: con Mara si decide come fare la demo gratuita, la versione a pagamento e quella limitata sul sito. Top-Pet (`../top-pet/integrazione/PROMPT-top-pop.md`) viene dopo i fiori, con la cuccia in casa. "Torna al Lab" nella Scatola dei giochi è lavoro del suo agente (SCG-34).
7. Top Parking: il gruppo 1 del piano è costruito il 29 dicembre 2026 (`e9e8396`). Con Vasco aperto, il tasto indietro del telefono chiude il gioco e riporta in città. È provato in Chrome sul computer, con il gioco costruito: indietro due volte di fila, uscita con il suo pulsante, riapertura subito, pagina ricaricata con il gioco aperto. È online dal 30 dicembre 2026 e Mara l'ha provato nel gioco installato sul Pocophone: funziona. Limite noto: un secondo indietro mentre il gioco si sta chiudendo (al massimo un secondo) lascia la pagina. Il gruppo 2 (il parcheggio) parte solo a scuola costruita e va online con lei. Ogni pubblicazione chiede un nuovo sì di Mara.
