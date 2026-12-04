# Padel4Fun — guida rapida

App gratuita per organizzare partite tra amici. Una pagina HTML, JavaScript nativo, GitHub Pages e Supabase PostgreSQL. Non prenota fisicamente il campo presso il circolo.

## 1. Crea Supabase (piano Free)

1. Apri https://supabase.com/dashboard e accedi (puoi usare GitHub).
2. Crea un progetto **padel4fun** con un'organizzazione sul piano Free. Scegli una regione europea e una password database robusta, da conservare privatamente. Non serve inserirla nell'app.
3. Attendi che il progetto sia pronto. Apri **SQL Editor → New query**.
4. Prima di eseguire il codice, apri `setup.sql` e sostituisci i tre nomi dimostrativi nella sezione `CONFIGURAZIONE CIRCOLI` con i nomi reali, se già li conosci. Per un apostrofo SQL usa due apostrofi (`L''Arena`).
5. Copia **tutto** `setup.sql` nell'editor e premi **Run**. Il risultato non deve contenere errori. Lo script crea tabella, vincoli, RLS, RPC e pubblicazione Realtime. Può essere rieseguito senza cancellare i dati.
6. Dal pulsante **Connect** del progetto copia **Project URL** e **Publishable key** (inizia con `sb_publishable_`). In alternativa cerca Project URL e API Keys nelle impostazioni del progetto. Non usare una chiave `sb_secret_` o `service_role`, né la password del DB.

Se Supabase chiede di attivare la Data API, lasciala attiva con lo schema `public` esposto (impostazione standard). Non disattivare RLS.

## 2. Modifica config.js

Apri il file con Blocco note o VS Code. Sostituisci i due placeholder e usa i nomi dei circoli configurati nello SQL, esattamente uguali (ma con sintassi JavaScript valida):

```js
window.PADEL_CONFIG = Object.freeze({
  supabaseUrl: 'https://TUO-PROGETTO.supabase.co',
  supabaseKey: 'sb_publishable_LA_TUA_CHIAVE',
  locations: Object.freeze(['Padel Club 1', 'Padel Club 2', 'Padel Club 3'])
});
```

La Publishable key è pensata per essere pubblica. Salva il file mantenendo l'estensione `.js` (non `.js.txt`). Se non sai ancora quali circoli usare, lascia i tre dimostrativi in entrambi i file.

## 3. Pubblica su GitHub Pages

1. Vai su https://github.com/new e crea un repository **pubblico** chiamato `padel4fun` (piano gratuito). Puoi selezionare Add a README per inizializzarlo, ma quello generato in questo pacchetto lo sostituirà.
2. Nel repository scegli **Add file → Upload files**. Se il repository è vuoto, usa il link **uploading an existing file**.
3. Trascina i quattro file estratti nella radice del repository (non lo ZIP e non una sottocartella). In particolare `index.html` e `config.js` devono essere nella stessa cartella.
4. Premi **Commit changes** sul branch `main`.
5. Vai su **Settings → Pages**, sezione Build and deployment. Source: **Deploy from a branch**. Branch: **main**, cartella **/ (root)**, quindi **Save**.
6. In **Actions** verifica che il workflow Pages sia terminato con successo. In Settings → Pages troverai il link **Visit site**. L'indirizzo tipico è `https://TUO-USERNAME.github.io/padel4fun/`. La pubblicazione e la creazione del database possono richiedere alcuni minuti oltre alla configurazione manuale.
7. Apri l'indirizzo in una finestra anonima e condividilo con gli amici solo dopo il test.

Non serve installare Node, npm, Docker, Python o un server. Non serve un dominio. Evita di pubblicare screenshot o file con credenziali private.

## 4. Collaudo reale (due dispositivi o finestre)

- Apri il sito da due browser/dispositivi A e B. Verifica che appaia "Sincronizzazione in tempo reale"; in fallback i dati si aggiornano ogni 30 secondi.
- Da A crea una partita oggi alle 18:00. Su B deve comparire automaticamente.
- Da A e B prova a occupare contemporaneamente lo stesso posto libero: una sola richiesta deve riuscire. Per l'altra deve apparire il messaggio di posto occupato.
- Riempi tutti i quattro posti; non deve esistere un quinto posto. La partita completa resta visibile.
- Modifica un nome e verifica B. Elimina un nome: torna libero. Elimina tutti: la partita scompare.
- Prova un nome contenente `<b>Test</b>`: deve essere mostrato come testo, mai interpretato come HTML. Eliminalo dopo il test.
- Il calendario non permette date precedenti a oggi; anche il DB rifiuta tali inserimenti. Una partita di oggi resta visibile fino alla mezzanotte di Roma, anche se il suo orario è passato.
- Disattiva temporaneamente Internet: l'app segnala l'errore e si risincronizza alla riconnessione.
- Verifica su smartphone che card e pulsanti siano utilizzabili.

