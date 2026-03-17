import React from 'react';
import { AlertTriangle, X } from 'lucide-react';
import type { EmergencyAlert } from '../hooks/useSocket';

interface Props {
  alerts: EmergencyAlert[];
  onDismiss: (index: number) => void;
}

export default function EmergencyBanner({ alerts, onDismiss }: Props) {
  if (alerts.length === 0) return null;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 flex flex-col gap-1 p-2">
      {alerts.map((alert, i) => (
        <div
          key={i}
          className="flex items-start gap-3 bg-red-600 text-white px-4 py-3 rounded-lg shadow-lg emergency-pulse"
        >
          <AlertTriangle className="w-5 h-5 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="font-bold text-sm">EMERGENCY ALERT</p>
            <p className="text-sm">{alert.message}</p>
          </div>
          <button
            onClick={() => onDismiss(i)}
            className="flex-shrink-0 hover:bg-red-700 rounded p-0.5 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
