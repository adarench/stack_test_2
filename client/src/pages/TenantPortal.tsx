import React, { useState, useEffect } from 'react';
import { Plus, RefreshCw, AlertTriangle, ClipboardList, MessageSquare, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { useFetch, apiPost, apiGet } from '../hooks/useApi';
import { useSocket } from '../hooks/useSocket';
import { StatusBadge, PriorityBadge, CategoryBadge } from '../components/StatusBadge';
import PhotoUpload from '../components/PhotoUpload';
import PhotoGallery from '../components/PhotoGallery';
import MessageThread from '../components/MessageThread';
import type { WorkOrder, Tenant, Photo, Message } from '../types';

const CATEGORIES = [
  { value: 'hvac', label: 'HVAC / Temperature' },
  { value: 'lighting', label: 'Lighting' },
  { value: 'plumbing', label: 'Plumbing' },
  { value: 'fire_system', label: 'Fire System' },
  { value: 'electrical', label: 'Electrical' },
  { value: 'general', label: 'General Maintenance' },
];

export default function TenantPortal() {
  const { data: tenants } = useFetch<Tenant[]>('/tenants');
  const [selectedTenantId, setSelectedTenantId] = useState<string>('');
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [expandedDetails, setExpandedDetails] = useState<Record<string, WorkOrder>>({});
  const [showNewForm, setShowNewForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', category: 'hvac', priority: 'normal', location: '', isEmergency: false
  });
  const [formError, setFormError] = useState<string | null>(null);
  const { joinOrder, leaveOrder, onNewMessage } = useSocket();

  const selectedTenant = tenants?.find(t => t.id === selectedTenantId);

  useEffect(() => {
    if (!selectedTenantId) return;
    setLoadingOrders(true);
    apiGet<WorkOrder[]>(`/work-orders?tenant_id=${selectedTenantId}`)
      .then(setOrders)
      .finally(() => setLoadingOrders(false));
  }, [selectedTenantId]);

  // Load full details when expanding
  useEffect(() => {
    if (!expandedId || expandedDetails[expandedId]) return;
    apiGet<WorkOrder>(`/work-orders/${expandedId}`).then(d => {
      setExpandedDetails(prev => ({ ...prev, [expandedId]: d }));
    });
    joinOrder(expandedId);
    return () => leaveOrder(expandedId);
  }, [expandedId]);

  // Real-time messages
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

  const submitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTenantId) return;
    setSubmitting(true);
    setFormError(null);
    try {
      const order = await apiPost<WorkOrder>('/work-orders', {
        tenant_id: selectedTenantId,
        title: form.title,
        description: form.description,
        category: form.isEmergency ? 'emergency' : form.category,
        priority: form.isEmergency ? 'emergency' : form.priority,
        location: form.location
      });
      setOrders(prev => [order, ...prev]);
      setShowNewForm(false);
      setForm({ title: '', description: '', category: 'hvac', priority: 'normal', location: '', isEmergency: false });
      setExpandedId(order.id);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Failed to submit');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tenant Portal</h1>
        <p className="text-gray-500 text-sm mt-1">Submit maintenance requests and track their status</p>
      </div>

      {/* Tenant Select */}
      <div className="card p-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">Select Your Account</label>
        <select
          value={selectedTenantId}
          onChange={e => setSelectedTenantId(e.target.value)}
          className="input"
        >
          <option value="">-- Select your unit --</option>
          {tenants?.map(t => (
            <option key={t.id} value={t.id}>{t.name} — Unit {t.unit}</option>
          ))}
        </select>
      </div>

      {selectedTenant && (
        <>
          {/* New Request Button */}
          <div className="flex justify-between items-center">
            <h2 className="font-semibold text-gray-800">Your Requests</h2>
            <button onClick={() => setShowNewForm(v => !v)} className="btn-primary text-sm">
              <Plus className="w-4 h-4" />
              New Request
            </button>
          </div>

          {/* New Request Form */}
          {showNewForm && (
            <div className="card p-5 border-2 border-brand-200">
              <h3 className="font-semibold mb-4 text-gray-800">Submit Maintenance Request</h3>
              <form onSubmit={submitOrder} className="space-y-4">
                {/* Emergency Toggle */}
                <div
                  className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer border-2 transition-colors ${
                    form.isEmergency ? 'bg-red-50 border-red-400' : 'bg-gray-50 border-gray-200'
                  }`}
                  onClick={() => setForm(f => ({ ...f, isEmergency: !f.isEmergency }))}
                >
                  <AlertTriangle className={`w-5 h-5 ${form.isEmergency ? 'text-red-600' : 'text-gray-400'}`} />
                  <div>
                    <p className={`font-medium text-sm ${form.isEmergency ? 'text-red-700' : 'text-gray-600'}`}>
                      {form.isEmergency ? 'EMERGENCY REQUEST — Management notified immediately' : 'Mark as Emergency'}
                    </p>
                    <p className="text-xs text-gray-500">Use for urgent safety issues (fire, flooding, gas leak, etc.)</p>
                  </div>
                  <input type="checkbox" checked={form.isEmergency} readOnly className="ml-auto" />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                  <input
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                    placeholder="e.g. HVAC not cooling, Unit 2A"
                    className="input"
                    required
                  />
                </div>

                {!form.isEmergency && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                    <select
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      className="input"
                    >
                      {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                  <textarea
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Describe the issue in detail..."
                    className="input min-h-[100px] resize-y"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
                  <input
                    value={form.location}
                    onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                    placeholder={`e.g. Unit ${selectedTenant.unit}, 3rd floor hallway`}
                    className="input"
                  />
                </div>

                {formError && <p className="text-red-600 text-sm">{formError}</p>}

                <div className="flex gap-3 pt-2">
                  <button type="submit" disabled={submitting} className={form.isEmergency ? 'btn-danger' : 'btn-primary'}>
                    {submitting ? 'Submitting...' : form.isEmergency ? '🚨 Submit Emergency' : 'Submit Request'}
                  </button>
                  <button type="button" onClick={() => setShowNewForm(false)} className="btn-secondary">Cancel</button>
                </div>
              </form>
            </div>
          )}

          {/* Orders List */}
          {loadingOrders ? (
            <div className="flex items-center justify-center py-12 text-gray-400">
              <RefreshCw className="w-5 h-5 animate-spin mr-2" />Loading...
            </div>
          ) : orders.length === 0 ? (
            <div className="card p-8 text-center text-gray-400">
              <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>No requests yet. Submit your first request above.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map(order => {
                const isExpanded = expandedId === order.id;
                const details = expandedDetails[order.id];
                return (
                  <div key={order.id} className={`card ${order.priority === 'emergency' ? 'ring-2 ring-red-400' : ''}`}>
                    <button
                      className="w-full text-left p-4 hover:bg-gray-50 transition-colors"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-900 truncate">{order.title}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {format(new Date(order.created_at), 'MMM d, yyyy')}
                          </p>
                          <div className="flex gap-1.5 mt-2 flex-wrap">
                            <StatusBadge status={order.status} />
                            <PriorityBadge priority={order.priority} />
                            <CategoryBadge category={order.category} />
                          </div>
                        </div>
                        {isExpanded ? <ChevronUp className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" /> : <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 mt-1" />}
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-gray-100 p-4 space-y-5">
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-1">Description</p>
                          <p className="text-sm text-gray-600">{order.description}</p>
                        </div>

                        {order.location && (
                          <div>
                            <p className="text-sm font-medium text-gray-700 mb-1">Location</p>
                            <p className="text-sm text-gray-600">{order.location}</p>
                          </div>
                        )}

                        {order.assigned_to && (
                          <div>
                            <p className="text-sm font-medium text-gray-700 mb-1">Assigned To</p>
                            <p className="text-sm text-gray-600">{order.assigned_to}</p>
                          </div>
                        )}

                        {/* Manager Response */}
                        {order.completion_message && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                            <p className="text-sm font-semibold text-green-800 mb-1">✓ Management Response</p>
                            <p className="text-sm text-green-700">{order.completion_message}</p>
                          </div>
                        )}

                        {/* Photos */}
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2">Photos</p>
                          {details?.photos && <PhotoGallery photos={details.photos} />}
                          {order.status !== 'closed' && (
                            <div className="mt-3">
                              <PhotoUpload
                                workOrderId={order.id}
                                uploadedBy="tenant"
                                onUploaded={(newPhotos) => {
                                  setExpandedDetails(prev => {
                                    const d = prev[order.id] || { ...order, photos: [], messages: [] };
                                    return { ...prev, [order.id]: { ...d, photos: [...(d.photos || []), ...newPhotos] } };
                                  });
                                }}
                              />
                            </div>
                          )}
                        </div>

                        {/* Messages */}
                        <div>
                          <p className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-1.5">
                            <MessageSquare className="w-4 h-4" />
                            Messages
                          </p>
                          <MessageThread
                            workOrderId={order.id}
                            messages={details?.messages || []}
                            currentUser={{ type: 'tenant', name: selectedTenant.name }}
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
        </>
      )}
    </div>
  );
}
