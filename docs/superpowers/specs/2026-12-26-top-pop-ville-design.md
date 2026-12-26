# Top Pop Ville: design doc della prima versione

Data: 26 dicembre 2026. Stato: **bozza, da approvare**. Task: TOP-4, epica TOP-1.

Legenda: **[M]** = deciso da Mara. **[P]** = proposta di chi scrive, valida solo quando Mara approva questo documento.

## 1. In breve

Top Pop Ville è una piccola città 3D appoggiata su un tappeto di strade, come quello delle macchinine. Giri in monopattino, conosci gli abitanti e risolvi i loro problemi. Ogni storia cambia la città per sempre, e alcune, quando finiscono, srotolano un nuovo pezzo di tappeto.

Il gioco esce piccolo e poi cresce. Cambia anche con le stagioni e con le giornate speciali.

```
un abitante ha un problema → hint → lo risolvi
        ↑                              ↓
nuovi abitanti ← si srotola un pezzo ← il luogo cambia per sempre
```

## 2. Perché e per chi

- **Per chi [M]:** bambini dai 7 anni che sanno leggere e adulti nostalgici degli anni 90. Unisex.
- **Spirito [M]:** i mondi tascabili anni 90, con nomi, personaggi e disegni originali.
- **Difetti da evitare [M]:**
  - My Tamagotchi Forever: sbloccato tutto non resta nulla, ogni cosa costa troppo, chiede di continuo soldi veri.
  - Il gioco di Polly: dopo poche settimane le amiche ripetono le stesse missioni e ricompense.
- **Piaciuto nel mockup [M]:** lo srotolamento dopo lo sblocco e gli hint delle missioni. Sono il cuore del gioco.

## 3. Obiettivi e confini

**Obiettivi**

1. Una prima versione piccola ma finita: ogni storia ha un vero finale.
2. Aggiungere un pezzo di città senza toccare il codice del gioco, salvo quando il pezzo porta una meccanica nuova.
3. Chi gioca non perde mai i progressi per un aggiornamento.
4. Si gioca bene su un telefono di fascia media.

**Fuori dalla prima versione [P]**

- Pet, luna park, discoteca visitabile, capitali, spiaggia e montagna. Arrivano dopo, uno alla volta.
- Minigiochi, altri mezzi oltre al monopattino, editor visuale, altre lingue, app sugli store.

**Da non fare mai [P]**

- Soldi veri, pubblicità, attese a tempo.
- Account, tracciamento, chat o contatti tra giocatori.
- Punizioni per chi non gioca: niente serie di giorni da mantenere, niente premi che scadono.
- Missioni ripetibili o generate a caso. Unica eccezione: rigiocare dall'album una giornata speciale, che dà il suo oggetto una volta sola.

## 4. Approcci valutati

| | A. Three.js con schede | B. Three.js con editor visuale | C. Godot |
|---|---|---|---|
| Pezzi nuovi | file di dati | trascinati in un editor nostro | trascinati nell'editor di Godot |
| A favore | tecnologia del mockup già provata; pagina leggera | Mara compone da sola | editor pronto; buona strada verso gli store |
| Contro | si compone scrivendo | un secondo programma da costruire e mantenere; ritarda l'uscita | si riparte da zero; file web di solito grandi; vari problemi di Safari con WebGL 2, secondo la sua guida |

**Scelta di Mara [M]: A.** L'editor visuale può arrivare dopo e leggerà le stesse schede. Unity è stato scartato: funziona sui browser dei telefoni, ma fa ripartire da zero senza un vantaggio per questo gioco.

Il codice del mockup è usa e getta. Il gioco si riscrive pulito e dal mockup prende aspetto, proporzioni e lezioni.

## 5. La prima versione

### 5.1 Inizio [P]

1. Compare il tappeto arrotolato con il logo. Un tocco lo srotola ed ecco la città: lo srotolamento si vede subito, non solo dopo la prima storia.
2. Si crea il personaggio: pelle, capelli, vestiti, accessorio, nome. Il nome resta sul dispositivo. Si può cambiare tutto in seguito.
3. Si parte davanti a casa, con il monopattino. Il primo hint porta da Nilo.

