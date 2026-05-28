import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { setCredentials } from '@/features/auth/authSlice';
import { apiClient } from '@/lib/axios';

const GOOGLE_CLIENT_ID = '253192721237-cm4ndgpe5f7cku1ki3t1rup12h81f0m3.apps.googleusercontent.com';

interface GoogleLoginButtonProps {
  onError?: (msg: string) => void;
}

export function GoogleLoginButton({ onError }: GoogleLoginButtonProps) {
  const btnRef = useRef<HTMLDivElement>(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    const google = (window as any).google;
    if (!google || !btnRef.current) return;

    google.accounts.id.initialize({
      client_id: GOOGLE_CLIENT_ID,
      callback: async (response: any) => {
        try {
          const res = await apiClient.post('/auth/google', { credential: response.credential });
          dispatch(setCredentials(res.data.data));
          navigate('/dashboard');
        } catch (err: any) {
          onError?.(err?.response?.data?.message || 'Google login failed');
        }
      },
    });

    google.accounts.id.renderButton(btnRef.current, {
      theme: 'outline',
      size: 'large',
      width: '100%',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'center',
    });
  }, []);

  return <div ref={btnRef} className="w-full" />;
}
