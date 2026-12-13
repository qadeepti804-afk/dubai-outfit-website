import { motion } from "framer-motion";
import { CircleAlert, Eye, EyeOff, Lock } from "lucide-react";
import { useId, useRef, useState, type FormEvent } from "react";
import { ease } from "../lib/motion";
import { ApiError, login } from "./api";
import { useAdminI18n } from "./i18n";
import { LangToggle } from "./LangToggle";
import { btn, field, PanelMark, Spinner } from "./ui";

/** Password form. Shows only "wrong password" style messages; nothing else is revealed. */
export function LoginForm({ onSuccess, autoFocus = false }: { onSuccess: () => void; autoFocus?: boolean }) {
  const { t } = useAdminI18n();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (!password) {
      setError(t.login.required);
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await login(password);
      setPassword("");
      onSuccess();
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0;
      setError(status === 401 ? t.login.wrong : status === 429 ? t.login.tooMany : t.login.error);
      setBusy(false);
      inputRef.current?.select();
    }
  };

  const errorId = `${id}-error`;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {/* Lets phone password managers save the password under a recognisable name. */}
      <input type="text" name="username" autoComplete="username" value="Dubai Outfits" readOnly hidden />
      <div>
        <label htmlFor={`${id}-password`} className={field.label}>
          {t.login.password}
        </label>
        <div className="relative">
          <input
            ref={inputRef}
            id={`${id}-password`}
            name="password"
            type={visible ? "text" : "password"}
            autoComplete="current-password"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            data-autofocus={autoFocus || undefined}
            autoFocus={autoFocus}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`${field.input} pr-14`}
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? t.login.hide : t.login.show}
            aria-pressed={visible}
            className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full text-muted transition-colors hover:bg-tint hover:text-ink"
          >
            {visible ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
        <p id={errorId} role="alert" className={error ? field.error : "sr-only"}>
          {error && <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
          {error}
        </p>
      </div>
      <button type="submit" disabled={busy} className={`${btn.primary} w-full`}>
        {busy ? <Spinner /> : null}
        {busy ? t.login.submitting : t.login.submit}
      </button>
    </form>
  );
}

/** First screen: a quiet card with the brand and the password field. */
export function LoginScreen({ onSuccess }: { onSuccess: () => void }) {
  const { t } = useAdminI18n();
  return (
    <div className="relative flex min-h-dvh flex-col bg-paper">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[42vh] bg-hero/70" />
      <div className="relative flex justify-end p-4 sm:p-6">
        <LangToggle />
      </div>
      <main className="relative flex flex-1 items-start justify-center px-4 pb-16 pt-2 sm:items-center sm:pt-0">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="w-full max-w-[26rem] rounded-3xl border border-line/70 bg-white p-6 shadow-xl shadow-ink/[0.06] sm:p-9"
        >
          <div className="mb-7 flex flex-col items-center text-center">
            <span className="mb-5 grid h-14 w-14 place-items-center rounded-full bg-tint text-brand">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mb-3 flex items-center gap-2">
              <span className="font-display text-2xl leading-none text-ink">{t.brand}</span>
              <PanelMark label={t.panel} />
            </p>
            <h1 className="font-display text-[1.75rem] leading-tight text-ink">{t.login.title}</h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{t.login.subtitle}</p>
          </div>
          <LoginForm onSuccess={onSuccess} autoFocus />
        </motion.div>
      </main>
    </div>
  );
}