### 5.2 La città

- Aspetto come nel mockup approvato: base verde stondata, casette dai tetti rossi e blu, strade grigie, rotonda, traffico leggero, insegne in italiano. **[M]**
- Gli edifici speciali sono oggetti anni 90 che si aprono; gli altri sono casette da cartone. **[P]**
- Luoghi in cui si entra: **casa** (televisore), **parco** (cestino della merenda), **videoteca** (videocassetta gigante). **[P]**
- Il **bosco** è un pezzo di tappeto all'aperto, che si percorre come la città. La torretta è una scena a parte, con la vista dall'alto. Prende il posto delle capitali, che nel mockup stavano sotto il rotolo. **[P]**
- Scuola, pizzeria, edicola, forno e fioraio restano negozi da guardare: un tocco mostra una frase. Le frasi cambiano con il giorno, la stagione e le storie finite. I negozianti compaiono sulla porta quando una storia ne ha bisogno, come nel capitolo 2 di Nilo. **[P]**
- Discoteca e luna park del mockup non ci sono ancora. Al loro posto, prati. Torneranno come pezzi nuovi. **[P]**
- Mappa con i luoghi da toccare per andarci. **[M]**

### 5.3 Come ci si muove

- Tocco su una strada, un luogo o una persona, oppure frecce. In monopattino o a piedi. **[M]**
- Il personaggio non deve mai girare all'infinito attorno a un ostacolo. Regole già trovate con il mockup: lo scivolamento segue il verso del movimento; il viaggio finisce se il giocatore quasi non si sposta per 0,3 s o se per 1 s non si avvicina alla meta. Da provare in simulazione a 60, 30 e 20 fotogrammi al secondo.

### 5.4 Storie e abitanti

Regole **[P]**:

- Ogni abitante ha una storia in 3 capitoli, con un finale. Un capitolo dura da 5 a 10 minuti.
- Ogni capitolo cambia qualcosa che si vede, per sempre.
- Finita la storia, l'abitante resta: ha frasi nuove, commenta le stagioni e compare nelle storie degli altri. Non ridà mai una missione già fatta.
- Le azioni di un capitolo sono: parlare, cercare un oggetto, portarlo a qualcuno, scegliere una risposta, usare un oggetto del luogo, mettere cose nell'ordine giusto.
- Le scelte cambiano battute e dettagli visibili, non bloccano mai la storia. Non si può perdere.

Traccia delle tre storie **[P]**. I testi completi si scrivono durante lo sviluppo e Mara li approva prima dell'uscita.

| Abitante | Problema | Capitoli | Finale |
|---|---|---|---|
| **Nilo**, gelataio, parco | Il gusto segreto è scappato | 1. ritrovare il barattolo viola; 2. scoprire di che cosa sa il "sabato mattina" chiedendo ai negozianti; 3. la festa del gusto nuovo | Il chiosco cambia per sempre e **si srotola il bosco** |
| **Ines**, videoteca | Una cassetta senza etichetta mostra la città vista dall'alto | 1. rimettere in ordine i pezzi del nastro; 2. trovare i punti ripresi; 3. capire da dove è stata girata | La cassetta va in onda sulla tele di casa e in videoteca si apre l'angolo cinema |
| **Teo**, guardiano del bosco | Una luce lampeggia di notte tra gli alberi | 1. seguire le tracce; 2. riparare la vecchia lanterna; 3. salire sulla torretta | La lanterna illumina il bosco. Dalla torretta era stata girata la cassetta di Ines |

Ordine: Nilo è il primo. La videoteca di Ines apre dopo il primo capitolo di Nilo. Teo si incontra quando il bosco è aperto. Il terzo capitolo di Ines chiede la storia di Teo finita, perché la risposta è la sua torretta. Finite le tre storie c'è il finale comune: una serata di proiezione con tutti gli abitanti.

