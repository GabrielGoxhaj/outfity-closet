import { useId, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Link2, ArrowUpRight, CircleAlert } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { itemSchema, outfitSchema, profileSchema } from "@/lib/wardrobe";
import { retrieveProduct } from "@/lib/product.functions";
import { useI18n } from "@/lib/i18n";
import { errorText, languageNames, messages, type Language } from "@/lib/messages";
import { FieldError } from "./field-error";
import { PiecePicker } from "./piece-picker";
import { PhotoPicker, isUsablePhoto } from "./photo-picker";
import { useAccount } from "./wardrobe-provider";
export function Choice({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Record<string, string>;
}) {
  return (
    <label className="field">
      {label}
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger aria-label={label}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(options).map(([v, text]) => (
            <SelectItem key={v} value={v}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}
export function Field({
  label,
  optional,
  error,
  ...props
}: {
  label: string;
  optional?: string;
  error?: string | undefined;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  const errorId = useId();
  return (
    <label className="field" data-invalid={error ? "" : undefined}>
      <span>
        {label}
        {props.required && (
          <span className="required" aria-hidden>
            *
          </span>
        )}
        {optional && <span className="optional"> {optional}</span>}
      </span>
      <input {...props} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
      {error && <FieldError id={errorId}>{error}</FieldError>}
    </label>
  );
}
export function AuthDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { language, t, setLanguage } = useI18n();
  const [mode, setMode] = useState<"signin" | "signup" | "reset">("signin");
  const signup = mode === "signup";
  const reset = mode === "reset";
  const switchTo = (next: typeof mode) => {
    setMode(next);
    setMessage("");
  };
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const mutation = useMutation({
    mutationFn: async () => {
      const { error } = reset
        ? await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `${window.location.origin}/reset-password`,
          })
        : signup
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: window.location.origin, data: { language } },
            })
          : await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
    },
    onSuccess: () => {
      if (reset) setMessage(t.auth.linkSent);
      else if (signup) setMessage(t.auth.checkEmail);
      else {
        onClose();
        toast.success(t.auth.welcome);
      }
    },
    onError: (e) => setMessage(errorText(e, t)),
  });
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="outfity-dialog auth-dialog">
        <div className="mini-brand">
          outfity<span>✳</span>
        </div>
        <DialogTitle>
          {reset ? t.auth.resetTitle : signup ? t.auth.signupTitle : t.auth.signinTitle}
        </DialogTitle>
        <DialogDescription>
          {reset ? t.auth.resetText : signup ? t.auth.signupText : t.auth.signinText}
        </DialogDescription>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMessage("");
            mutation.mutate();
          }}
        >
          <Field
            label="Email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {!reset && (
            <Field
              label={t.auth.password}
              type="password"
              autoComplete={signup ? "new-password" : "current-password"}
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
          {mode === "signin" && (
            <button type="button" className="forgot-link" onClick={() => switchTo("reset")}>
              {t.auth.forgot}
            </button>
          )}
          {signup && (
            <Choice
              label={t.language}
              value={language}
              onChange={(v) => setLanguage(v as Language)}
              options={languageNames}
            />
          )}
          {message && (
            <p className="form-message" role="status">
              {message}
            </p>
          )}
          <button className="primary-button full" disabled={mutation.isPending}>
            {mutation.isPending
              ? t.auth.wait
              : reset
                ? t.auth.sendLink
                : signup
                  ? t.auth.create
                  : t.signIn}
            <ArrowUpRight size={17} />
          </button>
        </form>
        <p className="auth-switch">
          {!reset && (signup ? t.auth.haveAccount : t.auth.newHere)}{" "}
          <button onClick={() => switchTo(mode === "signin" ? "signup" : "signin")}>
            {reset ? t.auth.backToSignIn : signup ? t.signIn : t.auth.createLink}
          </button>
        </p>
      </DialogContent>
    </Dialog>
  );
}
export function ProfileForm({
  username = "",
  gender = "not specified",
  email = "",
  onboarding = false,
  onDone,
}: {
  username?: string;
  gender?: string;
  email?: string;
  onboarding?: boolean;
  onDone?: () => void;
}) {
  const { user } = useAccount();
  const { language, t, setLanguage } = useI18n();
  const qc = useQueryClient();
  const [name, setName] = useState(username);
  const [chosenLanguage, setChosenLanguage] = useState<Language>(language);
  const [selection, setSelection] = useState(gender);
  const [mail, setMail] = useState(email);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw Error(t.profile.signInFirst);
      const input = profileSchema.parse({ username: name, gender: selection });
      const r = await supabase
        .from("profiles")
        .update({ ...input, onboarded: true })
        .eq("id", user.id);
      if (r.error) throw r.error;
      // Kept on the account, not in the profiles table, whose schema Lovable manages.
      if (!onboarding && chosenLanguage !== user.user_metadata["language"]) {
        const r = await supabase.auth.updateUser({ data: { language: chosenLanguage } });
        if (r.error) throw r.error;
      }
      if (!onboarding && chosenLanguage !== language) await setLanguage(chosenLanguage);
      if (!onboarding && mail !== user.email) {
        const r = await supabase.auth.updateUser(
          { email: mail },
          { emailRedirectTo: window.location.origin },
        );
        if (r.error) throw r.error;
        toast.info(messages[chosenLanguage].profile.confirmEmail);
      }
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["wardrobe"] });
      toast.success(messages[chosenLanguage].profile.saved);
      onDone?.();
    },
    onError: (e) => setError(errorText(e, t)),
  });
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field
        label={t.profile.username}
        required
        maxLength={40}
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder={t.profile.usernamePlaceholder}
      />
      <Choice
        label={t.profile.gender}
        value={selection}
        onChange={setSelection}
        options={t.genders}
      />
      <p className="field-hint">{t.profile.genderHint}</p>
      {!onboarding && (
        <Choice
          label={t.language}
          value={chosenLanguage}
          onChange={(v) => setChosenLanguage(v as Language)}
          options={languageNames}
        />
      )}
      {!onboarding && (
        <Field
          label="Email"
          type="email"
          required
          value={mail}
          onChange={(e) => setMail(e.target.value)}
        />
      )}
      {error && (
        <p role="alert" className="form-message">
          {error}
        </p>
      )}
      <button className="primary-button full" disabled={save.isPending}>
        {save.isPending ? t.saving : onboarding ? t.onboarding.submit : t.profile.save}
        <ArrowUpRight size={17} />
      </button>
    </form>
  );
}
export type DisplayItem = {
  id: string;
  name: string;
  image: string;
  image_path?: string;
  category: string;
  size: string;
  description?: string;
  price?: number | null;
  bought_on?: string | null;
  url?: string;
  item_ids?: string[];
};
const itemCategories = ["Tops", "Bottoms", "Shoes", "Outerwear", "Accessories", "Other"];
type Problems = Partial<Record<"url" | "photo" | "name" | "price" | "date" | "pieces", string>>;
/** Adds an item or outfit, or changes the one given as `editing`. */
export function AddDialog({
  kind,
  editing,
  items,
  onClose,
}: {
  kind: "item" | "outfit" | null;
  editing?: DisplayItem | undefined;
  items: DisplayItem[];
  onClose: () => void;
}) {
  const { user } = useAccount();
  const { t } = useI18n();
  const qc = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(editing?.image ?? "");
  const [name, setName] = useState(editing?.name ?? "");
  const [description, setDescription] = useState(editing?.description ?? "");
  const [price, setPrice] = useState(editing?.price?.toString() ?? "");
  const [size, setSize] = useState(editing?.size ?? "");
  const [date, setDate] = useState(editing?.bought_on ?? "");
  const [url, setUrl] = useState(editing?.url ?? "");
  const [category, setCategory] = useState(editing?.category ?? "Tops");
  const [selected, setSelected] = useState<string[]>(editing?.item_ids ?? []);
  const [error, setError] = useState("");
  const [problems, setProblems] = useState<Problems>({});
  const solve = (...fields: (keyof Problems)[]) =>
    setProblems((current) => {
      const next = { ...current };
      for (const field of fields) delete next[field];
      return next;
    });
  const pickPhoto = (next: File) => {
    if (!isUsablePhoto(next)) {
      setProblems((current) => ({ ...current, photo: t.invalid.photoFormat }));
      return;
    }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next);
    setPreview(URL.createObjectURL(next));
    solve("photo");
  };
  const findProblems = (form: HTMLFormElement): Problems => {
    // The browser knows about half-typed numbers and dates, which React only sees as empty.
    const rejected = (field: string) => {
      const input = form.elements.namedItem(field);
      return input instanceof HTMLInputElement && !input.validity.valid;
    };
    const found: Problems = {};
    if (rejected("url") || (url && !/^https?:\/\//i.test(url))) found.url = t.invalid.url;
    if (!file && !editing) found.photo = t.invalid.photoMissing;
    if (!name.trim()) found.name = kind === "outfit" ? t.invalid.outfitName : t.invalid.itemName;
    if (rejected("price")) found.price = t.invalid.price;
    if (rejected("date")) found.date = t.invalid.date;
    if (kind === "outfit" && !selected.length) found.pieces = t.invalid.pieces;
    return found;
  };
  const labels: Record<keyof Problems, string> = {
    url: t.add.link,
    photo: t.photo.label,
    name: kind === "outfit" ? t.add.outfitName : t.add.itemName,
    price: t.add.price,
    date: t.add.date,
    pieces: t.add.pieces,
  };
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const found = findProblems(form);
    // Render the messages first, so the first one can be brought into view.
    flushSync(() => {
      setProblems(found);
      setError("");
    });
    if (!Object.keys(found).length) return save.mutate();
    const first = form.querySelector("[data-invalid]");
    first
      ?.querySelector<HTMLElement>("input:not([hidden]), button")
      ?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const retrieve = useServerFn(retrieveProduct);
  const importing = useMutation({
    mutationFn: () => retrieve({ data: { url } }),
    onSuccess: (r) => {
      if (r.name) setName(r.name);
      if (r.description) setDescription(r.description);
      if (r.price !== null) setPrice(String(r.price));
      if (r.name) solve("name");
      if (r.price !== null) solve("price");
      toast.info(t.add.importStatus[r.status]);
    },
    onError: () => toast.error(t.add.importFailed),
  });
  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw Error(t.add.signInFirst);
      const oldPath = editing?.image_path;
      const path = file ? `${user.id}/${crypto.randomUUID()}.${file.type.split("/")[1]}` : oldPath;
      if (!path) throw Error(t.invalid.photoMissing);
      const write = () => {
        if (kind === "outfit") {
          const values = outfitSchema.parse({ name, image_path: path, item_ids: selected });
          const table = supabase.from("outfits");
          return editing
            ? table.update(values).eq("id", editing.id)
            : table.insert({ ...values, user_id: user.id });
        }
        const values = itemSchema.parse({
          name,
          image_path: path,
          description,
          price: price === "" ? null : Number(price),
          size,
          bought_on: date || null,
          url,
          category,
        });
        const table = supabase.from("clothing_items");
        return editing
          ? table.update(values).eq("id", editing.id)
          : table.insert({ ...values, user_id: user.id });
      };
      const photos = supabase.storage.from("wardrobe");
      if (file) {
        const uploaded = await photos.upload(path, file);
        if (uploaded.error) throw uploaded.error;
      }
      const result = await write();
      if (result.error) {
        if (file) await photos.remove([path]);
        throw result.error;
      }
      if (file && oldPath) await photos.remove([oldPath]);
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["wardrobe"] });
      toast.success(
        editing ? t.manage.updated : kind === "outfit" ? t.add.outfitSaved : t.add.itemSaved,
      );
      onClose();
    },
    onError: (e) => setError(errorText(e, t)),
  });
  const heading =
    kind === "outfit"
      ? editing
        ? { title: t.manage.editOutfitTitle, text: t.manage.editOutfitText }
        : { title: t.add.outfitTitle, text: t.add.outfitText }
      : editing
        ? { title: t.manage.editItemTitle, text: t.manage.editItemText }
        : { title: t.add.itemTitle, text: t.add.itemText };
  return (
    <Dialog open={!!kind} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="outfity-dialog">
        <DialogTitle>{heading.title}</DialogTitle>
        <DialogDescription>{heading.text}</DialogDescription>
        <form noValidate onSubmit={submit}>
          {kind === "item" && (
            <div className="import-block" data-invalid={problems.url ? "" : undefined}>
              <div className="import-row">
                <label className="field">
                  <span>
                    {t.add.link} <span className="optional">{t.optional}</span>
                  </span>
                  <div>
                    <Link2 size={16} />
                    <input
                      name="url"
                      type="url"
                      placeholder={t.add.linkPlaceholder}
                      value={url}
                      aria-invalid={!!problems.url}
                      aria-describedby={problems.url ? "url-error" : undefined}
                      onChange={(e) => {
                        setUrl(e.target.value);
                        solve("url");
                      }}
                    />
                  </div>
                </label>
                <button
                  type="button"
                  className="small-button"
                  disabled={!url || importing.isPending}
                  onClick={() => importing.mutate()}
                >
                  {importing.isPending ? t.add.importing : t.add.import}
                </button>
              </div>
              {problems.url && <FieldError id="url-error">{problems.url}</FieldError>}
            </div>
          )}
          <PhotoPicker preview={preview} error={problems.photo} onPick={pickPhoto} />
          <Field
            label={labels.name}
            error={problems.name}
            required
            maxLength={100}
            placeholder={
              kind === "outfit" ? t.add.outfitNamePlaceholder : t.add.itemNamePlaceholder
            }
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              solve("name");
            }}
          />
          {kind === "item" ? (
            <>
              <label className="field">
                <span>
                  {t.add.description} <span className="optional">{t.optional}</span>
                </span>
                <textarea
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={t.add.descriptionPlaceholder}
                />
              </label>
              <div className="form-columns">
                <Choice
                  label={t.add.category}
                  value={category}
                  onChange={setCategory}
                  options={Object.fromEntries(itemCategories.map((c) => [c, t.categories[c] ?? c]))}
                />
                <Field
                  label={t.add.size}
                  optional={t.optional}
                  value={size}
                  maxLength={40}
                  onChange={(e) => setSize(e.target.value)}
                  placeholder={t.add.sizePlaceholder}
                />
                <Field
                  label={labels.price}
                  optional={t.optional}
                  error={problems.price}
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => {
                    setPrice(e.target.value);
                    solve("price");
                  }}
                  placeholder="0.00"
                />
                <Field
                  label={labels.date}
                  optional={t.optional}
                  error={problems.date}
                  name="date"
                  type="date"
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    solve("date");
                  }}
                />
              </div>
            </>
          ) : (
            <div
              role="group"
              aria-labelledby="pieces-label"
              aria-describedby={problems.pieces ? "pieces-error" : undefined}
              data-invalid={problems.pieces ? "" : undefined}
            >
              <p className="field" id="pieces-label">
                <span>
                  {labels.pieces}
                  <span className="required" aria-hidden>
                    *
                  </span>{" "}
                  <span className="optional">{t.add.selected(selected.length)}</span>
                </span>
              </p>
              <PiecePicker
                items={items}
                selected={selected}
                onChange={(ids) => {
                  setSelected(ids);
                  solve("pieces");
                }}
              />
              {problems.pieces && <FieldError id="pieces-error">{problems.pieces}</FieldError>}
            </div>
          )}
          {Object.keys(problems).length > 0 && (
            <p role="alert" className="form-problems">
              <CircleAlert size={18} aria-hidden />
              <span>
                <strong>{t.invalid.summary}</strong>{" "}
                {(Object.keys(labels) as (keyof Problems)[])
                  .filter((field) => problems[field])
                  .map((field) => labels[field])
                  .join(", ")}
              </span>
            </p>
          )}
          {error && (
            <p role="alert" className="form-message">
              {error}
            </p>
          )}
          <button className="primary-button full" disabled={save.isPending}>
            {save.isPending
              ? t.saving
              : editing
                ? t.profile.save
                : kind === "outfit"
                  ? t.add.saveOutfit
                  : t.add.saveItem}
            <ArrowUpRight size={17} />
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
