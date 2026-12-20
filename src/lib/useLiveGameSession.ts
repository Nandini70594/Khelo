import { useContext } from 'react';
import { LiveGameContext } from './liveGameContext';

export function useLiveGameSession() {
  const session = useContext(LiveGameContext);
  if (!session) throw new Error('useLiveGameSession must be used within LiveGameProvider');
  return session;
}