### Controlli del database (opzionali, SQL Editor)

```sql
select id,location,match_date,match_time,player_1,player_2,player_3,player_4
from public.matches order by match_date, match_time;
select has_table_privilege('anon','public.matches','SELECT') as can_read,
       has_table_privilege('anon','public.matches','INSERT') as direct_insert,
       has_table_privilege('anon','public.matches','UPDATE') as direct_update,
       has_table_privilege('anon','public.matches','DELETE') as direct_delete;
select * from pg_publication_tables
where pubname='supabase_realtime' and schemaname='public' and tablename='matches';
```

Atteso: `can_read=true`, scritture dirette tutte false, una riga per la pubblicazione. Il SQL Editor opera come amministratore e vede anche le partite storiche: il ruolo pubblico anon invece vede solo oggi e futuro, grazie a RLS.

## 5. Cambiare i circoli dopo la pubblicazione

Modifica `config.js` su GitHub (matita → Commit changes) e aggiorna la lista nel vincolo `matches_location` del file `setup.sql`, quindi riesegui lo SQL aggiornato in Supabase. Se ci sono partite già registrate, anche passate, mantieni i loro vecchi nomi nella lista SQL per evitare un errore sul vincolo. Puoi ometterli dal menu JavaScript se non vuoi che siano più selezionabili; in tal caso il DB continuerà ad accettarli. Per rimuoverli anche dal DB occorre prima aggiornare o cancellare le relative partite, operazione da fare consapevolmente come amministratore. Evita modifiche SQL durante l'utilizzo del sito.

## 6. Risoluzione problemi

| Sintomo | Cosa fare |
|---|---|
| Configurazione necessaria | Controlla URL, chiave `sb_publishable_`, `config.js` e nuova pubblicazione GitHub. |
| Connessione non disponibile | Verifica rete, stato del progetto Supabase e chiave; controlla se il progetto Free è stato sospeso. |
| Database non configurato | Esegui `setup.sql` integralmente, verifica errori, Data API attiva e schema public. |
| Dati non validi | Verifica che i circoli del menu corrispondano al vincolo SQL e gli orari siano 09:00–20:00 a passi di 30 minuti. |
| Aggiornamento automatico ogni 30 secondi | Realtime non connesso: polling attivo; verifica pubblicazione e connettività WebSocket. |
| Partita cambiata | Chiudi e riapri il posto. La protezione dalla concorrenza impedisce di modificare uno stato vecchio. |
| GitHub Pages 404 | Controlla branch, cartella `/ (root)`, presenza di index.html e risultato del workflow. |
| Modifiche non visibili subito | Attendi deploy, aggiorna con Ctrl+F5 o apri una finestra anonima. |

## 7. Sicurezza e limiti

- Nessun login: chiunque conosca l'URL o gli endpoint pubblici può leggere e modificare le partite, anche quelle altrui. Il sito è basato sulla fiducia. Non pubblicare cognomi, numeri di telefono o altri dati personali non necessari. `noindex` non è una protezione degli accessi.
- Scritture consentite solo via quattro RPC validate; nessun accesso diretto anonimo a INSERT, UPDATE, DELETE. Il lock a livello di riga evita doppie iscrizioni allo stesso posto. Modifica e cancellazione verificano sia il nome precedente sia la versione della partita; modifiche contemporanee a posti diversi possono richiedere di riaprire il modal.
- Non c'è protezione anti-spam o rate limiting applicativo. Un soggetto intenzionato a disturbare può invocare le RPC; non esporre questa versione a una community pubblica. Se necessario, aggiungi autenticazione o controllo accessi prima di ampliare il gruppo.
- Le partite dei giorni precedenti sono nascoste e non modificabili dall'API pubblica, ma conservate nel database. L'amministratore può cancellarle se vuole ridurre la conservazione dei nomi.
- Il piano gratuito di Supabase può sospendere progetti poco attivi; riattiva dalla dashboard se accade. Non attivare piani a pagamento. Limiti e disponibilità del servizio possono cambiare. GitHub Pages e Supabase richiedono un account dell'amministratore, non degli amici.
- La libreria Supabase JS è caricata via CDN; serve una connessione Internet. Non ci sono dati persistenti nel browser.

Documentazione ufficiale:
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/realtime/postgres-changes
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