**Sera [P]:** non c'è un ciclo giorno e notte, e l'ora del dispositivo non conta. La sera è una luce che si accende quando la storia la chiede. Finita la storia di Teo, il giocatore accende e spegne la sera nel bosco dalla lanterna, quando vuole.

### 5.5 Livelli, relazioni e srotolamento

- Edifici e zone si aprono con livelli e relazioni. **[M]**
- **Relazione** = capitoli finiti con un abitante, da 0 a 3 stelle. **Livello della città** = totale dei capitoli finiti. Non esistono punti da accumulare ripetendo azioni. **[P]**
- Ogni edificio o zona ha nella scheda la sua condizione: un livello della città, una relazione, o entrambi. Nella prima versione: videoteca al livello 1, bosco con 3 stelle di Nilo. **[P]**
- Un pezzo di tappeto si srotola sempre come premio di una storia finita. Lo scioglie il giocatore, con un tocco sul nastro. **[P]**
- Ogni pezzo ha una sorpresa propria mentre si apre. Per il bosco: gli alberi saltano su uno dopo l'altro e parte uno stormo di uccelli. **[P]**
- Quando non ci sono altri pezzi, in fondo alla strada c'è un rotolo con il cartello "Il prossimo pezzo è ancora in lavorazione". Nessuna data promessa. **[P]**

### 5.6 Hint

- Un hint è una frase breve che dice dove guardare, non la soluzione. **[P]**
- Tre gradini **[P]**: il primo arriva con la missione; il secondo, più chiaro, dopo circa 60 secondi di gioco senza progressi; il terzo è il pulsante "Portami lì" sul biglietto.
- **Biglietto della missione [P]:** sempre apribile, mostra a che punto è ogni storia aperta. Nel mockup l'hint spariva cambiando luogo.
- Se le storie aperte sono più d'una, l'hint segue l'ultima toccata. Dal biglietto se ne sceglie un'altra.

### 5.7 Casa e decorazioni

- Mobili e decorazioni si guadagnano. **[M]**
- Si ottengono con i capitoli, le giornate speciali e le sorprese del giorno. Non c'è una moneta. **[P]**
- Una stanza. Si sceglie un oggetto dall'inventario, si tocca dove metterlo, si ruota, si toglie. Gli oggetti si agganciano a una griglia e non si sovrappongono. Colore di pareti e pavimento a scelta. **[P]**
- 25 oggetti nella prima versione: 9 dai capitoli, 1 dal finale comune, 4 dalle giornate speciali, 11 dalle sorprese del giorno. **[P]**

### 5.8 Stagioni, giornate speciali, sorprese

La città cambia con le stagioni e gli eventi **[M]**. Come funziona **[P]**:

- **Stagioni:** seguono la data del dispositivo, emisfero nord, e cambiano il 21 marzo, il 21 giugno, il 23 settembre e il 21 dicembre. Cambiano colori del prato, chiome degli alberi, particelle (petali, foglie, neve), vetrine e frasi dei negozi. Valgono per tutti i pezzi, anche futuri.
- **Giornate speciali della prima versione:** pizza (17 gennaio), gatto (17 febbraio), sole (3 maggio), luce (16 maggio). Ognuna veste la città a tema e ha una piccola storia di circa 5 minuti con un oggetto per la casa.
- **Album:** ogni giornata resta giocabile per sempre dall'album. Nella scheda c'è la data della prima uscita: da quel giorno la giornata è nell'album di tutti, anche di chi comincia dopo. Quelle passate prima della pubblicazione ci sono da subito. Giocarne una dall'album veste la città a tema finché non la si chiude.
- **Sorpresa del giorno:** una cosa piccola da trovare in città (un oggetto fuori posto, un passante buffo, una vetrina strana). Ognuna lascia una figurina nell'album; 11 danno anche un oggetto per la casa. Se ne prepara una riserva di 40, senza ripetizioni finché non è finita. Poi tornano solo come scenette, senza premio, finché non se ne aggiungono di nuove. Saltare un giorno non ne fa perdere nessuna: la riserva aspetta.
- Spostare la data del dispositivo non rompe nulla. Permette di avere prima sorprese e giornate, e va bene così: non c'è una gara.

