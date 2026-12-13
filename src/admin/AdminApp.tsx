import { AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useId, useState } from "react";
import { checkSession } from "./api";
import { Dialog } from "./Dialog";
import { AdminI18nProvider, useAdminI18n } from "./i18n";
import { LoginForm, LoginScreen } from "./Login";
import { Panel } from "./Panel";
import { ToastProvider, useToast } from "./Toast";
import { Spinner } from "./ui";

type Auth = "checking" | "signed-out" | "signed-in";

function AdminRoot() {
  const { t } = useAdminI18n();
  const { showToast } = useToast();
  const expiredTitleId = useId();
  const [auth, setAuth] = useState<Auth>("checking");
  /** The session ended while the panel was open: ask for the password on top, keep the panel (and any form). */
  const [expired, setExpired] = useState(false);
  const [authEpoch, setAuthEpoch] = useState(0);

  useEffect(() => {
    let alive = true;
    void checkSession().then((ok) => {
      if (alive) setAuth(ok ? "signed-in" : "signed-out");
    });
    return () => {
      alive = false;
    };
  }, []);

  const onUnauthorized = useCallback(() => setExpired(true), []);
  const onLoggedOut = useCallback(() => {
    setExpired(false);
    setAuth("signed-out");
  }, []);

  if (auth === "checking") {
    return (
      <div className="grid min-h-dvh place-items-center bg-paper text-brand" role="status" aria-label={t.loading}>
        <Spinner className="h-8 w-8" />
      </div>
    );
  }

  if (auth === "signed-out") {
    return <LoginScreen onSuccess={() => setAuth("signed-in")} />;
  }

  return (
    <>
      <div inert={expired}>
        <Panel onUnauthorized={onUnauthorized} onLoggedOut={onLoggedOut} authEpoch={authEpoch} />
      </div>
      <AnimatePresence>
        {expired && (
          <Dialog
            variant="alert"
            // Signing in again is the only way forward; Escape does nothing here.
            onClose={() => undefined}
            labelledBy={expiredTitleId}
          >
            <h2 id={expiredTitleId} className="font-display text-[1.5rem] leading-tight text-ink">
              {t.login.expiredTitle}
            </h2>
            <p className="mb-5 mt-2 text-[15px] leading-relaxed text-muted">{t.login.expiredText}</p>
            <LoginForm
              autoFocus
              onSuccess={() => {
                setExpired(false);
                setAuthEpoch((n) => n + 1);
                showToast("success", t.toast.relogged);
              }}
            />
          </Dialog>
        )}
      </AnimatePresence>
    </>
  );
}

export default function AdminApp() {
  return (
    <AdminI18nProvider>
      <ToastProvider>
        <AdminRoot />
      </ToastProvider>
    </AdminI18nProvider>
  );
}
