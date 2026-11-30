"use client";

import { useEffect, useRef, useState } from "react";

const SETTLE_MS = 200;

/**
 * Flicker-free email preview. Changing an iframe's srcDoc reloads it (blank page, fonts and images
 * fetched again), which flashes on every keystroke. Instead two iframes are stacked: the new HTML
 * loads in the hidden back frame and the frames swap only once it has finished loading.
 * Updates also wait for a short pause in typing.
 */
export default function EmailPreview({ html, className }: { html: string; className?: string }) {
  const [docs, setDocs] = useState<[string, string]>([html, html]);
  const [front, setFront] = useState(0);
  const docsRef = useRef<[string, string]>([html, html]);
  const frontRef = useRef(0);
  const pendingRef = useRef<number | null>(null);

  useEffect(() => {
    if (docsRef.current[frontRef.current] === html) return;
    const timer = setTimeout(() => {
      const back = 1 - frontRef.current;
      docsRef.current = back === 0 ? [html, docsRef.current[1]] : [docsRef.current[0], html];
      pendingRef.current = back;
      setDocs(docsRef.current);
    }, SETTLE_MS);
    return () => clearTimeout(timer);
  }, [html]);

  function onLoad(i: number) {
    if (pendingRef.current !== i) return;
    pendingRef.current = null;
    frontRef.current = i;
    setFront(i);
  }

  return (
    <div className={`relative overflow-hidden ${className ?? ""}`}>
      {docs.map((doc, i) => (
        <iframe
          key={i}
          title={i === front ? "Email preview" : "Email preview (updating)"}
          aria-hidden={i !== front}
          tabIndex={i === front ? 0 : -1}
          srcDoc={doc}
          sandbox=""
          onLoad={() => onLoad(i)}
          className="absolute inset-0 h-full w-full"
          style={{ visibility: i === front ? "visible" : "hidden" }}
        />
      ))}
    </div>
  );
}
