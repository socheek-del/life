import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Profile } from "../lib/life";
import { finishEmailLink, sendEmailLink, signInWithGoogle, signOutUser, type Store, type User } from "../lib/store";
import { ProfileForm } from "./ProfileForm";

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      <div className="modal-body">
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

const GoogleMark = () => (
  <svg viewBox="0 0 18 18" aria-hidden="true" width="18" height="18">
    <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92a8.78 8.78 0 0 0 2.68-6.62z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.33-1.58-5.04-3.7H.96v2.33A9 9 0 0 0 9 18z" />
    <path fill="#FBBC05" d="M3.96 10.72A5.4 5.4 0 0 1 3.68 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.83.96 4.05z" />
    <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3 2.33C4.67 5.16 6.66 3.58 9 3.58z" />
  </svg>
);

export function SignIn({ onClose, confirmEmail }: { onClose: () => void; confirmEmail?: boolean }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  const google = async () => {
    setError("");
    try {
      await signInWithGoogle();
      onClose();
    } catch (e) {
      const code = (e as { code?: string }).code ?? "";
      if (!code.includes("popup-closed") && !code.includes("cancelled-popup")) setError("Google sign-in didn't finish. Try again, or use email.");
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setState("sending");
    try {
      if (confirmEmail) {
        const ok = await finishEmailLink(email.trim());
        if (ok) onClose();
        else setError("That link has expired. Request a new one.");
        setState("idle");
      } else {
        await sendEmailLink(email.trim());
        setState("sent");
      }
    } catch {
      setError(confirmEmail ? "That address doesn't match the link. Check it and try again." : "We couldn't send the email. Check the address.");
      setState("idle");
    }
  };

  return (
    <Modal title={confirmEmail ? "Confirm your email" : "Save your life"} onClose={onClose}>
      {state === "sent" ? (
        <div className="sent">
          <p className="sentence">Check your inbox.</p>
          <p className="muted">
            We sent a sign-in link to <strong>{email}</strong>. Open it on this device to finish. You can close this window.
          </p>
        </div>
      ) : (
        <>
          {!confirmEmail && (
            <>
              <p className="muted">Sign in to keep your grid, notes and countdowns in your account, on any device.</p>
              <button className="btn outline wide" onClick={google}>
                <GoogleMark />
                Continue with Google
              </button>
              <div className="or">
                <span>or</span>
              </div>
            </>
          )}
          {confirmEmail && <p className="muted">You opened a sign-in link on a different device or browser. Enter the address it was sent to.</p>}
          <form onSubmit={submit} className="email-form">
            <label className="field">
              <span>Email</span>
              <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
            </label>
            <button className="btn primary wide" disabled={state === "sending" || !email.includes("@")}>
              {state === "sending" ? "Sending…" : confirmEmail ? "Finish signing in" : "Email me a sign-in link"}
            </button>
          </form>
          {!confirmEmail && <p className="muted small center">No password. We'll email you a link that signs you in.</p>}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}

export function Settings({
  store,
  user,
  energy,
  setEnergy,
  rings,
  setRings,
  onClose,
}: {
  store: Store;
  user: User | null;
  energy: boolean;
  setEnergy: (on: boolean) => void;
  rings: boolean;
  setRings: (on: boolean) => void;
  onClose: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const profile = store.data.profile;
  return (
    <Modal title="Settings" onClose={onClose}>
      <ProfileForm
        compact
        initial={profile}
        submitLabel="Save"
        onCancel={onClose}
        onSubmit={async (p: Profile) => {
          await store.setProfile(p);
          onClose();
        }}
      />
      <hr />
      <label className="switch-row">
        <span>
          <strong>Energy overlay</strong>
          <span className="muted small">
            Tint the grid, decades, timeline and day views by typical energy at each age: physical capacity and learning speed, from
            population research. Stored on this device.
          </span>
        </span>
        <input type="checkbox" role="switch" className="switch" checked={energy} onChange={(e) => setEnergy(e.target.checked)} />
      </label>
      <label className="switch-row">
        <span>
          <strong>
            Life clock <span className="badge">Advanced</span>
          </strong>
          <span className="muted small">
            Adds a view with live rings for every unit of time, from the current second out to your whole life. Stored on this device.
          </span>
        </span>
        <input type="checkbox" role="switch" className="switch" checked={rings} onChange={(e) => setRings(e.target.checked)} />
      </label>
      <hr />
      {user ? (
        <div className="account">
          <div>
            <div className="caps">Signed in</div>
            <div>{user.email ?? user.name}</div>
          </div>
          <button className="btn" onClick={() => signOutUser().then(onClose)}>
            Sign out
          </button>
        </div>
      ) : (
        <p className="muted small">Not signed in: everything is stored in this browser only.</p>
      )}
      <div className="danger-zone">
        {!confirm ? (
          <button className="btn danger-ghost" onClick={() => setConfirm(true)}>
            {user ? "Delete my account and data" : "Clear my data from this browser"}
          </button>
        ) : (
          <div className="confirm">
            <p>
              This permanently deletes your profile, chapters, notes, countdowns{user ? ", shared poster and account" : ""}. It can't be undone.
            </p>
            <div className="actions">
              <button className="btn ghost" onClick={() => setConfirm(false)}>
                Keep everything
              </button>
              <button
                className="btn danger"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  await store.deleteEverything();
                  onClose();
                }}
              >
                {busy ? "Deleting…" : "Delete forever"}
              </button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
