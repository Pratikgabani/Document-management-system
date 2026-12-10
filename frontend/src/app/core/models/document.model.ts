export interface DocumentUploader {
  _id: string;
  name: string;
  email?: string;
}

export interface DocumentCategoryRef {
  _id: string;
  name?: string;
}

export interface DocumentItem {
  _id: string;
  name: string;
  originalFileName: string;
  fileType: string;
  mimeType: string;
  fileSize: number;
  category: DocumentCategoryRef | null;
  description: string;
  uploadedBy: DocumentUploader | null;
  uploadedAt: string;
  checksum: string;
  previewable: boolean;
}

export interface DocumentQueryParams {
  search?: string;
  category?: string;
  fileType?: string;
  uploadedBy?: string;
  sortBy?: 'uploadedAt' | 'name' | 'fileSize';
  order?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export type MyDocumentQueryParams = Omit<DocumentQueryParams, 'uploadedBy'>;
