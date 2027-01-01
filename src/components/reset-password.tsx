import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { errorText } from "@/lib/messages";
import { Field } from "./wardrobe-forms";
import { useAccount } from "./wardrobe-provider";

/** Where the link in the password email leads. Opening the link signs the user in. */
export function ResetPasswordPage() {
  const { t } = useI18n();
  const { user, ready } = useAccount();
  const navigate = useNavigate();
  const [expired, setExpired] = useState(false);
  const [password, setPassword] = useState("");
  const [repeated, setRepeated] = useState("");
  const [error, setError] = useState("");
  // A used or expired link says so in the address, even if someone is already signed in.
  useEffect(() => {
    if (/[#&]error=/.test(window.location.hash)) setExpired(true);
  }, []);
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
    onSuccess: async () => {
      toast.success(t.reset.saved);
      await navigate({ to: "/" });
    },
    onError: (e) => setError(errorText(e, t)),
  });
  if (!ready) return <div className="loading-screen">{t.auth.wait}</div>;
  const valid = user && !expired;
  return (
    <div className="settings-shell">
      <Link to="/" className="brand">
        outfity<span>✳</span>
      </Link>
      <h1>{valid ? t.reset.title : t.reset.expiredTitle}</h1>
      <p>{valid ? t.reset.text(user.email ?? "") : t.reset.expiredText}</p>
      {valid ? (
        <form
          className="settings-card"
          onSubmit={(e) => {
            e.preventDefault();
            if (password !== repeated) return setError(t.reset.different);
            setError("");
            save.mutate();
          }}
        >
          <Field
            label={t.reset.newPassword}
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <Field
            label={t.reset.repeat}
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
            value={repeated}
            onChange={(e) => setRepeated(e.target.value)}
          />
          {error && (
            <p role="alert" className="form-message">
              {error}
            </p>
          )}
          <button className="primary-button full" disabled={save.isPending}>
            {save.isPending ? t.saving : t.reset.save}
            <ArrowUpRight size={17} />
          </button>
        </form>
      ) : (
        <Link to="/" className="primary-button">
          {t.goHome}
        </Link>
      )}
    </div>
  );
}
