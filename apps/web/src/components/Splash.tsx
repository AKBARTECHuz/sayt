"use client";

import "./splash.css";
import { useEffect } from "react";

/**
 * First visit of a session: the F mark is drawn, then the page shows.
 * The boot script in <head> decides (html[data-splash="1"]), so repeat visits never flash it.
 */
export function Splash() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.splash !== "1") return;
    const leave = window.setTimeout(() => root.setAttribute("data-splash", "leaving"), 1150);
    const done = window.setTimeout(() => root.removeAttribute("data-splash"), 1650);
    return () => {
      window.clearTimeout(leave);
      window.clearTimeout(done);
    };
  }, []);

  return (
    <div className="splash" aria-hidden="true">
      <div className="splash-mark">
        <svg viewBox="0 0 120 120" className="splash-draw">
          <defs>
            <linearGradient id="splash-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.55" stopColor="#7fb0ff" />
              <stop offset="1" stopColor="#2f6bff" />
            </linearGradient>
          </defs>
          {/* a slanted F: stem and two arms */}
          <path d="M44 96 L60 26 L96 26" />
          <path d="M53 62 L84 62" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/brand/freus-mark.png" alt="" width={96} height={96} className="splash-img" />
      </div>
      <p className="splash-word" data-no-translit>
        FREUS <b>AI</b>
      </p>
    </div>
  );
}
