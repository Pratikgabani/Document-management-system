export interface Category {
  _id: string;
  name: string;
  description: string;
  documentCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryRequest {
  name: string;
  description: string;
}
