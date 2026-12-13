"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Widget = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

export default function Challenge({ sitekey, onToken }: { sitekey: string; onToken: (token: string) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (!ready || !element.current) return;
    const widget = (window as Window & { turnstile?: Widget }).turnstile;
    if (!widget) return;
    const id = widget.render(element.current, {
      sitekey, action: "waitlist", theme: "dark", size: "flexible",
      callback: (token: string) => { setError(false); onToken(token); },
      "expired-callback": () => onToken(""),
      "error-callback": () => { onToken(""); setError(true); },
    });
    return () => widget.remove(id);
  }, [ready, sitekey, onToken]);
  return (
    <>
      <Script src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => setReady(true)} onError={() => setError(true)} />
      <div className="wl-check" ref={element} />
      {error && <p role="alert">The security check couldn’t load. Allow challenges.cloudflare.com and reload.</p>}
    </>
  );
}
