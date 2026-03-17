export interface Tenant {
  id: string;
  name: string;
  email: string;
  unit: string;
  phone?: string;
  created_at: string;
}

export type WorkOrderCategory = 'hvac' | 'lighting' | 'plumbing' | 'fire_system' | 'electrical' | 'general' | 'emergency';
export type WorkOrderPriority = 'low' | 'normal' | 'high' | 'emergency';
export type WorkOrderStatus = 'open' | 'in_progress' | 'completed' | 'closed';

export interface WorkOrder {
  id: string;
  tenant_id: string;
  tenant_name: string;
  tenant_email: string;
  tenant_unit: string;
  tenant_phone?: string;
  title: string;
  description: string;
  category: WorkOrderCategory;
  priority: WorkOrderPriority;
  status: WorkOrderStatus;
  location?: string;
  assigned_to?: string;
  manager_notes?: string;
  completion_message?: string;
  tenant_response_sent: number;
  photo_count?: number;
  photos?: Photo[];
  messages?: Message[];
  created_at: string;
  updated_at: string;
  completed_at?: string;
}

export interface Photo {
  id: string;
  work_order_id: string;
  filename: string;
  original_name: string;
  uploaded_by: 'tenant' | 'manager';
  created_at: string;
}

export interface Message {
  id: string;
  work_order_id: string;
  sender_type: 'tenant' | 'manager';
  sender_name: string;
  message: string;
  is_emergency: number;
  read_at?: string;
  created_at: string;
}

export type MaintenanceCategory = 'hvac' | 'lighting' | 'fire_system' | 'electrical' | 'plumbing' | 'general';
export type MaintenanceFrequency = 'weekly' | 'monthly' | 'quarterly' | 'semi_annual' | 'annual';
export type MaintenanceStatus = 'scheduled' | 'in_progress' | 'completed' | 'overdue';

export interface RecurringMaintenance {
  id: string;
  title: string;
  description?: string;
  category: MaintenanceCategory;
  frequency: MaintenanceFrequency;
  last_completed?: string;
  next_due: string;
  assigned_to?: string;
  status: MaintenanceStatus;
  notes?: string;
  created_at: string;
  logs?: MaintenanceLog[];
}

export interface MaintenanceLog {
  id: string;
  recurring_id: string;
  completed_by: string;
  notes?: string;
  completed_at: string;
}

export interface DashboardStats {
  total: number;
  open: number;
  in_progress: number;
  completed: number;
  emergency: number;
  by_category: { category: string; count: number }[];
}
