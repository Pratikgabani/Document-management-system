import { DocumentItem } from './document.model';

export interface CategoryDistributionItem {
  _id: string;
  name: string;
  count: number;
  totalSize: number;
}

export interface DashboardStats {
  totalDocuments: number;
  documentsThisMonth: number;
  totalCategories: number;
  totalStorageUsed: number;
  recentlyUploadedDocuments: DocumentItem[];
  categoryDistribution: CategoryDistributionItem[];
}
