import React, { useState } from 'react';
import { MessageCircle, X } from 'lucide-react';

const CHATFLOW_EMBED_URL =
  'https://chat-pagina-web.onrender.com/widget-embed?id=cf_demo_localhost';

export default function ChatFlowBubble() {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);

  const handleToggle = () => {
    setHasOpened(true);
    setOpen((prev) => !prev);
  };

  return (
    <div className="fixed bottom-[20px] right-[20px] z-[2147483000] flex flex-col items-end gap-3 pointer-events-none">
      {hasOpened && (
        <div
          className={`pointer-events-auto w-[368px] max-w-[calc(100vw-24px)] transition-all duration-200 origin-bottom-right ${
            open ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none hidden'
          }`}
        >
          <iframe
            src={CHATFLOW_EMBED_URL}
            title="Soporte ChatFlow"
            allow="clipboard-write"
            className="block w-full h-[520px] max-h-[calc(100vh-96px)] border-0 rounded-[16px] overflow-hidden shadow-[0_18px_40px_rgba(15,23,42,0.22)] bg-white"
          />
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
