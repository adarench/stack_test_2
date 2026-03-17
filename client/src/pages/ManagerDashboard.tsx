import React, { useState, useEffect } from 'react';
import { RefreshCw, ClipboardList, CheckCircle2, Clock, AlertTriangle, BarChart3, MessageSquare, ChevronDown, ChevronUp, Send } from 'lucide-react';
import { format } from 'date-fns';
import { useFetch, apiPatch, apiGet, apiPost } from '../hooks/useApi';
import { useSocket } from '../hooks/useSocket';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../components/StatusBadge';
import PhotoUpload from '../components/PhotoUpload';
import PhotoGallery from '../components/PhotoGallery';
import MessageThread from '../components/MessageThread';
import type { WorkOrder, DashboardStats, Photo, Message } from '../types';

const STATUSES = ['open', 'in_progress', 'completed', 'closed'] as const;
const CATEGORIES = ['hvac', 'lighting', 'plumbing', 'fire_system', 'electrical', 'general', 'emergency'] as const;

export default function ManagerDashboard() {
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, WorkOrder>>({});
  const [updateForms, setUpdateForms] = useState<Record<string, { assigned: string; notes: string; status: string; response: string }>>({});
  const { data: stats, refetch: refetchStats } = useFetch<DashboardStats>('/work-orders/stats/summary');
  const { joinOrder, leaveOrder, onNewMessage } = useSocket();

  const loadOrders = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterStatus) params.set('status', filterStatus);
      if (filterCategory) params.set('category', filterCategory);
      const data = await apiGet<WorkOrder[]>(`/work-orders?${params}`);
      setOrders(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadOrders(); }, [filterStatus, filterCategory]);

  useEffect(() => {
    if (!expandedId || expandedDetails[expandedId]) return;
    apiGet<WorkOrder>(`/work-orders/${expandedId}`).then(d => {
      setExpandedDetails(prev => ({ ...prev, [expandedId]: d }));
    });
    joinOrder(expandedId);
    return () => leaveOrder(expandedId);
  }, [expandedId]);

  useEffect(() => {
    return onNewMessage((msg: Message) => {
      if (!expandedId) return;
      setExpandedDetails(prev => {
        const d = prev[expandedId];
        if (!d) return prev;
        return { ...prev, [expandedId]: { ...d, messages: [...(d.messages || []), msg] } };
      });
    });
  }, [expandedId, onNewMessage]);

  const getUpdateForm = (id: string, order: WorkOrder) => {
    if (!updateForms[id]) {
      setUpdateForms(prev => ({
        ...prev,
        [id]: {
          assigned: order.assigned_to || '',
          notes: order.manager_notes || '',
          status: order.status,
          response: order.completion_message || ''
        }
      }));
    }
    return updateForms[id] || { assigned: '', notes: '', status: order.status, response: '' };
  };

  const updateOrder = async (id: string) => {
    const form = updateForms[id];
    if (!form) return;
    const updated = await apiPatch<WorkOrder>(`/work-orders/${id}`, {
      status: form.status,
      assigned_to: form.assigned,
      manager_notes: form.notes,
      completion_message: form.response || undefined
    });
    setOrders(prev => prev.map(o => o.id === id ? { ...o, ...updated } : o));
    refetchStats();
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Total', value: stats.total, icon: ClipboardList, color: 'text-gray-600 bg-gray-50' },
            { label: 'Open', value: stats.open, icon: Clock, color: 'text-yellow-600 bg-yellow-50' },
            { label: 'In Progress', value: stats.in_progress, icon: RefreshCw, color: 'text-blue-600 bg-blue-50' },
            { label: 'Completed', value: stats.completed, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
            { label: 'Emergency', value: stats.emergency, icon: AlertTriangle, color: 'text-red-600 bg-red-50' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className={`card p-4 flex items-center gap-3 ${value > 0 && label === 'Emergency' ? 'ring-2 ring-red-400' : ''}`}>
              <div className={`p-2 rounded-lg ${color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{value}</p>
                <p className="text-xs text-gray-500">{label}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Filter by Status</label>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="input">
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs font-medium text-gray-600 mb-1">Filter by Category</label>
          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="input">
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>)}
          </select>
        </div>
        <div className="flex items-end">
          <button onClick={loadOrders} className="btn-secondary text-sm">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Orders */}
      {loading ? (
        <div className="flex items-center justify-center py-12 text-gray-400">
          <RefreshCw className="w-5 h-5 animate-spin mr-2" />Loading...
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-8 text-center text-gray-400">
          <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>No work orders found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map(order => {
            const isExpanded = expandedId === order.id;
            const details = expandedDetails[order.id];
            const form = getUpdateForm(order.id, order);

            return (
              <div key={order.id} className={`card ${order.priority === 'emergency' ? 'ring-2 ring-red-400' : ''}`}>
                <button
                  className="w-full text-left p-4 hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-gray-900">{order.title}</p>
                        {order.priority === 'emergency' && (
                          <span className="text-red-600 font-bold text-sm emergency-pulse">🚨 EMERGENCY</span>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-0.5">
                        <span className="font-medium">{order.tenant_name}</span> · Unit {order.tenant_unit} ·{' '}
                        {format(new Date(order.created_at), 'MMM d, yyyy h:mm a')}
                      </p>
                      {order.location && (
                        <p className="text-xs text-gray-400 mt-0.5">📍 {order.location}</p>
                      )}
                      <div className="flex gap-1.5 mt-2 flex-wrap">
                        <StatusBadge status={order.status} />
                        <PriorityBadge priority={order.priority} />
                        <CategoryBadge category={order.category} />
                        {order.assigned_to && (
                          <span className="badge bg-gray-100 text-gray-600">👤 {order.assigned_to}</span>
                        )}
                        {(order.photo_count ?? 0) > 0 && (
                          <span className="badge bg-purple-50 text-purple-600">📷 {order.photo_count} photo{order.photo_count === 1 ? '' : 's'}</span>
                        )}
                      </div>
                    </div>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" /> : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="border-t border-gray-100 p-5 space-y-5">
                    {/* Description */}
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-1">Tenant Description</p>
                      <p className="text-sm text-gray-600 bg-gray-50 rounded-lg p-3">{order.description}</p>
                    </div>

                    {/* Tenant Contact */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Tenant</p>
                        <p className="text-gray-800">{order.tenant_name}</p>
                        <p className="text-gray-500">{order.tenant_email}</p>
                        {order.tenant_phone && <p className="text-gray-500">{order.tenant_phone}</p>}
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Unit / Location</p>
                        <p className="text-gray-800">Unit {order.tenant_unit}</p>
                        {order.location && <p className="text-gray-500">{order.location}</p>}
                      </div>
                    </div>

                    {/* Update Form */}
                    <div className="bg-brand-50 rounded-xl p-4 space-y-3 border border-brand-100">
                      <p className="text-sm font-semibold text-brand-900">Update Work Order</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Status</label>
                          <select
                            value={form.status}
                            onChange={e => setUpdateForms(prev => ({ ...prev, [order.id]: { ...form, status: e.target.value } }))}
                            className="input text-sm"
                          >
                            {STATUSES.map(s => (
                              <option key={s} value={s}>{s.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">Assigned To</label>
                          <input
                            value={form.assigned}
                            onChange={e => setUpdateForms(prev => ({ ...prev, [order.id]: { ...form, assigned: e.target.value } }))}
                            placeholder="e.g. John Smith"
                            className="input text-sm"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Internal Notes</label>
                        <textarea
                          value={form.notes}
                          onChange={e => setUpdateForms(prev => ({ ...prev, [order.id]: { ...form, notes: e.target.value } }))}
                          placeholder="Internal notes (not visible to tenant)"
                          className="input text-sm min-h-[70px] resize-y"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                          <Send className="w-3 h-3 inline mr-1" />
                          Response to Tenant (sent when saved)
                        </label>
                        <textarea
                          value={form.response}
                          onChange={e => setUpdateForms(prev => ({ ...prev, [order.id]: { ...form, response: e.target.value } }))}
                          placeholder="e.g. We've inspected the HVAC unit and replaced the refrigerant. The system should now maintain the correct temperature. Please let us know if the issue persists."
                          className="input text-sm min-h-[80px] resize-y"
                        />
                      </div>
                      <button onClick={() => updateOrder(order.id)} className="btn-primary text-sm">
                        <CheckCircle2 className="w-4 h-4" />
                        Save Updates
                      </button>
                    </div>

                    {/* Photos */}
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2">Photos</p>
                      {details?.photos && <PhotoGallery photos={details.photos} />}
                      <div className="mt-3">
                        <PhotoUpload
                          workOrderId={order.id}
                          uploadedBy="manager"
                          onUploaded={(newPhotos) => {
                            setExpandedDetails(prev => {
                              const d = prev[order.id] || { ...order, photos: [], messages: [] };
                              return { ...prev, [order.id]: { ...d, photos: [...(d.photos || []), ...newPhotos] } };
                            });
                            setOrders(prev => prev.map(o => o.id === order.id ? { ...o, photo_count: (o.photo_count || 0) + newPhotos.length } : o));
                          }}
                        />
                      </div>
                    </div>

                    {/* Messages */}
                    <div>
                      <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4" />
                        Messages with Tenant
                      </p>
                      <MessageThread
                        workOrderId={order.id}
                        messages={details?.messages || []}
                        currentUser={{ type: 'manager', name: 'Building Manager' }}
                        onNewMessage={(msg) => {
                          setExpandedDetails(prev => {
                            const d = prev[order.id] || { ...order, photos: [], messages: [] };
                            return { ...prev, [order.id]: { ...d, messages: [...(d.messages || []), msg] } };
                          });
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
