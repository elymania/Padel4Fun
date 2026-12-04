// Questi due valori sono pubblici: non usare chiavi secret o service_role.
window.PADEL_CONFIG = Object.freeze({
  supabaseUrl: 'https://INSERISCI-PROJECT-REF.supabase.co',
  supabaseKey: 'INSERISCI-PUBLISHABLE-KEY',
  // Mantieni questa lista uguale a quella nel vincolo matches_location in setup.sql.
  locations: Object.freeze(['Papillo Club', 'Padel Park', 'Enjoy Padel', 'Padel CAT', 'Globo Padel', 'Special Sporting Village', 'YMCA'])
});
