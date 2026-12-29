# Top Parking in città: disegno

29 dicembre 2026. Stato: **approvato da Mara il 29 dicembre 2026**.

Si legge insieme alla spec della città, `docs/superpowers/specs/2026-12-26-top-pop-ville-design.md`, e al disegno del negozio di Vasco, `docs/superpowers/specs/2026-12-28-flower-shop-design.md`, che ha già costruito la strada per i giochi ospiti.

## 1. In breve

Top Parking è il puzzle del parcheggio, finito e online nel Lab. Entra in città con la scuola: l'ultima maestra è rimasta bloccata nel parcheggio. Il bambino tocca il cartello blu con la P, gioca e, quando vince il livello 9, la libera. Da quel momento la maestra è in città e la sua auto è nel parcheggio.

```text
        parcheggio della città, visto da davanti

    ___
   | P |    |        |        |        |        |        |
   |___|    | gialla | libero | MAESTRA| verde  | libero |
     |      |        |        |        |        |        |
  cartello
```

## 2. Perché

- Mara vuole portare in città i suoi giochi finiti, come Vasco e poi Top-Pet.
- Il parcheggio esiste già, ma oggi non ci si fa niente.
- Il gioco ha uno scopo nella storia: si gioca per aiutare qualcuno, e il risultato si vede in città.

## 3. Obiettivi

1. Dalla città si gioca a Top Parking intero, con gli stessi livelli e le stesse regole.
2. Vinto il livello 9, la maestra arriva e la sua auto resta nel parcheggio, anche dopo aver ricaricato la pagina.
3. Uscendo si torna davanti al cartello e i livelli finiti restano.
4. I salvataggi che esistono già continuano a funzionare.

**Fuori da questo lavoro:** trofei per la casa e bacheca dei trofei (idea di Mara per tutti i minigiochi, più avanti), livelli nuovi o cambiati, copia dei progressi del Lab, disegno della scuola.

**Sarebbe un fallimento, anche se tutto funziona:**

- uno stato rovinato del parcheggio che fa perdere i progressi della città o dei fiori;
- un bambino che resta chiuso nel gioco, o che vince il livello 9 e non vede arrivare la maestra;
- un'auto vicino alle case.

## 4. Che cosa vede il bambino

### 4.1 Il cartello

È il classico cartello di parcheggio, come nell'immagine scelta da Mara: rettangolo blu in piedi con gli angoli tondi, filo bianco lungo il bordo, P bianca grande, palo grigio. Lo ridisegniamo in 3D nello stile della città; l'immagine di riferimento non entra nel repository. Sta sul bordo del parcheggio, dove non chiude il passaggio e non copre le auto.

| Quando | Che cosa fa il cartello |
|---|---|
| Prima della missione | Si guarda e dice una frase: "Il parcheggio è tutto un incastro. Per ora non si muove nessuno." |
| Durante la missione | Porta il segno della storia. Il pulsante dice "Gioca con il parcheggio" |
| Dopo la missione | Si gioca sempre |

### 4.2 La missione

1. A scuola manca l'ultima maestra. Qualcuno spiega che è bloccata nel parcheggio.
2. Il bambino va al cartello e gioca. I livelli si aprono in ordine; l'auto della maestra compare per la prima volta nel livello 9. Può arrivarci in più volte: la missione aspetta.
3. Vinto il livello 9, il passo è fatto. Il gioco non si chiude da solo: il bambino esce quando vuole.
4. La maestra è accanto alla sua auto, nel parcheggio. Le si parla e il capitolo finisce.

Se il livello 9 è già vinto quando comincia il passo, il passo è subito fatto.

### 4.3 L'auto

Occupa uno dei tre posti liberi, quello al centro. Resta lì per sempre, mai vicino alle case. Ha i colori dell'auto della maestra nel puzzle, così si riconosce.

### 4.4 Il gioco

- Si apre dentro lo schermo. La cornice resta e il 3D si ferma.
- Si esce con "Torna in città". Il tasto B porta alla pagina iniziale del gioco e non esce mai.
- Il suono segue la scelta fatta in città.
- **Il tasto indietro del telefono** chiude il gioco e riporta in città. I livelli finiti restano; si perdono solo le mosse del livello in corso. Vale anche per Vasco, perché il codice è lo stesso.
- Mentre si carica si legge "Un attimo, si sta liberando un posto…". Se non si apre si torna in città e si legge "Il parcheggio è pieno. Riprova tra poco."

