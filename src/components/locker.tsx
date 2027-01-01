import { Suspense, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Shirt,
  Plus,
  Layers3,
  Search,
  ArrowUpRight,
  UserRound,
  ChevronDown,
  SlidersHorizontal,
  Sparkles,
  ArrowRight,
  Heart,
  Leaf,
  LogOut,
  Lock,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DetailsDialog } from "./details-dialog";
import { useAccount, wardrobeQuery } from "./wardrobe-provider";
import { AuthDialog, AddDialog, ProfileForm, type DisplayItem } from "./wardrobe-forms";
import { usePageTheme } from "@/hooks/use-page-theme";
import { useI18n } from "@/lib/i18n";
import { languageNames, languages, type Messages } from "@/lib/messages";
import { themeFor } from "@/lib/wardrobe";
import knit from "@/assets/knit.asset.json";
import shirt from "@/assets/shirt.asset.json";
import trousers from "@/assets/trousers.asset.json";
import sneakers from "@/assets/sneakers.asset.json";
import trench from "@/assets/trench.asset.json";
import tote from "@/assets/tote.asset.json";
const demoItems = (t: Messages): DisplayItem[] => [
  {
    id: "demo1",
    name: t.demo.knit,
    image: knit.url,
    category: "Tops",
    size: "M",
    description: t.demo.knitDescription,
  },
  { id: "demo2", name: t.demo.shirt, image: shirt.url, category: "Tops", size: "M" },
  { id: "demo3", name: t.demo.trousers, image: trousers.url, category: "Bottoms", size: "38" },
  { id: "demo4", name: t.demo.sneakers, image: sneakers.url, category: "Shoes", size: "39" },
  { id: "demo5", name: t.demo.trench, image: trench.url, category: "Outerwear", size: "M" },
  {
    id: "demo6",
    name: t.demo.tote,
    image: tote.url,
    category: "Accessories",
    size: t.demo.oneSize,
  },
];
export function LockerPage({ outfits = false }: { outfits?: boolean }) {
  const { user, ready } = useAccount();
  const { t } = useI18n();
  return user ? (
    <Suspense fallback={<div className="loading-screen">{t.locker.opening}</div>}>
      <ConnectedLocker id={user.id} outfits={outfits} />
    </Suspense>
  ) : (
    <LockerView
      items={demoItems(t)}
      looks={[]}
      username={t.locker.defaultName}
      gender="not specified"
      admin={false}
      demoMode={!user}
      ready={ready}
      outfits={outfits}
    />
  );
}
function ConnectedLocker({ id, outfits }: { id: string; outfits: boolean }) {
  const { t } = useI18n();
  const { data } = useSuspenseQuery(wardrobeQuery(id));
  const [onboarding, setOnboarding] = useState(!data.profile.onboarded);
  return (
    <>
      <LockerView
        items={data.items.map((i) => ({ ...i, image: data.images[i.image_path] ?? "" }))}
        looks={data.outfits.map((i) => ({
          ...i,
          image: data.images[i.image_path] ?? "",
          category: "Outfit",
          size: "",
        }))}
        username={data.profile.username ?? t.locker.defaultName}
        gender={data.profile.gender}
        admin={data.admin}
        demoMode={false}
        ready
        outfits={outfits}
      />
      <Dialog open={onboarding && !data.profile.onboarded}>
        <DialogContent
          className="outfity-dialog onboarding"
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <div className="mini-brand">
            outfity<span>✳</span>
          </div>
          <DialogTitle>{t.onboarding.title}</DialogTitle>
          <DialogDescription>{t.onboarding.text}</DialogDescription>
          <ProfileForm onboarding onDone={() => setOnboarding(false)} />
          <button className="text-button" onClick={() => supabase.auth.signOut()}>
            {t.signOut}
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
function LockerView({
  items,
  looks,
  username,
  gender,
  admin,
  demoMode,
  ready,
  outfits,
}: {
  items: DisplayItem[];
  looks: DisplayItem[];
  username: string;
  gender: string;
  admin: boolean;
  demoMode: boolean;
  ready: boolean;
  outfits: boolean;
}) {
  const { language, t, setLanguage } = useI18n();
  const [auth, setAuth] = useState(false);
  const [add, setAdd] = useState<"item" | "outfit" | null>(null);
  const [detail, setDetail] = useState<DisplayItem | null>(null);
  const [editing, setEditing] = useState<DisplayItem | null>(null);
  const outfitsWith = (id: string) => looks.filter((look) => look.item_ids?.includes(id));
  const [sort, setSort] = useState<"newest" | "byName">("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const search = useSearch({ strict: false }) as { q?: string; category?: string };
  const navigate = useNavigate();
  const q = search.q ?? "";
  const theme = themeFor(gender, admin);
  usePageTheme(theme);
  const searchInput = useRef<HTMLInputElement>(null);
  const [shortcut, setShortcut] = useState("");
  useEffect(() => {
    setShortcut(/Mac/.test(navigator.userAgent) ? "⌘ K" : "Ctrl K");
    const focusSearch = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "k" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      if (document.querySelector('[role="dialog"], [role="alertdialog"]')) return;
      e.preventDefault();
      searchInput.current?.focus();
      searchInput.current?.select();
    };
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  const category = search.category ?? "All items";
  const update = (key: "q" | "category", value: string) =>
    navigate({
      to: outfits ? "/outfits" : "/",
      search: { ...search, [key]: value || undefined },
      replace: true,
    });
  const start = (kind: "item" | "outfit") => (demoMode ? setAuth(true) : setAdd(kind));
  const collection = outfits ? looks : items;
  let filtered = collection.filter(
    (i) =>
      (outfits || category === "All items" || i.category === category) &&
      i.name.toLowerCase().includes(q.toLowerCase()),
  );
  if (sort === "byName") filtered = [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  const categories = ["All items", "Tops", "Bottoms", "Shoes", "Outerwear", "Accessories", "Other"];
  return (
    <div className="app" data-theme={theme}>
      <header className="app-header">
        <Link to="/" className="brand" aria-label={t.header.home}>
          outfity<span className="brand-flower">✳</span>
        </Link>
        <span className="header-tagline">{t.header.tagline}</span>
        {demoMode && (
          <div className="language-switch" role="group" aria-label={t.language}>
            {languages.map((l) => (
              <button
                key={l}
                lang={l}
                title={languageNames[l]}
                aria-label={languageNames[l]}
                aria-pressed={l === language}
                onClick={() => setLanguage(l)}
              >
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        {demoMode ? (
          <button
            className="profile-button sign-in"
            disabled={!ready}
            onClick={() => setAuth(true)}
          >
            <span className="avatar">
              <UserRound size={18} />
            </span>
            <span className="profile-name">{t.signIn}</span>
          </button>
        ) : (
          <Link to="/settings" className="profile-button" aria-label={t.header.profile(username)}>
            <span className="avatar">{username.charAt(0).toUpperCase()}</span>
            <span className="profile-name">{username}</span>
          </Link>
        )}
      </header>
      <main className="locker-main">
        <section className="intro-row">
          <div>
            <div className="eyebrow">
              <span /> {t.locker.eyebrow}
            </div>
            <h1>
              {outfits ? t.locker.outfitsTitle : t.locker.itemsTitle}
              <br />
              <span>{outfits ? t.locker.outfitsTitleAccent : t.locker.itemsTitleAccent}</span>
            </h1>
            <p>{outfits ? t.locker.outfitsIntro : t.locker.itemsIntro}</p>
          </div>
          <div className="wardrobe-stats">
            <div>
              <span className="stat-icon">
                <Shirt size={21} />
              </span>
              <strong>{items.length.toString().padStart(2, "0")}</strong>
              <span>{t.locker.itemsCount}</span>
            </div>
            <div>
              <span className="stat-icon">
                <Layers3 size={21} />
              </span>
              <strong>{looks.length.toString().padStart(2, "0")}</strong>
              <span>{t.locker.outfitsCount}</span>
            </div>
          </div>
        </section>
        <section className="inspiration">
          <div className="inspiration-icon">
            <Sparkles size={28} strokeWidth={1.3} />
          </div>
          <div>
            <span className="eyebrow">{t.locker.bannerEyebrow}</span>
            <h2>{t.locker.bannerTitle}</h2>
            <p>{t.locker.bannerText}</p>
          </div>
          <button onClick={() => start("outfit")}>
            {t.locker.createOutfit} <ArrowUpRight size={18} />
          </button>
          <div className="decor-leaf">
            <Leaf size={118} strokeWidth={0.6} />
          </div>
        </section>
        <section className="collection-section">
          <div className="collection-title">
            <div>
              <h2>
                {outfits ? t.locker.myOutfits : t.locker.myLocker} <span>{collection.length}</span>
              </h2>
              <p>{outfits ? t.locker.outfitsSubtitle : t.locker.itemsSubtitle}</p>
            </div>
            <button className="primary-button" onClick={() => start(outfits ? "outfit" : "item")}>
              <Plus size={18} />
              {outfits ? t.locker.createOutfit : t.locker.addItem}
            </button>
          </div>
          <div className="collection-toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                ref={searchInput}
                aria-label={t.locker.search}
                placeholder={outfits ? t.locker.searchOutfits : t.locker.searchItems}
                value={q}
                onChange={(e) => update("q", e.target.value)}
              />
              {shortcut && <span aria-hidden>{shortcut}</span>}
            </div>
            <div className="sort-area">
              <button
                className="sort-button"
                aria-expanded={sortOpen}
                onClick={() => setSortOpen(!sortOpen)}
              >
                <SlidersHorizontal size={16} />
                {t.locker[sort]}
                <ChevronDown size={14} />
              </button>
              {sortOpen && (
                <div className="sort-menu">
                  {(["newest", "byName"] as const).map((s) => (
                    <button
                      key={s}
                      onClick={() => {
                        setSort(s);
                        setSortOpen(false);
                      }}
                    >
                      {t.locker[s]}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {!outfits && (
            <div className="category-tabs">
              {categories.map((c) => (
                <button
                  key={c}
                  aria-pressed={c === category}
                  className={c === category ? "active" : ""}
                  onClick={() => update("category", c)}
                >
                  {c === "All items" && <Shirt size={15} />} {t.categories[c]}{" "}
                  <span>
                    {c === "All items"
                      ? items.length
                      : items.filter((i) => i.category === c).length}
                  </span>
                </button>
              ))}
            </div>
          )}
          {demoMode && (
            <div className="demo-note">
              <span>
                <span className="status-dot" /> {t.locker.demoNote}
              </span>
              <button onClick={() => setAuth(true)}>
                {t.locker.makeItYours} <ArrowRight size={14} />
              </button>
            </div>
          )}
          <div className="item-grid">
            {filtered.map((i, index) => (
              <article className="item-card" key={i.id}>
                <div className="item-photo">
                  <button
                    className="photo-button"
                    onClick={() => setDetail(i)}
                    aria-label={t.locker.view(i.name)}
                  >
                    <img src={i.image} alt={i.name} loading={index < 3 ? "eager" : "lazy"} />
                  </button>
                  <span className="category-label">{t.categories[i.category] ?? i.category}</span>
                  {outfitsWith(i.id).length > 0 && (
                    <span className="used-label">
                      <Lock size={10} aria-hidden />
                      {t.manage.inOutfits(outfitsWith(i.id).length)}
                    </span>
                  )}
                  <button
                    className={`favorite ${favorites.includes(i.id) ? "liked" : ""}`}
                    aria-label={t.locker.favorite(i.name)}
                    aria-pressed={favorites.includes(i.id)}
                    onClick={() =>
                      setFavorites((s) =>
                        s.includes(i.id) ? s.filter((x) => x !== i.id) : [...s, i.id],
                      )
                    }
                  >
                    <Heart size={16} />
                  </button>
                </div>
                <button className="item-info" onClick={() => setDetail(i)}>
                  <h3>{i.name}</h3>
                  <span>
                    {outfits
                      ? t.locker.pieces(i.item_ids?.length ?? 0)
                      : i.size
                        ? t.locker.size(i.size)
                        : t.locker.noSize}
                  </span>
                  <ArrowUpRight size={16} />
                </button>
              </article>
            ))}
            {!q && category === "All items" && (
              <button className="add-card" onClick={() => start(outfits ? "outfit" : "item")}>
                <span className="add-circle">
                  <Plus size={24} />
                </span>
                <strong>{outfits ? t.locker.addOutfitCard : t.locker.addItemCard}</strong>
                <span>{outfits ? t.locker.addOutfitCardText : t.locker.addItemCardText}</span>
              </button>
            )}
          </div>
          {!filtered.length && (q || category !== "All items") && (
            <div className="empty-state">
              <Search size={30} />
              <h3>{t.locker.empty}</h3>
              <p>{t.locker.emptyText}</p>
            </div>
          )}
        </section>
        <footer className="locker-footer">
          <span>{t.locker.footerLeft}</span>
          <span>
            {t.locker.footerRight} <span className="footer-flower">✳</span>
          </span>
        </footer>
      </main>
      <nav className="bottom-nav" aria-label={t.locker.navigation}>
        <Link to="/" className={!outfits ? "selected" : ""}>
          <Shirt size={21} />
          <span>{t.locker.myLocker}</span>
        </Link>
        <button className="nav-add" aria-label={t.locker.addClothing} onClick={() => start("item")}>
          <Plus size={27} />
        </button>
        <Link to="/outfits" className={outfits ? "selected" : ""}>
          <Layers3 size={21} />
          <span>{t.locker.myOutfits}</span>
        </Link>
      </nav>
      <AuthDialog open={auth} onClose={() => setAuth(false)} />
      {add && <AddDialog key={add} kind={add} items={items} onClose={() => setAdd(null)} />}
      {editing && (
        <AddDialog
          key={editing.id}
          kind={editing.item_ids ? "outfit" : "item"}
          editing={editing}
          items={items}
          onClose={() => setEditing(null)}
        />
      )}
      {detail && (
        <DetailsDialog
          entry={detail}
          items={items}
          usedIn={outfitsWith(detail.id).map((look) => look.name)}
          editable={!demoMode}
          onEdit={() => {
            setEditing(detail);
            setDetail(null);
          }}
          onClose={() => setDetail(null)}
        />
      )}
    </div>
  );
}
export function SettingsPage() {
  const { t } = useI18n();
  const { user, ready } = useAccount();
  if (!ready) return <div className="loading-screen">{t.profile.opening}</div>;
  return user ? (
    <Suspense fallback={<div className="loading-screen">{t.profile.opening}</div>}>
      <ConnectedSettings id={user.id} />
    </Suspense>
  ) : (
    <div className="settings-shell">
      <Link to="/" className="brand">
        outfity<span>✳</span>
      </Link>
      <h1>{t.profile.guestTitle}</h1>
      <p>{t.profile.guestText}</p>
      <Link to="/" className="primary-button">
        {t.profile.back}
      </Link>
    </div>
  );
}
function ConnectedSettings({ id }: { id: string }) {
  const { t } = useI18n();
  const { data } = useSuspenseQuery(wardrobeQuery(id));
  const { user } = useAccount();
  const navigate = useNavigate();
  const theme = themeFor(data.profile.gender, data.admin);
  usePageTheme(theme);
  return (
    <div className="settings-shell" data-theme={theme}>
      <Link to="/" className="brand">
        outfity<span>✳</span>
      </Link>
      <Link to="/" className="back-link">
        ← {t.profile.back}
      </Link>
      <div className="eyebrow">{t.profile.eyebrow}</div>
      <h1>{t.profile.title}</h1>
      <p>{t.profile.text}</p>
      <div className="settings-card">
        <ProfileForm
          username={data.profile.username ?? ""}
          gender={data.profile.gender}
          email={user?.email ?? ""}
        />
        <button
          className="logout-button"
          onClick={async () => {
            await supabase.auth.signOut();
            await navigate({ to: "/" });
          }}
        >
          <LogOut size={17} />
          {t.signOut}
        </button>
      </div>
    </div>
  );
}
