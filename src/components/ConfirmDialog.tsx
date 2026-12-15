import { Loader2 } from 'lucide-react';

type ConfirmDialogProps = {
  titulo: string;
  mensagem: string;
  rotuloConfirmar: string;
  processando?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
};

export function ConfirmDialog({
  titulo,
  mensagem,
  rotuloConfirmar,
  processando = false,
  onConfirmar,
  onCancelar,
}: ConfirmDialogProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
      role="alertdialog"
      aria-modal="true"
      aria-label={titulo}
    >
      <div className="w-full max-w-sm rounded-xl border border-neon-500/25 bg-base-800 p-6 shadow-glow animate-fade-in">
        <h3 className="font-display text-base font-bold text-white">{titulo}</h3>
        <p className="mt-2 text-sm text-gray-400 leading-relaxed">{mensagem}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            onClick={onCancelar}
            disabled={processando}
            className="rounded-lg border border-base-600 px-4 py-2 text-sm font-medium text-gray-300 transition-colors hover:text-white hover:border-neon-500/40 disabled:opacity-60"
          >
            Cancelar
          </button>
          <button
            onClick={onConfirmar}
            disabled={processando}
            className="inline-flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/15 px-4 py-2 text-sm font-semibold text-red-200 transition-colors hover:bg-red-500/25 disabled:opacity-60"
          >
            {processando && <Loader2 size={14} className="animate-spin" />}
            {rotuloConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
