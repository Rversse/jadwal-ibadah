import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

type BoundaryState = { hasError: boolean };

class AppErrorBoundary extends React.Component<React.PropsWithChildren, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Jadwal Ibadah mengalami kesalahan saat ditampilkan.", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center px-6 text-center">
          <h1 className="text-xl font-semibold text-[#17382d]">Aplikasi mengalami kendala</h1>
          <p className="mt-2 text-sm leading-6 text-[#68776e]">
            Tampilan tidak dapat dimuat dengan benar. Muat ulang aplikasi untuk mencoba kembali.
            Data lokal tidak dihapus.
          </p>
          <button
            type="button"
            className="modal-primary mt-5"
            onClick={() => window.location.reload()}
          >
            Muat ulang aplikasi
          </button>
        </main>
      );
    }

    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
