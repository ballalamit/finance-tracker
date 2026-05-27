import { RouterProvider } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from '@/store';
import { router } from '@/routes';
import { ToastProvider } from '@/components/shared/Toast';
import { useEffect } from 'react';

function ThemeInit() {
  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') document.documentElement.classList.add('dark');
  }, []);
  return null;
}

export default function App() {
  return (
    <Provider store={store}>
      <ToastProvider>
        <ThemeInit />
        <RouterProvider router={router} />
      </ToastProvider>
    </Provider>
  );
}