### 5.9 Schermi

- **Telefono [M]:** verticale e orizzontale, comandi a tocco.
- **PC [M]:** stessa pagina, dentro una finestra che simula una console, con croce direzionale e pulsanti A e B cliccabili oltre alla tastiera.
- Schermate: titolo, città, luogo, mappa, biglietto, personaggio, casa in modalità arredo, album, impostazioni.
- Impostazioni **[P]:** volume, movimento ridotto, testo più grande, copia dei progressi, ricomincia da capo (con doppia conferma).

### 5.10 Testi, suoni, accessibilità [P]

- Solo italiano. Frasi corte, parole comuni, massimo circa 140 caratteri per battuta. I testi stanno nelle schede, non nel codice.
- Suoni: effetti brevi e una musica di sottofondo per luogo. Solo materiale originale o con licenza che permette l'uso, elencato in una pagina crediti. Il suono parte dopo il primo tocco e si spegne con un pulsante. Nessuna informazione arriva solo dal suono o solo dal colore.
- Si rispetta l'impostazione di sistema "riduci movimento".

## 6. Come è fatto

### 6.1 Le schede

Il gioco è un motore che legge schede. Tipi di scheda:

| Scheda | Contiene |
|---|---|
| **Pezzo** | forma della base, strade e punti di aggancio, edifici, alberi, luoghi, sorpresa dello srotolamento, condizione di apertura |
| **Luogo** | oggetto anni 90, interno, ostacoli, punti toccabili |
| **Abitante** | aspetto, posizione, frasi per relazione, stagione e giornata |
| **Storia** | capitoli, passi, testi, tre gradini di hint, cambiamenti permanenti, premi |
| **Stagione** | tavolozza, tipo di chiome, particelle, vetrine |
| **Giornata** | data, decorazioni, piccola storia, premio |
| **Oggetto** | forma, ingombro, come si guadagna |

Regole:

- Ogni elemento ha un identificativo stabile che non cambia mai dopo l'uscita: i salvataggi lo usano.
- Le forme 3D si costruiscono con il codice, da una raccolta di forme base come nel mockup. Una forma nuova (per esempio un faro) è codice; usarla in un pezzo è scheda.
- L'aspetto finale è base + stagione + giornata + cambiamenti permanenti, in quest'ordine. Vince l'ultimo.
- Un controllo automatico blocca la pubblicazione se una scheda è sbagliata: identificativi mancanti o doppi, strade scollegate, luogo irraggiungibile, storia che non può finire, hint mancante.

### 6.2 Aggiungere un pezzo dopo l'uscita

1. Mara descrive il pezzo: luogo, abitante, problema, finale.
2. Si scrive la scheda e, se servono, le forme nuove.
3. Il controllo automatico passa e Mara prova il pezzo in anteprima, da tutte le stagioni.
4. Si pubblica. Chi ha già finito tutto trova il rotolo pronto.

L'anteprima gira sul PC di Mara e si apre anche dal telefono, sulla stessa rete Wi-Fi. Permette di scegliere data, stagione, luce della sera e punto della storia. Non esiste nel gioco pubblicato.

### 6.3 Salvataggi

- Tutto resta sul dispositivo, senza account. **[P]**
- Salvataggio automatico dopo ogni passo di storia e ogni modifica alla casa.
- **Rischio:** Safari può cancellare i dati di un sito dopo 7 giorni d'uso del browser senza visite a quel sito. Rimedi:
  1. gioco installabile sulla schermata Home, con un invito a farlo dopo il primo capitolo;
  2. richiesta al browser di conservare i dati;
  3. **copia dei progressi**: un codice da copiare e incollare, nelle impostazioni, che serve anche per passare a un altro dispositivo.
- Il salvataggio ha un numero di versione. Ogni versione nuova del gioco sa leggere tutte quelle vecchie. Un codice rovinato viene rifiutato con un messaggio chiaro, senza toccare i progressi presenti.
- Tutti i giochi del Lab condividono lo stesso dominio, quindi anche lo spazio dati del browser: le chiavi di Top Pop Ville hanno un prefisso proprio.

