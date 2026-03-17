import React, { useState, useRef, useEffect } from 'react';
import { Send, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';
import { apiPost } from '../hooks/useApi';
import type { Message } from '../types';

interface Props {
  workOrderId: string;
  messages: Message[];
  currentUser: { type: 'tenant' | 'manager'; name: string };
  onNewMessage: (msg: Message) => void;
}

export default function MessageThread({ workOrderId, messages, currentUser, onNewMessage }: Props) {
  const [text, setText] = useState('');
  const [isEmergency, setIsEmergency] = useState(false);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const msg = await apiPost<Message>(`/work-orders/${workOrderId}/messages`, {
        sender_type: currentUser.type,
        sender_name: currentUser.name,
        message: text.trim(),
        is_emergency: isEmergency
      });
      onNewMessage(msg);
      setText('');
      setIsEmergency(false);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
        {messages.length === 0 && (
          <p className="text-gray-400 text-sm text-center py-4">No messages yet.</p>
        )}
        {messages.map(msg => {
          const isOwn = msg.sender_type === currentUser.type;
          return (
            <div key={msg.id} className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                msg.is_emergency
                  ? 'bg-red-100 border border-red-300'
                  : isOwn
                    ? 'bg-brand-600 text-white'
                    : 'bg-gray-100 text-gray-800'
              }`}>
                <div className="flex items-center gap-1 mb-0.5">
                  {msg.is_emergency && <AlertTriangle className="w-3 h-3 text-red-600" />}
                  <span className={`text-xs font-medium ${isOwn && !msg.is_emergency ? 'text-brand-100' : 'text-gray-500'}`}>
                    {msg.sender_name} · {msg.sender_type === 'manager' ? 'Manager' : 'Tenant'}
                  </span>
                </div>
                <p className="text-sm">{msg.message}</p>
                <p className={`text-xs mt-0.5 ${isOwn && !msg.is_emergency ? 'text-brand-200' : 'text-gray-400'}`}>
                  {format(new Date(msg.created_at), 'MMM d, h:mm a')}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="space-y-2">
        {currentUser.type === 'tenant' && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={e => setIsEmergency(e.target.checked)}
              className="rounded text-red-600"
            />
            <span className="text-red-600 font-medium flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" />
              Mark as Emergency
            </span>
          </label>
        )}
        <div className="flex gap-2">
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={isEmergency ? 'Describe the emergency...' : 'Type a message...'}
            className={`input flex-1 ${isEmergency ? 'border-red-400 focus:ring-red-500' : ''}`}
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className={isEmergency ? 'btn-danger' : 'btn-primary'}
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
