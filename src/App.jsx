import React, { useRef, useState } from 'react';
import MainScene from './components/Scene/MainScene';
import InterfaceLayer from './components/UI/InterfaceLayer';

const App = () => {
  const gestureRef = useRef({ x: 0.5, y: 0.5, isPinching: false, active: false });
  const audioRef = useRef(null); // Shared Audio Ref
  const [showWishes, setShowWishes] = useState(true);

  return (
    <div
      className="relative w-full h-screen bg-[#020210] overflow-hidden select-none"
      style={{ width: '100vw', height: '100vh', margin: 0, padding: 0 }}
    >
      {/* 3D World */}
      <div className="absolute inset-0 opacity-100">
        <MainScene
          showWishes={showWishes}
          gestureRef={gestureRef}
          audioRef={audioRef} // Pass to Scene for Visualizer
        />
      </div>

      {/* 2D Interface (Game + HUD) */}
      <InterfaceLayer
        showWishes={showWishes}
        setShowWishes={setShowWishes}
        gestureRef={gestureRef}
        audioRef={audioRef} // Pass to Interface for Control
      />
    </div>
  );
};

export default App;

