import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useProjectStore } from '../../store/projectStore';
import { ArrowLeft } from 'lucide-react';

export function ProjectHeader() {
  const navigate = useNavigate();
  const { projects, currentProject, setCurrentProject } = useProjectStore();

  const handleProjectChange = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project) {
      setCurrentProject(project);
    }
  };

  return (
    <div className="bg-white shadow">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center px-3 py-2 border border-transparent text-sm font-medium rounded-md text-gray-500 hover:text-gray-700 focus:outline-none"
            >
              <ArrowLeft className="h-5 w-5 mr-1" />
              返回项目列表
            </button>
          </div>
          <div className="flex items-center">
            <label htmlFor="project-select" className="mr-2 text-sm font-medium text-gray-700">
              当前项目：
            </label>
            <select
              id="project-select"
              value={currentProject?.id || ''}
              onChange={(e) => handleProjectChange(e.target.value)}
              className="block w-64 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} ({project.type === 'quantitative'
                    ? '定量'
                    : project.type === 'qualitative'
                      ? '定性'
                      : project.type === 'semiQuantitative'
                        ? '半定量'
                        : project.type === 'roc'
                          ? 'ROC'
                          : '样本量'})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
