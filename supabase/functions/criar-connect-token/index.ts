import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods":
    "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return json({ error: "Método não permitido" }, 405);
  }

  try {
    // A função pode ficar com verify_jwt=false no gateway,
    // mas ainda validamos o JWT aqui antes de falar com a Pluggy.
    const authHeader =
      req.headers.get("Authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return json(
        { error: "Usuário não autenticado." },
        401
      );
    }

    const accessToken =
      authHeader.replace("Bearer ", "");

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      {
        global: {
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        },
        auth: {
          persistSession: false,
        },
      }
    );

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(accessToken);

    if (userError || !user) {
      return json(
        { error: "Sessão inválida ou expirada." },
        401
      );
    }

    const clientId =
      Deno.env.get("PLUGGY_CLIENT_ID");

    const clientSecret =
      Deno.env.get("PLUGGY_CLIENT_SECRET");

    if (!clientId || !clientSecret) {
      console.error(
        "PLUGGY_CLIENT_ID/PLUGGY_CLIENT_SECRET ausentes."
      );

      return json(
        {
          error:
            "As credenciais da Pluggy não estão configuradas nos Secrets do Supabase.",
        },
        500
      );
    }

    // 1) API Key server-side.
    const authResponse = await fetch(
      "https://api.pluggy.ai/auth",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          clientId,
          clientSecret,
        }),
      }
    );

    const authData =
      await authResponse.json().catch(() => ({}));

    if (!authResponse.ok || !authData.apiKey) {
      console.error(
        "Pluggy /auth falhou:",
        authResponse.status
      );

      return json(
        {
          error:
            "Não foi possível autenticar na Pluggy.",
        },
        502
      );
    }

    // 2) Connect Token limitado para o navegador.
    const connectResponse = await fetch(
      "https://api.pluggy.ai/connect_token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-API-KEY": authData.apiKey,
        },
        body: JSON.stringify({
          options: {
            clientUserId: user.id,
            avoidDuplicates: true,
          },
        }),
      }
    );

    const connectData =
      await connectResponse
        .json()
        .catch(() => ({}));

    if (
      !connectResponse.ok ||
      !connectData.accessToken
    ) {
      console.error(
        "Pluggy /connect_token falhou:",
        connectResponse.status
      );

      return json(
        {
          error:
            "Não foi possível criar o Connect Token da Pluggy.",
        },
        502
      );
    }

    return json({
      accessToken:
        connectData.accessToken,
    });
  } catch (error) {
    console.error(
      "Erro em criar-connect-token:",
      error
    );

    return json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Erro interno ao criar conexão.",
      },
      500
    );
  }
});

function json(
  body: unknown,
  status = 200
) {
  return new Response(
    JSON.stringify(body),
    {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type":
          "application/json",
      },
    }
  );
}
