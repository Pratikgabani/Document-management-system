import { HttpClient, HttpEvent, HttpEventType, HttpParams, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, Subject, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PaginatedApiResponse } from '../models/api.model';
import { DocumentItem, DocumentQueryParams, MyDocumentQueryParams } from '../models/document.model';

export interface DocumentPreviewInfo {
  documentId: string;
  name: string;
  originalFileName: string;
  fileType: string;
  mimeType: string;
  fileSize: number;
  previewable: boolean;
  previewMode: 'pdf' | 'image' | 'spreadsheet' | 'docx' | 'unsupported';
  previewUrl: string | null;
  expiresAt: string | null;
  message?: string;
}

@Injectable({ providedIn: 'root' })
export class DocumentService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/documents`;
  private readonly _documentUploaded$ = new Subject<DocumentItem>();

  readonly documentUploaded$ = this._documentUploaded$.asObservable();

  uploadDocument(formData: FormData): Observable<HttpEvent<ApiResponse<DocumentItem>>> {
    const req = new HttpRequest('POST', this.apiUrl, formData, {
      reportProgress: true,
      withCredentials: true,
    });
    return this.http.request<ApiResponse<DocumentItem>>(req).pipe(
      tap((event) => {
        if (event.type === HttpEventType.Response && event.body?.data) {
          this._documentUploaded$.next(event.body.data);
        }
      })
    );
  }

  getDocuments(query: DocumentQueryParams = {}): Observable<PaginatedApiResponse<DocumentItem>> {
    const params = this.buildListParams(query, true);
    return this.http.get<PaginatedApiResponse<DocumentItem>>(this.apiUrl, {
      params,
      withCredentials: true,
    });
  }

  getMyDocuments(query: MyDocumentQueryParams = {}): Observable<PaginatedApiResponse<DocumentItem>> {
    const params = this.buildListParams(query, false);
    return this.http.get<PaginatedApiResponse<DocumentItem>>(`${this.apiUrl}/my`, {
      params,
      withCredentials: true,
    });
  }

  private buildListParams(query: DocumentQueryParams, includeUploader: boolean): HttpParams {
    let params = new HttpParams();
    if (query.search?.trim()) params = params.set('search', query.search.trim());
    if (query.category) params = params.set('category', query.category);
    if (query.fileType) params = params.set('fileType', query.fileType);
    if (includeUploader && query.uploadedBy) params = params.set('uploadedBy', query.uploadedBy);
    if (query.sortBy) params = params.set('sortBy', query.sortBy);
    if (query.order) params = params.set('order', query.order);
    if (query.page) params = params.set('page', String(query.page));
    if (query.limit) params = params.set('limit', String(query.limit));
    return params;
  }

  getDocumentById(id: string): Observable<DocumentItem> {
    return this.http
      .get<ApiResponse<DocumentItem>>(`${this.apiUrl}/${id}`)
      .pipe(map((res) => res.data));
  }

  downloadDocument(id: string): Observable<Blob> {
    return this.http.get(`${this.apiUrl}/${id}/download`, {
      responseType: 'blob',
      withCredentials: true,
    });
  }

  getPreviewInfo(id: string): Observable<DocumentPreviewInfo> {
    return this.http
      .get<ApiResponse<DocumentPreviewInfo>>(`${this.apiUrl}/${id}/preview`, {
        params: new HttpParams().set('format', 'json'),
        withCredentials: true,
      })
      .pipe(map((res) => res.data));
  }

  previewDocument(idOrUrl: string): Observable<Blob> {
    const targetUrl =
      idOrUrl.startsWith('http://') || idOrUrl.startsWith('https://') || idOrUrl.startsWith('/')
        ? idOrUrl
        : `${this.apiUrl}/${idOrUrl}/preview`;

    return this.http.get(targetUrl, {
      responseType: 'blob',
      withCredentials: true,
    });
  }

  deleteDocument(id: string): Observable<{ deletedId: string; name: string }> {
    return this.http
      .delete<ApiResponse<{ deletedId: string; name: string }>>(`${this.apiUrl}/${id}`)
      .pipe(map((res) => res.data));
  }
}
