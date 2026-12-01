// The owner's data. Signed out, it lives in this browser (localStorage). Signed in, it lives in
// Firestore at users/{uid} (profile, events, goals) and users/{uid}/notes/{weekKey}; whatever was
// entered before signing in moves to the account the first time.

import { useCallback, useEffect, useRef, useState } from "react";
import { firebase } from "./firebase";
import type { Profile } from "./life";

export interface LifeEvent {
  id: string;
  title: string;
  kind: "chapter" | "milestone";
  start: string;
  /** Exclusive end for chapters; null for milestones and open-ended chapters. */
  end: string | null;
  color: string;
}

export interface Goal {
  id: string;
  title: string;
  date: string;
}

export interface LifeData {
  profile: Profile | null;
  events: LifeEvent[];
  goals: Goal[];
  /** Weekly notes keyed by week cell ("age-week"). */
  notes: Record<string, string>;
  shareId: string | null;
}

export interface Poster {
  ownerUid: string;
  name: string | null;
  birth: string;
  end: string;
  events: Omit<LifeEvent, "id">[];
}

export interface User {
  uid: string;
  email: string | null;
  name: string | null;
  photo: string | null;
}

const KEY = "life:v1";
const EMAIL_KEY = "life:email-for-signin";
const EMPTY: LifeData = { profile: null, events: [], goals: [], notes: {}, shareId: null };

function readLocal(): LifeData {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function writeLocal(d: LifeData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // Private windows can refuse storage; the session still works in memory.
  }
}

function clearLocal() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}