## 5. Che cosa è già deciso

Da Mara, il 29 dicembre 2026:

- si apre dal parcheggio della città, toccando un cartello blu con la P;
- arriva dopo la scuola, con l'ultima maestra, liberata vincendo il livello 9;
- maestra e auto stanno in un posto libero del parcheggio, non vicino alle case;
- in città si comincia da capo: i progressi del Lab non si leggono e non si copiano;
- il gioco resta anche nel Lab, e il suo sorgente sta solo in `../top-parking`;
- la difficoltà è approvata e i livelli non si toccano.

## 6. Proposte approvate da Mara

Il 29 dicembre 2026 Mara ha approvato anche questi punti:

1. il tasto indietro del telefono, come in 4.4, anche per Vasco;
2. il cartello chiuso con una frase prima della missione, e sempre aperto dopo;
3. l'auto nel posto al centro;
4. tutto arriva in città insieme alla scuola. Prima non si pubblica niente del parcheggio: sarebbero circa 900 KB per un cartello che non si apre;
5. le frasi delle sezioni 4.1 e 4.4.

## 7. Strade considerate

| Strada | Pro | Contro |
|---|---|---|
| **A. Il cartello apre il gioco, e la storia aspetta il livello.** Scelta | Si capisce da lontano, serve anche dopo la missione, riusa la strada di Vasco | Le cose all'aperto oggi non possono aprire un gioco: va aggiunto |
| B. Una casetta del custode in cui entrare | Non tocca le regole di ciò che sta all'aperto | Una stanza intera da disegnare per un solo pulsante |
| C. Si parla con la maestra e parte il gioco | Nessun oggetto nuovo | Finita la missione non c'è più un posto da cui giocare; la maestra dovrebbe già essere lì |

Il cartello con la P l'ha scelto Mara, al posto della guardiola che avevo proposto.

## 8. Come si costruisce

- **Copia del gioco:** `public/top-parking`, creata da `node ../top-parking/integrazione/sync-top-parking.mjs`. Mai modificata a mano, esclusa da ESLint, aggiornata solo per scelta. Lo script non è ancora stato provato sul vero `top-pop`: la prima prova è un passo del piano.
- **Adattatore:** `src/app/guests/top-parking.ts`, sul modello di `flower-shop.ts`, con i testi di attesa e di errore diversi per ogni gioco.
- **Cose all'aperto:** un nodo del catalogo fuori dalle stanze può avere `playsGame` e `lines`. Cambiano `src/core/spots.ts` e `src/core/check-catalog.ts`.
- **Storia:** un tipo di passo nuovo che aspetta un livello di un gioco ospite. È fatto quando `p035`, l'identificativo del livello 9, è tra i livelli finiti. Si controlla a ogni stato ricevuto dal gioco e quando il passo comincia. Il cartello è aperto se quel passo è in corso o il suo capitolo è finito.
- **Auto:** un nodo nascosto, reso visibile dai cambiamenti del capitolo. Deve comparire insieme alla maestra, quindi il passo del gioco chiude un capitolo e il dialogo con lei apre il seguente, oppure si trova un modo equivalente nel piano.
- **Salvataggio:** un campo nuovo per il parcheggio. Se manca, nei salvataggi vecchi, si parte da capo; se è rovinato si ripara o si azzera solo quello. La versione resta 1. Come per i fiori c'è una seconda copia. La città legge solo `levels` e `won` e conserva il resto com'è. Si salva a ogni `onState`.
- **"Ricomincia da capo" della città** azzera anche il parcheggio e la sua seconda copia.
- **Senza rete:** la copia entra nei file da tenere sul telefono, insieme a quelli di Vasco, nel compito 28 della prima versione.

## 9. Che cosa resta aperto

Si decide con il disegno della scuola, che ancora non c'è:

- quale maestra è bloccata, Olga o Dalia;
- chi racconta che manca, e i dialoghi della missione;
- se il capitolo due, che contiene la scuola, sta dietro il lucchetto. Il parcheggio lo seguirebbe, mentre nel Lab resta gratis.

## 10. Prove

Salvataggi vecchi, senza campo e con campo rovinato; prima apertura; chiusura a metà livello; pagina ricaricata; gioco che non risponde; senza rete; telefono, con il suo tasto indietro; tasti della console, senza che prendano il focus; livello 9 vinto prima e durante la missione; misura sul Pocophone; peso con `npm run check:dist`.

Ogni pubblicazione chiede un nuovo sì di Mara.
