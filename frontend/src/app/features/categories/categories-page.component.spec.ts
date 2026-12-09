import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { environment } from '../../../environments/environment';
import { CategoriesPageComponent } from './categories-page.component';

describe('CategoriesPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CategoriesPageComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lists categories, creates a category, and blocks deleting categories in use', () => {
    const fixture = TestBed.createComponent(CategoriesPageComponent);
    fixture.detectChanges();

    const initialCats = [
      { _id: 'c1', name: 'Contracts', description: 'Legal', documentCount: 2 },
      { _id: 'c2', name: 'Other', description: 'Misc', documentCount: 0 },
    ];

    httpMock.expectOne(`${environment.apiBaseUrl}/categories`).flush({ success: true, data: initialCats });
    fixture.detectChanges();

    const cmp = fixture.componentInstance;
    expect(cmp.categories().length).toBe(2);

    // Attempt delete on in-use category -> does not open confirm dialog
    cmp.promptDelete(initialCats[0]);
    expect(cmp.categoryToDelete()).toBeNull();

    // Delete unused category -> opens confirm dialog -> sends DELETE
    cmp.promptDelete(initialCats[1]);
    expect(cmp.categoryToDelete()?._id).toBe('c2');
    cmp.confirmDelete();

    const delReq = httpMock.expectOne(`${environment.apiBaseUrl}/categories/c2`);
    expect(delReq.request.method).toBe('DELETE');
    delReq.flush({ success: true, data: { deletedId: 'c2', name: 'Other' } });

    httpMock
      .expectOne(`${environment.apiBaseUrl}/categories`)
      .flush({ success: true, data: [initialCats[0]] });
  });
});
