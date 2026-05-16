import { FileUpload } from '@/components/FileUpload';
import { DatasetsTable } from '@/components/DatasetsTable';
import { DashboardChart } from '@/components/DashboardChart';
import { AiPipeline } from '@/components/AiPipeline';
import { VizCanvas } from '@/components/VizCanvas';
import { StoryBoard } from '@/components/StoryBoard';
import { PipelineProvider } from '@/app/PipelineProvider';

export const dynamic = 'force-dynamic';

export default function Home() {
  return (
    <PipelineProvider>
      <main className="min-h-screen p-6 md:p-12 max-w-7xl mx-auto flex flex-col space-y-10">
        <header className="border-b border-[var(--color-primary)]/20 pb-8 flex flex-col space-y-3">
           <div className="flex items-center space-x-3 text-[var(--color-primary)]">
              <div className="h-4 w-4 bg-[var(--color-primary)] rounded-full animate-pulse shadow-sm shadow-[var(--color-primary)]"></div>
              <span className="font-semibold tracking-widest text-sm uppercase">Data Platform V1 - V4</span>
           </div>
           <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-gray-900 leading-tight">Analytics Hub</h1>
           <p className="text-gray-600 max-w-3xl text-lg leading-relaxed mt-2">
              Streaming ELT Pipeline with AI Transformation, Dynamic Visualization & Storytelling. Securely upload large CSV datasets, 
              which are parsed incrementally into PostgreSQL. Use Gemini AI to generate 
              cleaning SQL scripts, automatically produce EDA reports, create natural language charts, and synthesize an executive summary.
           </p>
           
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
           <div className="lg:col-span-4 space-y-10">
              <FileUpload />
              <DashboardChart />
           </div>
           <div className="lg:col-span-8 space-y-10">
              <AiPipeline />
              <VizCanvas />
              <StoryBoard />
              <DatasetsTable />
           </div>
        </div>
      </main>
    </PipelineProvider>
  );
}
