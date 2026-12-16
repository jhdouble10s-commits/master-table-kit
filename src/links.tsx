"use client";
import { useRef, useState } from "react";
import { createPortal } from "react-dom";
import { webUrl } from "./table-link-presentation.js";

export function LinkCell({
  url,
  label,
  previewSize = 300,
}: {
  url: unknown;
  label?: string | number;
  previewSize?: number;
}) {
  const href = webUrl(url);
  const [position, setPosition] = useState<{ left: number; top: number }>();
  const dialog = useRef<HTMLDialogElement>(null);
  if (!href) return label ?? null;
  const text = label || "Link";
  if (!/\.(avif|bmp|gif|ico|jpe?g|png|webp|svg)$/i.test(new URL(href).pathname))
    return (
      <a
        className="stk-link"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
      >
        {text}
      </a>
    );
  return (
    <>
      <button
        type="button"
        className="stk-link"
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || dialog.current?.open) return;
          setPosition({
            left: Math.max(
              0,
              Math.min(e.clientX, window.innerWidth - previewSize),
            ),
            top: Math.max(
              0,
              Math.min(e.clientY, window.innerHeight - previewSize),
            ),
          });
        }}
        onPointerLeave={() => setPosition(undefined)}
        onClick={() => {
          setPosition(undefined);
          dialog.current?.showModal();
        }}
      >
        {text}
      </button>
      {position &&
        createPortal(
          <div
            aria-hidden="true"
            className="stk-image-preview"
            style={{ ...position, width: previewSize, height: previewSize }}
          >
            <img src={href} alt="" referrerPolicy="no-referrer" />
          </div>,
          document.body,
        )}
      <dialog
        ref={dialog}
        className="stk-image-dialog"
        aria-label="Image preview"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <button
          type="button"
          aria-label="Close preview"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <img
          src={href}
          alt={String(text)}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </dialog>
    </>
  );
}
