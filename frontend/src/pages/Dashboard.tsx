import BottomNavigation from "@/components/BottomNavigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowDown,
  ArrowUpRight,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Flame,
  Layers3,
  LibraryBig,
  Plus,
  Sparkles,
  Trash2,
  Zap,
} from "lucide-react";
import { authenticatedFetch, getAuthenticatedUser } from "../services/api";
import { Button } from "@/components/ui/button";
import CircularCarousel, { type CircularCarouselControls } from "@/components/react-bits/CircularCarousel";
import { Card as SurfaceCard, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type Deck = {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
};

type DashboardSummary = {
  cardsCount: number;
  dueReviewsCount: number;
  studyStreakDays: number;
};

function Dashboard() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [isSummaryLoading, setIsSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState("");
  const [summaryVersion, setSummaryVersion] = useState(0);
  const [decksVersion, setDecksVersion] = useState(0);
  const [firstName, setFirstName] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    const controller = new AbortController();
    async function loadDecks() {
      setIsLoading(true);
      try {
        setLoadError("");
        const response = await authenticatedFetch("/decks", { signal: controller.signal });

        if (!response.ok) {
          throw new Error("decks");
        }

        const data: unknown = await response.json();

        if (!Array.isArray(data)) {
          throw new Error("invalid-decks-payload");
        }

        if (!controller.signal.aborted) setDecks(data as Deck[]);
      } catch {
        if (controller.signal.aborted) return;
        setDecks([]);
        setLoadError("Não foi possível carregar seus baralhos.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    loadDecks();
    return () => controller.abort();
  }, [decksVersion]);

  useEffect(() => {
    let active = true;

    async function loadUser() {
      try {
        const user = await getAuthenticatedUser();
        const name = user.name.trim().split(/\s+/)[0];

        if (active && name) setFirstName(name);
      } catch {
        // Keep the generic greeting when the user data cannot be loaded.
      }
    }

    void loadUser();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSummary() {
      setIsSummaryLoading(true);
      try {
        setSummaryError("");
        const response = await authenticatedFetch("/dashboard/summary");

        if (!response.ok) {
          throw new Error("dashboard-summary");
        }

        const data: unknown = await response.json();

        if (
          !data ||
          typeof data !== "object" ||
          !("cardsCount" in data) ||
          !("dueReviewsCount" in data) ||
          !("studyStreakDays" in data) ||
          typeof data.cardsCount !== "number" ||
          typeof data.dueReviewsCount !== "number" ||
          typeof data.studyStreakDays !== "number"
        ) {
          throw new Error("invalid-dashboard-summary-payload");
        }

        if (active) setSummary(data as DashboardSummary);
      } catch {
        if (!active) return;
        setSummary(null);
        setSummaryError("Não foi possível carregar seu resumo de estudos.");
      } finally {
        if (active) setIsSummaryLoading(false);
      }
    }

    loadSummary();
    return () => { active = false; };
  }, [summaryVersion]);

  async function handleDeleteDeck(deckId: string) {
    const response = await authenticatedFetch(`/decks/${deckId}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      throw new Error("delete-deck");
    }

    setDecks((currentDecks) =>
      currentDecks.filter((deck) => deck.id !== deckId),
    );
    setIsSummaryLoading(true);
    setSummaryVersion((version) => version + 1);
  }

  const due = summary?.dueReviewsCount ?? 0;

  return (
    <>
      <BottomNavigation />
      <main id="conteudo" className="min-h-screen px-4 pt-6 pb-28 sm:px-8 md:pt-25 md:pb-12">
        <div className="page-wrap">
          <header className="mb-6 flex flex-wrap items-end justify-between gap-x-5 gap-y-4 md:mb-8">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 text-lg font-extrabold tracking-tight md:hidden">
                <span className="grid size-8 place-items-center rounded-lg bg-primary text-white">
                  <Layers3 className="size-4" aria-hidden="true" />
                </span>
                MemDeck
              </div>
              <h1 className="break-words text-4xl leading-tight font-extrabold tracking-tight md:text-5xl">
                {firstName ? `Olá, ${firstName}!` : "Olá!"}
              </h1>
              <p className="mt-1 text-base text-muted-foreground md:text-lg">
                Acompanhe suas revisões e organize seus baralhos.
              </p>
            </div>
            <Button className="motion-interactive font-extrabold" onClick={() => navigate("/decks/new")}>
              <Plus className="size-5" aria-hidden="true" />
              Novo baralho
            </Button>
          </header>

          <div className="mb-9 grid gap-4 md:mb-11 md:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
            <section className="dashboard-hero motion-enter relative flex min-h-60 items-center overflow-hidden rounded-2xl p-6 text-white shadow-lg shadow-primary/10 md:min-h-70 md:rounded-3xl md:p-9" aria-labelledby="reviews-title">
              <div className="relative z-10 max-w-full sm:max-w-[62%]">
                <h2 id="reviews-title" className="mb-3 flex items-center gap-2 text-sm font-extrabold text-violet-100">
                  <Zap className="size-4 fill-amber-300 text-amber-300" aria-hidden="true" />
                  Revisões disponíveis
                </h2>
                <div aria-live="polite">
                  {isSummaryLoading ? (
                    <p className="text-2xl font-extrabold">Carregando revisões…</p>
                  ) : summaryError ? (
                    <p className="text-xl font-extrabold">{summaryError}</p>
                  ) : (
                    <p className="text-3xl leading-tight font-extrabold tracking-tight md:text-4xl">
                      {due > 0
                        ? due === 1 ? "1 card para revisar" : `${due} cards para revisar`
                        : (summary?.cardsCount ?? 0) > 0 ? "Tudo em dia!" : "Pronto para começar?"}
                    </p>
                  )}
                  {!isSummaryLoading && !summaryError && (
                    <p className="mt-2 text-sm text-violet-100 md:text-base">
                      {due > 0
                        ? "Escolha um baralho para começar sua sessão."
                        : (summary?.cardsCount ?? 0) > 0
                          ? "Você pode voltar quando houver novas revisões."
                          : "Adicione flashcards para começar a estudar."}
                    </p>
                  )}
                </div>
                {summaryError ? (
                  <Button variant="secondary" className="mt-5 font-extrabold" onClick={() => setSummaryVersion((version) => version + 1)}>
                    Tentar novamente
                  </Button>
                ) : (
                  <a href="#baralhos" className="motion-interactive mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-secondary px-4 text-sm font-extrabold text-secondary-foreground outline-none hover:bg-amber-300 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary">
                    Ver baralhos
                    <ArrowDown className="size-4" aria-hidden="true" />
                  </a>
                )}
              </div>
              <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[38%] sm:block" aria-hidden="true">
                <span className="absolute top-1/2 left-1/2 size-62 -translate-1/2 rounded-full border border-white/15" />
                <span className="absolute top-1/2 left-1/2 size-78 -translate-1/2 rounded-full border border-white/10" />
                <span className="hero-card hero-card--rear" />
                <span className="hero-card hero-card--middle" />
                <span className="hero-card hero-card--front">
                  <Layers3 className="size-11" strokeWidth={1.6} />
                </span>
                <Sparkles className="absolute top-[17%] right-[15%] size-7 text-amber-200" />
              </div>
            </section>

            <section className="grid grid-cols-3 gap-2 sm:gap-3 md:grid-cols-1" aria-label="Estatísticas de estudo">
              <StatCard icon={<Layers3 />} value={isLoading ? "…" : loadError ? "—" : decks.length} label="Baralhos" />
              <StatCard icon={<BarChart3 />} value={isSummaryLoading ? "…" : summaryError ? "—" : (summary?.cardsCount ?? 0)} label="Flashcards" />
              <StatCard icon={<Flame />} value={isSummaryLoading ? "…" : summaryError ? "—" : (summary?.studyStreakDays ?? 0)} label="Dias seguidos" accent="danger" />
            </section>
          </div>

          <section id="baralhos" className="scroll-mt-5 md:scroll-mt-22" aria-labelledby="library-title" aria-busy={isLoading}>
            <div className="mb-4">
              <h2 id="library-title" className="text-2xl font-extrabold tracking-tight md:text-3xl">Seus baralhos</h2>
            </div>

            {isLoading ? (
              <div role="status" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <span className="sr-only">Carregando baralhos…</span>
                {[0, 1, 2].map((index) => <div key={index} aria-hidden="true" className="min-h-36 rounded-2xl border bg-card" />)}
              </div>
            ) : loadError ? (
              <div className="rounded-2xl border bg-card p-5">
                <p className="mb-3 text-danger" role="alert">{loadError}</p>
                <Button variant="outline" onClick={() => setDecksVersion((version) => version + 1)}>Tentar novamente</Button>
              </div>
            ) : decks.length > 1 ? (
              <DeckCarousel decks={decks} onOpen={(deckId) => navigate(`/decks/${deckId}`)} onDelete={handleDeleteDeck} />
            ) : decks.length === 1 ? (
              <DeckCard key={decks[0].id} deck={decks[0]} onDelete={handleDeleteDeck} />
            ) : (
              <div className="rounded-2xl border border-dashed bg-card px-6 py-9 text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary/10 text-primary">
                  <LibraryBig className="size-7" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-xl font-extrabold">Crie seu primeiro baralho</h3>
                <p className="mt-1 text-muted-foreground">Agrupe seus flashcards por assunto.</p>
                <Button variant="outline" className="mt-4 font-extrabold" onClick={() => navigate("/decks/new")}>Criar baralho</Button>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}

const coverColors = [
  "from-[#321657] to-[#6334af]",
  "from-[#20355e] to-[#345c9e]",
  "from-[#16443c] to-[#247262]",
  "from-[#542440] to-[#87486a]",
] as const;

function DeckCarousel({
  decks,
  onOpen,
  onDelete,
}: {
  decks: Deck[];
  onOpen: (deckId: string) => void;
  onDelete: (deckId: string) => Promise<void>;
}) {
  const controls = useRef<CircularCarouselControls>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const index = Math.min(activeIndex, decks.length - 1);
  const activeDeck = decks[index];

  const items = useMemo(() => decks.map((deck) => {
    const colorIndex = [...deck.id].reduce((sum, char) => (sum + char.charCodeAt(0)) % coverColors.length, 0);
    return {
      id: deck.id,
      title: deck.name,
      cover: (
        <div className={`relative flex size-full flex-col justify-between overflow-hidden bg-linear-to-br p-4 text-white ${coverColors[colorIndex]}`}>
          <span className="pointer-events-none absolute -top-9 -right-9 size-32 rounded-full border border-white/20" />
          <span className="pointer-events-none absolute -top-13 -right-13 size-42 rounded-full border border-white/10" />
          <span className="relative grid size-11 place-items-center rounded-xl border border-white/20 bg-white/10">
            <Layers3 className="size-6" aria-hidden="true" />
          </span>
          <span className="relative line-clamp-3 text-xl leading-tight font-extrabold [overflow-wrap:anywhere]">
            {deck.name}
          </span>
        </div>
      ),
    };
  }), [decks]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card shadow-xs md:grid md:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] md:rounded-3xl">
      <div className="relative h-[clamp(13rem,38vw,21rem)] min-w-0 bg-linear-to-b from-violet-50 to-background md:h-full md:min-h-70">
        <CircularCarousel
          ref={controls}
          items={items}
          ariaLabel="Baralhos de estudo"
          preset="cylinder"
          intro="rise"
          cardWidth={220}
          aspectRatio={1}
          autoplay="off"
          curve={0}
          gap={20}
          depthFade={0.48}
          fadeColor="#efeaf8"
          cornerRadius={16}
          visibleSteps={1.45}
          focusOnClick={false}
          onChange={setActiveIndex}
          onItemClick={(item) => { if (item?.id) onOpen(item.id); }}
        />
      </div>

      <div className="flex min-w-0 flex-col justify-center gap-4 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-muted-foreground tabular-nums">
            {index + 1} de {decks.length} baralhos
          </p>
          <div className="flex items-center gap-1" role="group" aria-label="Navegar pelos baralhos">
            <Button type="button" variant="outline" size="icon" className="size-11" aria-label="Baralho anterior" onClick={() => controls.current?.previous()}>
              <ChevronLeft className="size-5" aria-hidden="true" />
            </Button>
            <Button type="button" variant="outline" size="icon" className="size-11" aria-label="Próximo baralho" onClick={() => controls.current?.next()}>
              <ChevronRight className="size-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
        <DeckCard key={activeDeck.id} deck={activeDeck} onDelete={onDelete} featured />
      </div>
    </div>
  );
}

function StatCard({
  icon,
  value,
  label,
  accent = "primary",
}: {
  icon: React.ReactNode;
  value: string | number;
  label: string;
  accent?: "primary" | "danger";
}) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center gap-2 rounded-2xl border bg-card p-2 text-center shadow-xs sm:p-3 md:flex-row md:justify-start md:gap-3 md:px-4 md:text-left">
      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-xl [&>svg]:size-5 md:size-11 ${accent === "danger" ? "bg-rose-50 text-danger" : "bg-primary/10 text-primary"}`}>
        {icon}
      </span>
      <div className="min-w-0">
        <strong className="block text-xl leading-tight font-extrabold tabular-nums [overflow-wrap:anywhere]">{value}</strong>
        <span className="block text-xs leading-tight font-bold text-muted-foreground md:text-sm">{label}</span>
      </div>
    </div>
  );
}

function DeckCard({
  deck,
  onDelete,
  featured = false,
}: {
  deck: Deck;
  onDelete: (deckId: string) => Promise<void>;
  featured?: boolean;
}) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  function handleOpenDeleteDialog() {
    setDeleteError("");
    setIsDeleteDialogOpen(true);
  }

  async function handleDelete() {
    if (isDeleting) return;

    setDeleteError("");
    setIsDeleting(true);

    try {
      await onDelete(deck.id);
    } catch {
      setDeleteError("Não foi possível excluir o baralho. Tente novamente.");
      setIsDeleting(false);
    }
  }

  return (
    <>
      <SurfaceCard size="sm" className={featured
        ? "min-h-29 rounded-xl border-0 bg-transparent py-0 ring-0 [--card-spacing:--spacing(0)]"
        : "motion-interactive min-h-36 rounded-2xl border shadow-xs ring-0 hover:border-primary/30 focus-within:border-primary/30 [--card-spacing:--spacing(4)]"}>
        <CardContent className="flex items-start gap-1">
          <Link
            to={`/decks/${deck.id}`}
            className="group/deck flex min-w-0 flex-1 flex-col items-start gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={`Abrir baralho ${deck.name}`}
          >
            {!featured && <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Layers3 className="size-5" aria-hidden="true" />
            </span>}
            <span className="min-w-0 flex-1">
              <span className={`flex items-start gap-2 leading-tight font-extrabold ${featured ? "text-2xl" : "text-lg"}`}>
                <span className="line-clamp-2 [overflow-wrap:anywhere]">{deck.name}</span>
                <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-primary transition-transform motion-safe:group-hover/deck:translate-x-0.5 motion-safe:group-hover/deck:-translate-y-0.5" aria-hidden="true" />
              </span>
              {deck.description && <span className="mt-1 block line-clamp-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{deck.description}</span>}
            </span>
            {featured && <span className="inline-flex min-h-10 items-center rounded-lg bg-primary px-3 text-sm font-extrabold text-white group-hover/deck:bg-primary/90">Abrir baralho</span>}
          </Link>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Excluir baralho ${deck.name}`}
            onClick={handleOpenDeleteDialog}
            disabled={isDeleting}
            className="size-10 shrink-0 text-muted-foreground hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        </CardContent>
      </SurfaceCard>

      <AlertDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          if (!isDeleting) setIsDeleteDialogOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogTitle>Excluir baralho?</AlertDialogTitle>
          <AlertDialogDescription>
            Tem certeza de que deseja excluir este baralho? Todos os
            flashcards e históricos de revisão serão excluídos permanentemente
            e essa ação não poderá ser desfeita.
          </AlertDialogDescription>
          {deleteError && (
            <p className="mt-4 text-body text-danger" role="alert">
              {deleteError}
            </p>
          )}
          <AlertDialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteDialogOpen(false)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Excluindo..." : "Excluir baralho"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export default Dashboard;
