import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import React, { useState, useEffect } from 'react';
import { db, TaskType, SupervisionRecord, MasterRecord } from './lib/db';
import { Home, ClipboardList, FileBarChart, MapPin, Plus, Save, Download, Settings, Trash, Map as MapIcon } from 'lucide-react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import Papa from 'papaparse';
import clsx from 'clsx';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

import iconMarker from 'leaflet/dist/images/marker-icon.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: iconMarker,
  iconRetinaUrl: iconRetina,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Views available
type ViewState = 'home' | 'form' | 'reports' | 'map' | 'config';

const TASK_LABELS: Record<TaskType, string> = {
  preparacion_suelo: 'Preparación de Suelo',
  plantacion_mecanizada: 'Plantación Mecanizada',
  cosecha: 'Cosecha de Caña',
};

export default function App() {
  const [currentView, setCurrentView] = useState<ViewState>('home');
  const [selectedTask, setSelectedTask] = useState<TaskType | null>(null);

  useEffect(() => {
    const seedDB = async () => {
      try {
        const lotesCount = await db.masterData.where('type').equals('lote').count();
        if (lotesCount === 0) {
          const lotes = [
            "7 Quebrachos 1", "7 Quebrachos", "Budeguer", "Colonia 1", "Control Union", 
            "Cruz del Norte", "El Bracho - Apud", "El Suri", "El Triagulo - R Avellaneda", 
            "Ercilia 1", "Ercilia 2", "Ercilia 3", "Farhat 1", "Farhat 2", "Farhat 3", 
            "La Cruz", "La Loba 1", "La Loba 2", "La Loba 3", "La Loba 4", "La Loba 5", 
            "La Loba 6", "La Loba 7", "La Virginia", "Las Cejas", "Lopez Dominguez", 
            "Los Pereyra", "Palomares 1", "Palomares 2", "Palomares 3", "Palomares 4", 
            "Porceles 1", "Porceles 2", "Porceles 3", "San Agustin", "San Alberto 1", 
            "San Alberto 2", "San Alberto 3", "San Andres 1", "San Andres 2", "San Andres 3", 
            "San Andres 5", "San Andres 6", "San Felipe", "San Jose", "Santa Lucia", 
            "Sarita 1", "Sarita 2", "Sarita 3", "Sarita 4", "Sarita 5", "Tala Pozo", 
            "Taruca Pampa 1", "Taruca Pampa 3"
          ];
          const records = lotes.map(l => ({ type: 'lote' as const, value: l }));
          await db.masterData.bulkAdd(records);
        }
      } catch (err) {
        console.error("Error seeding DB", err);
      }
    };
    seedDB();
  }, []);

  const startNewTask = (task: TaskType) => {
    setSelectedTask(task);
    setCurrentView('form');
  };

  return (
    <div className="min-h-screen bg-theme-bg flex flex-col font-sans text-theme-ink pb-20">
      {/* Header */}
      <header className="glass-panel text-theme-ink h-20 border-b border-theme-line px-6 sticky top-0 z-10 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <img src="/logo.png" className="h-12 w-auto" alt="Los Cevilares Logo" />
          <div>
            <h1 className="text-[18px] font-bold tracking-tight uppercase leading-none text-theme-accent">Surcagro</h1>
            <p className="text-[10px] opacity-70 font-mono mt-1 tracking-[0.2em] text-theme-light">LOS CEVILARES S.A.</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-bold text-theme-accent uppercase tracking-wider bg-theme-accent-soft px-4 py-1.5 rounded-full border border-theme-accent/10">
          <div className="w-2 h-2 rounded-full bg-theme-accent" />
          <span>Online</span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 max-w-2xl mx-auto w-full">
        {currentView === 'home' && <HomeView onNewTask={startNewTask} />}
        {currentView === 'form' && selectedTask && (
          <TaskForm 
            taskType={selectedTask} 
            onClose={() => setCurrentView('home')} 
          />
        )}
        {currentView === 'reports' && <ReportsView />}
        {currentView === 'map' && <MapView />}
        {currentView === 'config' && <ConfigView />}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full glass-panel border-t border-theme-line flex justify-around py-3 px-2 pb-safe z-10">
        <button 
          onClick={() => setCurrentView('home')}
          className={`flex flex-col items-center py-2 px-6 rounded transition-colors ${currentView === 'home' || currentView === 'form' ? 'bg-theme-accent text-white font-semibold opacity-100' : 'text-theme-ink opacity-70'}`}
        >
          <Home className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Inicio</span>
        </button>
        <button 
          onClick={() => setCurrentView('reports')}
          className={`flex flex-col items-center py-2 px-6 rounded transition-colors ${currentView === 'reports' ? 'bg-theme-accent text-white font-semibold opacity-100' : 'text-theme-ink opacity-70'}`}
        >
          <FileBarChart className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Reportes</span>
        </button>
        <button 
          onClick={() => setCurrentView('map')}
          className={`flex flex-col items-center py-2 px-6 rounded transition-colors ${currentView === 'map' ? 'bg-theme-accent text-white font-semibold opacity-100' : 'text-theme-ink opacity-70'}`}
        >
          <MapIcon className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Mapa</span>
        </button>
        <button 
          onClick={() => setCurrentView('config')}
          className={`flex flex-col items-center py-2 px-6 rounded transition-colors ${currentView === 'config' ? 'bg-theme-accent text-white font-semibold opacity-100' : 'text-theme-ink opacity-70'}`}
        >
          <Settings className="w-5 h-5 mb-1" />
          <span className="text-[10px] uppercase font-bold tracking-widest">Ajustes</span>
        </button>
      </nav>
    </div>
  );
}

