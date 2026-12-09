import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PaginatedApiResponse } from '../models/api.model';
import { AuditLogItem, AuditLogQueryParams } from '../models/audit-log.model';

export interface AuditLogsApiResponse extends PaginatedApiResponse<AuditLogItem> {
  totalRecords: number;
}

@Injectable({ providedIn: 'root' })
export class AuditLogService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/audit-logs`;

  getAuditLogs(query: AuditLogQueryParams = {}): Observable<AuditLogsApiResponse> {
    let params = new HttpParams();

    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.action) params = params.set('action', query.action);
    if (query.entityType) params = params.set('entityType', query.entityType);
    if (query.status) params = params.set('status', query.status);
    if (query.user?.trim()) params = params.set('user', query.user.trim());
    if (query.startDate) params = params.set('startDate', query.startDate);
    if (query.endDate) params = params.set('endDate', query.endDate);
    if (query.order) params = params.set('order', query.order);
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));

    return this.http.get<AuditLogsApiResponse>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }
}
