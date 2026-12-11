 import { useState, useCallback, useEffect, useRef } from 'react';
 import { supabase } from '@/integrations/supabase/client';
 import type { Json } from '@/integrations/supabase/types';
 import { useAuthContext } from '@/contexts/AuthContext';
 import { logger } from '@/lib/logger';
 
 export type WidgetId = 
   | 'stats' 
   | 'active-calls' 
   | 'call-volume' 
   | 'queue-status' 
   | 'callbacks' 
   | 'supervisor' 
   | 'recent-calls' 
   | 'agents-list';
 
 export interface WidgetLayout {
   id: WidgetId;
   visible: boolean;
 }
 
 const DEFAULT_LAYOUT: WidgetLayout[] = [
   { id: 'stats', visible: true },
   { id: 'active-calls', visible: true },
   { id: 'call-volume', visible: true },
   { id: 'queue-status', visible: true },
   { id: 'callbacks', visible: true },
   { id: 'supervisor', visible: true },
   { id: 'recent-calls', visible: true },
   { id: 'agents-list', visible: true },
 ];
 
 const STORAGE_KEY = 'voip-dashboard-layout';
 
 export function useDashboardLayout() {
   const { user } = useAuthContext();
   const [layout, setLayout] = useState<WidgetLayout[]>(() => {
     try {
       const saved = localStorage.getItem(STORAGE_KEY);
       if (!saved) return DEFAULT_LAYOUT;
       const parsed = JSON.parse(saved);
       return Array.isArray(parsed) ? parsed : DEFAULT_LAYOUT;
     } catch {
       return DEFAULT_LAYOUT;
     }
   });
   const [isEditing, setIsEditing] = useState(false);
   // localStorage pinta a tela na hora; o banco e a fonte entre dispositivos
   // e so sobrescreve o estado local depois que a resposta chega.
   const hasSyncedFromRemote = useRef(false);
 
   const saveLayout = useCallback((newLayout: WidgetLayout[]) => {
     setLayout(newLayout);
     localStorage.setItem(STORAGE_KEY, JSON.stringify(newLayout));
     if (user) {
       supabase
         .from('user_preferences')
         .upsert({ user_id: user.id, dashboard_layout: newLayout as unknown as Json }, { onConflict: 'user_id' })
         .then(({ error }) => {
           if (error) logger.error('Erro ao salvar layout do dashboard:', error);
         });
     }
   }, [user]);
 
   useEffect(() => {
     if (!user || hasSyncedFromRemote.current) return;
     hasSyncedFromRemote.current = true;
     supabase
       .from('user_preferences')
       .select('dashboard_layout')
       .eq('user_id', user.id)
       .maybeSingle()
       .then(({ data, error }) => {
         if (error) {
           logger.error('Erro ao carregar layout do dashboard:', error);
           return;
         }
         const remoteLayout = (data as { dashboard_layout: WidgetLayout[] | null } | null)?.dashboard_layout;
         if (Array.isArray(remoteLayout) && remoteLayout.length > 0) {
           setLayout(remoteLayout);
           localStorage.setItem(STORAGE_KEY, JSON.stringify(remoteLayout));
         }
       });
   }, [user]);
 
   const resetLayout = useCallback(() => {
     saveLayout(DEFAULT_LAYOUT);
   }, [saveLayout]);
 
   const toggleWidget = useCallback((id: WidgetId) => {
     const newLayout = layout.map(w => 
       w.id === id ? { ...w, visible: !w.visible } : w
     );
     saveLayout(newLayout);
   }, [layout, saveLayout]);
 
   return {
     layout,
     isEditing,
     setIsEditing,
     saveLayout,
     resetLayout,
     toggleWidget,
   };
 }