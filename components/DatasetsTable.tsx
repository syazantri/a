'use client';
import { useEffect, useState } from 'react';
import { formatDistanceToNow } from 'date-fns';
import { FileText, Loader2, CheckCircle2 } from 'lucide-react';

export function DatasetsTable() {
  const [datasets, setDatasets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
      } finally {
        setLoading(false);
      }
    };
    fetchDatasets();
    const intervalId = setInterval(fetchDatasets, 3000);
    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="card-layer overflow-hidden">
       <h3 className="text-xl font-medium mb-1 text-gray-900">Ingestion Logs</h3>
       <p className="text-sm text-gray-500 mb-6">Real-time status of pipeline tasks</p>
       
       {loading ? (
         <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-[var(--color-primary)]" /></div>
       ) : datasets.length === 0 ? (
         <div className="text-center py-12 text-gray-500 font-medium">No datasets found in the system.</div>
       ) : (
         <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
               <thead>
                  <tr className="border-b border-black/10 text-gray-600">
                     <th className="pb-3 px-2 font-semibold">Filename</th>
                     <th className="pb-3 px-2 font-semibold">Rows Extracted</th>
                     <th className="pb-3 px-2 font-semibold">Pipeline Status</th>
                     <th className="pb-3 px-2 font-semibold text-right">Uploaded</th>
                  </tr>
               </thead>
               <tbody>
                  {datasets.map((ds) => (
                     <tr key={ds.id} className="border-b border-black/5 last:border-0 hover:bg-black/[0.02] transition-colors group">
                        <td className="py-3 px-2">
                           <div className="flex items-center space-x-3">
                              <div className="p-1.5 bg-[var(--color-background)] rounded border border-black/5 shadow-sm">
                                 <FileText className="w-4 h-4 text-[var(--color-primary)]" />
                              </div>
                              <span className="font-medium text-gray-800">{ds.filename}</span>
                           </div>
                        </td>
                        <td className="py-3 px-2 font-mono text-gray-600">
                           {ds.rowCount.toLocaleString()}
                        </td>
                        <td className="py-3 px-2">
                           {ds.status === 'completed' ? (
                              <span className="inline-flex items-center px-2.5 py-1 bg-[#eaffe4] text-[#2f7823] border border-[#b2e2a8] rounded-full text-xs font-semibold uppercase tracking-wider">
                                 <CheckCircle2 className="w-3 h-3 mr-1.5" /> Complete
                              </span>
                           ) : (
                              <span className="inline-flex items-center px-2.5 py-1 bg-[#fff6d6] text-[#b08705] border border-[#f5df93] rounded-full text-xs font-semibold uppercase tracking-wider">
                                 <Loader2 className="w-3 h-3 mr-1.5 animate-spin" /> Processing
                              </span>
                           )}
                        </td>
                        <td className="py-3 px-2 text-right text-gray-500 italic">
                           {ds.uploadTime ? formatDistanceToNow(new Date(ds.uploadTime), { addSuffix: true }) : 'just now'}
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
       )}
    </div>
  );
}
