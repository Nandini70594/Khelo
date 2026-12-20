import { useEffect, useState } from 'react';

export function getHashPath(): { page: string; param?: string } {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const segments = raw.split('?')[0].split('/').filter(Boolean);
  if (segments.length === 0) return { page: 'home' };
  if (segments.length === 1) return { page: segments[0] };
  return { page: segments[0], param: segments[1] };
}

export function navigate(path: string) {
  window.location.hash = `#/${path}`;
}

export function useHashRoute(): { page: string; param?: string } {
  const [route, setRoute] = useState(getHashPath);
  useEffect(() => {
    const onChange = () => {
      setRoute(getHashPath());
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
