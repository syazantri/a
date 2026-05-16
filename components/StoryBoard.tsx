'use client';
import { useState } from 'react';
import { usePipeline } from '@/app/PipelineProvider';
import { Loader2, BookOpen, Printer, Sparkles } from 'lucide-react';
import Markdown from 'react-markdown';
import dynamic from 'next/dynamic';

const Plot = dynamic(() => import('react-plotly.js'), { 
  ssr: false, 
  loading: () => <div className="h-[400px] flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[var(--color-primary)]" /></div> 
});

export function StoryBoard() {
  const { edaMarkdown, visualizations } = usePipeline();
  const [userGoal, setUserGoal] = useState('');
  const [loading, setLoading] = useState(false);
  const [story, setStory] = useState('');
  const [error, setError] = useState('');

  const handleGenerate = async () => {
     setLoading(true);
     setError('');
     
     const chartsSummary = visualizations.map((v, i) => `Chart ${i+1}: ${v.prompt}\nSQL: ${v.sql_query}`).join('\n\n');
     
     const aggregateData = visualizations.map((v, i) => {
         let points = '';
         try {
             const trace = v.data[0];
             if (trace && trace.x && trace.y) {
                 points = `Trace 1: x=${JSON.stringify(trace.x.slice(0, 3))}, y=${JSON.stringify(trace.y.slice(0, 3))}`;
             }
         } catch(e) {}
         return `Chart ${i+1} sample data: ${points}`;
     }).join('\n');

     try {
         const res = await fetch('/api/ai/storytelling', {
             method: 'POST',
             headers: { 'Content-Type': 'application/json' },
             body: JSON.stringify({
                 userGoal,
                 edaReport: edaMarkdown,
                 chartsSummary,
                 aggregateData
             })
         });
         const data = await res.json();
         if (res.ok) {
             setStory(data.markdown);
         } else {
             setError(data.error);
         }
     } catch (err: any) {
         setError(err.message || 'Error generating report');
     } finally {
         setLoading(false);
     }
  };

  return (
    <div className="card-layer flex flex-col space-y-6">
      <div className="flex items-center justify-between border-b border-black/10 pb-4">
        <div>
          <h2 className="text-xl font-medium text-gray-900 flex items-center">
            <BookOpen className="w-5 h-5 text-[var(--color-primary)] mr-2" />
            Synthesis & Storytelling
          </h2>
          <p className="text-sm text-gray-500 mt-1">Generate final executive summary from your session</p>
        </div>
      </div>

      <div className="flex flex-col space-y-3">
         <label className="text-sm font-medium text-gray-700">What was your initial goal for this analysis? (Optional)</label>
         <input 
           type="text" 
           value={userGoal}
           onChange={(e) => setUserGoal(e.target.value)}
           placeholder="e.g., Identify the top performing regions to allocate Q4 marketing budget..."
           className="w-full pl-4 py-2 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] text-sm"
         />
      </div>

      <div className="flex justify-start">
         <button 
           onClick={handleGenerate}
           disabled={loading || (!edaMarkdown && visualizations.length === 0)}
           className="btn-primary flex items-center justify-center px-6 py-2.5 text-sm shadow-sm"
         >
           {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Sparkles className="w-4 h-4 mr-2" />}
           {loading ? 'Synthesizing...' : 'Generate Executive Report'}
         </button>
      </div>
      {(!edaMarkdown && visualizations.length === 0) && (
          <p className="text-xs text-[#E36A6A] mt-1">Hint: Run EDA or generate at least one chart to enable synthesis.</p>
      )}

      {error && <div className="text-red-600 text-sm">{error}</div>}

      {story && (
         <div className="mt-8 border-t-[6px] border-[var(--color-accent)] pt-8 space-y-8 print:border-none print:mt-0 print:pt-0">
            <div className="flex justify-between items-center print:hidden bg-[#FFB2B2]/20 p-4 rounded-lg">
                <span className="text-sm font-medium text-gray-800">Your AI-Generated Executive Report is ready.</span>
                <button onClick={() => window.print()} className="bg-[var(--color-primary)] text-white px-4 py-2 rounded-md flex items-center text-sm font-medium hover:bg-[#d15656] transition-colors shadow-sm">
                   <Printer className="w-4 h-4 mr-2" /> Export PDF
                </button>
            </div>
            
            <div className="prose prose-sm max-w-none text-gray-900 prose-headings:text-gray-900 prose-a:text-[var(--color-primary)]">
               <Markdown>{story}</Markdown>
            </div>

            {visualizations.length > 0 && (
                <div className="space-y-6 mt-10 pt-8 border-t-2 border-dashed border-[var(--color-accent)]">
                   <h3 className="text-lg font-semibold text-gray-900">Appendix: Visualizations</h3>
                   <div className="grid grid-cols-1 gap-8">
                     {visualizations.map((viz, idx) => (
                        <div key={idx} className="bg-white/60 border border-black/5 p-5 rounded-xl shadow-sm">
                           <h4 className="font-medium text-sm text-gray-900 mb-4 bg-[#FFB2B2]/30 inline-block px-3 py-1.5 rounded-full">{viz.prompt}</h4>
                           <div className="h-[350px] w-full">
                               <Plot 
                                 data={viz.data}
                                 layout={{
                                   ...viz.layout,
                                   autosize: true,
                                   margin: { t: 20, l: 50, r: 20, b: 40 }
                                 }}
                                 useResizeHandler={true}
                                 style={{ width: '100%', height: '100%' }}
                                 config={{ displayModeBar: false }}
                               />
                           </div>
                        </div>
                     ))}
                   </div>
                </div>
            )}
         </div>
      )}
    </div>
  );
}
