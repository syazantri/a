'use client';
import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';

const Plot = dynamic(() => import('react-plotly.js'), { 
  ssr: false, 
  loading: () => <div className="h-[300px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[var(--color-primary)]" /></div> 
});

export function DashboardChart() {
  const [datasets, setDatasets] = useState<any[]>([]);

  useEffect(() => {
    const fetchDatasets = async () => {
      try {
        const res = await fetch('/api/datasets');
        if (res.ok) {
           const data = await res.json();
           setDatasets(data);
        }
      } catch (err) {
        console.error(err);
      }
    };
    fetchDatasets();
    const intervalId = setInterval(fetchDatasets, 3000);
    return () => clearInterval(intervalId);
  }, []);

  const completedData = datasets.filter(ds => ds.status === 'completed' && ds.rowCount > 0).slice(0, 7);

  return (
    <div className="card-layer">
       <h3 className="text-xl font-medium mb-1 text-gray-900">Ingestion Volume</h3>
       <p className="text-sm text-gray-500 mb-6">Rows processed for the latest completed batches</p>
       
       {completedData.length === 0 ? (
          <div className="h-[300px] flex items-center justify-center border border-dashed border-gray-300 rounded-lg text-gray-500 text-sm font-medium">
             Awaiting completed pipeline metrics...
          </div>
       ) : (
          <div className="h-[300px] w-full">
             <Plot 
               data={[
                 {
                    x: completedData.map(d => d.filename),
                    y: completedData.map(d => d.rowCount),
                    type: 'bar',
                    marker: { color: '#E36A6A', opacity: 0.9, line: { color: '#d15656', width: 2 } }
                 }
               ]}
               layout={{
                  autosize: true,
                  margin: { t: 10, l: 50, r: 10, b: 60 },
                  paper_bgcolor: 'transparent',
                  plot_bgcolor: 'transparent',
                  font: { family: 'inherit', color: '#1A1A1A' },
                  xaxis: { tickfont: { size: 11 } },
                  yaxis: { gridcolor: 'rgba(0,0,0,0.06)' }
               }}
               useResizeHandler={true}
               style={{ width: '100%', height: '100%' }}
               config={{ displayModeBar: false }}
             />
          </div>
       )}
    </div>
  );
}
