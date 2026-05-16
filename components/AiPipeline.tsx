'use client';
import { useState, useEffect } from 'react';
import { usePipeline } from '@/app/PipelineProvider';
import { Loader2, Sparkles, DatabaseZap, Search, CheckCircle2, ChevronDown, ChevronRight } from 'lucide-react';
import Markdown from 'react-markdown';

export function AiPipeline() {
  const { edaMarkdown, setEdaMarkdown } = usePipeline();
  const [datasets, setDatasets] = useState<any[]>([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [cleanseData, setCleanseData] = useState<{anomalies: string[], sqlQuery: string} | null>(null);
  const [executing, setExecuting] = useState(false);
  const [executeResult, setExecuteResult] = useState<{success: boolean, rowsAffected: number} | null>(null);
  
  const [edaLoading, setEdaLoading] = useState(false);

  const [expandedSection, setExpandedSection] = useState<'cleanse' | 'eda'>('cleanse');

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

  const handleGenerateCleanse = async () => {
    if (!selectedDatasetId) return;
    setLoading(true);
    setCleanseData(null);
    setExecuteResult(null);
    try {
      const res = await fetch('/api/ai/cleanse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId: selectedDatasetId })
      });
      if (res.ok) {
         const data = await res.json();
         setCleanseData(data);
      } else {
         const err = await res.json();
         alert("Error: " + err.error);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to generate cleanse recommendations.");
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteSql = async () => {
    if (!cleanseData?.sqlQuery) return;
    setExecuting(true);
    try {
      const res = await fetch('/api/db/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sqlQuery: cleanseData.sqlQuery })
      });
      const data = await res.json();
      if (res.ok) {
         setExecuteResult(data);
         setExpandedSection('eda');
      } else {
         alert("SQL Error: " + data.error);
      }
    } catch (e) {
      console.error(e);
      alert("SQL Exception occurred.");
    } finally {
      setExecuting(false);
    }
  };

  const handleGenerateEda = async () => {
    if (!selectedDatasetId) return;
    setEdaLoading(true);
    setEdaMarkdown('');
    try {
      const res = await fetch('/api/ai/eda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ datasetId: selectedDatasetId })
      });
      if (res.ok) {
         const data = await res.json();
         setEdaMarkdown(data.markdown);
      } else {
         const err = await res.json();
         alert("Error: " + err.error);
      }
    } catch (e) {
      console.error(e);
      alert("Failed to generate EDA.");
    } finally {
      setEdaLoading(false);
    }
  };

  return (
    <div className="card-layer flex flex-col space-y-6">
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div>
          <h2 className="text-xl font-medium text-gray-900 flex items-center">
            <Sparkles className="w-5 h-5 text-[var(--color-primary)] mr-2" />
            AI Transformation & Analysis
          </h2>
          <p className="text-sm text-gray-500 mt-1">Automate ELT using Gemini</p>
        </div>
        <select 
          className="bg-white border border-gray-300 rounded-md py-2 px-3 text-sm focus:outline-none focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)]"
          value={selectedDatasetId}
          onChange={(e) => setSelectedDatasetId(e.target.value)}
        >
          {datasets.map(d => (
            <option key={d.id} value={d.id}>{d.filename}</option>
          ))}
          {datasets.length === 0 && <option value="">No completed datasets</option>}
        </select>
      </div>

      {/* Cleansing Section */}
      <div className="border border-gray-200 rounded-xl overflow-hidden bg-white/50">
        <button 
          onClick={() => setExpandedSection('cleanse')}
          className={`w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors ${expandedSection === 'cleanse' ? 'border-b border-gray-200' : ''}`}
        >
          <div className="flex items-center font-medium text-gray-800">
             <DatabaseZap className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
             1. AI Cleansing & SQL Generation
          </div>
          {expandedSection === 'cleanse' ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        </button>

        {expandedSection === 'cleanse' && (
          <div className="p-5 flex flex-col space-y-5">
            {!cleanseData && !loading && (
               <div className="flex justify-center">
                 <button 
                   onClick={handleGenerateCleanse}
                   disabled={!selectedDatasetId}
                   className="btn-primary flex items-center shadow-sm text-sm"
                 >
                   <Sparkles className="w-4 h-4 mr-2" /> Generate Cleansing Plan
                 </button>
               </div>
            )}
            
            {loading && (
              <div className="flex items-center justify-center py-8 text-gray-500 text-sm font-medium">
                <Loader2 className="w-5 h-5 mr-3 animate-spin text-[var(--color-primary)]" />
                Analyzing dataset schema and generating SQL with Gemini...
              </div>
            )}

            {cleanseData && (
              <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 space-y-6 flex flex-col">
                <div className="bg-[#fff6d6]/50 border border-[#f5df93] rounded-lg p-4">
                  <h4 className="font-semibold text-gray-900 mb-2 flex items-center text-sm uppercase tracking-wider">
                    Identified Anomalies
                  </h4>
                  <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
                    {cleanseData.anomalies.map((a, idx) => (
                      <li key={idx}>{a}</li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col space-y-2">
                  <h4 className="font-medium text-gray-900 text-sm">Generated PostgreSQL Query</h4>
                  <textarea 
                    className="w-full h-48 bg-gray-900 text-green-400 font-mono text-sm p-4 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] whitespace-pre overflow-auto resize-y"
                    value={cleanseData.sqlQuery}
                    onChange={(e) => setCleanseData({...cleanseData, sqlQuery: e.target.value})}
                  />
                  <p className="text-xs text-gray-500 mt-1">Review and modify the generated SQL before executing.</p>
                </div>

                <div className="flex justify-end items-center pt-2 border-t border-black/10">
                  {executeResult ? (
                    <div className="text-sm font-medium text-green-700 flex items-center bg-green-50 px-3 py-1.5 rounded-full border border-green-200">
                      <CheckCircle2 className="w-4 h-4 mr-1.5" /> Executed ({executeResult.rowsAffected} rows affected)
                    </div>
                  ) : (
                    <button 
                      onClick={handleExecuteSql}
                      disabled={executing}
                      className="flex items-center shadow-sm text-sm px-4 py-2 font-medium text-white rounded-md transition-all hover:-translate-y-px"
                      style={{ backgroundColor: 'var(--color-primary)' }}
                    >
                      {executing ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <DatabaseZap className="w-4 h-4 mr-2" />}
                      {executing ? 'Executing...' : 'Execute Transformation'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* EDA Section */}
      <div className="border border-gray-200 rounded-xl overflow-hidden bg-white/50">
        <button 
          onClick={() => setExpandedSection('eda')}
          className={`w-full flex items-center justify-between p-4 bg-white hover:bg-gray-50 transition-colors ${expandedSection === 'eda' ? 'border-b border-gray-200' : ''}`}
        >
          <div className="flex items-center font-medium text-gray-800">
             <Search className="w-4 h-4 mr-2 text-[var(--color-primary)]" />
             2. Exploratory Data Analysis (EDA)
          </div>
          {expandedSection === 'eda' ? <ChevronDown className="w-4 h-4 text-gray-500" /> : <ChevronRight className="w-4 h-4 text-gray-500" />}
        </button>

        {expandedSection === 'eda' && (
          <div className="p-5 flex flex-col space-y-5">
             {!edaMarkdown && !edaLoading && (
               <div className="flex justify-center flex-col items-center space-y-3">
                 <p className="text-sm text-gray-500">Run EDA on the transformed data in the cleansed_data table.</p>
                 <button 
                   onClick={handleGenerateEda}
                   disabled={!selectedDatasetId}
                   className="btn-primary flex items-center shadow-sm text-sm bg-gray-900 border border-transparent hover:bg-gray-800 text-white"
                 >
                   <Sparkles className="w-4 h-4 mr-2" /> Generate AI Report
                 </button>
               </div>
             )}

             {edaLoading && (
               <div className="flex items-center justify-center py-8 text-gray-500 text-sm font-medium">
                 <Loader2 className="w-5 h-5 mr-3 animate-spin text-[var(--color-primary)]" />
                 Performing EDA on cleansed dataset...
               </div>
             )}

             {edaMarkdown && (
               <div className="animate-in fade-in slide-in-from-bottom-2 duration-300 w-full prose prose-sm max-w-none prose-headings:text-gray-900 prose-a:text-[var(--color-primary)] prose-strong:text-gray-900">
                  <Markdown>{edaMarkdown}</Markdown>
                  
                  <div className="flex justify-center mt-6 pt-6 border-t border-gray-200">
                     <button 
                       onClick={handleGenerateEda}
                       className="text-sm font-medium text-gray-500 hover:text-gray-900 flex items-center transition-colors"
                     >
                       <Sparkles className="w-4 h-4 mr-1.5" /> Re-generate Report
                     </button>
                  </div>
               </div>
             )}
          </div>
        )}
      </div>

    </div>
  );
}