// -------------------------------------------------------------
// HOME VIEW
// -------------------------------------------------------------
function HomeView({ onNewTask }: { onNewTask: (task: TaskType) => void }) {
  const recentRecords = useLiveQuery(
    () => db.records.orderBy('date').reverse().limit(5).toArray()
  );

  return (
    <div className="space-y-6">
      <section className="bg-white rounded-2xl border border-theme-line shadow-sm overflow-hidden mb-6">
        <div className="p-5 border-b border-theme-line bg-gray-50/50">
          <h2 className="text-[12px] text-gray-500 uppercase tracking-widest font-bold">Nueva Supervisión</h2>
        </div>
        <div className="divide-y divide-theme-line">
          {(Object.keys(TASK_LABELS) as TaskType[]).map((task) => (
            <button
              key={task}
              onClick={() => onNewTask(task)}
              className="flex items-center gap-4 p-5 hover:bg-gray-50 transition-colors active:bg-gray-100 text-left w-full"
            >
              <div className="text-theme-accent flex-shrink-0 bg-green-50 p-2 rounded-xl">
                <ClipboardList className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[14px] font-semibold text-theme-ink">{TASK_LABELS[task]}</h3>
                <p className="text-[12px] text-gray-500 mt-0.5">Registrar calidad de labor</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-theme-panel border border-theme-line flex flex-col">
        <div className="p-4 border-b border-theme-line flex justify-between items-center">
          <h2 className="text-[11px] text-gray-500 uppercase tracking-widest font-bold">Registros Recientes</h2>
        </div>
        {recentRecords === undefined ? (
          <p className="p-4 text-theme-ink font-mono text-xs opacity-70">Cargando...</p>
        ) : recentRecords.length === 0 ? (
          <div className="p-8 text-center bg-gray-50">
            <ClipboardList className="w-8 h-8 text-gray-400 mx-auto mb-3" />
            <p className="font-mono text-xs text-gray-500">No hay reportes recientes registrados.</p>
          </div>
        ) : (
          <div className="divide-y divide-theme-line flex flex-col">
            {recentRecords.map(record => (
              <div key={record.id} className="p-4 hover:bg-gray-50">
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                    {TASK_LABELS[record.taskType]}
                  </span>
                  <span className="text-[10px] font-mono text-gray-500 uppercase">
                    {format(new Date(record.date), "dd MMM HH:mm", { locale: es })}
                  </span>
                </div>
                <div className="text-xs text-gray-600 mb-3 grid grid-cols-2 gap-2">
                  <div className="flex flex-col border-l-2 border-theme-accent pl-2">
                    <span className="text-[10px] text-gray-400 mb-1">Lote</span>
                    <span className="font-mono text-theme-ink">{record.lote}</span>
                  </div>
                  <div className="flex flex-col border-l-2 border-theme-accent pl-2">
                    <span className="text-[10px] text-gray-400 mb-1">Operador</span>
                    <span className="font-mono text-theme-ink">{record.operator}</span>
                  </div>
                </div>
                {record.location && (
                  <div className="flex items-center text-[10px] font-mono text-theme-ink bg-gray-100 w-fit px-2 py-1 rounded">
                    <MapPin className="w-3 h-3 mr-1" />
                    <span>GPS Signal (RTK)</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

// -------------------------------------------------------------
// TASK FORM VIEW
// -------------------------------------------------------------
function TaskForm({ taskType, onClose }: { taskType: TaskType; onClose: () => void }) {
  const masterData = useLiveQuery(() => db.masterData.toArray()) || [];
  
  const operadores = masterData.filter(d => d.type === 'operador').map(d => d.value);
  const lotes = masterData.filter(d => d.type === 'lote').map(d => d.value);
  const tractores = masterData.filter(d => d.type === 'tractor').map(d => d.value);
  const implementos = masterData.filter(d => d.type === 'implemento').map(d => d.value);
  const maquinas = masterData.filter(d => d.type === 'maquina').map(d => d.value);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [evaluation, setEvaluation] = useState<{aprobado: boolean, alertas: string[]}>({ aprobado: true, alertas: [] });

  const [formData, setFormData] = useState<Partial<SupervisionRecord>>({
    taskType,
    supervisor: '',
    operator: '',
    lote: '',
    tractor: '',
    implemento: '',
    maquina: '',
    velocidad: '',
    superficie: '',
    notes: '',
    calidad: {},
    location: null,
  });

  const handleInputChange = (field: string, value: any, isQualityStr = false) => {
    if (isQualityStr) {
      setFormData(prev => ({
        ...prev,
        calidad: { ...(prev.calidad || {}), [field]: value }
      }));
    } else {
      if (field === 'parada_tiempo') {
         const num = parseInt(value);
         setFormData(prev => ({ ...prev, [field]: isNaN(num) ? undefined : num }));
      } else {
         setFormData(prev => ({ ...prev, [field]: value }));
      }
    }
  };

  const captureGPS = () => {
    setGpsLoading(true);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setFormData(prev => ({
            ...prev,
            location: {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            }
          }));
          setGpsLoading(false);
        },
        (error) => {
          console.error("GPS Error", error);
          alert('Error al obtener GPS. Asegúrese de dar permisos.');
          setGpsLoading(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    } else {
      alert('Geolocalización no soportada en este navegador.');
      setGpsLoading(false);
    }
  };

  const evaluateQuality = () => {
    const alerts: string[] = [];
    const v = parseFloat(formData.velocidad || '0');
    
    if (v > 0) {
      if (taskType === 'cosecha') {
        if (v < 4 || v > 6) alerts.push("Velocidad de cosecha fuera de rango (Óptimo: 4-6 km/h).");
      } else {
        if (v > 9) alerts.push("Velocidad de operación muy alta (Máx: 9 km/h). Riesgo de mala roturación.");
      }
    }

    if (taskType === 'preparacion_suelo') {
      const hum = formData.calidad?.humedad;
      if (hum === 'Húmedo' || hum === 'Saturado') alerts.push("Humedad excesiva. Las labores causarán compactación severa.");
      const prof = parseFloat((formData.calidad?.profundidad as string) || '0');
      if (prof > 0 && prof < 15) alerts.push("Labor muy superficial (< 15cm). Revisar profundidad requerida.");
    }
    
    if (taskType === 'plantacion_mecanizada') {
      const dens = parseFloat((formData.calidad?.densidad as string) || '0');
      if (dens > 0 && (dens < 9 || dens > 20)) alerts.push("Densidad fuera de rango (Óptimo: 9-20 yemas/m).");
      const prof = parseFloat((formData.calidad?.profundidad_surco as string) || '0');
      if (prof > 0 && (prof < 20 || prof > 35)) alerts.push("Profundidad de surco fuera de rango (Óptimo: 20-35 cm).");
      const largo = parseFloat((formData.calidad?.largo_estaca as string) || '0');
      if (largo > 0 && (largo < 20 || largo > 35)) alerts.push("Largo de estacas fuera de rango (Óptimo: 20-35 cm).");
      const tape = parseFloat((formData.calidad?.tape as string) || '0');
      if (tape > 0 && (tape < 5 || tape > 20)) alerts.push("Grosor de tape inadecuado (Rango: 5-20 cm).");
    }

    if (taskType === 'cosecha') {
      const alt = parseFloat((formData.calidad?.altura_corte as string) || '0');
      if (alt > 5) alerts.push("Corte basal muy alto. Pérdida significativa de azúcar.");
      const per = parseFloat((formData.calidad?.perdidas as string) || '0');
      if (per > 1500) alerts.push("Pérdidas de materia prima elevadas (> 2.5% est).");
      const trash = parseFloat((formData.calidad?.trash_percent as string) || '0');
      if (trash > 7) alerts.push("Contenido de Materia Extraña (Trash) excede límite tolerable del 7%.");
    }

    setEvaluation({ aprobado: alerts.length === 0, alertas: alerts });
    setShowModal(true);
  };

  const confirmSave = async () => {
    setIsSubmitting(true);
    
    try {
      const record: SupervisionRecord = {
        taskType: formData.taskType as TaskType,
        supervisor: formData.supervisor || 'Anónimo',
        operator: formData.operator || 'Desconocido',
        lote: formData.lote || 'Sin Lote',
        tractor: formData.tractor || 'N/A',
        implemento: formData.implemento || 'N/A',
        maquina: formData.maquina || 'N/A',
        date: new Date().toISOString(),
        location: formData.location || null,
        calidad: formData.calidad || {},
        velocidad: formData.velocidad || '',
        superficie: formData.superficie || '',
        notes: formData.notes || '',
        parada_tiempo: formData.parada_tiempo,
        parada_causa: formData.parada_causa as 'lluvia' | 'rotura' | 'traslado',
        calidadAprobada: evaluation.aprobado,
        alertas: evaluation.alertas,
        synced: false
      };

      await db.records.add(record);
      alert('¡Registro guardado localmente con éxito!');
      onClose();
    } catch (err) {
      console.error(err);
      alert('Error al guardar el registro.');
    } finally {
      setIsSubmitting(false);
      setShowModal(false);
    }
  };

  const handleInitialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    evaluateQuality();
  };

  return (
    <div className="bg-theme-panel border border-theme-line flex flex-col relative">
      {/* Modal Reporte Calidad */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm overflow-hidden flex flex-col">
            <div className={`p-4 border-b ${evaluation.aprobado ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <h3 className={`font-bold text-center uppercase tracking-wider ${evaluation.aprobado ? 'text-green-800' : 'text-red-800'}`}>
                {evaluation.aprobado ? 'Labor Aprobada' : '¡Alertas de Calidad!'}
              </h3>
            </div>
            <div className="p-5 font-mono text-xs text-theme-ink">
              {evaluation.aprobado ? (
                <p className="text-center text-gray-600">Todos los parámetros medidos están dentro de los estándares recomendados.</p>
              ) : (
                <ul className="list-disc pl-4 space-y-2 text-red-700">
                  {evaluation.alertas.map((al, idx) => (
                    <li key={idx}>{al}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="p-4 bg-gray-50 flex justify-end gap-3 border-t border-theme-line">
              <button 
                type="button" 
                onClick={() => setShowModal(false)}
                className="px-4 py-2 border border-theme-line bg-white text-theme-ink text-xs font-bold uppercase cursor-pointer hover:bg-gray-100"
              >
                Revisar
              </button>
              <button 
                type="button" 
                onClick={confirmSave}
                disabled={isSubmitting}
                className={`px-4 py-2 text-white border text-xs font-bold uppercase cursor-pointer transition-colors ${
                  evaluation.aprobado ? 'bg-green-700 hover:bg-green-800 border-green-800' : 'bg-red-600 hover:bg-red-700 border-red-800'
                }`}
              >
                {isSubmitting ? 'Guardando...' : 'Confirmar Reporte'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 border-b border-theme-line flex justify-between items-center bg-gray-50">
        <h2 className="text-[11px] text-gray-500 uppercase tracking-widest font-bold">{TASK_LABELS[taskType]}</h2>
        <button type="button" onClick={onClose} className="text-[11px] font-mono font-bold uppercase text-theme-ink opacity-70 hover:opacity-100 cursor-pointer">Cerrar [X]</button>
      </div>

      <form onSubmit={handleInitialSubmit} className="p-5 space-y-6">
        {/* IDENTIFICATION TABS */}
        <div className="space-y-4 pb-5 border-b border-theme-line">
          <h3 className="text-[11px] text-gray-400 uppercase tracking-widest font-bold border-l-2 border-theme-accent pl-2">Identificación</h3>
          
          <div className="grid grid-cols-2 gap-3">
            <SelectField label="Supervisor" options={['René Abregú', 'Cesar Paz', 'Julio Alderetes']} value={formData.supervisor} onChange={(v: string) => handleInputChange('supervisor', v)} required />
            <AutocompleteField label="Resp/Operador" options={operadores} value={formData.operator} onChange={(v: string) => handleInputChange('operator', v)} required />
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <AutocompleteField label="Lote" options={lotes} value={formData.lote} placeholder="Ej: Lote 14B" onChange={(v: string) => handleInputChange('lote', v)} required />
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={captureGPS}
                disabled={gpsLoading}
                className={clsx(
                  "flex items-center justify-center gap-2 w-full p-2 border border-theme-line text-[11px] font-mono font-bold uppercase transition-colors cursor-pointer text-center",
                  formData.location 
                    ? "bg-green-100 text-green-900 border-green-300" 
                    : "bg-gray-100 text-theme-ink hover:bg-gray-200"
                )}
              >
                <MapPin className="w-3 h-3" />
                {gpsLoading ? 'Ubicando...' : formData.location ? 'Guardado' : 'Link GPS'}
              </button>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Tiempo de Parada (min)" type="number" value={formData.parada_tiempo} onChange={(v: string) => handleInputChange('parada_tiempo', parseInt(v))} />
            <SelectField
              label="Causa Parada"
              options={['lluvia', 'rotura', 'traslado']}
              value={formData.parada_causa}
              onChange={(v: string) => handleInputChange('parada_causa', v)}
            />
          </div>
        </div>

        <div className="space-y-4 pb-5 border-b border-theme-line">
          <h3 className="text-[11px] text-gray-400 uppercase tracking-widest font-bold border-l-2 border-theme-accent pl-2">Maquinaria</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <AutocompleteField label="Tractor" options={tractores} value={formData.tractor} onChange={(v: string) => handleInputChange('tractor', v)} />
            <AutocompleteField label="Implemento" options={implementos} value={formData.implemento} onChange={(v: string) => handleInputChange('implemento', v)} />
            {taskType === 'cosecha' && (
              <AutocompleteField label="Máquina" options={maquinas} value={formData.maquina} onChange={(v: string) => handleInputChange('maquina', v)} />
            )}
          </div>
        </div>

        <div className="space-y-4 pb-5 border-b border-theme-line">
          <h3 className="text-[11px] text-gray-400 uppercase tracking-widest font-bold border-l-2 border-theme-accent pl-2">Métricas Operativas</h3>
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Velocidad (km/h)" type="number" step="0.1" value={formData.velocidad} onChange={(v: string) => handleInputChange('velocidad', v)} />
            <InputField label="Superficie (ha)" type="number" step="0.1" value={formData.superficie} onChange={(v: string) => handleInputChange('superficie', v)} />
          </div>
        </div>

        {/* QUALITY MEASUREMENTS */}
        <div className="space-y-4 pb-5 border-b border-theme-line">
          <h3 className="text-[11px] text-gray-400 uppercase tracking-widest font-bold border-l-2 border-theme-accent pl-2">Controles de Calidad</h3>
          <div className="grid grid-cols-1 gap-4 bg-gray-50 border border-theme-line p-4">
            {taskType === 'preparacion_suelo' && (
              <>
                <InputField label="Profundidad Media (cm)" type="number" value={formData.calidad?.profundidad} onChange={(v: string) => handleInputChange('profundidad', v, true)} />
                <InputField label="Tamaño Terrón Predominante" placeholder="Ej: < 5cm" value={formData.calidad?.terron} onChange={(v: string) => handleInputChange('terron', v, true)} />
                <SelectField label="Nivel de Humedad" options={['Seco', 'Óptimo', 'Húmedo', 'Saturado']} value={formData.calidad?.humedad} onChange={(v: string) => handleInputChange('humedad', v, true)} />
              </>
            )}
            
            {taskType === 'plantacion_mecanizada' && (
              <>
                <InputField label="Densidad (Yemas/metro)" type="number" value={formData.calidad?.densidad} onChange={(v: string) => handleInputChange('densidad', v, true)} />
                <InputField label="Profundidad Surco (cm)" type="number" value={formData.calidad?.profundidad_surco} onChange={(v: string) => handleInputChange('profundidad_surco', v, true)} />
                <InputField label="Largo Estacas (cm)" type="number" value={formData.calidad?.largo_estaca} onChange={(v: string) => handleInputChange('largo_estaca', v, true)} />
                <InputField label="Tape (cm de tierra)" type="number" value={formData.calidad?.tape} onChange={(v: string) => handleInputChange('tape', v, true)} />
                <div className="grid grid-cols-2 gap-3 col-span-2 mt-2 pt-2 border-t border-theme-line">
                  <InputField label="Yemas Totales" type="number" value={formData.calidad?.yemas_totales} onChange={(v: string) => handleInputChange('yemas_totales', v, true)} />
                  <InputField label="Yemas Viables" type="number" value={formData.calidad?.yemas_viables} onChange={(v: string) => handleInputChange('yemas_viables', v, true)} />
                  <InputField label="Yemas Daño Mecánico" type="number" value={formData.calidad?.yemas_danio_mecanico} onChange={(v: string) => handleInputChange('yemas_danio_mecanico', v, true)} />
                  <InputField label="Yemas Daño Plagas" type="number" value={formData.calidad?.yemas_danio_plagas} onChange={(v: string) => handleInputChange('yemas_danio_plagas', v, true)} />
                  {formData.calidad?.yemas_totales && formData.calidad?.yemas_viables && (
                    <div className="col-span-2 text-center text-xs font-mono font-bold text-theme-accent bg-green-50 p-2 rounded">
                      % Viabilidad: {((Number(formData.calidad.yemas_viables) / Number(formData.calidad.yemas_totales)) * 100).toFixed(1)}%
                    </div>
                  )}
                </div>
              </>
            )}

            {taskType === 'cosecha' && (
              <>
                <InputField label="Altura de Corte (cm)" type="number" onChange={(v: string) => handleInputChange('altura_corte', v, true)} />
                <InputField label="Pérdidas Visibles (kg/ha است.)" type="number" onChange={(v: string) => handleInputChange('perdidas', v, true)} />
                <InputField label="Materia Extraña - Trash (%)" type="number" onChange={(v: string) => handleInputChange('trash_percent', v, true)} />
              </>
            )}
          </div>
        </div>

        <div className="space-y-3">
          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">Observaciones Generales</label>
          <textarea 
            className="w-full p-3 bg-white border border-theme-line font-mono text-xs focus:ring-1 focus:ring-theme-accent outline-none"
            rows={3}
            value={formData.notes}
            onChange={e => handleInputChange('notes', e.target.value)}
            placeholder="Anotaciones sobre el terreno, roturas..."
          />
        </div>

        <button 
          type="submit" 
          disabled={isSubmitting}
          className="w-full bg-theme-accent hover:bg-green-800 text-white font-mono text-xs font-bold py-3 px-4 border border-green-900 transition-colors flex justify-center items-center gap-2 mt-6 uppercase tracking-widest cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {isSubmitting ? 'Guardando...' : 'COMMIT -> LOCAL DB'}
        </button>
      </form>
    </div>
  );
}

// -------------------------------------------------------------
// REPORTS VIEW
// -------------------------------------------------------------
function ReportsView() {
  const records = useLiveQuery(() => db.records.orderBy('date').reverse().toArray());
  const todayStr = format(new Date(), 'yyyy-MM-dd');
  
  const [filterStr, setFilterStr] = useState(todayStr);

  const filteredRecords = records?.filter(r => r.date.startsWith(filterStr)) || [];
  
  const totalSuperficie = filteredRecords.reduce((acc, r) => acc + (parseFloat(r.superficie || '0') || 0), 0);

  // Calculate quality distribution
  let countBueno = 0;
  let countRegular = 0;
  let countMalo = 0;

  filteredRecords.forEach(r => {
    const alertsCount = (r.alertas || []).length;
    if (alertsCount === 0) {
      countBueno++;
    } else if (alertsCount === 1) {
      countRegular++;
    } else {
      countMalo++;
    }
  });

  const totalRecords = filteredRecords.length;
  const pctBueno = totalRecords > 0 ? (countBueno / totalRecords) * 100 : 0;
  const pctRegular = totalRecords > 0 ? (countRegular / totalRecords) * 100 : 0;
  const pctMalo = totalRecords > 0 ? (countMalo / totalRecords) * 100 : 0;

  const exportCSV = () => {
    if (!filteredRecords || filteredRecords.length === 0) {
      alert("No hay registros para exportar en esta fecha");
      return;
    }

    const flatData = filteredRecords.map(r => ({
      ID: r.id,
      Fecha: format(new Date(r.date), "yyyy-MM-dd HH:mm", { locale: es }),
      Labor: TASK_LABELS[r.taskType],
      Supervisor: r.supervisor,
      Operador: r.operator,
      Lote: r.lote,
      Latitud: r.location?.lat || '',
      Longitud: r.location?.lng || '',
      Tractor: r.tractor,
      Implemento: r.implemento,
      Maquina: r.maquina,
      Velocidad: r.velocidad,
      Superficie: r.superficie,
      ...r.calidad, // spread all quality attributes horizontally
      Aprobado: r.calidadAprobada ? 'SI' : 'NO',
      Alertas: (r.alertas || []).join('; '),
      Observaciones: r.notes
    }));

    const csv = Papa.unparse(flatData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Reporte_Surcagro_${filterStr}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const exportPDF = async () => {
    if (!filteredRecords || filteredRecords.length === 0) {
      alert("No hay registros para exportar");
      return;
    }
    const doc = new jsPDF();
    
    // Add Logo
    try {
      const response = await fetch('/logo.png');
      if (response.ok) {
        const blob = await response.blob();
        const reader = new FileReader();
        const base64 = await new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        doc.addImage(base64, 'PNG', 10, 10, 20, 20);
      }
    } catch (e) {
      console.warn("Logo not found, skipping");
    }

    doc.setFontSize(20);
    doc.text('SURCAGRO', 40, 20);
    doc.setFontSize(14);
    doc.text('Reporte Diario de Labores', 40, 28);
    doc.setFontSize(10);
    doc.text(`Fecha: ${filterStr}`, 40, 34);

    const tableData = filteredRecords.map(r => [
      format(new Date(r.date), "HH:mm"),
      TASK_LABELS[r.taskType],
      r.lote,
      r.operator,
      r.superficie || '0',
      r.calidadAprobada ? 'Cumple' : 'No Cumple',
      r.alertas && r.alertas.length > 0 ? r.alertas.join(", ") : "OK",
      r.parada_tiempo ? `${r.parada_tiempo} min (${r.parada_causa})` : '-'
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['Hora', 'Labor', 'Lote', 'Operador', 'Sup (ha)', 'Calidad', 'Motivo/Obs', 'Parada']],
      body: tableData,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [22, 101, 52] }, // Matching theme-accent (Green 800)
    });

    doc.save(`Reporte_Surcagro_${filterStr}.pdf`);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-4 px-1">
        <div>
          <h2 className="text-lg font-bold text-theme-ink tracking-tight uppercase">Reporte Diario</h2>
          <p className="text-[10px] font-mono text-gray-500 uppercase">Visualiza y exporta labores</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={exportCSV}
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-theme-ink px-3 py-2 border border-theme-line text-[10px] font-bold uppercase transition-colors shadow-none cursor-pointer"
          >
            CSV
          </button>
          <button 
            onClick={exportPDF}
            className="flex items-center gap-2 bg-theme-accent hover:bg-green-800 text-white px-3 py-2 border border-green-900 text-[10px] font-bold uppercase transition-colors shadow-none cursor-pointer"
          >
            <Download className="w-4 h-4" />
            PDF
          </button>
        </div>
      </div>

      <div className="bg-theme-panel p-4 border border-theme-line">
        <div className="flex justify-between items-center mb-2">
          <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">Filtrar por Fecha</label>
          <div className="text-[10px] font-mono font-bold text-theme-accent bg-green-50 px-2 py-1 border border-green-200">
            TOTAL SUP: {totalSuperficie.toFixed(2)} ha
          </div>
        </div>
        <input 
          type="date" 
          value={filterStr}
          onChange={(e) => setFilterStr(e.target.value)}
          className="w-full p-2 border border-theme-line bg-gray-50 text-[11px] font-mono focus:ring-1 focus:ring-theme-accent outline-none"
        />
      </div>

      {totalRecords > 0 && (
        <div className="bg-theme-panel p-4 border border-theme-line">
          <h3 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">Tablero de Calidad</h3>
          <div className="flex gap-1 h-3 mb-3 bg-gray-100 rounded-full overflow-hidden">
            {pctBueno > 0 && <div style={{width: `${pctBueno}%`}} className="bg-green-500 h-full"></div>}
            {pctRegular > 0 && <div style={{width: `${pctRegular}%`}} className="bg-yellow-400 h-full"></div>}
            {pctMalo > 0 && <div style={{width: `${pctMalo}%`}} className="bg-red-500 h-full"></div>}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-[10px] font-mono font-bold">
            <div className="flex flex-col items-center p-2 rounded bg-green-50 border border-green-200 text-green-800">
              <span className="uppercase text-[9px] mb-1 opacity-70">Bueno</span>
              <span className="text-sm">{pctBueno.toFixed(0)}%</span>
              <span className="text-[9px] font-sans opacity-70">({countBueno})</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded bg-yellow-50 border border-yellow-200 text-yellow-800">
              <span className="uppercase text-[9px] mb-1 opacity-70">Regular</span>
              <span className="text-sm">{pctRegular.toFixed(0)}%</span>
              <span className="text-[9px] font-sans opacity-70">({countRegular})</span>
            </div>
            <div className="flex flex-col items-center p-2 rounded bg-red-50 border border-red-200 text-red-800">
              <span className="uppercase text-[9px] mb-1 opacity-70">Malo</span>
              <span className="text-sm">{pctMalo.toFixed(0)}%</span>
              <span className="text-[9px] font-sans opacity-70">({countMalo})</span>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {filteredRecords === undefined ? (
          <p className="text-gray-500 text-xs font-mono text-center py-8">Cargando reportes...</p>
        ) : filteredRecords.length === 0 ? (
          <div className="text-center py-10 bg-theme-panel border border-dashed border-theme-line">
            <p className="text-gray-500 text-[11px] font-mono uppercase">No hay registros para la fecha.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredRecords.map(record => (
              <div key={record.id} className={`bg-theme-panel p-4 border flex flex-col gap-3 ${record.calidadAprobada === false ? 'border-red-300' : 'border-theme-line'}`}>
                <div className="flex justify-between items-start">
                  <span className={`font-bold flex items-center gap-2 text-[12px] uppercase ${record.calidadAprobada === false ? 'text-red-700' : 'text-theme-ink'}`}>
                    <ClipboardList className={`w-4 h-4 ${record.calidadAprobada === false ? 'text-red-500' : 'text-theme-accent'}`} />
                    {TASK_LABELS[record.taskType]}
                  </span>
                  <div className="flex items-center gap-2">
                    {record.calidadAprobada !== undefined && (
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 uppercase tracking-wider ${record.calidadAprobada ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {record.calidadAprobada ? 'OK' : 'FAIL'}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-gray-500 border border-theme-line px-1 bg-gray-50">
                      {format(new Date(record.date), "HH:mm", { locale: es })}
                    </span>
                  </div>
                </div>
                
                {record.calidadAprobada === false && record.alertas && record.alertas.length > 0 && (
                  <div className="bg-red-50 border border-red-100 p-2 text-[10px] font-mono text-red-800">
                    <span className="font-bold">ALERTAS:</span>
                    <ul className="list-disc pl-4 mt-1">
                      {record.alertas.map((al, idx) => <li key={idx}>{al}</li>)}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-2 text-[11px] font-mono text-theme-ink bg-gray-50 border border-theme-line p-3 gap-y-2">
                  <p><span className="text-gray-400">SUP&gt;</span> {record.supervisor}</p>
                  <p><span className="text-gray-400">OPE&gt;</span> {record.operator}</p>
                  <p><span className="text-gray-400">LOT&gt;</span> {record.lote}</p>
                  <p><span className="text-gray-400">TRC&gt;</span> {record.tractor || 'N/A'}</p>
                  {record.parada_tiempo && (
                    <p className="col-span-2 text-red-600">
                      <span className="text-gray-400">PARADA&gt;</span> {record.parada_tiempo} min ({record.parada_causa})
                    </p>
                  )}
                </div>
                {Object.keys(record.calidad).length > 0 && (
                  <div className="text-[10px] font-mono text-gray-600 bg-white border border-dashed border-theme-line p-2 mt-1">
                    <span className={`font-bold ${record.calidadAprobada === false ? 'text-red-500' : 'text-theme-accent'}`}>SYS_METRICS: </span> 
                    {Object.entries(record.calidad).map(([k, v]) => `${k}:${v}`).join(' | ')}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// HELPER UI COMPONENTS
// -------------------------------------------------------------
function InputField({ label, placeholder, type = "text", value, onChange, required = false }: any) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-widest">{label} {required && '*'}</label>
      <input 
        type={type} 
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-2.5 bg-gray-50 border border-theme-line text-xs font-mono focus:bg-white focus:ring-1 focus:ring-theme-accent outline-none transition-colors"
        placeholder={placeholder}
        required={required}
      />
    </div>
  );
}

function AutocompleteField({ label, placeholder, value, onChange, required = false, options = [] }: any) {
  const listId = `list-${label.replace(/[\s/]/g, '')}`;
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-widest">{label} {required && '*'}</label>
      <input 
        type="text" 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-2.5 bg-gray-50 border border-theme-line text-xs font-mono focus:bg-white focus:ring-1 focus:ring-theme-accent outline-none transition-colors"
        placeholder={placeholder}
        required={required}
        list={options.length > 0 ? listId : undefined}
      />
      {options.length > 0 && (
        <datalist id={listId}>
          {options.map((opt: string, index: number) => (
            <option key={`${opt}-${index}`} value={opt} />
          ))}
        </datalist>
      )}
    </div>
  );
}

function SelectField({ label, options, value, onChange, required = false }: any) {
  return (
    <div>
      <label className="block text-[10px] font-bold text-gray-500 mb-1 uppercase tracking-widest">{label} {required && '*'}</label>
      <select 
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full p-2.5 bg-gray-50 border border-theme-line text-xs font-mono focus:bg-white focus:ring-1 focus:ring-theme-accent outline-none transition-colors"
        required={required}
      >
        <option value="">Seleccione...</option>
        {options.map((opt: string, index: number) => (
          <option key={`${opt}-${index}`} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}

// -------------------------------------------------------------
// CONFIG VIEW
// -------------------------------------------------------------
function ConfigView() {
  const masterData = useLiveQuery(() => db.masterData.toArray());
  const [newType, setNewType] = useState<MasterRecord['type']>('operador');
  const [newValue, setNewValue] = useState('');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim()) return;
    try {
      await db.masterData.add({ type: newType, value: newValue.trim() });
      setNewValue('');
    } catch (error) {
      console.error(error);
      alert('Error guardando');
    }
  };

  const handleDelete = async (id?: number) => {
    if (!id) return;
    if (!window.confirm('¿Eliminar este registro?')) return;
    try {
      await db.masterData.delete(id);
    } catch (error) {
      console.error(error);
      alert('Error eliminando');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-end mb-4 px-1">
        <div>
          <h2 className="text-lg font-bold text-theme-ink tracking-tight uppercase">Configuración</h2>
          <p className="text-[10px] font-mono text-gray-500 uppercase">Administrar listas desplegables</p>
        </div>
      </div>

      <div className="bg-theme-panel border border-theme-line flex flex-col">
        <form onSubmit={handleAdd} className="p-4 border-b border-theme-line space-y-4 bg-gray-50">
          <div className="grid grid-cols-2 gap-3">
            <SelectField 
              label="Tipo de Registro" 
              options={['operador', 'lote', 'tractor', 'implemento', 'maquina']} 
              value={newType} 
              onChange={(v: string) => setNewType(v as MasterRecord['type'])} 
              required 
            />
            <InputField 
              label="Valor" 
              value={newValue} 
              onChange={(v: string) => setNewValue(v)} 
              placeholder="Ej: Tractor John Deere"
              required 
            />
          </div>
          <button 
            type="submit" 
            className="w-full bg-theme-ink hover:bg-gray-800 text-white font-mono text-xs font-bold py-2 px-4 border border-black transition-colors uppercase cursor-pointer flex justify-center items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Añadir a lista
          </button>
        </form>

        <div className="p-4">
          <h3 className="text-[11px] text-gray-500 uppercase tracking-widest font-bold mb-3">Registros Actuales</h3>
          {masterData === undefined ? (
             <p className="text-gray-500 text-xs font-mono text-center py-4">Cargando...</p>
          ) : masterData.length === 0 ? (
             <p className="text-gray-500 text-[11px] font-mono text-center py-4">No hay registros pre-cargados.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {(['operador', 'lote', 'tractor', 'implemento', 'maquina'] as const).map(type => {
                const items = masterData.filter(d => d.type === type);
                if (items.length === 0) return null;
                return (
                  <div key={type} className="mb-4">
                    <h4 className="text-[10px] font-bold text-theme-accent uppercase mb-2 border-b border-theme-line pb-1">{type}</h4>
                    <ul className="space-y-1">
                      {items.map(item => (
                        <li key={item.id} className="flex justify-between items-center text-[11px] font-mono bg-white p-2 border border-theme-line">
                          <span>{item.value}</span>
                          <button onClick={() => handleDelete(item.id)} className="text-red-500 hover:text-red-700 cursor-pointer p-1">
                            <Trash className="w-3 h-3" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// -------------------------------------------------------------
// MAP VIEW
// -------------------------------------------------------------
function MapView() {
  const records = useLiveQuery(() => db.records.toArray());

  // default center aprox Tucuman
  const defaultCenter: [number, number] = [-26.82414, -65.2226];

  const recordsWithLocation = (records || []).filter(r => r.location && typeof r.location.lat === 'number' && typeof r.location.lng === 'number');

  return (
    <div className="space-y-6 h-[calc(100vh-140px)] flex flex-col">
      <div className="flex justify-between items-end mb-4 px-1 shrink-0">
        <div>
          <h2 className="text-lg font-bold text-theme-ink tracking-tight uppercase">Mapa de Labores</h2>
          <p className="text-[10px] font-mono text-gray-500 uppercase">{recordsWithLocation.length} registros con ubicación</p>
        </div>
      </div>

      <div className="bg-theme-panel border border-theme-line flex-1 z-0 overflow-hidden relative">
        <MapContainer center={recordsWithLocation.length > 0 ? [recordsWithLocation[0].location!.lat, recordsWithLocation[0].location!.lng] : defaultCenter} zoom={10} style={{ height: '100%', width: '100%' }}>
          <TileLayer
             attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
             url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {recordsWithLocation.map(record => (
            <Marker key={record.id} position={[record.location!.lat, record.location!.lng]}>
              <Popup>
                <div className="text-xs font-mono">
                   <strong className="uppercase">{TASK_LABELS[record.taskType]}</strong><br/>
                   Lote: {record.lote}<br/>
                   Fecha: {format(new Date(record.date), "dd MMM HH:mm")}<br/>
                   Operador: {record.operator}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

