import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.model';
import { Category, CategoryRequest } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiBaseUrl}/categories`;

  getCategories(): Observable<Category[]> {
    return this.http.get<ApiResponse<Category[]>>(this.apiUrl).pipe(map((res) => res.data));
  }

  createCategory(payload: CategoryRequest): Observable<Category> {
    return this.http
      .post<ApiResponse<Category>>(this.apiUrl, payload)
      .pipe(map((res) => res.data));
  }

  updateCategory(id: string, payload: CategoryRequest): Observable<Category> {
    return this.http
      .put<ApiResponse<Category>>(`${this.apiUrl}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  deleteCategory(id: string): Observable<{ deletedId: string; name: string }> {
    return this.http
      .delete<ApiResponse<{ deletedId: string; name: string }>>(`${this.apiUrl}/${id}`)
      .pipe(map((res) => res.data));
  }
}
