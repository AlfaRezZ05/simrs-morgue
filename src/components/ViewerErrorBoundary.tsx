import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, LayoutGrid, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
  onFallback2D?: () => void;
}

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ViewerErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Gagal memuat tampilan WebGL 3D.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Morgue3DViewer error:', error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="h-[460px] rounded-2xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="max-w-md space-y-1">
            <h4 className="text-sm font-bold text-slate-900">
              Tampilan 3D Tidak Dapat Dimuat
            </h4>
            <p className="text-xs text-slate-600">
              Perangkat atau browser mungkin tidak mendukung akselerasi WebGL ({this.state.errorMessage}).
              Kamu tetap dapat memantau seluruh 10 Bed dan 4 Chiller menggunakan Grid 2D.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {this.props.onFallback2D && (
              <button
                type="button"
                onClick={this.props.onFallback2D}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#635F9E] text-white text-xs font-semibold hover:bg-[#524E8A] transition cursor-pointer"
              >
                <LayoutGrid className="w-4 h-4" />
                Buka Mode Grid 2D
              </button>
            )}
            <button
              type="button"
              onClick={this.handleRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 text-xs font-medium transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Coba Lagi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
