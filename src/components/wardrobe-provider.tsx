import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient, queryOptions } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { fetchAll } from "@/lib/fetch-all";
import { useI18n } from "@/lib/i18n";
import { isLanguage } from "@/lib/messages";
export const wardrobeQuery = (id: string) =>
  queryOptions({
    queryKey: ["wardrobe", id],
    queryFn: async () => {
      const [profile, roles, items, outfits] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).single(),
        supabase.from("user_roles").select("role").eq("user_id", id),
        fetchAll((from, to) =>
          supabase
            .from("clothing_items")
            .select("*", { count: "exact" })
            .order("created_at", { ascending: false })
            .order("id")
            .range(from, to),
        ),
        fetchAll((from, to) =>
          supabase
            .from("outfits")
            .select("*", { count: "exact" })
            .order("created_at", { ascending: false })
            .order("id")
            .range(from, to),
        ),
      ]);
      for (const r of [profile, roles]) if (r.error) throw r.error;
      const paths = [...items, ...outfits].map((x) => x.image_path);
      const images: Record<string, string> = {};
      for (let i = 0; i < paths.length; i += 500) {
        const signed = await supabase.storage
          .from("wardrobe")
          .createSignedUrls(paths.slice(i, i + 500), 3600);
        if (signed.error) throw signed.error;
        for (const x of signed.data) if (x.path && x.signedUrl) images[x.path] = x.signedUrl;
      }
      return {
        profile: profile.data!,
        admin: roles.data?.some((x) => x.role === "admin") ?? false,
        items,
        outfits,
        images,
      };
    },
    staleTime: 60000,
    refetchInterval: 30 * 60 * 1000,
  });
const Context = createContext<{ user: User | null; ready: boolean }>({ user: null, ready: false });
export function WardrobeProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { language, setLanguage } = useI18n();
  useEffect(() => {
    let active = true;
    const verify = () => {
      supabase.auth.getUser().then(({ data }) => {
        if (active) {
          setUser(data.user);
          setReady(true);
        }
      });
    };
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      // Also covers a password link that lands on another page of the site.
      if (event === "PASSWORD_RECOVERY") void navigate({ to: "/reset-password" });
      queueMicrotask(verify);
    });
    verify();
    return () => {
      active = false;
      subscription.unsubscribe();
      qc.removeQueries({ queryKey: ["wardrobe"] });
    };
  }, [qc, navigate]);
  // Signing in brings the account's language to this device. Later changes come from
  // the page itself, so this runs once per account rather than on every user update.
  useEffect(() => {
    const saved: unknown = user?.user_metadata["language"];
    if (isLanguage(saved) && saved !== language) void setLanguage(saved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  return <Context.Provider value={{ user, ready }}>{children}</Context.Provider>;
}
export const useAccount = () => useContext(Context);
