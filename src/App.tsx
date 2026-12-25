import { useEffect, useState } from "react";
import { Header } from "./components/Header";
import { RoundScreen } from "./components/RoundScreen";
import { SetupScreen } from "./components/SetupScreen";
import { SummaryScreen } from "./components/SummaryScreen";
import { VerifyScreen } from "./components/VerifyScreen";
import {
  type BingoMode,
  clearChecks,
  clearPrendas,
  drawBall,
  finishRound,
  newRound,
  pauseForCheck,
  type RoundState,
  randomizePrendas,
  recordCheck,
  resumeRound,
  setMode,
  startRound,
  togglePrenda,
  undoLastDraw,
} from "./engine";
import { loadRound, saveRound } from "./storage/roundStorage";

export default function App() {
  const [state, setState] = useState<RoundState>(() => loadRound());

  // Persist on every state transition (including the initial restore).
  useEffect(() => {
    saveRound(state);
  }, [state]);

  return (
    <div className="min-h-dvh">
      <Header />
      {state.status === "setup" && (
        <SetupScreen
          state={state}
          onMode={(mode: BingoMode) => setState((s) => setMode(s, mode))}
          onTogglePrenda={(ball) => setState((s) => togglePrenda(s, ball))}
          onRandomPrendas={(count) => setState((s) => randomizePrendas(s, count))}
          onClearPrendas={() => setState((s) => clearPrendas(s))}
          onStart={() => setState((s) => startRound(s))}
        />
      )}
      {state.status === "active" && (
        <RoundScreen
          state={state}
          onDraw={() => setState((s) => drawBall(s))}
          onUndo={() => setState((s) => undoLastDraw(s))}
          onCheck={() => setState((s) => pauseForCheck(s))}
        />
      )}
      {state.status === "paused" && (
        <VerifyScreen
          state={state}
          onRecordCheck={(value) => setState((s) => recordCheck(s, value))}
          onClearChecks={() => setState((s) => clearChecks(s))}
          onResume={() => setState((s) => resumeRound(s))}
          onFinish={() => setState((s) => finishRound(s))}
        />
      )}
      {state.status === "finished" && (
        <SummaryScreen state={state} onNewRound={() => setState((s) => newRound(s))} />
      )}
    </div>
  );
}
