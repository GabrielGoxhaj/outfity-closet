import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient, queryOptions } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { isLanguage } from "@/lib/messages";
export const wardrobeQuery = (id: string) =>
  queryOptions({
    queryKey: ["wardrobe", id],
    queryFn: async () => {
      const [profile, roles, items, outfits] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", id).single(),
        supabase.from("user_roles").select("role").eq("user_id", id),
        supabase
          .from("clothing_items")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .limit(100),
        supabase
          .from("outfits")
          .select("*")
          .order("created_at", { ascending: false })
          .order("id")
          .limit(100),
      ]);
      for (const r of [profile, roles, items, outfits]) if (r.error) throw r.error;
      const paths = [...(items.data ?? []), ...(outfits.data ?? [])].map((x) => x.image_path);
      const signed = paths.length
        ? await supabase.storage.from("wardrobe").createSignedUrls(paths, 3600)
        : { data: [], error: null };
      if (signed.error) throw signed.error;
      const images = Object.fromEntries((signed.data ?? []).map((x) => [x.path, x.signedUrl]));
      return {
        profile: profile.data!,
        admin: roles.data?.some((x) => x.role === "admin") ?? false,
        items: items.data ?? [],
        outfits: outfits.data ?? [],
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
    } = supabase.auth.onAuthStateChange(() => {
      queueMicrotask(verify);
    });
    verify();
    return () => {
      active = false;
      subscription.unsubscribe();
      qc.removeQueries({ queryKey: ["wardrobe"] });
    };
  }, [qc]);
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
