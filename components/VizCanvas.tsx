'use client';
import { useState, useEffect } from 'react';
import { usePipeline } from '@/app/PipelineProvider';
import { BarChart2, Loader2, Sparkles, Send } from 'lucide-react';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { 
  ssr: false, 
  loading: () => <div className="h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[var(--color-primary)]" /></div> 
});

export function VizCanvas() {
  const { addVisualization } = usePipeline();
  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [prompt, setPrompt] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [vizData, setVizData] = useState<{data: any, layout: any, sql_query: string} | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await fetch('/api/datasets');
        if (res.ok) {
           const data = await res.json();
           const completed = data.filter((d: any) => d.status === 'completed');
           setDatasets(completed);
           if (completed.length > 0 && !selectedDatasetId) {
             setSelectedDatasetId(completed[0].id);
           }
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchDatasets();
  }, [selectedDatasetId]);

  const handleGenerate = async () => {
    if (!selectedDatasetId || !prompt.trim()) return;
    setLoading(true);
    setError('');
    setVizData(null);

    try {
      const res = await fetch('/api/ai/visualize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId: selectedDatasetId, prompt })
      });

      const data = await res.json();
      if (res.ok) {
        setVizData(data);
        addVisualization({ prompt, sql_query: data.sql_query, data: data.data, layout: data.layout });
      } else {
        setError(data.error || 'Failed to generate visualization.');
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-layer flex flex-col space-y-6">
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div>
          <h2 className="text-xl font-medium text-gray-900 flex items-center">
            <BarChart2 className="w-5 h-5 text-[var(--color-primary)] mr-2" />
            Dynamic AI Visualizations
          </h2>
          <p className="text-sm text-gray-500 mt-1">Text-to-Chart using Gemini + Plotly</p>
        </div>
        <select 
          className="bg-white border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
          value={selectedDatasetId}
          onChange={(e) => setSelectedDatasetId(e.target.value)}
        >
          <option value="">Select a dataset</option>
          {datasets.map(d => (
            <option key={d.id} value={d.id}>{d.filename}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-col md:flex-row items-center md:space-x-3 space-y-3 md:space-y-0">
         <div className="relative flex-1 w-full">
            <input 
              type="text" 
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleGenerate(); }}
              placeholder="e.g., Show me total sales by region..."
              className="w-full pl-4 pr-10 py-2.5 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-sm"
            />
            <Sparkles className="absolute right-3 top-2.5 w-5 h-5 text-gray-400" />
         </div>
         <button 
            onClick={handleGenerate}
            disabled={loading || !selectedDatasetId || !prompt.trim()}
            className="btn-primary w-full md:w-auto flex items-center justify-center px-6 py-2.5 text-sm font-medium shrink-0"
         >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            <span className="ml-2">{loading ? 'Generating...' : 'Visualize'}</span>
         </button>
      </div>

      {error && (
         <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-200">
           {error}
         </div>
      )}

      {vizData && (
         <div className="flex flex-col space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="h-[450px] w-full rounded-xl overflow-hidden bg-white/30 border border-black/5 relative">
               <Plot 
                 data={vizData.data}
                 layout={{
                   ...vizData.layout,
                   autosize: true,
                   margin: { t: 40, l: 50, r: 20, b: 60 }
                 }}
                 useResizeHandler={true}
                 style={{ width: '100%', height: '100%' }}
                 config={{ displayModeBar: true, responsive: true }}
               />
            </div>
            
            <details className="mt-2 text-sm text-gray-600 group">
               <summary className="cursor-pointer font-medium hover:text-gray-900 select-none">View Generated SQL</summary>
               <div className="mt-2 p-3 bg-gray-900 rounded-md overflow-x-auto text-green-400 font-mono text-xs max-h-48 whitespace-pre">
                  {vizData.sql_query}
               </div>
            </details>
         </div>
      )}
    </div>
  );
}