export const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export type AuthState = { status: "loading" } | { status: "signedOut" } | { status: "signedIn"; user: User };

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  useEffect(() => {
    let unsub = () => {};
    let cancelled = false;
    firebase().then(async ({ auth, a }) => {
      if (cancelled) return;
      await finishEmailLink().catch(() => {});
      unsub = auth.onAuthStateChanged(a, (u) =>
        setState(
          u
            ? { status: "signedIn", user: { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL } }
            : { status: "signedOut" },
        ),
      );
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);
  return state;
}

export async function signInWithGoogle() {
  const { auth, a } = await firebase();
  await auth.signInWithPopup(a, new auth.GoogleAuthProvider());
}

export async function sendEmailLink(email: string) {
  const { auth, a } = await firebase();
  await auth.sendSignInLinkToEmail(a, email, { url: `${location.origin}/?signin=email`, handleCodeInApp: true });
  try {
    localStorage.setItem(EMAIL_KEY, email);
  } catch {
    // ignore
  }
}

/** True when the page was opened from a sign-in email but this browser doesn't know the address. */
export function needsEmailConfirmation(): boolean {
  if (!location.search.includes("signin=email")) return false;
  try {
    return !localStorage.getItem(EMAIL_KEY);
  } catch {
    return true;
  }
}

export async function finishEmailLink(email?: string) {
  const { auth, a } = await firebase();
  if (!auth.isSignInWithEmailLink(a, location.href)) return false;
  let address = email;
  try {
    address ??= localStorage.getItem(EMAIL_KEY) ?? undefined;
  } catch {
    // ignore
  }
  if (!address) return false;
  await auth.signInWithEmailLink(a, address, location.href);
  try {
    localStorage.removeItem(EMAIL_KEY);
  } catch {
    // ignore
  }
  history.replaceState(null, "", location.pathname + location.hash);
  return true;
}

export async function signOutUser() {
  const { auth, a } = await firebase();
  await auth.signOut(a);
}

export interface Store {
  data: LifeData;
  ready: boolean;
  /** "local" before sign-in, "cloud" when synced to the account. */
  mode: "local" | "cloud";
  setProfile(p: Profile): Promise<void>;
  saveEvent(e: LifeEvent): Promise<void>;
  deleteEvent(id: string): Promise<void>;
  saveGoal(g: Goal): Promise<void>;
  deleteGoal(id: string): Promise<void>;
  setNote(key: string, text: string): Promise<void>;
  publishPoster(p: Omit<Poster, "ownerUid">): Promise<string>;
  unpublishPoster(): Promise<void>;
  deleteEverything(): Promise<void>;
}

export function useStore(auth: AuthState): Store {
  const uid = auth.status === "signedIn" ? auth.user.uid : null;
  const [data, setData] = useState<LifeData>(readLocal);
  // Signed out, local data is ready at once; signed in, wait for the first snapshot of this uid.
  const [readyUid, setReadyUid] = useState<string | null>(null);
  const ready = auth.status === "signedOut" || (uid !== null && readyUid === uid);
  const dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    if (auth.status === "loading") return;
    if (!uid) {
      setData(readLocal());
      return;
    }
    let unsubs: (() => void)[] = [];
    let cancelled = false;
    (async () => {
      const { fs, db } = await firebase();
      const userRef = fs.doc(db, "users", uid);
      const snap = await fs.getDoc(userRef);
      const local = readLocal();
      if (!snap.exists()) {
        // First sign-in: move what was entered on this device into the account.
        const batch = fs.writeBatch(db);
        batch.set(userRef, {
          profile: local.profile,
          events: local.events,
          goals: local.goals,
          shareId: null,
          updatedAt: fs.serverTimestamp(),
        });
        for (const [k, text] of Object.entries(local.notes).slice(0, 450)) {
          batch.set(fs.doc(db, "users", uid, "notes", k), { text, updatedAt: fs.serverTimestamp() });
        }
        await batch.commit();
      }
      clearLocal();
      if (cancelled) return;
      let notes: Record<string, string> = {};
      let doc: Omit<LifeData, "notes"> | null = null;
      let gotDoc = false;
      let gotNotes = false;
      const push = () => {
        if (!gotDoc || !gotNotes || !doc) return;
        setData({ ...doc, notes });
        setReadyUid(uid);
      };
      unsubs = [
        fs.onSnapshot(userRef, (s) => {
          const d = s.data() ?? {};
          doc = {
            profile: (d.profile as Profile) ?? null,
            events: (d.events as LifeEvent[]) ?? [],
            goals: (d.goals as Goal[]) ?? [],
            shareId: (d.shareId as string) ?? null,
          };
          gotDoc = true;
          push();
        }),
        fs.onSnapshot(fs.collection(db, "users", uid, "notes"), (s) => {
          notes = {};
          s.forEach((n) => {
            notes[n.id] = n.data().text as string;
          });
          gotNotes = true;
          push();
        }),
      ];
    })().catch((e) => {
      console.error(e);
      setReadyUid(uid);
    });
    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [uid, auth.status]);

  const local = useCallback((next: LifeData) => {
    setData(next);
    writeLocal(next);
  }, []);

  const patchUser = useCallback(
    async (fields: Partial<Omit<LifeData, "notes">>) => {
      if (!uid) {
        local({ ...dataRef.current, ...fields });
        return;
      }
      const { fs, db } = await firebase();
      setData((d) => ({ ...d, ...fields }));
      await fs.setDoc(fs.doc(db, "users", uid), { ...fields, updatedAt: fs.serverTimestamp() }, { merge: true });
    },
    [uid, local],
  );

  return {
    data,
    ready,
    mode: uid ? "cloud" : "local",
    setProfile: (p) => patchUser({ profile: p }),
    saveEvent: (e) => {
      const rest = dataRef.current.events.filter((x) => x.id !== e.id);
      return patchUser({ events: [...rest, e].sort((a, b) => a.start.localeCompare(b.start)) });
    },
    deleteEvent: (id) => patchUser({ events: dataRef.current.events.filter((x) => x.id !== id) }),
    saveGoal: (g) => {
      const rest = dataRef.current.goals.filter((x) => x.id !== g.id);
      return patchUser({ goals: [...rest, g].sort((a, b) => a.date.localeCompare(b.date)) });
    },
    deleteGoal: (id) => patchUser({ goals: dataRef.current.goals.filter((x) => x.id !== id) }),
    async setNote(key, text) {
      const trimmed = text.trim();
      if (!uid) {
        const notes = { ...dataRef.current.notes };
        if (trimmed) notes[key] = text;
        else delete notes[key];
        local({ ...dataRef.current, notes });
        return;
      }
      const { fs, db } = await firebase();
      const ref = fs.doc(db, "users", uid, "notes", key);
      if (trimmed) await fs.setDoc(ref, { text, updatedAt: fs.serverTimestamp() });
      else await fs.deleteDoc(ref);
    },
    async publishPoster(p) {
      if (!uid) throw new Error("Sign in to share a link.");
      const { fs, db } = await firebase();
      const id = dataRef.current.shareId ?? newId() + newId();
      await fs.setDoc(fs.doc(db, "posters", id), { ...p, ownerUid: uid, updatedAt: fs.serverTimestamp() });
      if (!dataRef.current.shareId) await patchUser({ shareId: id });
      return id;
    },
    async unpublishPoster() {
      const id = dataRef.current.shareId;
      if (!uid || !id) return;
      const { fs, db } = await firebase();
      await fs.deleteDoc(fs.doc(db, "posters", id));
      await patchUser({ shareId: null });
    },
    async deleteEverything() {
      if (!uid) {
        clearLocal();
        setData(EMPTY);
        return;
      }
      const { fs, db, a, auth: authMod } = await firebase();
      const notes = await fs.getDocs(fs.collection(db, "users", uid, "notes"));
      for (let i = 0; i < notes.docs.length; i += 400) {
        const chunk = fs.writeBatch(db);
        notes.docs.slice(i, i + 400).forEach((n) => chunk.delete(n.ref));
        await chunk.commit();
      }
      const batch = fs.writeBatch(db);
      if (dataRef.current.shareId) batch.delete(fs.doc(db, "posters", dataRef.current.shareId));
      batch.delete(fs.doc(db, "users", uid));
      await batch.commit();
      clearLocal();
      setData(EMPTY);
      if (a.currentUser) {
        await authMod.deleteUser(a.currentUser).catch(() => authMod.signOut(a));
      }
    },
  };
}

export async function loadPoster(id: string): Promise<Poster | null> {
  const { fs, db } = await firebase();
  const snap = await fs.getDoc(fs.doc(db, "posters", id));
  return snap.exists() ? (snap.data() as Poster) : null;
}
