import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ChatMessage } from './models';

export interface AssistantInfo {
  enabled: boolean;
  suggestions: string[];
}

@Injectable({ providedIn: 'root' })
export class AssistantApi {
  private readonly http = inject(HttpClient);

  info(): Observable<AssistantInfo> {
    return this.http.get<AssistantInfo>('/api/assistant');
  }

  chat(message: string, history: ChatMessage[]): Observable<{ reply: string }> {
    return this.http.post<{ reply: string }>('/api/assistant/chat', {
      message,
      history,
    });
  }
}
