import React from 'react';

type Props = {
  title?: string;
  children: React.ReactNode;
};

type State = {
  error: Error | null;
};

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded text-sm">
          <div className="font-semibold mb-1">{this.props.title || '页面渲染失败'}</div>
          <div className="break-all">{this.state.error.message || '未知错误'}</div>
          <div className="mt-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-3 py-2 bg-red-600 text-white rounded hover:bg-red-700"
            >
              刷新页面
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

