import React, { useId, useState } from "react";
import { Minus, Plus } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "How long are selected seats held during checkout?",
    answer:
      "Selected seats are held atomically for 10 minutes. A live countdown is shown in your cart and during checkout.",
  },
  {
    question: "Why does my ticket QR code change every 30 seconds?",
    answer:
      "Dynamic QR tokens use HMAC-SHA256 over a 30-second window so screenshots cannot be reused or shared at the venue gate.",
  },
  {
    question: "What is the maximum price on the resale marketplace?",
    answer:
      "Resale listings are strictly capped at 110% of the ticket's original face value (rounded down to the nearest minor unit).",
  },
  {
    question: "How do I become a venue partner or event organizer?",
    answer:
      "Visit the Venue Partners page and submit an organizer application. Once approved by an admin, you gain access to the Venue Builder and Event Studio.",
  },
];

export function FaqPage() {
  const baseId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex((prev) => (prev === index ? null : index));
  };

  return (
    <section className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-3 border-b border-border-strong pb-6">
        <p className="eyebrow">Box Office Policy</p>
        <h1 className="display-xl text-4xl text-content sm:text-5xl">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-content-muted">
          Answers on seat holds, dynamic QR tickets, resale caps, and organizer
          onboarding.
        </p>
      </header>

      <div className="divide-y divide-border rounded-md border border-border bg-surface-elevated">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openIndex === index;
          const buttonId = `${baseId}-btn-${index}`;
          const panelId = `${baseId}-panel-${index}`;
          const num = String(index + 1).padStart(2, "0");

          return (
            <div key={item.question}>
              <h2>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(index)}
                  className="focus-ring flex w-full items-center gap-4 px-5 py-4 text-left text-base font-bold text-content transition-colors hover:bg-content/[0.03]"
                >
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-bold text-accent"
                  >
                    {num}
                  </span>
                  <span className="flex-1">{item.question}</span>
                  {isOpen ? (
                    <Minus
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-content"
                    />
                  ) : (
                    <Plus
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-content-muted"
                    />
                  )}
                </button>
              </h2>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="px-5 pb-5 pl-14 text-sm leading-relaxed text-content-muted"
              >
                {item.answer}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default FaqPage;
