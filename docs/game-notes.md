# Appunti di progetto

Aggiornati al 26 dicembre 2026. Non sono il design doc, che è ancora da scrivere e approvare.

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
- Prima versione con due pezzi di tappeto da srotolare. Idea di Mara: la spiaggia, con porticciolo per pesca e viaggi alle isole, giochi ed eventi (26 dicembre 2026).
- Stile visivo: cartone animato.
- La città cresce nel tempo: il gioco esce piccolo e poi si aggiungono pezzi di tappeto, abitanti e storie. Cambia anche con le stagioni e gli eventi (26 dicembre 2026).
- Tecnologia: Three.js. Ogni pezzo di città è una scheda (file di dati). Un editor visuale può arrivare dopo e leggerà le stesse schede. Scartati Godot e Unity (26 dicembre 2026).
- Mockup della città visto e approvato (26 dicembre 2026). Da tenere: lo srotolamento dopo lo sblocco e gli hint delle missioni.
- I luoghi stanno su una città di strade, come un tappeto delle macchinine: prati verdi, strade grigie con tratteggio bianco, rotonde, strisce pedonali, parcheggi, edifici piccoli con insegne colorate.

## Difetti da evitare

- My Tamagotchi Forever: sbloccato tutto non resta nulla da fare, ogni cosa costa troppo, chiede di continuo soldi veri.
- Il gioco di Polly: dopo poche settimane le 4 amiche ripetono le stesse missioni e ricompense.

## Proposte ancora da approvare

- **Aspetto della città:** come nel logo, con base verde stondata, casette dai tetti rossi e blu e colori primari.
- **Edifici speciali:** oggetti anni 90 che si aprono (cestino della merenda = parco, walkman = discoteca, carillon = luna park, macchina fotografica = capitali). Gli altri edifici sono casette da cartone.
- **Zone nuove:** altri pezzi di tappeto che si srotolano con livelli e relazioni.
- **Missioni:** piccole storie che cambiano il mondo per sempre. Ogni NPC ha una storia a capitoli.
- **Giornate perse:** restano in un album e si possono rigiocare.
- **Pet:** attività aperte, nessuna punizione per l'assenza.
- **Niente soldi veri, pubblicità o attese a tempo.** Salvataggi sul dispositivo, nessun account.
- **Prima fetta:** personaggio, un quartiere, 3 NPC con storia completa, una casa da arredare, un mezzo, una zona da sbloccare, alcune giornate speciali. Pet, luna park e capitali arrivano dopo, uno alla volta.

## Stato del mockup

- Funziona: città-tappeto in stile cartone con strade, rotonda, traffico e 6 negozi con insegna in italiano; 4 luoghi che si aprono e da cui si torna in città; mappa; guida con tastiera e tocco, in monopattino o a piedi; missione di Nilo; zona arrotolata che si srotola dopo la missione e mostra Le capitali, ancora chiuse; personaggio; calendario; vista console e telefono.
- È finto: minigiochi, arredamento, eventi del calendario.
- Provato il 26 dicembre 2026 solo in Chrome su PC, anche con schermo e tocco da telefono simulati: nessun errore in console, circa 60 fps.
- Da verificare: velocità e comandi su un telefono vero (`node mockup/serve.mjs --lan`), altri browser.

## Prossimi passi

1. Provare il mockup su un telefono vero.
2. Scrivere il design doc con la sezione Approaches in `docs/superpowers/specs/`, farlo controllare da un subagent e approvarlo.
3. Scrivere il piano di sviluppo, poi il codice del gioco.
