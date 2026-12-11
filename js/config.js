// CONFIGURACIÓN: pega aquí los datos de tu proyecto Supabase.
// Estos dos valores son públicos por diseño. NUNCA coloques aquí la clave service_role.
window.APP_CONFIG = {
  SUPABASE_URL: "https://ukdlqeabhhnzpdzuggol.supabase.co",
  SUPABASE_ANON_KEY: "sb_publishable_XFeT0Bei0uwDSzcSJL_yHQ_TeXm1d_-"
};
window.createSupabaseClient = function () {
  const c = window.APP_CONFIG;
  if (!window.supabase || !c || c.SUPABASE_URL.startsWith("PEGA_AQUI") || c.SUPABASE_ANON_KEY.startsWith("PEGA_AQUI")) return null;
  return window.supabase.createClient(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
};
