import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';

export interface ActiveScreenContext {
  currentScreen: string;
  currentArchetypeId?: string;
  currentArchetypeTitle?: string;
  currentAudioScript?: string;
  visibleControls: string[];
  isSealedExam: boolean;
}

interface ScreenContextValue {
  ctx: ActiveScreenContext;
  setScreenContext: (next: ActiveScreenContext) => void;
}

const DEFAULT_CTX: ActiveScreenContext = {
  currentScreen: 'Exam Cockpit',
  visibleControls: ['Mark-Rescue Tracker', 'Top ROI Missions', 'Ask Tutor', 'My Plan', 'Library', 'Mock', 'Mirrors'],
  isSealedExam: false,
};

const ScreenContext = createContext<ScreenContextValue>({
  ctx: DEFAULT_CTX,
  setScreenContext: () => {},
});

export function ScreenContextProvider({ children }: { children: ReactNode }) {
  const [ctx, setCtx] = useState<ActiveScreenContext>(DEFAULT_CTX);
  const setScreenContext = useCallback((next: ActiveScreenContext) => {
    setCtx(next);
  }, []);

  return (
    <ScreenContext.Provider value={{ ctx, setScreenContext }}>
      {children}
    </ScreenContext.Provider>
  );
}

export function useScreenContext(): ScreenContextValue {
  return useContext(ScreenContext);
}
