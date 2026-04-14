import React from 'react';
import { useProjectStore } from '../../store/projectStore';
import { Plus, FolderOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export function ProjectList() {
  const { projects, createProject, setCurrentProject } = useProjectStore();
  const [newProjectName, setNewProjectName] = React.useState('');
  const [projectType, setProjectType] = React.useState<'quantitative' | 'qualitative' | 'semiQuantitative' | 'roc' | 'sampleSize'>('quantitative');
  const navigate = useNavigate();

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (newProjectName.trim()) {
      createProject(newProjectName, projectType);
      setNewProjectName('');
      // Get the latest project and navigate to it
      const latestProject = projects[projects.length - 1];
      if (latestProject) {
        navigate(`/project/${latestProject.id}`);
      }
    }
  };

  const handleProjectClick = (project: any) => {
    setCurrentProject(project);
    navigate(`/project/${project.id}`);
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">项目名称</label>
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="输入项目名称"
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700">项目类型</label>
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value as any)}
              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="quantitative">数值变量项目</option>
              <option value="qualitative">定性分析项目</option>
              <option value="semiQuantitative">半定量试剂项目</option>
              <option value="roc">ROC数据分析项目</option>
              <option value="sampleSize">样本量计算项目</option>
            </select>
          </div>

          <button
            type="submit"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            创建项目
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project) => (
          <div
            key={project.id}
            className="border rounded-lg p-4 hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => handleProjectClick(project)}
          >
            <div className="flex items-center space-x-3">
              <FolderOpen className="h-6 w-6 text-blue-500" />
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {project.name}
                </h3>
                <p className="text-sm text-gray-500">
                  类型: {project.type === 'quantitative'
                    ? '数值变量'
                    : project.type === 'qualitative'
                      ? '定性分析'
                      : project.type === 'semiQuantitative'
                        ? '半定量'
                        : project.type === 'roc'
                          ? 'ROC分析'
                          : '样本量计算'}
                </p>
                <p className="text-sm text-gray-500">
                  创建时间: {new Date(project.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
