import {
  createClient,
} from "@supabase/supabase-js";


const supabaseUrl =
  import.meta.env
    .VITE_SUPABASE_URL;


const supabasePublishableKey =
  import.meta.env
    .VITE_SUPABASE_PUBLISHABLE_KEY;


/* =========================================================
   VALIDAÇÃO DAS VARIÁVEIS DE AMBIENTE
========================================================= */

if (
  !supabaseUrl ||
  !supabasePublishableKey
) {
  throw new Error(
    "As variáveis do Supabase não foram configuradas. Verifique o arquivo .env.local.",
  );
}


/* =========================================================
   CLIENTE SUPABASE
========================================================= */

export const supabase =
  createClient(
    supabaseUrl,
    supabasePublishableKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    },
  );