### 6.4 Pubblicazione

- Sito statico, senza server. Three.js e caratteri sono inclusi nel gioco: nessuna richiesta a siti esterni.
- Dopo la prima apertura si gioca anche senza rete. Un aggiornamento si scarica in sottofondo e vale dall'apertura successiva.
- Indirizzo chiesto da Mara: `https://lab.maramelchiori.it/TopPopVille`. **[M]**
- **Vincolo:** il Lab pubblica da solo i repository GitHub pubblici con argomento `lab`, all'indirizzo `/<nome del repository in minuscolo>/`, circa 2 minuti dopo ogni push su `main`. Esegue lui la build, descritta in `publish.json` (`build` e `output: dist`), e passa il percorso in `PUBLISH_BASE_PATH`: i file costruiti non vanno nel repository. Con il repository `top-pop` l'indirizzo sarebbe `/top-pop/`. Vedi la domanda aperta 3. Va deciso prima di pubblicare: cambiarlo dopo rompe le installazioni sulla schermata Home e cambia dove stanno i salvataggi.
- Di conseguenza `main` riceve solo versioni pronte. Il lavoro sta sui rami e si pubblica con il sì di Mara.
- Prima di pubblicare: controllare il nome su Google Play e nei registri dei marchi (UIBM, EUIPO). **[M]**

### 6.5 Velocità

- Obiettivo **[P]:** almeno 30 fotogrammi al secondo stabili su un telefono di fascia media, 60 dove possibile. Prima apertura sotto i 5 MB scaricati.
- La velocità su un telefono vero **non è ancora misurata**. È il primo passo dello sviluppo: si prova il mockup con `node mockup/serve.mjs --lan`.
- Se è lento, in ordine: ombre più semplici o disegnate, meno pixel, meno alberi, contorni solo sugli oggetti vicini. Se non basta, si semplifica ancora l'aspetto e lo si mostra a Mara prima di andare avanti.

## 7. Quando la prima versione è riuscita

- Le tre storie e il finale comune si giocano dall'inizio alla fine su un telefono vero, senza blocchi.
- Un bambino di 7 anni che non ha mai visto il gioco finisce il primo capitolo di Nilo senza aiuto di un adulto.
- Si aggiunge un pezzo di prova con le sole schede, senza toccare il motore, e un salvataggio precedente continua a funzionare.
- Le quattro stagioni e le quattro giornate si vedono in anteprima su tutti i pezzi.
- Dopo il finale restano cose da fare: casa, album, sorprese del giorno.

Nessuna data di uscita fissata. La giornata della pizza del 17 gennaio non è una scadenza: chi arriva dopo la trova nell'album.

## 8. Lasciato a chi costruisce

- Struttura del codice, strumenti, formato esatto delle schede.
- Aspetto di dettaglio della videoteca e del bosco, nello stile del mockup. Mara li vede in anteprima.
- Elenco dei 25 oggetti e delle 40 sorprese: proposta di chi costruisce, approvazione di Mara.
- Ordine dei lavori, con un vincolo: prima la prova di velocità su telefono, poi una storia completa con il suo srotolamento, poi il resto.

Qualità richiesta: controllo dei tipi, ESLint e build puliti; test automatici per storie, salvataggi, percorsi, date e controllo delle schede.

## 9. Domande aperte per Mara

1. **Srotolamenti.** Oltre all'apertura, la prima versione ne ha uno solo, il bosco. Proposta: un secondo pezzo piccolo, la piazzetta del cinema all'aperto, premio della storia di Ines e luogo del finale comune.
2. **Telefoni.** Con quali telefoni si prova il gioco.
3. **Indirizzo.** Il Lab usa il nome del repository in minuscolo. Rinominandolo `TopPopVille` si ottiene `/toppopville/`. Per avere le maiuscole serve una modifica al sistema di pubblicazione.
