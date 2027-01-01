import { createRoot } from "react-dom/client";
import { ClerkProvider, SignInButton, UserButton, useAuth } from "@clerk/react";
import {
  Component,
  lazy,
  Suspense,
  useState,
  useEffect,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { Panda, Valley } from "./Art";
import { isNight, type Profile } from "./player";
import { type Requester } from "./session";
import posthog from "./posthog";
import "./style.css";
import "./platform.css";
const Arcade = lazy(() => import("./Arcade"));
function Gate({ children }: { children: ReactNode }) {
  return (
    <>
      <Valley />
      <main>
        <section className="panel narrow gate">
          <Panda />
          <h2>HSK Grove</h2>
          {children}
        </section>
      </main>
    </>
  );
}
class SessionBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  // Errors caught by a boundary never reach the global handler.
  componentDidCatch(error: unknown) {
    posthog.captureException(error);
  }
  render() {
    return this.state.failed ? (
      <Gate>
        <p>
          Could not load your private session. Check your connection and allow
          sign-in cookies.
        </p>
        <button onClick={() => location.reload()}>Reload</button>
      </Gate>
    ) : (
      this.props.children
    );
  }
}
function Login() {
  const { userId, isLoaded, getToken } = useAuth();
  const ref = useRef(getToken);
  ref.current = getToken;
  const [profile, set] = useState<{ owner: string; data: Profile }>();
  const [error, fail] = useState(false);
  const [retry, refresh] = useState(0);
  const request = useCallback<Requester>(
    async (action, rank) => {
      if (!userId) throw Error("Sign in required");
      const token = await ref.current();
      if (!token) throw Error("Session expired");
      const response = await fetch(rank ? "/api/ranks" : "/api/player", {
        method: action ? "POST" : "GET",
        credentials: "omit",
        headers: {
          Authorization: "Bearer " + token,
          "X-Profile": userId,
          ...(action ? { "Content-Type": "application/json" } : {}),
        },
        body: action ? JSON.stringify(action) : undefined,
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status === 401) fail(true);
        throw Error(result.message || "Could not connect. Try again.");
      }
      return result;
    },
    [userId],
  );
  useEffect(() => {
    let live = true;
    set(undefined);
    fail(false);
    if (!userId) return;
    const verify = () =>
      request()
        .then((data) => {
          if (live) {
            set({ owner: userId, data });
            fail(false);
          }
        })
        .catch(() => {
          if (live) fail(true);
        });
    void verify();
    const id = setInterval(verify, 60000);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [userId, request, retry]);
  if (!isLoaded) return <Gate>Checking your session…</Gate>;
  if (!userId)
    return (
      <Gate>
        <p>Sign in to play, review and keep your progress.</p>
        <SignInButton mode="modal">
          <button className="primary">Sign in</button>
        </SignInButton>
      </Gate>
    );
  if (error)
    return (
      <Gate>
        <p>
          We couldn’t verify your session. Check your connection and account
          settings.
        </p>
        <button onClick={() => refresh(retry + 1)}>Retry</button>
        <UserButton />
      </Gate>
    );
  if (profile?.owner !== userId) return <Gate>Opening your grove…</Gate>;
  return (
    <Suspense fallback={<Gate>Loading your games…</Gate>}>
      <Arcade
        key={userId}
        owner={userId}
        token={() => getToken()}
        request={request}
        initial={profile.data}
        account={<UserButton />}
      />
    </Suspense>
  );
}
function Root() {
  const [privacy, set] = useState(false);
  useEffect(() => {
    const update = () =>
      document.documentElement.classList.toggle(
        "afterDark",
        isNight(new Date().getHours()),
      );
    update();
    const timer = setInterval(update, 60000);
    return () => clearInterval(timer);
  }, []);
  const key = document.querySelector<HTMLMetaElement>(
    "meta[name=clerk-public]",
  )?.content;
  return (
    <>
      {key ? (
        <SessionBoundary>
          <ClerkProvider publishableKey={key}>
            <Login />
          </ClerkProvider>
        </SessionBoundary>
      ) : (
        <Gate>
          <p>
            Sign-in is required. The local Clerk instance hasn’t been configured
            yet.
          </p>
        </Gate>
      )}
      <footer className="legal">
        <button className="bare" onClick={() => set(true)}>
          Privacy
        </button>
      </footer>
      {privacy && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onClose={() => set(false)}
        >
          <h2>Privacy</h2>
          <p>
            Clerk handles sign-in. We keep progress on this device and under
            your account on our server. Your coin balance, purchases and
            settings are private. Only a nickname, outfit and earned score
            appear if you join the leaderboard. Leave it at any time in Panda
            Studio.
          </p>
          <p>
            Optional PostHog EU analytics uses a random visit ID and activity
            categories only. No email, names, voice, typed answers or recordings
            are sent. No session replay. Change your choice in Panda Studio.
            Device speech is local only. Your practice identity is discarded
            when you leave the scene.
          </p>
          <form method="dialog">
            <button>Close</button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<Root />);
