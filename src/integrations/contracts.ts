import type { IntegracionEstado } from '../types/tennis';

/**
 * Typed Integration Contracts (P20)
 * All adapters are explicitly non-connected demo stubs until external credentials
 * and server-side Cloudflare Workers bindings are evaluated and authorized.
 */

export interface PushNotificationAdapter {
  provider: 'Web Push / VAPID (Demo)';
  connected: false;
  sendDemoPreview(userId: string, title: string, body: string): { delivered: false; simulated: true };
}

export interface EmailAdapter {
  provider: 'Resend / MailChannels Worker (No conectado)';
  connected: false;
  formatPreview(to: string, subject: string): { queued: false; previewOnly: true };
}

export interface PaymentGatewayAdapter {
  provider: 'Yappy Comercial / Stripe / PagueloFacil (No conectado)';
  connected: false;
  simulateIntent(amountUSD: number, method: string): { mode: 'demo'; approved: boolean };
}

export interface CalendarExportAdapter {
  provider: 'ICS Standard RFC 5545 (Local)';
  connected: true;
  buildICS(title: string, dateISO: string, startHHMM: string, durationMin: number, location: string): string;
}

export interface SportsFeedAdapter {
  provider: 'ATP / WTA / ITF Feed (No conectado · Datos demo)';
  connected: false;
}

export interface WearableAdapter {
  provider: 'Apple Watch / Garmin Connect (No conectado)';
  connected: false;
}

export interface VideoAnalysisAdapter {
  provider: 'Video Externo Enlazado (Sin almacenamiento masivo)';
  connected: false;
}

export interface GenerativeAIAdapter {
  provider: 'Motor Reglas Deterministas Local (IA Generativa opcional futura)';
  connected: false;
  generateInsight(contextSummary: string): { source: 'rules-only'; note: string };
}

export const DEMO_INTEGRATION_STATUSES: IntegracionEstado[] = [
  {
    id: 'int_push',
    nombre: 'Notificaciones Push (PWA / VAPID)',
    categoria: 'Mensajería',
    estado: 'No conectado · Adaptador demo',
    contrato: 'PushNotificationAdapter',
    descripcion: 'Avisos internos simulados en app; requiere llaves VAPID en Cloudflare Workers para envío real.',
  },
  {
    id: 'int_email',
    nombre: 'Correo Transaccional',
    categoria: 'Mensajería',
    estado: 'No conectado · Adaptador demo',
    contrato: 'EmailAdapter',
    descripcion: 'Comprobantes y recordatorios simulados localmente sin envío SMTP real.',
  },
  {
    id: 'int_pagos',
    nombre: 'Pasarela de Pagos (Yappy / Tarjetas)',
    categoria: 'Pagos',
    estado: 'No conectado · Adaptador demo',
    contrato: 'PaymentGatewayAdapter',
    descripcion: 'Checkout simulado (aprobación/rechazo) sin cobros monetarios ni tarjetas reales.',
  },
  {
    id: 'int_cal',
    nombre: 'Exportación de Agenda (.ics)',
    categoria: 'Calendarios',
    estado: 'No conectado · Adaptador demo',
    contrato: 'CalendarExportAdapter',
    descripcion: 'Generación local de archivo .ics compatible con Google/Apple Calendar.',
  },
  {
    id: 'int_feeds',
    nombre: 'Feeds Oficiales ATP / WTA / ITF',
    categoria: 'Actualidad',
    estado: 'No conectado · Adaptador demo',
    contrato: 'SportsFeedAdapter',
    descripcion: 'Calendario editorial demo identificado; sin scraping ni feeds de pago.',
  },
  {
    id: 'int_wearable',
    nombre: 'Relojes Deportivos (Garmin / Apple)',
    categoria: 'Wearables',
    estado: 'No conectado · Adaptador demo',
    contrato: 'WearableAdapter',
    descripcion: 'Interfaz preparada; las horas deportivas se registran manualmente o desde partidos.',
  },
  {
    id: 'int_video',
    nombre: 'Análisis de Técnica por Video',
    categoria: 'Academia',
    estado: 'No conectado · Adaptador demo',
    contrato: 'VideoAnalysisAdapter',
    descripcion: 'Soporta enlaces externos autorizados; sin almacenamiento masivo de video en capa gratuita.',
  },
  {
    id: 'int_ai',
    nombre: 'IA Generativa Opcional (Coach)',
    categoria: 'Inteligencia',
    estado: 'No conectado · Adaptador demo',
    contrato: 'GenerativeAIAdapter',
    descripcion: 'Tennis Coach opera 100% con reglas deterministas sobre datos reales; sin APIs pagas.',
  },
];

export const demoGenerativeAIAdapter: GenerativeAIAdapter = {
  provider: 'Motor Reglas Deterministas Local (IA Generativa opcional futura)',
  connected: false,
  generateInsight(contextSummary: string) {
    return {
      source: 'rules-only',
      note: `Adaptador IA desconectado en modo demo. Contexto recibido (${contextSummary.length} caracteres).`,
    };
  },
};
