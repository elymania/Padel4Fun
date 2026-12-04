# 🎾 Padel4Fun — v3

Organizza le partite di padel con gli amici, senza registrazione e direttamente da smartphone o PC.

**[Apri Padel4Fun](https://elymania.github.io/Padel4Fun/)**

## Aggiornamento dalla versione 2

1. Conserva una copia dei file pubblicati, in particolare `index.html` e `config.js`. Esporta le partite da Supabase prima di aggiornare.
2. Nel [SQL Editor di Supabase](https://supabase.com/dashboard/project/judmuzydnjlccufgmjli/sql/new), esegui l'intero `upgrade_v3.sql` e verifica che termini senza errori. Non caricare questo script sul repository pubblico. Aggiunge soltanto `is_tournament` (default `false`) e due RPC protette; non cambia la password o i circoli.
3. Su [GitHub](https://github.com/elymania/Padel4Fun), sostituisci `index.html` nella radice di `main`. **Mantieni il tuo `config.js` in produzione**, se già funziona: il file incluso nel pacchetto è una copia della configurazione v2 originale, utile solo come backup.
4. Se vuoi aggiornare anche il manuale, carica `README.md` e la cartella `docs/` mantenendo i percorsi.
5. Controlla [Actions](https://github.com/elymania/Padel4Fun/actions) e, dopo il deploy, ricarica con Ctrl+F5.
6. Verifica una partita esistente, la selezione del giocatore, i 30 giorni del calendario, lo sblocco, la creazione di un torneo e l'attivazione/disattivazione del flag. Apri una seconda scheda in incognito: deve vedere la coppa ma non poterla modificare senza password.

La pagina v2 resta compatibile con il database aggiornato. In caso di problemi puoi ripubblicare il precedente `index.html` senza rimuovere la nuova colonna. Non rieseguire `setup.sql` o `upgrade_v2.sql`. La migrazione v3 è ripetibile e non reimposta i flag già salvati.

## Guida utente

### 1. Sblocca le modifiche

Tutti possono consultare le partite. Per partecipare, premi **Sblocca modifiche**, inserisci la password ricevuta dal gruppo e premi **Sblocca**. La scritta verde **Modifiche abilitate** conferma l'accesso. Non serve un account.

### 2. Crea una partita

1. Premi **+ Aggiungi partita**.
2. Scegli il circolo, il giorno e l'orario (09:00–20:00, ogni 30 minuti).
3. Inserisci il tuo nome e premi **Crea partita**.

Sei automaticamente il primo dei quattro giocatori. Gli amici possono occupare gli altri tre posti.

![Schermata di creazione di una partita](docs/01-creazione.png)

Se la partita è un torneo, seleziona **Torneo** accanto al circolo prima di crearla. Puoi cambiare il flag anche in seguito direttamente nella scheda della partita: la coppa dorata a sinistra del nome del circolo appare o scompare dopo il salvataggio. Solo chi ha sbloccato le modifiche può farlo. Il flag è della singola partita, non del circolo.

### 3. Iscriviti, modifica o cancella il tuo nome

- **Iscriviti:** scegli un posto libero con **+ Iscriviti**, digita il tuo nome e premi **Salva**.
- **Modifica:** premi sul tuo nome, correggilo e premi **Salva**.
- **Cancella:** premi sul tuo nome, scegli **Elimina** e conferma. Il posto torna disponibile.

![Schermata di modifica o cancellazione del giocatore](docs/02-giocatore.png)

*Screenshot dell'interfaccia v2 con dati dimostrativi, non partite reali.*

Una partita al completo resta visibile; quando l'ultimo giocatore si cancella, la partita sparisce. Le partite dei giorni precedenti non vengono più mostrate. L'elenco si aggiorna automaticamente. Per tornare in sola lettura premi **Blocca modifiche**; anche ricaricare la pagina richiede nuovamente la password.

> L'app organizza i giocatori: la prenotazione effettiva del campo va effettuata presso il circolo. Chi conosce la password condivisa può modificare anche gli altri nomi: usala responsabilmente.

### 4. Consulta le presenze

Scegli un nome dal menu **Presenze – Dashboard**. L'elenco comprende i nomi distinti delle partite di oggi e future, anche oltre i primi 30 giorni. I nomi sono confrontati esattamente come registrati (maiuscole comprese). Ogni giorno in cui il giocatore è iscritto ad almeno una partita è verde; più partite nello stesso giorno contano una volta sola. La vista iniziale comprende oggi e i 29 giorni successivi. Le frecce cambiano periodo di 30 giorni, senza mostrare giorni precedenti a oggi. Su smartphone scorri orizzontalmente il calendario. I weekend e le festività nazionali italiane sono evidenziati in grigio; il verde ha precedenza. Non sono incluse festività patronali locali. Passando il mouse su una casella verde puoi leggere orari e circoli. Le iscrizioni non certificano la presenza effettiva al campo.

![Calendario presenze con dati dimostrativi](docs/03-presenze.png)

Il calendario è accessibile anche in sola lettura e si aggiorna con le partite. Non richiede una nuova tabella o una query separata. Non include lo storico, che la policy originale del database non rende leggibile agli utenti anonimi.

---

## Guida amministratore

Queste istruzioni riguardano il database **Padel4Fun v3** aggiornato dalla v2. Le query amministrative v2 per circoli e password restano valide: la creazione v3 richiama la funzione v2 originale. Non è necessario ricreare il database o rieseguire `setup.sql` o `upgrade_v2.sql`.

Apri il [SQL Editor di Supabase](https://supabase.com/dashboard/project/judmuzydnjlccufgmjli/sql/new). Esegui le query solo nel progetto corretto, con il ruolo amministrativo. Prima di modificare i circoli, esporta `public.matches` in CSV dal Table Editor e conserva una copia di `config.js`.

### A. Consultare i circoli e le partite

I circoli autorizzati sono definiti nella funzione RPC `padel_create_match` e nel vincolo `matches_location`; non esiste una tabella separata dei circoli.

```sql
-- Vincolo attuale (include anche eventuali circoli storici)
select pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.matches'::regclass
  and conname = 'matches_location';

-- Funzione di creazione con la lista dei circoli autorizzati
select pg_get_functiondef(
  'public.padel_create_match(text,date,time,text,text)'::regprocedure
);

-- Partite registrate per circolo
select location, count(*) as partite
from public.matches
group by location
order by location;
```

### B. Aggiungere un circolo o rinominarlo

Usa la query seguente per entrambe le operazioni. Modifica **solo** la lista `v_clubs` e, in caso di rinomina, i due parametri `v_old` e `v_new` all'inizio.

- **Aggiunta:** inserisci il nuovo circolo in `v_clubs` (mantenendo tutti quelli attivi), lascia `v_old` e `v_new` a `null`.
- **Rinomina:** sostituisci il vecchio nome nella lista con il nuovo, poi imposta `v_old` e `v_new`. La query aggiorna anche tutte le partite esistenti con quel nome, comprese quelle passate. Se vuoi mantenere lo storico con il nome originale, lascia entrambi a `null`.

```sql
begin;
lock table public.matches in access exclusive mode;

do $admin$
declare
  v_clubs text[] := array[
    'Papillo Club', 'Padel Park', 'Enjoy Padel', 'Padel CAT',
    'Globo Padel', 'Special Sporting Village', 'YMCA'
    -- Per aggiungere: , 'Nuovo Circolo'
  ];
  v_old text := null; -- es. 'Padel CAT'
  v_new text := null; -- es. 'Padel Cat Roma'
  v_active text;
  v_allowed text;
  v_definition text;
  v_updated text;
begin
  if cardinality(v_clubs) = 0 or exists (
    select 1 from unnest(v_clubs) as x(name)
    where name is null or btrim(name) = '' or name <> btrim(name)
  ) then
    raise exception 'Lista circoli non valida';
  end if;
  if (v_old is null) <> (v_new is null) then
    raise exception 'Indicare entrambi i nomi oppure entrambi NULL';
  end if;
  if v_new is not null and not (v_new = any(v_clubs)) then
    raise exception 'Il nuovo nome deve essere nella lista dei circoli';
  end if;

  select string_agg(quote_literal(name), ', ' order by name)
    into v_active from (select distinct unnest(v_clubs) as name) s;

  -- Aggiorna solo la lista nella RPC v2, preservando il controllo password.
  select pg_get_functiondef(
    'public.padel_create_match(text,date,time,text,text)'::regprocedure
  ) into v_definition;
  if v_definition !~ 'p_location not in \([^)]*\)' then
    raise exception 'Funzione diversa dalla v2 prevista: nessuna modifica';
  end if;
  v_updated := regexp_replace(v_definition,
    'p_location not in \([^)]*\)',
    'p_location not in (' || replace(v_active, chr(92), chr(92)||chr(92)) || ')');
  execute v_updated;

  alter table public.matches drop constraint matches_location;
  if v_old is not null then
    update public.matches set location = v_new,
      updated_at = clock_timestamp() where location = v_old;
  end if;

  -- Mantiene validi anche i circoli delle partite storiche.
  select string_agg(quote_literal(name), ', ' order by name)
    into v_allowed from (
      select unnest(v_clubs) as name
      union select location from public.matches
    ) s;
  execute format('alter table public.matches add constraint matches_location check (location in (%s))', v_allowed);
end;
$admin$;

notify pgrst, 'reload schema';
commit;
```

Esegui il blocco intero. Se compare un errore, non aggiornare GitHub; esegui `rollback;` se necessario e verifica la causa. Il blocco è pensato per la funzione v2 originale; se è stata modificata in modo incompatibile, non adattarlo alla cieca.

**Aggiorna anche il menu del sito:** apri [config.js su GitHub](https://github.com/elymania/Padel4Fun/blob/main/config.js), premi la matita e aggiorna soltanto l'array `locations` con la stessa lista di circoli attivi usata nella query. Non cambiare URL o chiave pubblicabile. Salva con **Commit changes**. Dopo il deployment ricarica la pagina con Ctrl+F5 e verifica creando una partita di prova. Il solo aggiornamento SQL non modifica il menu del sito.

### C. Cambiare la password di sblocco (Edit Mode)

Nel SQL Editor verifica lo schema dell'estensione `pgcrypto`:

```sql
select n.nspname
from pg_extension e join pg_namespace n on n.oid = e.extnamespace
where e.extname = 'pgcrypto';
```

Se il risultato è `extensions` (configurazione standard), esegui:

```sql
update padel_private.settings
set password_hash = extensions.crypt(
  'NUOVA_PASSWORD_LUNGA', extensions.gen_salt('bf', 10)
)
where singleton = true;
```

Sostituisci il segnaposto **solo nel SQL Editor** con la nuova password (da 1 a 72 byte, preferibilmente lunga e imprevedibile). Se lo schema restituito è diverso, sostituisci entrambe le occorrenze di `extensions` con quello corretto. Se la password contiene un apostrofo, scrivilo doppio nel literal SQL. L'editor potrebbe conservare lo storico della query: proteggi l'accesso amministrativo.

La modifica è immediata: la vecchia password non autorizza più le scritture, anche nelle schede già sbloccate. Comunica la nuova password privatamente agli amici. Non serve aggiornare GitHub. Verifica da una scheda privata che la vecchia password venga rifiutata e la nuova accettata.

### D. Sicurezza e manutenzione

- Il repository deve restare pubblico per GitHub Pages gratuito. Il controllo password avviene sul database, non nel frontend.
- Non caricare mai password reali, hash, secret key, service role key o script di migrazione sul repository pubblico. Il Project URL e la Publishable Key sono invece pubblicabili.
- Non rieseguire la migrazione v2 per cambiare password: ripristinerebbe quella iniziale. Non rieseguire la v1: ripristinerebbe API di scrittura non protette.
- La password condivisa non identifica i singoli utenti e non ha un limite dedicato ai tentativi. I nomi e le partite sono visibili pubblicamente.
- Per verificare la pubblicazione: [GitHub Actions](https://github.com/elymania/Padel4Fun/actions) · [Settings → Pages](https://github.com/elymania/Padel4Fun/settings/pages).

### E. Consultare i tornei

```sql
select id, location, match_date, match_time, player_1, player_2, player_3, player_4
from public.matches
where is_tournament
order by match_date, match_time;
```

Il flag non è legato al circolo e non cambia i posti disponibili. Tutte le scritture via web continuano a richiedere la password.

### Collaudo della v3

Verificati in Chromium con un backend simulato: intervallo di 30 giorni, tre presenze nell'esempio, deduplicazione delle giornate, navigazione, scorrimento su mobile, esclusione delle partite passate, modalità sola lettura, password errata/corretta, creazione torneo, flag on/off, iscrizione/modifica/cancellazione, aggiornamento Realtime simulato e rifiuto della scrittura. Sintassi JavaScript verificata. La migrazione PostgreSQL e la sincronizzazione con Supabase reale devono essere collaudate dopo l'installazione; non è stata modificata la produzione.
