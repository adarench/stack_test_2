import React from 'react';
import type { WorkOrderStatus, WorkOrderPriority, WorkOrderCategory, MaintenanceStatus } from '../types';

const STATUS_STYLES: Record<WorkOrderStatus, string> = {
  open: 'bg-yellow-100 text-yellow-800',
  in_progress: 'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  closed: 'bg-gray-100 text-gray-600'
};

const PRIORITY_STYLES: Record<WorkOrderPriority, string> = {
  low: 'bg-gray-100 text-gray-600',
  normal: 'bg-blue-100 text-blue-700',
  high: 'bg-orange-100 text-orange-700',
  emergency: 'bg-red-100 text-red-700 font-bold'
};

const CATEGORY_LABELS: Record<string, string> = {
  hvac: 'HVAC',
  lighting: 'Lighting',
  plumbing: 'Plumbing',
  fire_system: 'Fire System',
  electrical: 'Electrical',
  general: 'General',
  emergency: 'Emergency'
};

const MAINTENANCE_STATUS_STYLES: Record<MaintenanceStatus, string> = {
  scheduled: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-yellow-100 text-yellow-800',
  completed: 'bg-green-100 text-green-800',
  overdue: 'bg-red-100 text-red-700 font-bold'
};

export const StatusBadge = ({ status }: { status: WorkOrderStatus }) => (
  <span className={`badge ${STATUS_STYLES[status]}`}>
    {status.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
  </span>
);

export const PriorityBadge = ({ priority }: { priority: WorkOrderPriority }) => (
  <span className={`badge ${PRIORITY_STYLES[priority]} ${priority === 'emergency' ? 'emergency-pulse' : ''}`}>
    {priority === 'emergency' ? '🚨 ' : ''}{priority.replace(/\b\w/g, c => c.toUpperCase())}
  </span>
);

export const CategoryBadge = ({ category }: { category: string }) => (
  <span className="badge bg-purple-100 text-purple-700">
    {CATEGORY_LABELS[category] || category}
  </span>
);

export const MaintenanceStatusBadge = ({ status }: { status: MaintenanceStatus }) => (
  <span className={`badge ${MAINTENANCE_STATUS_STYLES[status]}`}>
    {status.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}
  </span>
);
