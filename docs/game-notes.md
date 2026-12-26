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
- Stile visivo: cartone animato.
- I luoghi stanno su una città di strade, come un tappeto delle macchinine: prati verdi, strade grigie con tratteggio bianco, rotonde, strisce pedonali, parcheggi, edifici piccoli con insegne colorate.

## Difetti da evitare

- My Tamagotchi Forever: sbloccato tutto non resta nulla da fare, ogni cosa costa troppo, chiede di continuo soldi veri.
- Il gioco di Polly: dopo poche settimane le 4 amiche ripetono le stesse missioni e ricompense.

## Proposte ancora da approvare

- **Tecnologia:** Three.js, perché lo stesso gioco gira nel browser su telefono e PC. Alternative: Godot, Unity.
- **Aspetto della città:** come nel logo, con base verde stondata, casette dai tetti rossi e blu e colori primari.
- **Edifici speciali:** oggetti anni 90 che si aprono (cestino della merenda = parco, walkman = discoteca, carillon = luna park, macchina fotografica = capitali). Gli altri edifici sono casette da cartone.
- **Zone nuove:** altri pezzi di tappeto che si srotolano con livelli e relazioni.
- **Missioni:** piccole storie che cambiano il mondo per sempre. Ogni NPC ha una storia a capitoli.
- **Giornate perse:** restano in un album e si possono rigiocare.
- **Pet:** attività aperte, nessuna punizione per l'assenza.
- **Niente soldi veri, pubblicità o attese a tempo.** Salvataggi sul dispositivo, nessun account.
- **Prima fetta:** personaggio, un quartiere, 3 NPC con storia completa, una casa da arredare, un mezzo, una zona da sbloccare, alcune giornate speciali. Pet, luna park e capitali arrivano dopo, uno alla volta.

## Stato del mockup

- Funziona: mensola con 5 oggetti (capitali bloccate), tre stili, vista console e telefono, personaggio, calendario, monopattino, missione di Nilo.
- È finto: minigiochi, arredamento, eventi del calendario.
- Da verificare: tocco su un NPC che apre il dialogo, camminata con tastiera e croce direzionale, velocità su un telefono vero.

## Prossimi passi

1. Nel mockup, sostituire la mensola con la città-tappeto in stile cartone: strade percorribili in monopattino, i 4 luoghi apribili dalla mappa, qualche casetta con insegna in italiano, una zona arrotolata da sbloccare. È finito quando si guida da un luogo all'altro con tastiera e tocco, si apre un luogo e si torna in città, un tocco su Nilo apre il dialogo, la vista telefono funziona e la console del browser non ha errori.
2. Confermare la tecnologia.
3. Scrivere il design doc con la sezione Approaches, farlo controllare da un subagent e approvarlo.
4. Scrivere il piano di sviluppo, poi il codice del gioco.
