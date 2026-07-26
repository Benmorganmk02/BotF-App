import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from 'zite-auth-sdk';
import { setGuestMode, isGuestMode } from '../utils/storage';
import { Button } from '@/components/ui/button';
import { Sword, LogIn, UserX } from 'lucide-react';

export default function LoginPage() {
  const { user, isLoading, loginWithRedirect } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    // Signed-in user always wins — clear any stale guest flag
    if (user) setGuestMode(false);
    if (!isLoading && (user || isGuestMode())) navigate('/', { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, isLoading]);

  const continueAsGuest = () => {
    setGuestMode(true);
    navigate('/');
  };

  if (isLoading) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  );

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-8 text-center">
        <div className="space-y-3">
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-2xl bg-primary/20 border border-primary/40 flex items-center justify-center">
              <Sword className="h-10 w-10 text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground">RPG Character Manager</h1>
          <p className="text-muted-foreground text-sm">Manage your homebrew tabletop RPG characters</p>
        </div>

        <div className="space-y-3">
          <Button className="w-full" size="lg" onClick={() => loginWithRedirect({ redirectUrl: window.location.origin })}>
            <LogIn className="h-4 w-4 mr-2" />
            Sign In / Register
          </Button>
          <div className="relative"><div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border" /></div><div className="relative flex justify-center"><span className="bg-background px-2 text-xs text-muted-foreground">or</span></div></div>
          <Button variant="outline" className="w-full" size="lg" onClick={continueAsGuest}>
            <UserX className="h-4 w-4 mr-2" />
            Continue as Guest
          </Button>
          <p className="text-xs text-muted-foreground">Guest characters are saved locally in your browser only</p>
        </div>
      </div>
    </div>
  );
}
