import { create } from 'zustand';
import { Project, DataRecord, DataField } from '../types';

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  records: DataRecord[];
  fields: DataField[];
  createProject: (name: string, type: Project['type']) => Project;
  setCurrentProject: (project: Project) => void;
  addRecord: (data: Record<string, any>) => void;
  addRecords: (records: Record<string, any>[]) => void;
  updateRecord: (id: string, data: Record<string, any>) => void;
  deleteRecord: (id: string) => void;
  getFields: () => DataField[];
  calculateDerivedFields: (data: Record<string, any>) => Record<string, any>;
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  records: [],
  fields: [],
  createProject: (name, type) => {
    const newProject: Project = {
      id: Date.now().toString(),
      name,
      type,
      userId: '1',
      createdAt: new Date().toISOString(),
    };
    set((state) => ({ 
      projects: [...state.projects, newProject],
      currentProject: newProject 
    }));
    return newProject;
  },
  setCurrentProject: (project) => {
    set({ currentProject: project, records: [] });
  },
  getFields: () => {
    const { currentProject } = get();
    if (!currentProject) return [];

    if (currentProject.type === 'quantitative') {
      return [
        { name: '序号', type: 'number', required: true },
        { name: '考核盲号', type: 'text', required: true },
        { name: '对比盲号', type: 'text', required: true },
        { name: '考核试剂结果', type: 'number', required: true },
        { name: '对比试剂结果', type: 'number', required: true },
        { name: '绝对偏差', type: 'number', required: false },
        { name: '绝对偏差绝对值', type: 'number', required: false },
        { name: '相对偏差', type: 'number', required: false },
        { name: '考核试剂/对照试剂', type: 'number', required: false },
      ];
    }

    if (currentProject.type === 'qualitative') {
      return [
        { name: '序号', type: 'number', required: true },
        { name: '考核盲号', type: 'text', required: true },
        { name: '对比盲号', type: 'text', required: true },
        { name: '考核试剂结果', type: 'text', required: true },
        { name: '对比试剂结果', type: 'text', required: true },
      ];
    }

    if (currentProject.type === 'semiQuantitative') {
      return [
        { name: '序号', type: 'number', required: true },
        { name: '考核盲号', type: 'text', required: true },
        { name: '对比盲号', type: 'text', required: true },
        { name: '考核试剂结果', type: 'number', required: true },
        { name: '对比试剂结果', type: 'number', required: true },
      ];
    }

    if (currentProject.type === 'roc') {
      return [
        { name: '序号', type: 'number', required: true },
        { name: '样本属性', type: 'select', required: true, options: ['0', '1'] },
        { name: '检测值', type: 'number', required: true },
      ];
    }

    return [];
  },
  calculateDerivedFields: (data) => {
    const { currentProject } = get();
    if (!currentProject) return data;

    if (currentProject.type === 'quantitative') {
      const evalResult = parseFloat(data.考核试剂结果);
      const compResult = parseFloat(data.对比试剂结果);
      
      const absoluteDeviation = evalResult - compResult;
      const absoluteDeviationValue = Math.abs(absoluteDeviation);
      const relativeDeviation = (absoluteDeviationValue / compResult) * 100;
      const evaluationComparisonRatio = evalResult / compResult;

      return {
        ...data,
        绝对偏差: absoluteDeviation.toFixed(4),
        绝对偏差绝对值: absoluteDeviationValue.toFixed(4),
        相对偏差: relativeDeviation.toFixed(2) + '%',
        '考核试剂/对照试剂': evaluationComparisonRatio.toFixed(4),
      };
    }

    if (currentProject.type === 'qualitative') {
      return {
        ...data,
        考核试剂结果: data.考核试剂结果.toLowerCase() === 'neg' ? '-' : '+',
        对比试剂结果: data.对比试剂结果.toLowerCase() === 'neg' ? '-' : '+',
      };
    }

    return data;
  },
  addRecord: (data) => {
    const { calculateDerivedFields } = get();
    const enrichedData = calculateDerivedFields(data);
    const newRecord: DataRecord = {
      id: Date.now().toString(),
      projectId: get().currentProject?.id || '',
      data: enrichedData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    set((state) => ({ records: [...state.records, newRecord] }));
  },
  addRecords: (records) => {
    const { calculateDerivedFields } = get();
    const newRecords = records.map((data) => ({
      id: Date.now().toString() + Math.random(),
      projectId: get().currentProject?.id || '',
      data: calculateDerivedFields(data),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));
    set((state) => ({ records: [...state.records, ...newRecords] }));
  },
  updateRecord: (id, data) => {
    const { calculateDerivedFields } = get();
    const enrichedData = calculateDerivedFields(data);
    set((state) => ({
      records: state.records.map((record) =>
        record.id === id
          ? { ...record, data: enrichedData, updatedAt: new Date().toISOString() }
          : record
      ),
    }));
  },
  deleteRecord: (id) => {
    set((state) => ({
      records: state.records.filter((record) => record.id !== id),
    }));
  },
}));
