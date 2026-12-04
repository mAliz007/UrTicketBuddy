import React, { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/format";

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
    <section className="mx-auto max-w-3xl space-y-6">
      <header className="space-y-2">
        <h1 className="text-3xl font-extrabold text-content">
          Frequently Asked Questions
        </h1>
        <p className="text-sm text-content-muted">
          Answers on seat holds, dynamic QR tickets, resale caps, and organizer
          onboarding.
        </p>
      </header>

      <div className="divide-y divide-border rounded-2xl border border-border bg-surface-elevated">
        {FAQ_ITEMS.map((item, index) => {
          const isOpen = openIndex === index;
          const buttonId = `${baseId}-btn-${index}`;
          const panelId = `${baseId}-panel-${index}`;

          return (
            <div key={item.question}>
              <h2>
                <button
                  id={buttonId}
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggle(index)}
                  className="focus-ring flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-base font-semibold text-content hover:bg-surface-muted/40"
                >
                  <span>{item.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      "h-5 w-5 shrink-0 text-content-muted transition-transform",
                      isOpen && "rotate-180",
                    )}
                  />
                </button>
              </h2>
              <div
                id={panelId}
                role="region"
                aria-labelledby={buttonId}
                hidden={!isOpen}
                className="px-5 pb-4 text-sm text-content-muted"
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
