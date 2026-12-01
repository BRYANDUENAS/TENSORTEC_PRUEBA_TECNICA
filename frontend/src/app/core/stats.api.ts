import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { InventoryStats } from './models';

@Injectable({ providedIn: 'root' })
export class StatsApi {
  private readonly http = inject(HttpClient);

  get(): Observable<InventoryStats> {
    return this.http.get<InventoryStats>('/api/stats');
  }
}
