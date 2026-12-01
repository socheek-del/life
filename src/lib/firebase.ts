// Firebase loads after the first paint; the landing page works without it.

const firebaseConfig = {
  apiKey: "AIzaSyBptRQ2i48xHyTO4GOHtIZlJQ-_OI7ZriA",
  authDomain: "beanroti-life.firebaseapp.com",
  projectId: "beanroti-life",
  storageBucket: "beanroti-life.firebasestorage.app",
  messagingSenderId: "141660832783",
  appId: "1:141660832783:web:080b9ba3c4b3b0e1cdcf7a",
};

let loading: ReturnType<typeof load> | null = null;

async function load() {
  const [{ initializeApp }, auth, fs] = await Promise.all([
    import("firebase/app"),
    import("firebase/auth"),
    import("firebase/firestore"),
  ]);
  const app = initializeApp(firebaseConfig);
  return { auth, fs, a: auth.getAuth(app), db: fs.getFirestore(app) };
}

export function firebase() {
  loading ??= load();
  return loading;
}

export type Firebase = Awaited<ReturnType<typeof load>>;
