import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import type { WorkOrder, Message } from '../types';

export interface EmergencyAlert {
  work_order?: WorkOrder;
  message: string;
  work_order_id?: string;
  msg?: Message;
}

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlert[]>([]);

  useEffect(() => {
    const socket = io(window.location.origin, { path: '/socket.io' });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('emergency_alert', (data: EmergencyAlert) => {
      setEmergencyAlerts(prev => [data, ...prev]);
      // Play audio alert if supported
      try {
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.frequency.value = 880;
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.5);
      } catch {}
    });

    socket.on('emergency_message', (data: { work_order_id: string; message: Message }) => {
      setEmergencyAlerts(prev => [{
        work_order_id: data.work_order_id,
        message: `Emergency message: ${data.message.message}`,
        msg: data.message
      }, ...prev]);
    });

    return () => { socket.disconnect(); };
  }, []);

  const joinOrder = useCallback((orderId: string) => {
    socketRef.current?.emit('join_order', orderId);
  }, []);

  const leaveOrder = useCallback((orderId: string) => {
    socketRef.current?.emit('leave_order', orderId);
  }, []);

  const onNewMessage = useCallback((handler: (msg: Message) => void) => {
    socketRef.current?.on('new_message', handler);
    return () => { socketRef.current?.off('new_message', handler); };
  }, []);

  const dismissAlert = useCallback((index: number) => {
    setEmergencyAlerts(prev => prev.filter((_, i) => i !== index));
  }, []);

  return { connected, emergencyAlerts, joinOrder, leaveOrder, onNewMessage, dismissAlert };
}
