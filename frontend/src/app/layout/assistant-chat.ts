import {
  Component,
  ElementRef,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { MatTooltipModule } from '@angular/material/tooltip';
import { AssistantApi } from '../core/assistant.api';
import { ChatMessage } from '../core/models';

/**
 * Chat flotante con el asistente de inventario. Solo se muestra si la API
 * informa que el asistente está habilitado (hay API key configurada).
 * La conversación vive en memoria del navegador y se reenvía en cada pregunta,
 * porque el servidor no guarda estado.
 */
@Component({
  selector: 'app-assistant-chat',
  imports: [FormsModule, MatTooltipModule],
  templateUrl: './assistant-chat.html',
  styleUrl: './assistant-chat.scss',
})
export class AssistantChat {
  private readonly api = inject(AssistantApi);
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');

  protected readonly enabled = signal(false);
  protected readonly suggestions = signal<string[]>([]);
  protected readonly open = signal(false);
  protected readonly messages = signal<ChatMessage[]>([]);
  protected readonly sending = signal(false);
  protected readonly draft = signal('');

  constructor() {
    this.api
      .info()
      .pipe(takeUntilDestroyed())
      .subscribe({
        next: (info) => {
          this.enabled.set(info.enabled);
          this.suggestions.set(info.suggestions);
        },
        // Si no se puede consultar, el chat simplemente no aparece.
        error: () => this.enabled.set(false),
      });

    // Mantiene a la vista el último mensaje.
    effect(() => {
      this.messages();
      this.sending();
      const element = this.scroller()?.nativeElement;
      if (element) {
        queueMicrotask(() => (element.scrollTop = element.scrollHeight));
      }
    });
  }

  protected toggle(): void {
    this.open.update((open) => !open);
  }

  protected clear(): void {
    this.messages.set([]);
  }

  protected send(text = this.draft()): void {
    const question = text.trim();
    if (!question || this.sending()) return;

    const history = this.messages();
    this.messages.set([...history, { role: 'user', text: question }]);
    this.draft.set('');
    this.sending.set(true);

    this.api.chat(question, history).subscribe({
      next: ({ reply }) => {
        this.messages.update((list) => [
          ...list,
          { role: 'assistant', text: reply },
        ]);
        this.sending.set(false);
      },
      error: () => {
        // Se retira la pregunta y se devuelve al cuadro de texto para
        // reintentar; el aviso con el motivo lo muestra el interceptor.
        this.messages.set(history);
        this.draft.set(question);
        this.sending.set(false);
      },
    });
  }
}
