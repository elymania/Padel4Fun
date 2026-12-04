# Padel4Fun v2 — aggiornamento del sito esistente

Questa versione aggiunge una password condivisa per le modifiche, senza account, e mantiene il sito pubblico in sola lettura. Non è una nuova installazione: usa il database `matches` e le funzioni della prima versione già installate. Non eseguire il vecchio `setup.sql` dopo questa migrazione, perché riabiliterebbe le RPC senza password.

## File

| File | Destinazione |
|---|---|
| `upgrade_v2.sql` | Solo Supabase SQL Editor (non caricare su GitHub) |
| `index.html` | Sostituisci nella radice di GitHub |
| `config.js` | Sostituisci nella radice di GitHub |
| `README.md` | Istruzioni locali, facoltativo su GitHub |

Il progetto URL, la chiave pubblicabile e i sette circoli sono già configurati. Non serve inserire ulteriori credenziali nel frontend. La password concordata in chat è già impostata nel SQL sotto forma di hash bcrypt con sale e non compare in chiaro in nessun file del pacchetto.

## Installazione su produzione

1. Estrai lo ZIP. Conserva una copia dei file `index.html`, `config.js` e dell'eventuale `setup.sql` originari. Facoltativamente esporta le partite da Supabase Table Editor (`public.matches`) in CSV prima dell'aggiornamento. Non cancellare il progetto o la tabella.
2. Apri https://supabase.com/dashboard/project/judmuzydnjlccufgmjli/sql/new e seleziona il progetto esistente. Incolla **tutto** `upgrade_v2.sql` nel SQL Editor e premi Run. Attendi l'esito positivo (normalmente `Success. No rows returned`). Lo script è transazionale e non elimina né modifica i record delle partite. Può bloccare brevemente le richieste concorrenti durante l'aggiornamento. Se appare un errore, non procedere con GitHub; copia il testo dell'errore, senza credenziali. Il rollback della transazione evita una migrazione parziale. Se l'editor conserva la transazione fallita, esegui `ROLLBACK;` prima di riprovare.
3. Apri https://github.com/elymania/Padel4Fun, ramo pubblicato (normalmente `main`), e scegli Add file → Upload files. Carica insieme soltanto `index.html` e `config.js` dalla v2, sovrascrivendo quelli esistenti, e conferma con Commit changes. Non caricare `upgrade_v2.sql`, lo ZIP o altri file contenenti configurazioni private. Se avevi pubblicato il vecchio `setup.sql`, rimuovilo per evitare di rieseguirlo per errore.
4. Controlla la pubblicazione nella scheda Actions di GitHub (o Settings → Pages). Una volta completata, apri https://elymania.github.io/Padel4Fun/ e premi Ctrl+F5 oppure apri una finestra anonima. Non occorre riattivare Pages, cambiare URL, né creare un altro database.

Tra il completamento del punto 2 e la pubblicazione del punto 3 la vecchia pagina può ancora leggere, ma non può più scrivere. Questa breve incompatibilità è intenzionale: non lasciare mai attive le vecchie RPC non protette. Comunica agli amici di ricaricare la pagina dopo l'aggiornamento.

## Uso

- Tutti possono visualizzare partite odierne e future e i nomi iscritti. I comandi di modifica sono disattivati.
- Premi **Sblocca modifiche**, inserisci la password del gruppo e conferma. La password corretta viene verificata sul server.
- A questo punto puoi creare partite, iscriverti, modificare e rimuovere giocatori. La password viene inviata con ogni RPC di scrittura via HTTPS e ricontrollata dal database prima di ogni modifica.
- Premi **Blocca modifiche** per tornare alla modalità lettura. Una ricarica o una nuova scheda richiedono nuovamente la password. Per scelta, non viene salvata in cookie, localStorage o sessionStorage: rimane in memoria finché la scheda resta aperta.
- La selezione dei circoli, i quattro posti, gli orari, Realtime, il polling e la gestione delle date rimangono invariati. Le partite già esistenti con eventuali vecchi circoli restano consultabili e modificabili; le nuove partite sono limitate ai sette circoli richiesti.

