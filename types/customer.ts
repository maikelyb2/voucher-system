export interface Customer {
  id: string;
  name: string;
  phone?: string;
  notes?: string;
  balance: number;
  createdAt: string;
}

export interface CustomerInput {
  name: string;
  phone?: string;
  notes?: string;
  balance?: number;
}
