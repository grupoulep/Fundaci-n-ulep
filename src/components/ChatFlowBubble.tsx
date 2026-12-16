import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

const CHATFLOW_EMBED_URL =
  'https://chat-de-ayuda.onrender.com/widget-embed?id=cf_demo_localhost';

export default function ChatFlowBubble() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const handleToggle = () => {
    setHasOpened(true);
    setOpen((prev) => !prev);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex flex-col items-end gap-3 pointer-events-none">
      {hasOpened && (
        <div
          className={`pointer-events-auto w-[calc(100vw-2rem)] sm:w-[400px] max-w-[400px] transition-all duration-200 origin-bottom-right ${
            open ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none hidden'
          }`}
        >
          <div className="relative rounded-2xl bg-white overflow-hidden shadow-[0_12px_32px_rgba(15,23,42,0.12)]">
            <iframe
              src={CHATFLOW_EMBED_URL}
              title="Soporte ChatFlow"
              loading="lazy"
              allow="clipboard-write"
              className="block w-full max-w-[400px] h-[580px] max-h-[calc(100vh-7rem)] border border-slate-200 rounded-2xl overflow-hidden bg-white"
            />
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleToggle}
        aria-label={open ? 'Cerrar chat de soporte' : 'Abrir chat de soporte'}
        aria-expanded={open}
        className="pointer-events-auto w-14 h-14 rounded-full bg-brand-dark hover:bg-brand text-on-brand shadow-[0_10px_25px_-5px_rgba(23,37,84,0.45)] border border-white/15 flex items-center justify-center transition-all duration-200 hover:scale-105 active:scale-95 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2"
      >
        {open ? (
          <X className="w-6 h-6" />
        ) : (
          <MessageCircle className="w-6 h-6 text-accent" />
        )}
      </button>
    </div>
  );
}
