import {
  createContext,
  useContext,
  useEffect,
  useState,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import type { Profile, ActionData, Metric } from "./player";
import { setAnalyticsConsent } from "./posthog";
export type Requester = (action?: ActionData, rank?: boolean) => Promise<any>;
type State = {
  profile: Profile;
  request: Requester;
  update: (data: Profile) => void;
  track: (name: Metric, game?: number, level?: number) => void;
};
export const Session = createContext<State | null>(null);
export function Provider({
  initial,
  request,
  children,
}: {
  initial: Profile;
  request: Requester;
  children: ReactNode;
}) {
  const [profile, update] = useState(initial);
  useEffect(() => update(initial), [initial]);
  useEffect(() => {
    setAnalyticsConsent(profile.consent === 1);
    return () => setAnalyticsConsent(false);
  }, [profile.consent]);
  const [session] = useState(() => crypto.randomUUID());
  const track = useCallback(
    (name: Metric, game = 0, level = 0) => {
      if (profile.tracking && profile.consent === 1)
        void request({ action: "metric", session, name, game, level }).catch(
          () => {},
        );
    },
    [profile.tracking, profile.consent, request, session],
  );
  useEffect(() => track("session"), [track]);
  return (
    <Session.Provider value={{ profile, request, update, track }}>
      {children}
    </Session.Provider>
  );
}
export function useTicket(game: number, step: number, prompt: string) {
  const context = useContext(Session);
  const request = context?.request;
  const ticket = useRef<Promise<string | null> | null>(null);
  useEffect(() => {
    ticket.current = request
      ? request({ action: "start", game, step, prompt })
          .then((r) => r.ticket)
          .catch(() => null)
      : null;
    return () => {
      ticket.current = null;
    };
  }, [request, game, step, prompt]);
  return (choice: string) => {
    const current = ticket.current;
    ticket.current = null;
    if (!context || !current) return;
    void current
      .then(async (id) => {
        if (!id) return;
        const result = await context.request({
          action: "solve",
          ticket: id,
          choice,
        });
        if (result.earned) context.update(await context.request());
      })
      .catch(() => {});
  };
}
