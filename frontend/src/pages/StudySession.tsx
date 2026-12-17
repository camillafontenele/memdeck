import { useEffect, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { Check, ChevronLeft, Frown, Laugh, Layers3, Meh, Smile } from "lucide-react";
import { authenticatedFetch } from "../services/api";
import { Button, buttonVariants } from "@/components/ui/button";
import FlipCard from "@/components/react-bits/FlipCard";
import Stack from "@/components/react-bits/Stack";

type Card = { id: string; front: string; back: string };

const ratings = [
  { value: "AGAIN", label: "Não lembro", Icon: Frown, style: "border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100" },
  { value: "HARD", label: "Difícil", Icon: Meh, style: "border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100" },
  { value: "GOOD", label: "Bom", Icon: Smile, style: "border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100" },
  { value: "EASY", label: "Fácil", Icon: Laugh, style: "border-emerald-200 bg-emerald-50 text-emerald-950 hover:bg-emerald-100" },
] as const;

type Rating = (typeof ratings)[number]["value"];

function StudySession() {
  const { deckId = "", mode = "" } = useParams();
  return <Session key={deckId + "/" + mode} deckId={deckId} mode={mode} />;
}

function Session({ deckId, mode }: { deckId: string; mode: string }) {
  const [cards, setCards] = useState<Card[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAnswer, setShowAnswer] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const cardButton = useRef<HTMLButtonElement>(null);
  const completion = useRef<HTMLHeadingElement>(null);
  const moveFocus = useRef(false);
  const deckPath = "/decks/" + deckId;
  const currentCard = cards[currentIndex];

  useEffect(() => {
    const controller = new AbortController();

    async function loadAvailableCards() {
      setIsLoading(true);
      setLoadError("");

      try {
        const query = new URLSearchParams({ mode });
        const response = await authenticatedFetch(deckPath + "/reviews/available?" + query, {
          signal: controller.signal,
        });

        if (!response.ok) throw new Error("available-cards");
        const data: unknown = await response.json();
        if (!Array.isArray(data)) throw new Error("invalid-cards");
        if (!controller.signal.aborted) setCards(data);
      } catch {
        if (!controller.signal.aborted) setLoadError("Não foi possível carregar os cards.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadAvailableCards();
    return () => controller.abort();
  }, [deckPath, mode, loadAttempt]);

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;

    if (!currentCard) completion.current?.focus();
    else cardButton.current?.focus();
  }, [currentCard]);

  async function handleReview(rating: Rating) {
    if (!currentCard || !showAnswer || isReviewing) return;
    setError("");
    setIsReviewing(true);

    try {
      const response = await authenticatedFetch("/cards/" + currentCard.id + "/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating }),
      });

      if (!response.ok) throw new Error("save-review");

      moveFocus.current = true;
      setShowAnswer(false);
      setCurrentIndex((current) => current + 1);
    } catch {
      setError("Não foi possível salvar sua avaliação. Tente novamente.");
    } finally {
      setIsReviewing(false);
    }
  }

  const total = cards.length;
  const finished = total > 0 && currentIndex === total;

  return (
    <main className="mx-auto min-h-svh w-full max-w-3xl overflow-x-clip px-3 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] min-[400px]:px-5 sm:px-8 sm:pt-8">
      <header className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 sm:mb-6">
        <h1 className="min-w-0 text-xl leading-tight font-extrabold tracking-tight [overflow-wrap:anywhere] min-[400px]:text-2xl sm:text-3xl">Sessão de estudo</h1>
        <Link
          to={deckPath}
          aria-label="Voltar ao baralho"
          className={buttonVariants({ variant: "ghost", className: "h-11 gap-1 px-2.5 text-sm text-muted-foreground sm:px-4 sm:text-base" })}
        >
          <ChevronLeft className="size-4 sm:size-5" aria-hidden="true" />
          <span className="sm:hidden">Voltar</span>
          <span className="hidden sm:inline">Voltar ao baralho</span>
        </Link>
      </header>

      {isLoading ? (
        <div className="rounded-2xl border bg-card p-8 font-semibold text-muted-foreground" role="status">Carregando cards…</div>
      ) : loadError ? (
        <section className="rounded-2xl border bg-card p-6">
          <p className="mb-4 text-danger" role="alert">{loadError}</p>
          <Button variant="outline" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Tentar novamente</Button>
        </section>
      ) : total === 0 ? (
        <section className="motion-enter rounded-3xl border bg-card px-6 py-10 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
            <Layers3 className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-4 text-2xl font-extrabold">Nenhum card para revisar agora</h2>
          <Link to={deckPath} className={buttonVariants({ variant: "outline", className: "mt-5" })}>Voltar ao baralho</Link>
        </section>
      ) : (
        <>
          <div className="mb-3 sm:mb-5">
            <p className="mb-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs font-bold text-muted-foreground sm:text-sm">
              <span>{finished ? "Progresso da sessão" : "Card " + (currentIndex + 1) + " de " + total}</span>
              <span className="tabular-nums">{currentIndex}/{total} revisados</span>
            </p>
            <div role="progressbar" aria-label="Cards revisados" aria-valuenow={currentIndex} aria-valuemin={0} aria-valuemax={total} className="h-2.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full origin-left rounded-full bg-primary transition-transform duration-400 ease-(--ease-ui)" style={{ transform: "scaleX(" + currentIndex / total + ")" }} />
            </div>
          </div>

          {finished ? (
            <section className="motion-enter-next rounded-3xl border bg-card px-6 py-12 text-center">
              <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-emerald-100 text-emerald-800">
                <Check className="size-8" aria-hidden="true" />
              </span>
              <h2 ref={completion} tabIndex={-1} className="mt-5 text-3xl font-extrabold outline-none">Sessão concluída</h2>
              <p className="mt-2 text-muted-foreground">{total === 1 ? "Você revisou 1 card." : "Você revisou " + total + " cards."}</p>
              <Link to={deckPath} className={buttonVariants({ className: "mt-6 font-extrabold" })}>Voltar ao baralho</Link>
            </section>
          ) : currentCard && (
            <section className="motion-enter-next space-y-3 sm:space-y-4">
              <Stack
                cards={cards.slice(currentIndex, currentIndex + 3).map((card, position) => ({
                  id: card.id,
                  content: position === 0 ? (
                    <FlipCard
                      ref={cardButton}
                      flipped={showAnswer}
                      onFlipChange={setShowAnswer}
                      disabled={isReviewing}
                      faceDescription={showAnswer ? `Resposta: ${card.back}` : `Pergunta: ${card.front}`}
                      front={<StudyCardFace text={card.front} />}
                      back={<StudyCardFace text={card.back} isAnswer />}
                    />
                  ) : undefined,
                }))}
              />

              {showAnswer && (
                <div className="motion-enter-next space-y-3">
                  <h2 className="text-center text-base font-extrabold sm:text-lg">Como foi lembrar a resposta?</h2>
                  <div className="grid grid-cols-2 gap-2 min-[540px]:grid-cols-4" aria-label="Avaliação da resposta" role="group">
                    {ratings.map(({ value, label, Icon, style }) => (
                      <Button
                        key={value}
                        type="button"
                        variant="ghost"
                        aria-disabled={isReviewing}
                        onClick={() => handleReview(value)}
                        className={"motion-interactive h-auto min-h-12 min-w-0 gap-1.5 rounded-xl border px-2 py-2 text-center text-sm leading-tight font-extrabold whitespace-normal aria-disabled:opacity-60 min-[540px]:min-h-16 min-[540px]:flex-col sm:gap-2 sm:text-base " + style}
                      >
                        <Icon className="size-5" aria-hidden="true" />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                      </Button>
                    ))}
                  </div>
                  <p role="status" className="text-center text-sm text-muted-foreground">{isReviewing ? "Salvando avaliação…" : ""}</p>
                  {error && <p className="rounded-xl bg-rose-50 p-3 text-center text-danger" role="alert">{error}</p>}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </main>
  );
}

function StudyCardFace({ text, isAnswer = false }: { text: string; isAnswer?: boolean }) {
  const surface = isAnswer ? "border-primary/20 bg-[#fcfaff]" : "border-border bg-card";

  return (
    <span className={`grid h-full min-w-0 grid-cols-[minmax(0,1fr)] rounded-[1.75rem] border p-4 shadow-[0_10px_28px_-18px_rgb(43_25_78_/_28%)] min-[400px]:p-5 sm:px-8 sm:py-7 ${surface}`}>
      <span className="mx-auto grid min-h-[clamp(10rem,34svh,16rem)] w-full max-w-lg grid-cols-[minmax(0,1fr)] grid-rows-[auto_1fr_auto] gap-4 sm:min-h-[clamp(12rem,37svh,19rem)] sm:gap-7">
        <span className="inline-flex w-fit items-center gap-2 rounded-full bg-primary/8 px-3 py-1 text-xs font-bold text-primary">
          <span className={`size-1.5 rounded-full border border-primary ${isAnswer ? "bg-primary" : ""}`} />
          {isAnswer ? "Resposta" : "Pergunta"}
        </span>
        <span className={`self-center text-center whitespace-pre-wrap [overflow-wrap:anywhere] ${isAnswer
          ? "text-lg leading-relaxed font-semibold min-[400px]:text-xl sm:text-2xl"
          : "text-xl leading-snug font-extrabold tracking-tight min-[400px]:text-2xl sm:text-3xl"}`}>
          {text}
        </span>
        <span className="flex items-center gap-2 border-t border-border/80 pt-3 text-xs font-bold text-muted-foreground sm:gap-2.5 sm:pt-3.5 sm:text-sm">
          <span className="grid size-8 shrink-0 place-items-center rounded-[0.625rem] bg-foreground text-white transition-colors group-hover/flip:bg-primary group-focus-visible/flip:bg-primary">
            <TurnIcon />
          </span>
          {isAnswer ? "Voltar à pergunta" : "Revelar resposta"}
        </span>
      </span>
    </span>
  );
}

// SVG from the React Bits Flip Card demo. See components/react-bits/LICENSE.md.
function TurnIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-[1.125rem]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 10V6c0-1.6.9-2.5 2.5-2.5h9C18.1 3.5 19 4.4 19 6v4M5 18v.5c0 1.2 1 2 2.5 2h9c1.5 0 2.5-.8 2.5-2V18" />
      <path d="M3 11c-2.7 2 .8 4 9 4s11.7-2 9-4M13 12l3 2.8-2.5 3" />
    </svg>
  );
}

export default StudySession;
