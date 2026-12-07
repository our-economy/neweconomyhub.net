"use client";

import { useEffect } from "react";

// EchoThread hosts comments for this static site — see docs/DECISIONS.md
// (2026-12-04). The key is EchoThread's public embed key: it's meant to sit in
// page HTML and only works on the domains allowed in the EchoThread dashboard
// (localhost always works). It is not a secret, which is why it's committed.
const ECHOTHREAD_API_KEY = "qHdxgBarf44BBr4zTmhN3DtHJ82k5iUBsPmofJAhoNg";
const WIDGET_SRC = "https://cdn.echothread.io/widget.js";

type Props = {
  /** Stable thread ID, e.g. `organization:<slug>`. Never derive it from the URL. */
  threadId: string;
  title: string;
  /** Canonical neweconomyhub.net URL, so PR previews don't start their own threads. */
  url: string;
};

export function EchoThread({ threadId, title, url }: Props) {
  // EchoThread documents no init/reset API, so the widget is (re)started the
  // only way it does document: by loading widget.js after the container is in
  // the DOM. The page keys this component by threadId, so moving between org
  // pages client-side remounts it, and the script is loaded fresh each time.
  useEffect(() => {
    const script = document.createElement("script");
    script.src = WIDGET_SRC;
    script.async = true;
    document.body.appendChild(script);
    return () => script.remove();
  }, [threadId]);

  return (
    <div
      id="echothread"
      data-api-key={ECHOTHREAD_API_KEY}
      data-identifier={threadId}
      data-page-title={title}
      data-page-url={url}
    />
  );
}
