export type Page = 'dashboard' | 'components' | 'suppliers' | 'risks' | 'analytics' | 'settings';

export interface ComponentFilters {
  search?: string;
  category?: string;
  manufacturer?: string;
  distributor?: string;
  country?: string;
  risk?: string;
  status?: string;
}

export type Go = (page: Page, filters?: ComponentFilters) => void;
