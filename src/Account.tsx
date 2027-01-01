import { ClerkProvider, SignInButton, UserButton, useAuth } from "@clerk/react";
import type { ReactNode } from "react";
import { Journal, type Token } from "./store";
import type { Log } from "./events";
import { Icon } from "./Art";
export type Renderer = (log: Log, account?: ReactNode) => ReactNode;
function SignedJournal({ render }: { render: Renderer }) {
  const { isLoaded, userId, getToken } = useAuth();
  if (!isLoaded) return <main>Opening your grove…</main>;
  const fetchToken: Token = () => getToken();
  const account = userId ? (
    <UserButton />
  ) : (
    <SignInButton mode="modal">
      <button className="small">
        <Icon name="user" />
        Sign in
      </button>
    </SignInButton>
  );
  return (
    <Journal
      key={userId ?? "guest"}
      owner={userId ?? "guest"}
      token={userId ? fetchToken : undefined}
    >
      {(log) => render(log, account)}
    </Journal>
  );
}
export default function Account({
  render,
  publishableKey,
}: {
  render: Renderer;
  publishableKey: string;
}) {
  return (
    <ClerkProvider publishableKey={publishableKey}>
      <SignedJournal render={render} />
    </ClerkProvider>
  );
}
