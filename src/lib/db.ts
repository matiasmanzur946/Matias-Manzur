import Dexie, { type Table } from 'dexie';

export type TaskType = 'preparacion_suelo' | 'plantacion_mecanizada' | 'cosecha';

export interface MasterRecord {
  id?: number;
  type: 'operador' | 'lote' | 'tractor' | 'implemento' | 'maquina';
  value: string;
}

export interface SupervisionRecord {
  id?: number;
  taskType: TaskType;
  supervisor: string;
  operator: string; // Quién hizo la labor
  lote: string;     // Lote supervisado
  tractor: string;  
  implemento: string; 
  maquina: string; 
  date: string;     // ISO timestamp
  location: { lat: number; lng: number } | null;
  
  velocidad?: string;
  superficie?: string;
  
  // Specific quality metrics can be stored here flexibly
  calidad: Record<string, string | number | boolean>;
  calidadAprobada?: boolean;
  alertas?: string[];
  
  parada_tiempo?: number; // en minutos
  parada_causa?: 'lluvia' | 'rotura' | 'traslado';
  
  notes: string;
  synced: boolean;
}

export class AgroDatabase extends Dexie {
  records!: Table<SupervisionRecord, number>;
  masterData!: Table<MasterRecord, number>;

  constructor() {
    super('AgroControlDB');
    this.version(1).stores({
      records: '++id, taskType, supervisor, operator, date, synced, lote'
    });
    this.version(2).stores({
      masterData: '++id, type, value'
    });
    this.version(3).stores({
        records: '++id, taskType, supervisor, operator, date, synced, lote'
      });
  }
}

export const db = new AgroDatabase();
