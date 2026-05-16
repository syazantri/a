'use client';
import { createContext, useContext, useState } from 'react';

export type VizItem = { prompt: string; sql_query: string; data: any; layout: any };

interface PipelineState {
   edaMarkdown: string;
   setEdaMarkdown: (val: string) => void;
   visualizations: VizItem[];
   addVisualization: (viz: VizItem) => void;
}
const Context = createContext<PipelineState | null>(null);

export const PipelineProvider = ({children}: {children: React.ReactNode}) => {
   const [edaMarkdown, setEdaMarkdown] = useState('');
   const [visualizations, setVisualizations] = useState<VizItem[]>([]);
   return <Context.Provider value={{edaMarkdown, setEdaMarkdown, visualizations, addVisualization: (v) => setVisualizations([...visualizations, v])}}>{children}</Context.Provider>
}
export const usePipeline = () => {
    const ctx = useContext(Context);
    if (!ctx) throw new Error("usePipeline must be used within PipelineProvider");
    return ctx;
}