## Verifica in produzione (a cura dell'amministratore)

Apri due browser o una finestra normale e una privata. Verifica che il visitatore non sbloccato veda le partite ma non possa modificarle; prova una password sbagliata, poi quella giusta. Crea una partita di prova, iscriviti, modifica un nome, rimuovi i giocatori uno alla volta (l'ultima rimozione deve eliminare la partita). Controlla la sincronizzazione nella seconda finestra. Ricarica e verifica che la pagina torni in sola lettura. Non usare partite vere per i test di rimozione.

Verifica aggiuntiva in SQL Editor (sola lettura):

```sql
select p.proname, pg_get_function_identity_arguments(p.oid) as arguments,
       has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute
from pg_proc p join pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.proname in
 ('padel_unlock','padel_create_match','padel_join','padel_edit','padel_remove','padel_mutate_slot')
order by p.proname;
```

Devono apparire 6 righe: `padel_unlock` e quattro RPC di scrittura tutte con `p_password text` e `anon_execute = true`, più `padel_mutate_slot` con `anon_execute = false`. Non devono apparire versioni delle quattro RPC di scrittura senza password. La tabella privata delle credenziali e il suo schema non sono accessibili a `anon` o `authenticated`; non aggiungere `padel_private` agli schemi esposti dalla Data API.

## Sicurezza e limiti

La chiave pubblicabile è intenzionalmente pubblica. Il controllo della password è in PostgreSQL, non nel browser. Le precedenti firme RPC sono rimosse e le scritture dirette sulla tabella sono revocate. Il digest bcrypt risiede in uno schema privato. Il controllo non identifica i singoli utenti: chi conosce la password può modificare anche altri giocatori. I nomi e le date delle partite rimangono pubblici come richiesto. Non condividere dati personali non necessari.

La password concordata è semplice; non esiste un limite dedicato ai tentativi di password, quindi questa è una protezione per un piccolo gruppo di amici e non un sistema resistente a tentativi intenzionali di indovinare la password. Se necessario, scegli una password più lunga e imprevedibile. La chiave condivisa viaggia via HTTPS al backend per ogni modifica: non usare la pagina su HTTP o un sito diverso da quello previsto.

Per cambiare la password in futuro, puoi aggiornare il digest direttamente nel SQL Editor. Sostituisci `NUOVA_PASSWORD_LUNGA` con una password da 1 a 72 byte; l'editor può conservare lo storico della query. Se pgcrypto è nello schema standard `extensions`:

```sql
update padel_private.settings
set password_hash = extensions.crypt('NUOVA_PASSWORD_LUNGA', extensions.gen_salt('bf',10))
where singleton;
```

Non pubblicare questa query su GitHub. Se l'estensione è in uno schema diverso, individua lo schema da `select n.nspname from pg_extension e join pg_namespace n on n.oid=e.extnamespace where e.extname='pgcrypto';` e sostituisci `extensions` di conseguenza. La vecchia password smette di funzionare alla successiva operazione di scrittura, anche nelle schede già sbloccate. Rieseguire `upgrade_v2.sql` reimposta la password iniziale concordata: non farlo dopo averla cambiata.

## Test svolti prima della consegna

- Sintassi JavaScript verificata con Node.js.
- Browser Chromium con mock del backend: lettura bloccata alle modifiche, password errata/corretta, sette circoli, 23 orari, creazione, quattro giocatori, modifica, XSS testuale, rimozione, eliminazione partita vuota, blocco manuale, cambio password, richieste RPC con password, layout mobile/desktop e nuova scheda bloccata.
- Hash bcrypt generato e verificato localmente con libcrypt.
- Migrazione SQL revisionata rispetto alla versione 1; non eseguita sul database reale o su un PostgreSQL locale. La verifica dei permessi è integrata nella migrazione; test di integrazione e Realtime da effettuare in produzione con una partita di prova.

Nessun servizio aggiuntivo, nessun account per gli amici, nessun costo aggiuntivo previsto rispetto ai piani gratuiti già in uso.
