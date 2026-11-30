import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { Request, Response, NextFunction } from "express";

export interface VerifiedSsrUser {
  uid: string;
  email: string;
  name: string;
  source: "supabase";
}

export interface RequestWithSsrUser extends Request {
  ssrSupabaseUser?: VerifiedSsrUser;
}

export function getSupabaseSsrConfig() {
  const url = String(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "").trim();
  const publishableKey = String(
    process.env.SUPABASE_PUBLISHABLE_KEY ||
      process.env.SUPABASE_ANON_KEY ||
      process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
      process.env.VITE_SUPABASE_ANON_KEY ||
      ""
  ).trim();
  const configured = Boolean(url && publishableKey && url.startsWith("http"));
  return {
    url,
    publishableKey,
    configured,
  };
}

export function createSupabaseExpressServerClient(req: Request, res: Response) {
  const { url, publishableKey, configured } = getSupabaseSsrConfig();
  if (!configured) return null;

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return parseCookieHeader(req.headers.cookie ?? "");
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          res.appendHeader("Set-Cookie", serializeCookieHeader(name, value, options));
        }
      },
    },
  });
}

export async function supabaseSessionRefreshMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const supabase = createSupabaseExpressServerClient(req, res);
    if (supabase) {
      const { data } = await supabase.auth.getUser().catch(() => ({ data: { user: null } }));
      if (data?.user && data.user.email) {
        (req as RequestWithSsrUser).ssrSupabaseUser = {
          uid: data.user.id,
          email: data.user.email.toLowerCase(),
          name:
            String(data.user.user_metadata?.full_name || data.user.user_metadata?.name || "") ||
            data.user.email.split("@")[0] ||
            "Member",
          source: "supabase",
        };
      }
    }
  } catch {
    // Non-fatal: fall through to standard auth/session handlers
  }
  next();
}
