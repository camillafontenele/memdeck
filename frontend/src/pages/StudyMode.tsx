import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Brain, ChevronRight, Clock3, Target, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";

type StudyModeOption = {
  mode: "ideal" | "good" | "medium" | "short";
  title: string;
  description: string;
  limit: string;
  icon: typeof Brain;
};

const studyModes: StudyModeOption[] = [
  {
    mode: "ideal",
    title: "Todos os disponíveis",
    description: "Estude todos os flashcards disponíveis.",
    limit: "Sem limite",
    icon: Brain,
  },
  {
    mode: "good",
    title: "Sessão longa",
    description: "Para quando você tem mais tempo para revisar.",
    limit: "Até 100 cards",
    icon: Target,
  },
  {
    mode: "medium",
    title: "Sessão média",
    description: "Revise um grupo menor de flashcards.",
    limit: "Até 50 cards",
    icon: Zap,
  },
  {
    mode: "short",
    title: "Sessão curta",
    description: "Para encaixar uma revisão rápida na rotina.",
    limit: "Até 20 cards",
    icon: Clock3,
  },
];

function StudyMode() {
  const { deckId } = useParams();
  const navigate = useNavigate();

  function handleSelectMode(mode: StudyModeOption["mode"]) {
    navigate(`/decks/${deckId}/study/${mode}`);
  }

  return (
    <main className="min-h-screen px-4 py-6 text-foreground sm:px-8 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <header className="mb-5 flex items-center">
          <Button
            type="button"
            variant="ghost"
            className="-ml-3 text-muted-foreground"
            onClick={() => navigate(`/decks/${deckId}`)}
          >
            <ArrowLeft className="size-5" aria-hidden="true" />
            Voltar ao baralho
          </Button>
        </header>

        <section className="mb-6">
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Escolha o ritmo de estudo</h1>
          <p className="mt-2 text-body text-muted-foreground">
            A sessão inclui apenas os cards disponíveis para revisão.
          </p>
        </section>

        <section className="motion-enter grid gap-3 sm:grid-cols-2" aria-label="Modos de estudo">
          {studyModes.map((studyMode) => {
            const Icon = studyMode.icon;

            return (
              <Button
                key={studyMode.mode}
                type="button"
                variant="ghost"
                onClick={() => handleSelectMode(studyMode.mode)}
                className="motion-interactive h-auto w-full items-start justify-start gap-3 rounded-2xl border border-border bg-card px-4 py-5 text-left whitespace-normal shadow-xs hover:border-primary/40 hover:bg-card"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="size-6" strokeWidth={2.5} aria-hidden="true" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-extrabold">{studyMode.title}</span>
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {studyMode.description}
                  </span>
                  <span className="mt-3 inline-flex rounded-md bg-primary/10 px-2 py-1 text-xs font-extrabold text-primary">
                    {studyMode.limit}
                  </span>
                </span>
                <ChevronRight className="mt-2 size-4 text-primary" aria-hidden="true" />
              </Button>
            );
          })}
        </section>
      </div>
    </main>
  );
}

export default StudyMode;
