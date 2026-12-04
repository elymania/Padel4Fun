// Questi due valori sono pubblici: non usare chiavi secret o service_role.
window.PADEL_CONFIG = Object.freeze({
  supabaseUrl: 'https://judmuzydnjlccufgmjli.supabase.co',
  supabaseKey: 'sb_publishable_YlLQXcG0A1MoAHFdx-PhpA_4g6asHxW',
  // Mantieni questa lista uguale a quella nel vincolo matches_location in setup.sql.
  locations: Object.freeze(['Papillo Club', 'Padel Park', 'Enjoy Padel', 'Padel CAT', 'Globo Padel', 'Special Sporting Village', 'YMCA'])
});
