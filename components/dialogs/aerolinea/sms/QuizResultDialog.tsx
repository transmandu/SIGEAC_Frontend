import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fullScreenOnMobile } from "@/components/dialogs/shared/FormDialogContent";
import { CheckCircle2, XCircle, Lightbulb } from "lucide-react";
import { cn } from "@/lib/utils";
import Confetti from "react-confetti";
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import { useIsClient } from "@/hooks/useIsClient";
import { useWindowSize } from "@/hooks/useWindowSize";
import { useResettingState } from "@/hooks/useResettingState";

export type QuizDetail = {
  question_id: number;
  question_text: string;
  user_answer: string;
  is_correct: boolean;
  type: string;
  correct_answer?: string;
  feedback?: string;
};

export type QuizResults = {
  total_questions: number;
  correct_answers: number;
  incorrect_answers: number;
  score: number;
  details: QuizDetail[];
};

interface QuizResultsDialogProps {
  results: QuizResults;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function QuizResultsDialog({
  results,
  open,
  onOpenChange,
}: QuizResultsDialogProps) {
  const windowDimensions = useWindowSize();
  const mounted = useIsClient();

  // El confeti dura 5 segundos desde que se abre con puntaje perfecto.
  const [confettiExpired, setConfettiExpired] = useResettingState(false, [
    open,
    results.score,
  ]);
  const showConfetti = open && results.score === 100 && !confettiExpired;

  useEffect(() => {
    if (!showConfetti) return;

    const timer = setTimeout(() => setConfettiExpired(true), 5000);
    return () => clearTimeout(timer);
  }, [showConfetti, setConfettiExpired]);

  const isPerfectScore = results.score === 100;

  const confettiElement =
    showConfetti && mounted
      ? createPortal(
          <Confetti
            width={windowDimensions.width}
            height={windowDimensions.height}
            recycle={false}
            numberOfPieces={200}
            gravity={0.3}
            style={{ position: "fixed", top: 0, left: 0, zIndex: 60 }}
          />,
          document.body,
        )
      : null;

  return (
    <>
      {/* Confetti renderizado fuera del dialog con alto z-index */}
      {confettiElement}

      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={cn(
            "overflow-y-auto max-sm:p-4 sm:max-h-[85dvh] sm:w-[calc(100%-2rem)] sm:max-w-2xl",
            fullScreenOnMobile,
          )}
        >
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">
              {isPerfectScore ? (
                <div className="text-3xl font-extrabold bg-linear-to-r from-amber-500 via-yellow-400 to-amber-500 bg-clip-text text-transparent">
                  ¡Perfecto! 100%
                </div>
              ) : (
                "¡Trivia completada!"
              )}
            </DialogTitle>
            <DialogDescription className="text-center">
              {isPerfectScore
                ? "¡Felicidades! Ha respondido todas las preguntas correctamente."
                : "Aquí están sus resultados"}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            {/* Resumen general con estilo especial para 100% */}
            <div
              className={cn(
                "rounded-xl border p-4 text-center transition-all duration-300",
                isPerfectScore &&
                  "border-4 border-amber-400 p-4 shadow-xl shadow-amber-200/40 sm:p-8",
              )}
            >
              {!isPerfectScore && (
                <div className="mb-2 text-2xl font-bold text-primary sm:text-3xl">
                  Puntuación: {results.score}%
                </div>
              )}
              <div className="mt-3 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  ✓ {results.correct_answers} correctas
                </span>
                <span className="font-bold text-rose-600 dark:text-rose-400">
                  ✗ {results.incorrect_answers} incorrectas
                </span>
              </div>
            </div>

            {/* Detalles por pregunta */}
            <div className="space-y-4">
              <h3 className="text-base font-semibold sm:text-lg">
                Detalle por pregunta:
              </h3>
              {results.details.map((detail, index) => (
                <div
                  key={detail.question_id}
                  className="rounded-xl border border-slate-200 p-4 dark:border-slate-700/60"
                >
                  <div className="flex items-start gap-3">
                    {detail.is_correct ? (
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600 dark:text-rose-400" />
                    )}
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="font-medium wrap-anywhere">
                        {index + 1}. {detail.question_text}
                      </p>

                      {/* Respuesta del usuario */}
                      <div className="flex flex-col gap-0.5 sm:flex-row sm:items-start sm:gap-2">
                        <span className="shrink-0 text-sm font-medium text-muted-foreground sm:min-w-24">
                          Su respuesta:
                        </span>
                        <span
                          className={cn(
                            "text-sm font-bold wrap-anywhere",
                            detail.is_correct
                              ? "text-emerald-700 dark:text-emerald-300"
                              : "text-rose-600 dark:text-rose-400",
                          )}
                        >
                          {detail.user_answer}
                        </span>
                      </div>

                      {/* Respuesta correcta (solo se muestra cuando es incorrecta) */}
                      {!detail.is_correct && detail.correct_answer && (
                        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                          <Lightbulb className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          <div className="min-w-0 text-sm wrap-anywhere">
                            <span className="font-medium text-emerald-800 dark:text-emerald-200">
                              Respuesta correcta:{" "}
                            </span>
                            <span className="font-bold text-emerald-700 dark:text-emerald-300">
                              {detail.correct_answer}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Botón de cierre */}
            <div className="flex justify-center pt-2">
              <Button
                variant="default"
                onClick={() => onOpenChange(false)}
                className={cn(
                  "rounded-lg border px-6 py-2 font-medium transition-colors max-sm:h-10 max-sm:w-full",
                  isPerfectScore
                    ? "hover:border-yellow-500"
                    : "border-transparent text-white hover:bg-blue-700",
                )}
              >
                Cerrar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
